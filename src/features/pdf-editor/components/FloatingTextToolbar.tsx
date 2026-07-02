"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Copy,
  Italic,
  Trash2,
  Underline,
  Type,
} from "lucide-react";
import { Button } from "@/Components/ui/button";
import { Input } from "@/Components/ui/input";
import { ACCENT } from "../constants";
import {
  ensureSpanEditing,
  getFormattingSpan,
  getSpanByKey,
} from "../hooks/useEditableTextLayer";
import type { PdfEditorState } from "../hooks/usePdfEditor";

type Props = {
  editor: PdfEditorState;
};

type Anchor = { top: number; left: number; width: number };

const FONT_FAMILIES = [
  { label: "Sans-serif", value: "Arial, Helvetica, sans-serif" },
  { label: "Serif", value: "Times New Roman, Times, serif" },
  { label: "Mono", value: "Courier New, Courier, monospace" },
  { label: "Georgia", value: "Georgia, serif" },
  { label: "Verdana", value: "Verdana, sans-serif" },
];

function resolveAnchor(spanKey: string | null): Anchor | null {
  if (!spanKey) return null;
  const span = getSpanByKey(spanKey);
  if (!span) return null;
  const rect = span.getBoundingClientRect();
  return { top: rect.top, left: rect.left + rect.width / 2, width: rect.width };
}

export function FloatingTextToolbar({ editor }: Props) {
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const spanKey =
    editor.textEditSession?.spanKey ?? editor.selectedTextBlock?.spanKey ?? null;

  useEffect(() => {
    if (editor.activeTool !== "content-editor" || !spanKey) {
      setAnchor(null);
      return;
    }

    const update = () => setAnchor(resolveAnchor(spanKey));
    update();

    const scrollEl = document.querySelector(".pdf-content-editor-mode");
    scrollEl?.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);

    return () => {
      scrollEl?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [editor.activeTool, spanKey, editor.scale, editor.currentPage, editor.textEditSession]);

  if (editor.activeTool !== "content-editor" || typeof document === "undefined") {
    return null;
  }

  const applyFormat = (command: string, value?: string) => {
    const span = getFormattingSpan(spanKey);
    if (!span) return;
    ensureSpanEditing(span);
    document.execCommand(command, false, value);
    span.focus();
  };

  const handleCopy = async () => {
    const span = getFormattingSpan(spanKey);
    if (!span?.textContent) return;
    try {
      await navigator.clipboard.writeText(span.textContent);
    } catch {
      /* clipboard denied */
    }
  };

  const handleDelete = () => {
    const span = getFormattingSpan(spanKey);
    if (!span) return;
    ensureSpanEditing(span);
    span.textContent = "";
    span.blur();
  };

  const toolbar = (
    <AnimatePresence>
      {anchor && (
        <motion.div
          key={spanKey}
          data-floating-text-toolbar
          initial={{ opacity: 0, y: 6, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 4, scale: 0.98 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
          className="fixed z-[100] flex -translate-x-1/2 flex-wrap items-center gap-0.5 rounded-xl border border-zinc-200 bg-white px-1.5 py-1.5 shadow-xl"
          style={{
            top: Math.max(8, anchor.top - 56),
            left: anchor.left,
            maxWidth: Math.min(520, window.innerWidth - 16),
          }}
          onMouseDown={(e) => e.preventDefault()}
        >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            title="Gras"
            onClick={() => applyFormat("bold")}
          >
            <Bold className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            title="Italique"
            onClick={() => applyFormat("italic")}
          >
            <Italic className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            title="Souligner"
            onClick={() => applyFormat("underline")}
          >
            <Underline className="h-4 w-4" />
          </Button>

          <div className="mx-0.5 h-5 w-px bg-zinc-200" />

          <Type className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
          <Input
            type="number"
            min={8}
            max={72}
            defaultValue={editor.selectedTextBlock?.fontSize ?? 12}
            className="h-8 w-12 border-0 text-xs shadow-none"
            onChange={(e) => {
              const span = getFormattingSpan(spanKey);
              if (!span) return;
              ensureSpanEditing(span);
              span.style.fontSize = `${e.target.value}px`;
              span.focus();
            }}
          />

          <select
            className="h-8 max-w-[100px] rounded-md border-0 bg-transparent text-xs text-zinc-700 outline-none"
            defaultValue={editor.selectedTextBlock?.fontFamily ?? "sans-serif"}
            title="Police"
            onChange={(e) => {
              const span = getFormattingSpan(spanKey);
              if (!span) return;
              ensureSpanEditing(span);
              span.style.fontFamily = e.target.value;
              span.focus();
            }}
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>

          <input
            type="color"
            key={editor.selectedTextBlock?.color ?? "#111827"}
            defaultValue={editor.selectedTextBlock?.color ?? "#111827"}
            title="Couleur"
            className="h-8 w-8 cursor-pointer border-0 bg-transparent"
            onChange={(e) => {
              const span = getFormattingSpan(spanKey);
              if (!span) return;
              ensureSpanEditing(span);
              span.style.color = e.target.value;
              span.focus();
            }}
          />

          <div className="mx-0.5 h-5 w-px bg-zinc-200" />

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            title="Aligner à gauche"
            onClick={() => applyFormat("justifyLeft")}
          >
            <AlignLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            title="Centrer"
            onClick={() => applyFormat("justifyCenter")}
          >
            <AlignCenter className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            title="Aligner à droite"
            onClick={() => applyFormat("justifyRight")}
          >
            <AlignRight className="h-4 w-4" />
          </Button>

          <div className="mx-0.5 h-5 w-px bg-zinc-200" />

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            title="Copier"
            onClick={() => void handleCopy()}
          >
            <Copy className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-red-600 hover:bg-red-50 hover:text-red-700"
            title="Supprimer"
            onClick={handleDelete}
          >
            <Trash2 className="h-4 w-4" />
          </Button>

          {!editor.textEditSession && (
            <span
              className="ml-1 hidden rounded-md px-2 py-1 text-[10px] font-medium text-white sm:inline"
              style={{ backgroundColor: ACCENT }}
            >
              Double-clic pour éditer
            </span>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(toolbar, document.body);
}
