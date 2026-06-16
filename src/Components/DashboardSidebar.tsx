"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { User, FileText, FilePen, HelpCircle, ChevronDown, Loader2, Folder } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import { getTranslations } from "@/lib/i18n";
import { trpc } from "@/app/_trpc/clients";
import { formatFileDate, formatFileSize, formatMonthLabel, groupFilesByMonth } from "@/lib/format";

type UserInfo = {
  id: string;
  email: string | null;
  given_name?: string | null;
  family_name?: string | null;
};

export function DashboardSidebar({ user }: { user: UserInfo }) {
  const pathname = usePathname();
  const { locale } = useLanguage();
  const t = getTranslations(locale);
  const { data: files, isLoading: filesLoading } = trpc.getFiles.useQuery();

  const isFilesSection =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/preview/");
  const activePreviewId = pathname.startsWith("/dashboard/preview/")
    ? pathname.split("/").pop()
    : null;

  const [filesOpen, setFilesOpen] = useState(isFilesSection);
  const [collapsedMonths, setCollapsedMonths] = useState<Set<string>>(new Set());

  const groupedFiles = useMemo(
    () => (files ? groupFilesByMonth(files) : []),
    [files]
  );

  const toggleMonthFolder = (monthKey: string) => {
    setCollapsedMonths((prev) => {
      const next = new Set(prev);
      if (next.has(monthKey)) next.delete(monthKey);
      else next.add(monthKey);
      return next;
    });
  };

  useEffect(() => {
    if (isFilesSection) setFilesOpen(true);
  }, [isFilesSection]);

  const displayName =
    [user.given_name, user.family_name].filter(Boolean).join(" ") ||
    user.email ||
    t("dashboard.sidebar.accountFallback");

  const featureNav = [
    { href: "/dashboard/edit-pdf", label: t("dashboard.sidebar.editPdf"), icon: FilePen },
  ] as const;

  const secondaryNav = [
    { href: "/dashboard/profile", label: t("dashboard.sidebar.profile"), icon: User },
    { href: "/dashboard/support", label: t("dashboard.sidebar.support"), icon: HelpCircle },
  ] as const;

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-border bg-card">
      <div className="border-b border-border px-4 py-5">
        <p className="truncate text-sm font-medium text-foreground">{displayName}</p>
        {user.email && (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{user.email}</p>
        )}
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-3">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setFilesOpen((open) => !open)}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              isFilesSection
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
            aria-expanded={filesOpen ? "true" : "false"}
          >
            <FileText className="h-4 w-4 shrink-0" />
            <span className="flex-1 text-left">{t("dashboard.sidebar.myFiles")}</span>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 transition-transform",
                filesOpen && "rotate-180"
              )}
            />
          </button>

          {filesOpen && (
            <div className="flex flex-col gap-0.5 pl-1">
              {filesLoading ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              ) : !files?.length ? (
                <p className="px-3 py-2 text-xs text-muted-foreground">
                  {t("dashboard.filesPage.emptyTitle")}
                </p>
              ) : (
                groupedFiles.map(({ monthKey, files: monthFiles }) => {
                  const isExpanded = !collapsedMonths.has(monthKey);
                  return (
                    <div key={monthKey} className="flex flex-col gap-0.5">
                      <button
                        type="button"
                        onClick={() => toggleMonthFolder(monthKey)}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-accent/60"
                        aria-expanded={isExpanded ? "true" : "false"}
                      >
                        <Folder className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground">
                          {formatMonthLabel(monthKey, locale)}
                        </span>
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          {monthFiles.length}
                        </span>
                        <ChevronDown
                          className={cn(
                            "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform",
                            isExpanded && "rotate-180"
                          )}
                        />
                      </button>
                      {isExpanded &&
                        monthFiles.map((file) => {
                          const isActive = activePreviewId === file.id;
                          return (
                            <Link
                              key={file.id}
                              href={`/dashboard/preview/${file.id}`}
                              className={cn(
                                "flex items-start gap-2.5 rounded-lg px-2 py-2 pl-4 transition-colors",
                                isActive ? "bg-primary/10" : "hover:bg-accent/60"
                              )}
                            >
                              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
                                <FileText className="h-4 w-4 text-primary" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p
                                  className={cn(
                                    "truncate text-sm font-semibold leading-tight",
                                    isActive ? "text-primary" : "text-foreground"
                                  )}
                                >
                                  {file.name}
                                </p>
                                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                  {formatFileSize(file.size)} •{" "}
                                  {formatFileDate(file.createdAt, locale)}
                                </p>
                              </div>
                            </Link>
                          );
                        })}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {featureNav.map(({ href, label, icon: Icon }) => {
          const isActive = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1">{label}</span>
              <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-pink-700 dark:bg-pink-950/50 dark:text-pink-300">
                {t("dashboard.sidebar.soon")}
              </span>
            </Link>
          );
        })}

        {secondaryNav.map(({ href, label, icon: Icon }) => {
          const isActive = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
