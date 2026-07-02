"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import type { FileOption } from "@/features/pdf-editor/types";

const PdfEditor = dynamic(
  () =>
    import("@/features/pdf-editor/components/PdfEditor").then((mod) => mod.PdfEditor),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center bg-zinc-50">
        <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
      </div>
    ),
  }
);

export default function EditPdfClient({ files }: { files: FileOption[] }) {
  return <PdfEditor files={files} />;
}
