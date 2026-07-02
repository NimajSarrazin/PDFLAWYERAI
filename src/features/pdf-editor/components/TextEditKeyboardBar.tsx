"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/Components/ui/button";
import { ACCENT } from "../constants";
import type { PdfEditorState } from "../hooks/usePdfEditor";

type Props = {
  editor: PdfEditorState;
};

export function TextEditKeyboardBar({ editor }: Props) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const session = editor.textEditSession;

  useEffect(() => {
    if (!session) return;
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 50);
    return () => window.clearTimeout(id);
  }, [session?.spanKey]);

  if (!session) return null;

  return (
    <div className="shrink-0 border-t border-zinc-200 bg-white px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_24px_rgba(0,0,0,0.08)] md:hidden">
      <p className="mb-2 text-xs font-medium text-zinc-600">
        Modifier le texte — page {session.pageNumber}
      </p>
      <textarea
        ref={inputRef}
        value={session.draftText}
        onChange={(e) => editor.setTextEditDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            void editor.commitTextEditSession();
          }
          if (e.key === "Escape") {
            e.preventDefault();
            editor.cancelTextEditSession();
          }
        }}
        rows={3}
        inputMode="text"
        enterKeyHint="done"
        autoComplete="off"
        autoCorrect="on"
        spellCheck
        placeholder="Saisissez le nouveau texte…"
        className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-base leading-relaxed text-zinc-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
      />
      <div className="mt-2 flex gap-2">
        <Button
          type="button"
          className="flex-1 text-sm text-white"
          style={{ backgroundColor: ACCENT }}
          disabled={editor.saving || !session.draftText.trim()}
          onClick={() => void editor.commitTextEditSession()}
        >
          Appliquer
        </Button>
        <Button
          type="button"
          variant="outline"
          className="text-sm"
          onClick={editor.cancelTextEditSession}
        >
          Annuler
        </Button>
      </div>
      <p className="mt-2 text-[11px] text-zinc-400">
        PC : Ctrl+Entrée pour valider · Mobile : utilisez le clavier puis « Appliquer »
      </p>
    </div>
  );
}
