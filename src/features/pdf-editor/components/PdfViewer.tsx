"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Document, Page } from "@/lib/pdfjs-client";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEditableTextLayer, commitActiveEditingSpan, hidePdfTextSpan } from "../hooks/useEditableTextLayer";
import { usePageScrollSync } from "../hooks/usePageScrollSync";
import type { PdfEditorState } from "../hooks/usePdfEditor";
import type { PdfLayer } from "../types";

type Props = {
  editor: PdfEditorState;
};

export function PdfViewer({ editor }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  const handleInlineTextCommitRef = useRef(editor.handleInlineTextCommit);
  const clearTextSelectionRef = useRef(editor.clearTextSelection);

  handleInlineTextCommitRef.current = editor.handleInlineTextCommit;
  clearTextSelectionRef.current = editor.clearTextSelection;

  const isContentEditor = editor.activeTool === "content-editor";
  const isSignaturePlacing = editor.activeTool === "signature" && Boolean(editor.pendingSignature);
  const [ghostPos, setGhostPos] = useState<{ x: number; y: number } | null>(null);
  const pageNumbers = editor.activePages.map((p) => p.pageNumber);

  usePageScrollSync({
    scrollRef,
    pageNumbers,
    currentPage: editor.currentPage,
    numPages: editor.numPages,
    scrollLocked: editor.scrollLocked,
    onPageVisible: editor.syncPageFromScroll,
  });

  useEffect(() => {
    if (!isContentEditor) return;

    const onDocMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.closest(".pdf-text-editable") ||
        target.closest("[data-floating-text-toolbar]") ||
        target.closest("[data-content-editor-chrome]")
      ) {
        return;
      }
      commitActiveEditingSpan(handleInlineTextCommitRef.current);
      clearTextSelectionRef.current();
    };

    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [isContentEditor]);

  useEffect(() => {
    if (!isSignaturePlacing) {
      setGhostPos(null);
      return;
    }
    const onMove = (e: MouseEvent) => setGhostPos({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [isSignaturePlacing]);

  const handlePageClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>, pageNumber: number) => {
      if (editor.activeTool === "content-editor") {
        const target = e.target as HTMLElement;
        if (!target.closest(".pdf-text-editable")) {
          commitActiveEditingSpan(editor.handleInlineTextCommit);
          editor.clearTextSelection();
        }
        return;
      }
      if (editor.activeTool === "select" || editor.activeTool === "hand") {
        return;
      }
      const rect = e.currentTarget.getBoundingClientRect();
      const x = (e.clientX - rect.left) / editor.scale;
      const y = (e.clientY - rect.top) / editor.scale;
      editor.handleCanvasClick(pageNumber, x, y);
    },
    [editor]
  );

  const onLayerMouseDown = (e: React.MouseEvent, layer: PdfLayer) => {
    if (editor.activeTool !== "select" || layer.locked) return;
    e.stopPropagation();
    editor.setSelectedLayerId(layer.id);
    setDraggingId(layer.id);
    const rect = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
    dragOffset.current = {
      x: e.clientX / editor.scale - layer.x - rect.left / editor.scale,
      y: e.clientY / editor.scale - layer.y - rect.top / editor.scale,
    };
  };

  const onMouseMove = (e: React.MouseEvent, pageNumber: number) => {
    if (!draggingId) return;
    const pageEl = e.currentTarget as HTMLElement;
    const rect = pageEl.getBoundingClientRect();
    const x = Math.max(0, (e.clientX - rect.left) / editor.scale - dragOffset.current.x);
    const y = Math.max(0, (e.clientY - rect.top) / editor.scale - dragOffset.current.y);
    editor.updateLayer(draggingId, { x, y, pageNumber });
  };

  const onMouseUp = () => {
    if (draggingId) {
      const layer = editor.layers.find((l) => l.id === draggingId);
      if (layer && (layer.type === "text" || layer.type === "highlight" || layer.type === "signature")) {
        void editor.persistLayer(layer);
      }
    }
    setDraggingId(null);
  };

  if (!editor.fileId) {
    return (
      <div className="flex flex-1 items-center justify-center bg-zinc-100">
        <p className="text-sm text-zinc-500">Sélectionnez un PDF pour commencer.</p>
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      className={cn(
        "flex-1 overflow-y-auto bg-zinc-100",
        editor.activeTool === "hand" && "cursor-grab active:cursor-grabbing",
        isContentEditor && "pdf-content-editor-mode",
        isSignaturePlacing && "cursor-crosshair"
      )}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
    >
      <style>{`
        @keyframes pdf-edit-dash {
          0%, 100% { outline-offset: 2px; }
          50% { outline-offset: 4px; }
        }
        .pdf-content-editor-mode .textLayer,
        .pdf-content-editor-mode .react-pdf__Page__textContent {
          pointer-events: auto !important;
          z-index: 20 !important;
          overflow: visible !important;
          opacity: 1 !important;
        }
        .pdf-content-editor-mode .textLayer [role="presentation"],
        .pdf-content-editor-mode .react-pdf__Page__textContent [role="presentation"] {
          pointer-events: auto !important;
        }
        .pdf-content-editor-mode .textLayer span.pdf-text-editable,
        .pdf-content-editor-mode .react-pdf__Page__textContent span.pdf-text-editable {
          pointer-events: auto !important;
          cursor: text !important;
          touch-action: manipulation;
          color: #111827 !important;
          -webkit-text-fill-color: #111827 !important;
          outline: 1.5px dashed #2563EB;
          outline-offset: 2px;
          border-radius: 3px;
          background: rgba(37, 99, 235, 0.04);
          transition: background 0.15s ease, outline-color 0.15s ease;
          animation: pdf-edit-dash 2.5s ease-in-out infinite;
        }
        .pdf-content-editor-mode .textLayer span.pdf-text-editable:hover,
        .pdf-content-editor-mode .react-pdf__Page__textContent span.pdf-text-editable:hover {
          background: rgba(37, 99, 235, 0.12);
          outline-color: #1d4ed8;
        }
        .pdf-content-editor-mode .textLayer span.pdf-text-editing,
        .pdf-content-editor-mode .textLayer span.pdf-text-selected,
        .pdf-content-editor-mode .react-pdf__Page__textContent span.pdf-text-editing,
        .pdf-content-editor-mode .react-pdf__Page__textContent span.pdf-text-selected {
          outline: 2px solid #2563EB !important;
          outline-offset: 2px;
          animation: none;
          color: #111827 !important;
          -webkit-text-fill-color: #111827 !important;
          background: rgba(255, 255, 255, 0.98) !important;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.2);
          cursor: text !important;
          caret-color: #2563EB;
          min-height: 1em;
          white-space: pre-wrap !important;
          word-break: break-word;
          overflow: visible !important;
        }
        .pdf-content-editor-mode .react-pdf__Page__annotationLayer {
          pointer-events: none !important;
        }
      `}</style>

      <Document
        file={editor.pdfUrl}
        onLoadSuccess={({ numPages: count }) => {
          void editor.onDocumentLoad(editor.fileId, count);
        }}
        loading={
          <div className="flex h-full items-center justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
          </div>
        }
        className="mx-auto flex max-w-4xl flex-col items-center gap-8 py-10"
      >
        {editor.activePages.map((page) => (
          <PdfPage
            key={page.pageNumber}
            pageNumber={page.pageNumber}
            rotation={page.rotation}
            editor={editor}
            isContentEditor={isContentEditor}
            onPageClick={handlePageClick}
            onMouseMove={onMouseMove}
            onLayerMouseDown={onLayerMouseDown}
          />
        ))}
      </Document>

      {isSignaturePlacing && ghostPos && editor.pendingSignature && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2"
          style={{ left: ghostPos.x, top: ghostPos.y }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={editor.pendingSignature}
            alt=""
            className="h-12 w-auto max-w-[160px] object-contain opacity-75 drop-shadow-md"
          />
        </div>
      )}
    </div>
  );
}

function PdfPage({
  pageNumber,
  rotation,
  editor,
  isContentEditor,
  onPageClick,
  onMouseMove,
  onLayerMouseDown,
}: {
  pageNumber: number;
  rotation: number;
  editor: PdfEditorState;
  isContentEditor: boolean;
  onPageClick: (e: React.MouseEvent<HTMLDivElement>, pageNumber: number) => void;
  onMouseMove: (e: React.MouseEvent, pageNumber: number) => void;
  onLayerMouseDown: (e: React.MouseEvent, layer: PdfLayer) => void;
}) {
  const pageRef = useRef<HTMLDivElement>(null);
  const [renderKey, setRenderKey] = useState(0);
  const bumpRenderKey = useCallback(() => setRenderKey((k) => k + 1), []);

  const hasEditedText = editor.layers.some(
    (l) => l.pageNumber === pageNumber && l.props.editOriginal
  );

  useEffect(() => {
    if (!isContentEditor) return;
    const id = window.setTimeout(bumpRenderKey, 400);
    return () => window.clearTimeout(id);
  }, [isContentEditor, bumpRenderKey]);

  useEditableTextLayer({
    pageRef,
    pageNumber,
    active: isContentEditor,
    scale: editor.scale,
    renderKey,
    selectedSpanKey: editor.selectedTextBlock?.spanKey ?? null,
    editingSpanKey: editor.textEditSession?.spanKey ?? null,
    onSelectText: editor.selectTextBlock,
    onStartEdit: editor.startTextEditSession,
    onCommitEdit: editor.handleInlineTextCommit,
    onCancelEdit: editor.cancelTextEditSession,
  });

  useEffect(() => {
    if (!isContentEditor) return;
    editor
      .layersForPage(pageNumber)
      .filter((l) => l.props.editOriginal && l.props.spanKey)
      .forEach((l) => hidePdfTextSpan(l.props.spanKey!));
  }, [isContentEditor, pageNumber, editor.layers, renderKey]);

  return (
    <motion.div
      id={`pdf-page-${pageNumber}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="relative"
      onClick={(e) => onPageClick(e, pageNumber)}
      onMouseMove={(e) => onMouseMove(e, pageNumber)}
    >
      <div
        ref={pageRef}
        data-pdf-page={pageNumber}
        data-pdf-scale={editor.scale}
        className="relative overflow-hidden rounded-sm bg-white shadow-[0_4px_24px_rgba(0,0,0,0.12)] ring-1 ring-zinc-200/80"
        style={{ transform: `rotate(${rotation}deg)` }}
      >
        <Page
          pageNumber={pageNumber}
          scale={editor.scale}
          rotate={rotation}
          renderTextLayer={isContentEditor || hasEditedText}
          renderAnnotationLayer={!isContentEditor}
          onRenderSuccess={bumpRenderKey}
          onRenderTextLayerSuccess={isContentEditor || hasEditedText ? bumpRenderKey : undefined}
        />
        {!isContentEditor && (
          <LayerOverlay
            layers={editor.layersForPage(pageNumber)}
            selectedLayerId={editor.selectedLayerId}
            scale={editor.scale}
            interactive
            onLayerMouseDown={onLayerMouseDown}
          />
        )}
        {isContentEditor && hasEditedText && (
          <LayerOverlay
            layers={editor.layersForPage(pageNumber).filter((l) => l.props.editOriginal)}
            selectedLayerId={null}
            scale={editor.scale}
            interactive={false}
            onLayerMouseDown={onLayerMouseDown}
          />
        )}
      </div>
    </motion.div>
  );
}

function LayerOverlay({
  layers,
  selectedLayerId,
  scale,
  interactive,
  onLayerMouseDown,
}: {
  layers: PdfLayer[];
  selectedLayerId: string | null;
  scale: number;
  interactive: boolean;
  onLayerMouseDown: (e: React.MouseEvent, layer: PdfLayer) => void;
}) {
  return (
    <div
      className={cn(
        "absolute inset-0 z-10",
        interactive ? "pointer-events-none" : "pointer-events-none"
      )}
    >
      {layers.map((layer) => (
        <div
          key={layer.id}
          className={cn(
            "absolute border-2 transition-shadow",
            interactive ? "pointer-events-auto" : "pointer-events-none",
            selectedLayerId === layer.id
              ? "border-blue-500 shadow-[0_0_0_2px_rgba(37,99,235,0.2)]"
              : interactive
                ? "border-transparent hover:border-blue-300/60"
                : "border-transparent"
          )}
          style={{
            left: layer.x * scale,
            top: layer.y * scale,
            width: layer.width * scale,
            height: layer.height * scale,
            transform: `rotate(${layer.rotation}deg)`,
            zIndex: layer.zIndex,
          }}
          onMouseDown={(e) => onLayerMouseDown(e, layer)}
        >
          <LayerContent layer={layer} scale={scale} />
        </div>
      ))}
    </div>
  );
}

function LayerContent({ layer, scale }: { layer: PdfLayer; scale: number }) {
  const fs = (layer.props.fontSize ?? 14) * scale;

  if (layer.type === "signature") {
    if (layer.props.imageSrc) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={layer.props.imageSrc}
          alt={layer.props.signatureName ?? "Signature"}
          className="h-full w-full object-contain"
          style={{ opacity: layer.props.opacity ?? 1 }}
          draggable={false}
        />
      );
    }
    return (
      <div className="flex h-full w-full items-center justify-center rounded border border-dashed border-blue-300 bg-blue-50/50 text-[10px] text-blue-600">
        Signature
      </div>
    );
  }

  if (layer.type === "text") {
    return (
      <p
        className={cn(
          "h-full w-full whitespace-pre-wrap break-words px-0.5 leading-tight",
          layer.props.editOriginal ? "bg-white" : "truncate"
        )}
        style={{
          fontSize: fs,
          color: layer.props.color ?? "#111827",
          fontFamily: layer.props.fontFamily,
          fontWeight: layer.props.fontWeight,
          fontStyle: layer.props.fontStyle,
          textAlign: (layer.props.textAlign as React.CSSProperties["textAlign"]) ?? "left",
          textDecoration: layer.props.textDecoration,
        }}
      >
        {layer.props.text}
      </p>
    );
  }
  if (layer.type === "highlight") {
    return (
      <div
        className="h-full w-full rounded-sm"
        style={{
          backgroundColor: layer.props.backgroundColor ?? "#FDE047",
          opacity: layer.props.opacity ?? 0.5,
        }}
      />
    );
  }
  if (layer.type === "note") {
    return (
      <div
        className="h-full w-full rounded-md border border-yellow-200 p-1 text-[10px] leading-tight"
        style={{ backgroundColor: layer.props.backgroundColor ?? "#FEF9C3" }}
      >
        {layer.props.note}
      </div>
    );
  }
  if (layer.type === "image") {
    return layer.props.imageSrc ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={layer.props.imageSrc} alt="" className="h-full w-full object-cover" />
    ) : (
      <div className="flex h-full w-full items-center justify-center bg-zinc-100 text-[10px] text-zinc-400">
        Image
      </div>
    );
  }
  if (layer.type === "line") {
    return (
      <div
        className="w-full"
        style={{
          height: (layer.props.strokeWidth ?? 2) * scale,
          backgroundColor: layer.props.color ?? "#111827",
        }}
      />
    );
  }
  if (layer.type === "draw") {
    return (
      <svg className="h-full w-full overflow-visible">
        <polyline
          fill="none"
          stroke={layer.props.color ?? "#2563EB"}
          strokeWidth={(layer.props.strokeWidth ?? 2) * scale}
          points={(layer.props.points ?? []).map((p) => `${p.x * scale},${p.y * scale}`).join(" ")}
        />
      </svg>
    );
  }
  return null;
}
