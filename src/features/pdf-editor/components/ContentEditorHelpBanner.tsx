"use client";

import { Info, X } from "lucide-react";
import { Button } from "@/Components/ui/button";
import type { PdfEditorState } from "../hooks/usePdfEditor";

const HELP_MESSAGE =
  "Les zones de texte sont entourées en pointillés bleus. Cliquez sur une zone puis tapez directement avec votre clavier pour modifier le texte du PDF.";

type Props = {
  editor: PdfEditorState;
};

export function ContentEditorHelpBanner({ editor }: Props) {
  if (editor.activeTool !== "content-editor" || !editor.showContentEditorHelp) {
    return null;
  }

  return (
    <div className="flex shrink-0 items-start gap-3 border-b border-blue-100 bg-blue-50 px-4 py-2.5" data-content-editor-chrome>
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
      <p className="flex-1 text-xs leading-relaxed text-blue-900 sm:text-sm">{HELP_MESSAGE}</p>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-7 w-7 shrink-0 text-blue-700 hover:bg-blue-100"
        onClick={editor.dismissContentEditorHelp}
        aria-label="Fermer l'aide"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}

export { HELP_MESSAGE };
