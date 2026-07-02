"use client";

import { EditorToolbar } from "./EditorToolbar";
import { LeftSidebar } from "./LeftSidebar";
import { PdfViewer } from "./PdfViewer";
import { RightPanel } from "./RightPanel";
import { ContentEditorSubToolbar } from "./ContentEditorSubToolbar";
import { ContentEditorHelpBanner } from "./ContentEditorHelpBanner";
import { FloatingTextToolbar } from "./FloatingTextToolbar";
import { TextEditKeyboardBar } from "./TextEditKeyboardBar";
import { usePdfEditor } from "../hooks/usePdfEditor";
import type { FileOption } from "../types";

type Props = {
  files: FileOption[];
};

export function PdfEditor({ files }: Props) {
  const editor = usePdfEditor(files);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-white">
      <EditorToolbar editor={editor} />
      <ContentEditorHelpBanner editor={editor} />
      <ContentEditorSubToolbar editor={editor} />
      <FloatingTextToolbar editor={editor} />
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div className="relative flex min-h-0 flex-1">
          <LeftSidebar editor={editor} />
          <PdfViewer editor={editor} />
          <RightPanel editor={editor} />
          {!editor.rightPanelOpen && (
            <button
              type="button"
              onClick={() => editor.setRightPanelOpen(true)}
              className="absolute right-0 top-1/2 z-10 -translate-y-1/2 rounded-l-lg border border-r-0 border-zinc-200 bg-white px-1 py-3 text-xs text-zinc-500 shadow-sm hover:bg-zinc-50"
              style={{ marginTop: "1.5rem" }}
            >
              ◀
            </button>
          )}
        </div>
        <TextEditKeyboardBar editor={editor} />
      </div>
    </div>
  );
}
