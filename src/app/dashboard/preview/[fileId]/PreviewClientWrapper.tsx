"use client";

import dynamic from "next/dynamic";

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
  return <PreviewClient fileId={fileId} fileName={fileName} pdfUrl={pdfUrl} />;
}
