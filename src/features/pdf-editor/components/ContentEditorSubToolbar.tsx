"use client";

import { Button } from "@/Components/ui/button";
import { cn } from "@/lib/utils";
import { ACCENT } from "../constants";
import {
  cancelActiveEditingSpan,
  commitActiveEditingSpan,
} from "../hooks/useEditableTextLayer";
import type { PdfEditorState } from "../hooks/usePdfEditor";

type Props = {
  editor: PdfEditorState;
};

export function ContentEditorSubToolbar({ editor }: Props) {
  if (editor.activeTool !== "content-editor") return null;

  return (
    <div className="flex shrink-0 items-center justify-end gap-2 border-b border-zinc-200 bg-zinc-50 px-3 py-2" data-content-editor-chrome>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-8 text-xs"
        onClick={() => {
          cancelActiveEditingSpan();
          editor.cancelTextEditSession();
        }}
      >
        Annuler
      </Button>
      <Button
        type="button"
        size="sm"
        className={cn("h-8 text-xs text-white")}
        style={{ backgroundColor: ACCENT }}
        onClick={() => editor.saveAndCloseContentEditor()}
      >
        Enregistrer et fermer
      </Button>
    </div>
  );
}
