"use client";

import { useCallback, useState, useEffect } from "react";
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
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import { getTranslations } from "@/lib/i18n";

function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(d: Date | string): string {
    return new Intl.DateTimeFormat("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(new Date(d));
}

const Dashboad = () => {
    const { locale } = useLanguage();
    const t = getTranslations(locale);
    const router = useRouter();
    const queryClient = useQueryClient();
    const { data: files, isLoading, isError, error } = trpc.getFiles.useQuery();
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

    const doUpload = useCallback(
        async (file: File) => {
            if (!file.name.toLowerCase().endsWith(".pdf")) {
                setUploadError(t("dashboard.filesPage.onlyPdfAllowed"));
                return;
            }
            setUploadError(null);
            setUploading(true);
            try {
                const form = new FormData();
                form.append("file", file);
                const res = await fetch("/api/files/upload", {
                    method: "POST",
                    body: form,
                });
                const json = await res.json().catch(() => ({}));
                if (!res.ok) {
                    setUploadError(json.error || t("dashboard.filesPage.uploadFailed"));
                    return;
                }
                if (json.warning) setUploadError(json.warning);
                void queryClient.invalidateQueries();
            } finally {
                setUploading(false);
            }
        },
        [queryClient, t]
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
                        uploading && "pointer-events-none opacity-70"
                    )}
                >
                    <label className="flex min-h-[200px] cursor-pointer flex-col items-center justify-center gap-3 p-8">
                        <input
                            type="file"
                            accept=".pdf,application/pdf"
                            onChange={onFileInput}
                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                            disabled={uploading}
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
                                : t("dashboard.filesPage.dropzoneHint")}
                        </span>
                        <span className="text-sm text-muted-foreground">
                            {t("dashboard.filesPage.dropzoneMeta")}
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
                <h2 className="mb-4 text-lg font-semibold text-foreground">
                    {t("dashboard.filesPage.documentsTitle")}
                </h2>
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
                    <ul className="grid gap-4 sm:grid-cols-2">
                        {files.map((file: { id: string; name: string; userId: string; key: string; size: number; createdAt: string }) => (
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
                                                {formatSize(file.size)} • {formatDate(file.createdAt)}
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
            </section>
        </main>
    );
};

export default Dashboad;
