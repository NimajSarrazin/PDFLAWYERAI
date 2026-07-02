"use client";

import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Layers } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Document, Page } from "@/lib/pdfjs-client";
import { cn } from "@/lib/utils";
import { ACCENT, LAYER_TYPE_LABELS, SIDEBAR_VIEWS } from "../constants";
import type { PdfEditorState } from "../hooks/usePdfEditor";
import type { SavedSignature, SidebarView } from "../types";
import { loadSavedSignatures } from "../utils/signature-storage";

type Props = {
  editor: PdfEditorState;
};

export function LeftSidebar({ editor }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const currentView = SIDEBAR_VIEWS.find((v) => v.id === editor.sidebarView);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-zinc-200 bg-white">
      <div className="border-b border-zinc-200 p-2">
        <select
          value={editor.fileId}
          onChange={(e) => editor.setFileId(e.target.value)}
          aria-label="Choisir un document"
          className="mb-2 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-xs text-zinc-700"
        >
          {editor.files.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="flex w-full items-center justify-between rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <span className="flex items-center gap-2">
              <Layers className="h-3.5 w-3.5" style={{ color: ACCENT }} />
              {currentView?.label ?? "Vignettes"}
            </span>
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", menuOpen && "rotate-180")} />
          </button>
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg"
              >
                {SIDEBAR_VIEWS.map((view) => (
                  <button
                    key={view.id}
                    type="button"
                    onClick={() => {
                      editor.setSidebarView(view.id);
                      setMenuOpen(false);
                    }}
                    className={cn(
                      "flex w-full px-3 py-2 text-left text-xs hover:bg-zinc-50",
                      editor.sidebarView === view.id && "bg-blue-50 font-medium text-blue-700"
                    )}
                  >
                    {view.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        <SidebarContent editor={editor} view={editor.sidebarView} />
      </div>
    </aside>
  );
}

function SidebarContent({ editor, view }: { editor: PdfEditorState; view: SidebarView }) {
  if (!editor.fileId) {
    return <p className="px-2 py-4 text-xs text-zinc-500">Aucun document sélectionné.</p>;
  }

  if (view === "thumbnails") {
    const pagesToShow =
      editor.activePages.length > 0
        ? editor.activePages
        : Array.from({ length: editor.numPages }, (_, i) => ({
            pageNumber: i + 1,
            rotation: 0,
            deleted: false,
          }));

    return (
      <Document file={editor.pdfUrl} loading={<SidebarSkeleton />}>
        {pagesToShow.map((page) => (
          <button
            key={page.pageNumber}
            type="button"
            onClick={() => editor.goToPage(page.pageNumber)}
            id={`pdf-thumb-${page.pageNumber}`}
            className={cn(
              "mb-3 w-full overflow-hidden rounded-lg border-2 bg-white p-1 shadow-sm transition-all",
              editor.currentPage === page.pageNumber
                ? "border-blue-600 shadow-md"
                : "border-transparent hover:border-zinc-300"
            )}
          >
            <Page
              pageNumber={page.pageNumber}
              width={180}
              rotate={page.rotation}
              renderTextLayer={false}
              renderAnnotationLayer={false}
            />
            <p className="py-1 text-center text-[10px] text-zinc-500">{page.pageNumber}</p>
          </button>
        ))}
      </Document>
    );
  }

  if (view === "layers") {
    return (
      <div className="space-y-1">
        {editor.layers.length === 0 ? (
          <p className="px-2 py-4 text-xs text-zinc-500">Aucun calque.</p>
        ) : (
          editor.layers.map((layer) => (
            <button
              key={layer.id}
              type="button"
              onClick={() => {
                editor.setSelectedLayerId(layer.id);
                editor.goToPage(layer.pageNumber);
                editor.setRightPanelOpen(true);
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-xs hover:bg-zinc-50",
                editor.selectedLayerId === layer.id && "bg-blue-50 text-blue-700"
              )}
            >
              <span>{LAYER_TYPE_LABELS[layer.type] ?? layer.type}</span>
              <span className="text-zinc-400">p.{layer.pageNumber}</span>
            </button>
          ))
        )}
      </div>
    );
  }

  if (view === "annotations") {
    return (
      <div className="space-y-1">
        {editor.annotationLayers.length === 0 ? (
          <p className="px-2 py-4 text-xs text-zinc-500">Aucune annotation.</p>
        ) : (
          editor.annotationLayers.map((layer) => (
            <button
              key={layer.id}
              type="button"
              onClick={() => {
                editor.setSelectedLayerId(layer.id);
                editor.goToPage(layer.pageNumber);
              }}
              className="w-full rounded-lg px-2 py-2 text-left text-xs hover:bg-zinc-50"
            >
              {LAYER_TYPE_LABELS[layer.type]} — page {layer.pageNumber}
            </button>
          ))
        )}
      </div>
    );
  }

  if (view === "signatures") {
    return <SignaturesSidebar editor={editor} />;
  }

  const emptyLabels: Record<SidebarView, string> = {
    thumbnails: "",
    outline: "Plan du document non disponible.",
    annotations: "",
    bookmarks: "Aucun signet.",
    signatures: "",
    layers: "",
  };

  return <p className="px-2 py-4 text-xs text-zinc-500">{emptyLabels[view]}</p>;
}

function SignaturesSidebar({ editor }: { editor: PdfEditorState }) {
  const [saved, setSaved] = useState<SavedSignature[]>([]);

  useEffect(() => {
    setSaved(loadSavedSignatures());
  }, [editor.activeTool]);

  const documentSignatures = editor.layers.filter((l) => l.type === "signature");

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-blue-100 bg-blue-50 p-2.5">
        <p className="text-[11px] leading-relaxed text-blue-900">
          {editor.pendingSignature
            ? "Cliquez sur le PDF pour placer la signature sélectionnée."
            : "Choisissez une signature ou créez-en une dans le panneau de droite."}
        </p>
      </div>

      {saved.length > 0 && (
        <div className="space-y-2">
          <p className="px-1 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
            Bibliothèque
          </p>
          {saved.map((sig) => (
            <button
              key={sig.id}
              type="button"
              onClick={() => {
                editor.setPendingSignature(sig.imageDataUrl, sig.source, sig.name);
                editor.activateEditorTool("signature");
              }}
              className={cn(
                "flex w-full items-center gap-2 rounded-lg border bg-white p-2 text-left transition-all hover:shadow-sm",
                editor.pendingSignature === sig.imageDataUrl
                  ? "border-blue-400 ring-1 ring-blue-100"
                  : "border-zinc-200"
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sig.imageDataUrl} alt="" className="h-8 w-16 object-contain" />
              <span className="truncate text-xs text-zinc-700">{sig.name}</span>
            </button>
          ))}
        </div>
      )}

      {documentSignatures.length > 0 && (
        <div className="space-y-2">
          <p className="px-1 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
            Sur ce document
          </p>
          {documentSignatures.map((layer) => (
            <button
              key={layer.id}
              type="button"
              onClick={() => {
                editor.setSelectedLayerId(layer.id);
                editor.goToPage(layer.pageNumber);
                editor.setRightPanelOpen(true);
              }}
              className="flex w-full items-center gap-2 rounded-lg border border-zinc-200 bg-white p-2 text-left text-xs hover:bg-zinc-50"
            >
              {layer.props.imageSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={layer.props.imageSrc} alt="" className="h-8 w-16 object-contain" />
              ) : (
                <span className="flex h-8 w-16 items-center justify-center rounded bg-zinc-100 text-[10px] text-zinc-400">
                  Sig.
                </span>
              )}
              <span className="text-zinc-600">Page {layer.pageNumber}</span>
            </button>
          ))}
        </div>
      )}

      {saved.length === 0 && documentSignatures.length === 0 && (
        <p className="px-2 py-4 text-center text-xs text-zinc-500">
          Aucune signature — utilisez l&apos;outil Signature pour en créer une.
        </p>
      )}
    </div>
  );
}

function SidebarSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-28 animate-pulse rounded-lg bg-zinc-100" />
      ))}
    </div>
  );
}
