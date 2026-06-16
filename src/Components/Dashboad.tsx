"use client";

import { useCallback, useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { trpc } from "@/app/_trpc/clients";
import { Button } from "@/Components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/Components/ui/card";
import {
    FileText,
    Upload,
    Trash2,
    Loader2,
    Inbox,
    AlertCircle,
    Eye,
    Folder,
    ChevronDown,
    Calendar,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import { getTranslations } from "@/lib/i18n";
import { formatFileDate, formatFileSize, formatMonthLabel, groupFilesByMonth } from "@/lib/format";

type DashboardFile = {
    id: string;
    name: string;
    userId: string;
    key: string;
    size: number;
    createdAt: string;
};

async function uploadViaSignedUrl(file: File): Promise<{ error?: string; warning?: string }> {
    const prepareRes = await fetch("/api/files/upload/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: file.name, fileSize: file.size }),
    });
    const prepareJson = await prepareRes.json().catch(() => ({}));
    if (!prepareRes.ok) {
        return { error: prepareJson.error || "Upload failed" };
    }

    if (prepareJson.direct) {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/files/upload", { method: "POST", body: form });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) return { error: json.error || "Upload failed" };
        return { warning: json.warning };
    }

    const putRes = await fetch(prepareJson.signedUrl, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": "application/pdf" },
    });
    if (!putRes.ok) {
        return { error: "Upload failed" };
    }

    const completeRes = await fetch("/api/files/upload/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            key: prepareJson.key,
            fileName: prepareJson.fileName,
            fileSize: file.size,
        }),
    });
    const completeJson = await completeRes.json().catch(() => ({}));
    if (!completeRes.ok) {
        return { error: completeJson.error || "Upload failed" };
    }
    return { warning: completeJson.warning };
}

