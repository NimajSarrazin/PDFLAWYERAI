"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Hand,
  Image as ImageIcon,
  MousePointer2,
  Pencil,
  PenLine,
  Redo2,
  Search,
  Signature,
  StickyNote,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
  FileText,
  LayoutGrid,
} from "lucide-react";
import { Button } from "@/Components/ui/button";
import { Input } from "@/Components/ui/input";
import { cn } from "@/lib/utils";
import { ACCENT, TOOLBAR_TOOLS } from "../constants";
import type { PdfEditorState } from "../hooks/usePdfEditor";
import type { EditorTool } from "../types";

const TOOL_ICONS: Record<EditorTool, React.ReactNode> = {
  select: <MousePointer2 className="h-4 w-4" />,
  hand: <Hand className="h-4 w-4" />,
  search: <Search className="h-4 w-4" />,
  "content-editor": <FileText className="h-4 w-4" />,
  draw: <Pencil className="h-4 w-4" />,
  signature: <Signature className="h-4 w-4" />,
  image: <ImageIcon className="h-4 w-4" />,
  note: <StickyNote className="h-4 w-4" />,
  text: <Type className="h-4 w-4" />,
  line: <PenLine className="h-4 w-4" />,
  pages: <LayoutGrid className="h-4 w-4" />,
};

type Props = {
  editor: PdfEditorState;
};

export function EditorToolbar({ editor }: Props) {
  const editTools = TOOLBAR_TOOLS.filter((t) => t.group === "edit");
  const navTools = TOOLBAR_TOOLS.filter((t) => t.group === "nav");
  const [pageInput, setPageInput] = useState(String(editor.currentPage));

  useEffect(() => {
    setPageInput(String(editor.currentPage));
  }, [editor.currentPage]);

  const submitPageInput = () => {
    const n = Number(pageInput);
    if (!Number.isNaN(n)) editor.goToPage(n);
  };

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-zinc-200 bg-white px-3">
      <div className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => editor.goToPage(Math.max(1, editor.currentPage - 1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-1 px-1 text-xs text-zinc-600">
          <span>Page</span>
          <Input
            className="h-7 w-10 border-zinc-200 px-1 text-center text-xs"
            value={pageInput}
            onChange={(e) => setPageInput(e.target.value)}
            onBlur={submitPageInput}
            onKeyDown={(e) => {
              if (e.key === "Enter") submitPageInput();
            }}
          />
          <span>/ {editor.numPages}</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => editor.goToPage(editor.currentPage + 1)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="mx-1 h-6 w-px bg-zinc-200" />

      {navTools.map((tool) => (
        <ToolbarButton
          key={tool.id}
          active={editor.activeTool === tool.id}
          label={tool.label}
          icon={TOOL_ICONS[tool.id]}
          onClick={() => {
            editor.activateEditorTool(tool.id);
            if (tool.id === "search") editor.setRightPanelOpen(true);
          }}
        />
      ))}

      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={editor.zoomOut}>
        <ZoomOut className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={editor.zoomIn}>
        <ZoomIn className="h-4 w-4" />
      </Button>

      <div className="mx-1 h-6 w-px bg-zinc-200" />

      {editTools.map((tool) => (
        <ToolbarButton
          key={tool.id}
          active={editor.activeTool === tool.id}
          label={tool.label}
          icon={TOOL_ICONS[tool.id]}
          onClick={() => {
            editor.activateEditorTool(tool.id);
            editor.setRightPanelOpen(true);
          }}
        />
      ))}

      <ToolbarButton
        active={editor.activeTool === "pages"}
        label="Pages"
        icon={TOOL_ICONS.pages}
        onClick={() => {
          editor.activateEditorTool("pages");
          editor.setRightPanelOpen(true);
        }}
      />

      <div className="ml-auto flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          disabled={!editor.canUndo}
          onClick={editor.undo}
        >
          <Undo2 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          disabled={!editor.canRedo}
          onClick={editor.redo}
        >
          <Redo2 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => {
            editor.activateEditorTool("search");
            editor.setRightPanelOpen(true);
          }}
        >
          <Search className="h-4 w-4" />
        </Button>
        <Button
          className="ml-2 h-8 gap-1.5 rounded-lg px-3 text-xs font-medium text-white"
          style={{ backgroundColor: ACCENT }}
          disabled={editor.exporting || !editor.fileId}
          onClick={() => void editor.exportPdf()}
        >
          <Download className="h-4 w-4" />
          {editor.exporting ? "Export..." : "Télécharger"}
        </Button>
      </div>
    </header>
  );
}

function ToolbarButton({
  active,
  label,
  icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      title={label}
      className={cn(
        "flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors",
        active
          ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200"
          : "text-zinc-600 hover:bg-zinc-100"
      )}
    >
      {icon}
      <span className="hidden xl:inline">{label}</span>
    </motion.button>
  );
}
