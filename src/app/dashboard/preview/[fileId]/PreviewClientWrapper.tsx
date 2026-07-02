"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { getTranslations } from "@/lib/i18n";
import { PreviewErrorBoundary } from "./PreviewErrorBoundary";

const PreviewClient = dynamic(() => import("./PreviewClient"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[50vh] items-center justify-center text-sm text-muted-foreground">
      Chargement du PDF…
    </div>
  ),
});

export default function PreviewClientWrapper({
  fileId,
  fileName,
  pdfUrl,
}: {
  fileId: string;
  fileName: string;
  pdfUrl: string;
}) {
  const { locale } = useLanguage();
  const t = useMemo(() => getTranslations(locale), [locale]);

  return (
    <PreviewErrorBoundary
      resetKey={fileId}
      title={t("dashboard.chat.pageLoadError")}
      reloadHint={t("dashboard.chat.pageLoadErrorReloadHint")}
      reloadLabel={t("dashboard.chat.reloadPage")}
    >
      <PreviewClient
        key={fileId}
        fileId={fileId}
        fileName={fileName}
        pdfUrl={pdfUrl}
      />
    </PreviewErrorBoundary>
  );
}