const Dashboad = () => {
    const { locale } = useLanguage();
    const t = getTranslations(locale);
    const router = useRouter();
    const queryClient = useQueryClient();
    const { data: files, isLoading, isError, error } = trpc.getFiles.useQuery();
    const { data: usage } = trpc.getUsage.useQuery();
    useEffect(() => {
        if (isError && error?.data?.code === "UNAUTHORIZED") {
            router.push("/sign-in");
        }
    }, [isError, error?.data?.code, router]);
    const deleteFile = trpc.deleteFile.useMutation({
        onSuccess: () => {
            void queryClient.invalidateQueries();
        },
    });

    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [dragActive, setDragActive] = useState(false);
    const [monthFilter, setMonthFilter] = useState("all");
    const [collapsedMonths, setCollapsedMonths] = useState<Set<string>>(new Set());

    const groupedFiles = useMemo(
        () => (files ? groupFilesByMonth(files as DashboardFile[]) : []),
        [files]
    );

    const visibleGroups = useMemo(
        () =>
            monthFilter === "all"
                ? groupedFiles
                : groupedFiles.filter((group) => group.monthKey === monthFilter),
        [groupedFiles, monthFilter]
    );

    const toggleMonthFolder = useCallback((monthKey: string) => {
        setCollapsedMonths((prev) => {
            const next = new Set(prev);
            if (next.has(monthKey)) next.delete(monthKey);
            else next.add(monthKey);
            return next;
        });
    }, []);

    const maxFileSize = usage?.maxFileSizeBytes ?? 10 * 1024 * 1024;

    const doUpload = useCallback(
        async (file: File) => {
            if (!file.name.toLowerCase().endsWith(".pdf")) {
                setUploadError(t("dashboard.filesPage.onlyPdfAllowed"));
                return;
            }
            if (file.size > maxFileSize) {
                setUploadError(t("dashboard.filesPage.fileTooLarge"));
                return;
            }
            if (usage && !usage.canUpload) {
                setUploadError(t("dashboard.filesPage.quotaExceeded"));
                return;
            }
            setUploadError(null);
            setUploading(true);
            try {
                const result = await uploadViaSignedUrl(file);
                if (result.error) {
                    setUploadError(result.error);
                    return;
                }
                if (result.warning) setUploadError(result.warning);
                void queryClient.invalidateQueries();
            } finally {
                setUploading(false);
            }
        },
        [queryClient, t, maxFileSize, usage]
    );

    const onDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault();
            setDragActive(false);
            const file = e.dataTransfer.files?.[0];
            if (file) doUpload(file);
        },
        [doUpload]
    );

    const onDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setDragActive(true);
    }, []);

    const onDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setDragActive(false);
    }, []);

    const onFileInput = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0];
            if (file) doUpload(file);
            e.target.value = "";
        },
        [doUpload]
    );

    const dropzoneMeta = usage
        ? `${t("dashboard.filesPage.maxFileSize")}: ${usage.maxFileSizeLabel} - PDF`
        : t("dashboard.filesPage.dropzoneMeta");

    return (
        <main className="mx-auto max-w-5xl px-4 py-8 md:p-10">
            <div className="mb-10">
                <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
                    {t("dashboard.filesPage.title")}
                </h1>
                <p className="mt-1 text-muted-foreground">
                    {t("dashboard.filesPage.subtitle")}
                </p>
            </div>

            {usage && (
                <section className="mb-8">
                    <h2 className="mb-3 text-lg font-semibold text-foreground">
                        {t("dashboard.filesPage.usageTitle")}
                    </h2>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <Card>
                            <CardHeader className="pb-2">
                                <CardDescription>{t("dashboard.filesPage.planLabel")}</CardDescription>
                                <CardTitle className="text-xl">{usage.planName}</CardTitle>
                            </CardHeader>
                        </Card>
                        <Card>
                            <CardHeader className="pb-2">
                                <CardDescription>{t("dashboard.filesPage.uploadsThisMonth")}</CardDescription>
                                <CardTitle className="text-xl">
                                    {usage.maxUploadsPerMonth === null
                                        ? `${usage.uploadsThisMonth} / ${t("dashboard.filesPage.uploadsUnlimited")}`
                                        : `${usage.uploadsThisMonth} / ${usage.maxUploadsPerMonth}`}
                                </CardTitle>
                            </CardHeader>
                        </Card>
                        <Card>
                            <CardHeader className="pb-2">
                                <CardDescription>{t("dashboard.filesPage.uploadsRemaining")}</CardDescription>
                                <CardTitle className="text-xl">
                                    {usage.uploadsRemaining === null
                                        ? t("dashboard.filesPage.uploadsUnlimited")
                                        : usage.uploadsRemaining}
                                </CardTitle>
                            </CardHeader>
                        </Card>
                        <Card>
                            <CardHeader className="pb-2">
                                <CardDescription>{t("dashboard.filesPage.totalDocuments")}</CardDescription>
                                <CardTitle className="text-xl">{usage.totalDocuments}</CardTitle>
                            </CardHeader>
                        </Card>
                    </div>
                </section>
            )}

            {/* Upload PDF section */}
            <section className="mb-12">
                <h2 className="mb-3 text-lg font-semibold text-foreground">
                    {t("dashboard.filesPage.uploadTitle")}
                </h2>
                <div
                    onDrop={onDrop}
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    className={cn(
                        "relative rounded-2xl border-2 border-dashed transition-colors",
                        dragActive
                            ? "border-primary/60 bg-primary/5"
                            : "border-border bg-muted/30 hover:border-muted-foreground/30 hover:bg-muted/50",
                        (uploading || (usage && !usage.canUpload)) && "pointer-events-none opacity-70"
                    )}
                >
                    <label className="flex min-h-[200px] cursor-pointer flex-col items-center justify-center gap-3 p-8">
                        <input
                            type="file"
                            accept=".pdf,application/pdf"
                            onChange={onFileInput}
                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                            disabled={uploading || (usage ? !usage.canUpload : false)}
                        />
                        {uploading ? (
                            <Loader2 className="h-12 w-12 animate-spin text-primary" />
                        ) : (
                            <div className="rounded-full bg-primary/10 p-4">
                                <Upload className="h-10 w-10 text-primary" />
                            </div>
                        )}
                        <span className="text-center font-medium text-foreground">
                            {uploading
                                ? t("dashboard.filesPage.uploading")
                                : usage && !usage.canUpload
                                  ? t("dashboard.filesPage.quotaExceeded")
                                  : t("dashboard.filesPage.dropzoneHint")}
                        </span>
                        <span className="text-sm text-muted-foreground">
                            {dropzoneMeta}
                        </span>
                    </label>
                    {uploadError && (
                        <div className="flex items-center gap-2 px-6 pb-4 text-destructive">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span className="text-sm">{uploadError}</span>
                        </div>
                    )}
                </div>
            </section>

            {/* File list */}
            <section>
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <h2 className="text-lg font-semibold text-foreground">
                        {t("dashboard.filesPage.documentsTitle")}
                    </h2>
                    {!!files?.length && (
                        <div className="relative inline-flex items-center">
                            <Calendar className="pointer-events-none absolute left-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
                            <select
                                value={monthFilter}
                                onChange={(e) => setMonthFilter(e.target.value)}
                                className="h-9 cursor-pointer appearance-none rounded-md border border-input bg-background pl-9 pr-8 text-sm font-medium text-foreground transition-colors hover:bg-accent/50 focus:outline-none focus:ring-1 focus:ring-ring"
                                aria-label={t("dashboard.filesPage.filterByMonth")}
                            >
                                <option value="all">{t("dashboard.filesPage.allMonths")}</option>
                                {groupedFiles.map(({ monthKey }) => (
                                    <option key={monthKey} value={monthKey}>
                                        {formatMonthLabel(monthKey, locale)}
                                    </option>
                                ))}
                            </select>
                            <span className="pointer-events-none absolute right-2 text-xs text-muted-foreground">▼</span>
                        </div>
                    )}
                </div>
                {isLoading ? (
                    <div className="flex items-center justify-center py-16">
                        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                ) : !files?.length ? (
                    <Card className="border-dashed">
                        <CardContent className="flex flex-col items-center justify-center py-16">
                            <Inbox className="mb-3 h-12 w-12 text-muted-foreground" />
                            <p className="text-muted-foreground">{t("dashboard.filesPage.emptyTitle")}</p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {t("dashboard.filesPage.emptySubtitle")}
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="flex flex-col gap-6">
                        {visibleGroups.map(({ monthKey, files: monthFiles }) => {
                            const isExpanded = !collapsedMonths.has(monthKey);
                            return (
                                <div key={monthKey} className="overflow-hidden rounded-xl border border-border bg-card">
                                    <button
                                        type="button"
                                        onClick={() => toggleMonthFolder(monthKey)}
                                        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50"
                                        aria-expanded={isExpanded ? "true" : "false"}
                                    >
                                        <div className="rounded-lg bg-primary/10 p-2">
                                            <Folder className="h-5 w-5 text-primary" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="font-semibold text-foreground">
                                                {formatMonthLabel(monthKey, locale)}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {t("dashboard.filesPage.documentsInMonth").replace(
                                                    "{count}",
                                                    String(monthFiles.length)
                                                )}
                                            </p>
                                        </div>
                                        <ChevronDown
                                            className={cn(
                                                "h-5 w-5 shrink-0 text-muted-foreground transition-transform",
                                                isExpanded && "rotate-180"
                                            )}
                                        />
                                    </button>
                                    {isExpanded && (
                                        <ul className="grid gap-4 border-t border-border p-4 sm:grid-cols-2">
                                            {monthFiles.map((file) => (
                                                <li key={file.id}>
                                                    <Card className="overflow-hidden transition-shadow hover:shadow-md">
                                                        <CardHeader className="flex flex-row items-start gap-3 pb-2">
                                                            <div className="rounded-lg bg-destructive/10 p-2">
                                                                <FileText className="h-5 w-5 text-destructive" />
                                                            </div>
                                                            <div className="min-w-0 flex-1">
                                                                <CardTitle className="truncate text-base font-medium">
                                                                    {file.name}
                                                                </CardTitle>
                                                                <CardDescription className="mt-0.5 text-xs">
                                                                    {formatFileSize(file.size)} •{" "}
                                                                    {formatFileDate(file.createdAt, locale)}
                                                                </CardDescription>
                                                            </div>
                                                        </CardHeader>
                                                        <CardContent className="flex flex-row items-center gap-2 pt-0">
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="text-foreground hover:bg-muted"
                                                                asChild
                                                            >
                                                                <Link
                                                                    href={`/dashboard/preview/${file.id}`}
                                                                    title={t("dashboard.filesPage.previewTitle")}
                                                                >
                                                                    <Eye className="h-4 w-4" />
                                                                </Link>
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                                onClick={() => deleteFile.mutate({ id: file.id })}
                                                                disabled={deleteFile.isPending}
                                                            >
                                                                {deleteFile.isPending &&
                                                                deleteFile.variables?.id === file.id ? (
                                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                                ) : (
                                                                    <>
                                                                        <Trash2 className="mr-1.5 h-4 w-4" />
                                                                        {t("dashboard.filesPage.delete")}
                                                                    </>
                                                                )}
                                                            </Button>
                                                        </CardContent>
                                                    </Card>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </main>
    );
};

export default Dashboad;
