/**
 * État central de l'éditeur PDF.
 *
 * Gère : sélection d'outil, zoom, navigation, historique undo/redo,
 * calques superposés, édition inline du texte natif, signatures,
 * persistance via `/api/editor/[fileId]/operations`, export via `/api/editor/[fileId]/export`.
 */
"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MAX_ZOOM, MIN_ZOOM, ZOOM_STEP } from "../constants";
import { useEditorHistory } from "./useEditorHistory";
import {
  createLayer,
  dedupeLayersById,
  findDuplicateLayerIds,
  layerToOperation,
  operationToLayer,
} from "../utils/layer-factory";
import { clampPage } from "../utils/page-sync";
import type { TextEditPayload } from "./useEditableTextLayer";
import {
  hidePdfTextSpan,
  commitActiveEditingSpan,
} from "./useEditableTextLayer";
import type {
  EditorTool,
  FileOption,
  LayerType,
  PageMeta,
  PdfLayer,
  SidebarView,
  TextEditSession,
} from "../types";

type StoredOperation = {
  id: string;
  opType: string;
  opPayload: Record<string, unknown>;
};

export function usePdfEditor(files: FileOption[]) {
  const [fileId, setFileId] = useState(files[0]?.id ?? "");
  const [numPages, setNumPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1);
  const [activeTool, setActiveTool] = useState<EditorTool>("select");
  const [sidebarView, setSidebarView] = useState<SidebarView>("thumbnails");
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [textEditSession, setTextEditSession] = useState<TextEditSession | null>(null);
  const [selectedTextBlock, setSelectedTextBlock] = useState<TextEditPayload | null>(null);
  const [showContentEditorHelp, setShowContentEditorHelp] = useState(false);
  const [pendingSignature, setPendingSignatureState] = useState<string | null>(null);
  const [pendingSignatureMeta, setPendingSignatureMeta] = useState<{
    source?: "draw" | "type" | "upload";
    name?: string;
  }>({});
  const scrollLockRef = useRef(false);
  const scrollLockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [scrollLocked, setScrollLocked] = useState(false);

  const releaseScrollLock = useCallback(() => {
    scrollLockRef.current = false;
    setScrollLocked(false);
    if (scrollLockTimerRef.current) {
      clearTimeout(scrollLockTimerRef.current);
      scrollLockTimerRef.current = null;
    }
  }, []);

  const goToPage = useCallback(
    (pageNumber: number) => {
      const clamped = clampPage(pageNumber, numPages);
      scrollLockRef.current = true;
      setScrollLocked(true);
      if (scrollLockTimerRef.current) clearTimeout(scrollLockTimerRef.current);
      scrollLockTimerRef.current = setTimeout(releaseScrollLock, 900);

      setCurrentPage(clamped);

      requestAnimationFrame(() => {
        document.getElementById(`pdf-page-${clamped}`)?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
        document.getElementById(`pdf-thumb-${clamped}`)?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      });
    },
    [numPages, releaseScrollLock]
  );

  const syncPageFromScroll = useCallback(
    (pageNumber: number) => {
      if (scrollLockRef.current) return;
      const clamped = clampPage(pageNumber, numPages);
      setCurrentPage((prev) => {
        if (prev === clamped) return prev;
        requestAnimationFrame(() => {
          document.getElementById(`pdf-thumb-${clamped}`)?.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
          });
        });
        return clamped;
      });
    },
    [numPages]
  );

  useEffect(() => {
    return () => releaseScrollLock();
  }, [releaseScrollLock]);

  useEffect(() => {
    if (fileId) {
      scrollLockRef.current = true;
      setScrollLocked(true);
      setCurrentPage(1);
      scrollLockTimerRef.current = setTimeout(releaseScrollLock, 900);
    }
  }, [fileId, releaseScrollLock]);

  useEffect(() => {
    if (activeTool !== "content-editor") {
      setTextEditSession(null);
      setSelectedTextBlock(null);
      setShowContentEditorHelp(false);
    }
    if (activeTool !== "signature") {
      setPendingSignatureState(null);
      setPendingSignatureMeta({});
    }
  }, [activeTool]);

  const { snapshot, commit, replace, undo, redo, canUndo, canRedo } = useEditorHistory({
    layers: [],
    pages: [],
  });

  const selectedFile = useMemo(
    () => files.find((f) => f.id === fileId) ?? null,
    [files, fileId]
  );

  const pdfUrl = fileId ? `/api/files/${fileId}/pdf` : "";
  const activePages = snapshot.pages.filter((p) => !p.deleted);
  const layers = snapshot.layers;
  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? null;

  const onDocumentLoad = useCallback(
    async (currentFileId: string, pageCount: number) => {
      setNumPages(pageCount);
      setCurrentPage(1);
      const pages: PageMeta[] = Array.from({ length: pageCount }, (_, i) => ({
        pageNumber: i + 1,
        rotation: 0,
        deleted: false,
      }));

      try {
        const res = await fetch(`/api/editor/${currentFileId}/operations`);
        if (!res.ok) {
          replace({ layers: [], pages });
          return;
        }
        const data = (await res.json()) as { operations: StoredOperation[] };
        const loaded = dedupeLayersById(
          data.operations
            .map(operationToLayer)
            .filter((l): l is PdfLayer => l !== null)
        );
        replace({ layers: loaded, pages });
      } catch {
        replace({ layers: [], pages });
      }
    },
    [replace]
  );

  const updateLayers = useCallback(
    (nextLayers: PdfLayer[]) => {
      const duplicateIds = findDuplicateLayerIds(nextLayers);
      const layers = duplicateIds.length > 0 ? dedupeLayersById(nextLayers) : nextLayers;
      commit({ layers, pages: snapshot.pages });
    },
    [commit, snapshot.pages]
  );

  const addLayerAt = useCallback(
    (type: LayerType, pageNumber: number, x: number, y: number, overrides?: Partial<PdfLayer>) => {
      const layer = createLayer(type, pageNumber, x, y, overrides);
      updateLayers([...layers, layer]);
      setSelectedLayerId(layer.id);
      setRightPanelOpen(true);
      return layer;
    },
    [layers, updateLayers]
  );

  const updateLayer = useCallback(
    (id: string, patch: Partial<PdfLayer>) => {
      updateLayers(
        layers.map((l) => (l.id === id ? { ...l, ...patch, props: { ...l.props, ...patch.props } } : l))
      );
    },
    [layers, updateLayers]
  );

  const deleteLayer = useCallback(
    async (id: string) => {
      updateLayers(layers.filter((l) => l.id !== id));
      if (selectedLayerId === id) setSelectedLayerId(null);
      if (!fileId) return;
      try {
        await fetch(`/api/editor/${fileId}/operations/${id}`, { method: "DELETE" });
      } catch {
        /* local-only ops */
      }
    },
    [fileId, layers, selectedLayerId, updateLayers]
  );

  const persistLayer = useCallback(
    async (layer: PdfLayer) => {
      if (!fileId) return;
      setSaving(true);
      try {
        const op = layerToOperation(layer);
        await fetch(`/api/editor/${fileId}/operations`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(op),
        });
        setStatus("Modification enregistrée.");
      } catch {
        setStatus("Échec de l'enregistrement.");
      } finally {
        setSaving(false);
      }
    },
    [fileId]
  );

  const handleCanvasClick = useCallback(
    (pageNumber: number, x: number, y: number) => {
      if (activeTool === "signature") {
        if (!pendingSignature) {
          setStatus("Créez ou sélectionnez une signature dans le panneau de droite.");
          setRightPanelOpen(true);
          setSidebarView("signatures");
          return;
        }
        const layer = addLayerAt("signature", pageNumber, x, y, {
          width: 200,
          height: 72,
          props: {
            imageSrc: pendingSignature,
            opacity: 1,
            signatureName: pendingSignatureMeta.name,
            signatureSource: pendingSignatureMeta.source,
          },
        });
        setSelectedLayerId(layer.id);
        void persistLayer(layer);
        setStatus("Signature placée sur le document.");
        return;
      }

      const toolMap: Partial<Record<EditorTool, LayerType>> = {
        text: "text",
        note: "note",
        image: "image",
        line: "line",
        draw: "draw",
      };
      const layerType = toolMap[activeTool];
      if (!layerType) return;
      const layer = addLayerAt(layerType, pageNumber, x, y);
      if (layerType === "text" || layerType === "highlight") {
        void persistLayer(layer);
      }
    },
    [activeTool, addLayerAt, pendingSignature, pendingSignatureMeta, persistLayer]
  );

  const setPendingSignature = useCallback(
    (url: string | null, source?: "draw" | "type" | "upload", name?: string) => {
      setPendingSignatureState(url);
      setPendingSignatureMeta({ source, name });
    },
    []
  );

  const handleTextEdit = useCallback(
    (payload: TextEditPayload & { newText: string }) => {
      const layerProps = {
        text: payload.newText,
        originalText: payload.originalText,
        fontSize: payload.fontSize,
        color: payload.color,
        fontFamily: payload.fontFamily,
        fontWeight: payload.fontWeight,
        fontStyle: payload.fontStyle,
        textAlign: payload.textAlign,
        textDecoration: payload.textDecoration,
        editOriginal: true,
        spanKey: payload.spanKey,
      };

      const existing = layers.find(
        (l) => l.props.spanKey === payload.spanKey && l.props.editOriginal
      );

      if (existing) {
        const updated: PdfLayer = {
          ...existing,
          x: payload.x,
          y: payload.y,
          width: payload.width,
          height: payload.height,
          props: { ...existing.props, ...layerProps },
        };
        updateLayers(
          layers.map((l) => (l.id === existing.id ? updated : l))
        );
        setSelectedLayerId(updated.id);
        hidePdfTextSpan(payload.spanKey);
        void persistLayer(updated);
      } else {
        const layer = createLayer("text", payload.pageNumber, payload.x, payload.y, {
          width: payload.width,
          height: payload.height,
          props: layerProps,
        });
        updateLayers([...layers, layer]);
        setSelectedLayerId(layer.id);
        hidePdfTextSpan(payload.spanKey);
        void persistLayer(layer);
      }

      setRightPanelOpen(true);
      setStatus("Texte modifié.");
    },
    [layers, persistLayer, updateLayers]
  );

  const selectTextBlock = useCallback((payload: TextEditPayload) => {
    setSelectedTextBlock(payload);
  }, []);

  const clearTextSelection = useCallback(() => {
    setSelectedTextBlock(null);
    document.querySelectorAll(".pdf-text-selected").forEach((el) => {
      el.classList.remove("pdf-text-selected");
    });
  }, []);

  const dismissContentEditorHelp = useCallback(() => {
    setShowContentEditorHelp(false);
  }, []);

  const activateEditorTool = useCallback((tool: EditorTool) => {
    setActiveTool((prev) => {
      if (tool === "content-editor" && prev !== "content-editor") {
        setShowContentEditorHelp(true);
      }
      if (tool === "signature" && prev !== "signature") {
        setRightPanelOpen(true);
        setSidebarView("signatures");
      }
      return tool;
    });
  }, []);

  const startTextEditSession = useCallback((payload: TextEditPayload) => {
    setSelectedTextBlock(payload);
    setTextEditSession({
      ...payload,
      draftText: payload.originalText,
    });
  }, []);

  const handleInlineTextCommit = useCallback(
    (payload: TextEditPayload & { newText: string }) => {
      handleTextEdit(payload);
      setTextEditSession(null);
    },
    [handleTextEdit]
  );

  const setTextEditDraft = useCallback((draftText: string) => {
    setTextEditSession((prev) => (prev ? { ...prev, draftText } : null));
  }, []);

  const commitTextEditSession = useCallback(async () => {
    if (!textEditSession) return;

    handleTextEdit({
      pageNumber: textEditSession.pageNumber,
      originalText: textEditSession.originalText,
      newText: textEditSession.draftText,
      x: textEditSession.x,
      y: textEditSession.y,
      width: textEditSession.width,
      height: textEditSession.height,
      fontSize: textEditSession.fontSize,
      color: textEditSession.color,
      fontFamily: textEditSession.fontFamily,
      fontWeight: textEditSession.fontWeight,
      fontStyle: textEditSession.fontStyle,
      textAlign: textEditSession.textAlign,
      textDecoration: textEditSession.textDecoration,
      spanKey: textEditSession.spanKey,
    });
    setTextEditSession(null);
  }, [handleTextEdit, textEditSession]);

  const cancelTextEditSession = useCallback(() => {
    setTextEditSession(null);
  }, []);

  const saveAndCloseContentEditor = useCallback(() => {
    commitActiveEditingSpan(handleTextEdit);
    setTextEditSession(null);
    setActiveTool("select");
    setStatus("Modifications enregistrées.");
  }, [handleTextEdit]);

  const rotatePage = useCallback(
    (pageNumber: number, delta: number) => {
      commit({
        layers: snapshot.layers,
        pages: snapshot.pages.map((p) =>
          p.pageNumber === pageNumber
            ? { ...p, rotation: (p.rotation + delta + 360) % 360 }
            : p
        ),
      });
    },
    [commit, snapshot.layers, snapshot.pages]
  );

  const duplicatePage = useCallback(
    (pageNumber: number) => {
      const pageLayers = layers.filter((l) => l.pageNumber === pageNumber);
      const newPageNumber = numPages + 1;
      const duplicated = pageLayers.map((l) =>
        createLayer(l.type, newPageNumber, l.x, l.y, {
          width: l.width,
          height: l.height,
          rotation: l.rotation,
          props: { ...l.props },
        })
      );
      setNumPages((n) => n + 1);
      commit({
        layers: dedupeLayersById([...layers, ...duplicated]),
        pages: [
          ...snapshot.pages,
          { pageNumber: newPageNumber, rotation: 0, deleted: false },
        ],
      });
    },
    [commit, layers, numPages, snapshot.pages]
  );

  const deletePage = useCallback(
    (pageNumber: number) => {
      if (activePages.length <= 1) return;
      commit({
        layers: layers.filter((l) => l.pageNumber !== pageNumber),
        pages: snapshot.pages.map((p) =>
          p.pageNumber === pageNumber ? { ...p, deleted: true } : p
        ),
      });
    },
    [activePages.length, commit, layers, snapshot.pages]
  );

  const exportPdf = useCallback(async () => {
    if (!fileId) return;
    setExporting(true);
    setStatus(null);
    try {
      const res = await fetch(`/api/editor/${fileId}/export`);
      if (!res.ok) throw new Error("export failed");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${selectedFile?.name.replace(/\.pdf$/i, "") ?? "document"}-edited.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      setStatus("Export terminé.");
    } catch {
      setStatus("Échec de l'export.");
    } finally {
      setExporting(false);
    }
  }, [fileId, selectedFile?.name]);

  const zoomIn = () => setScale((s) => Math.min(MAX_ZOOM, +(s + ZOOM_STEP).toFixed(2)));
  const zoomOut = () => setScale((s) => Math.max(MIN_ZOOM, +(s - ZOOM_STEP).toFixed(2)));

  const layersForPage = (pageNumber: number) =>
    layers.filter((l) => l.pageNumber === pageNumber && l.visible);

  const annotationLayers = layers.filter((l) =>
    ["note", "highlight", "draw", "line"].includes(l.type)
  );

  return {
    files,
    fileId,
    setFileId,
    selectedFile,
    pdfUrl,
    numPages,
    setNumPages,
    currentPage,
    setCurrentPage,
    goToPage,
    syncPageFromScroll,
    scrollLocked,
    scale,
    zoomIn,
    zoomOut,
    activeTool,
    setActiveTool,
    activateEditorTool,
    selectedTextBlock,
    selectTextBlock,
    clearTextSelection,
    showContentEditorHelp,
    dismissContentEditorHelp,
    sidebarView,
    setSidebarView,
    selectedLayerId,
    setSelectedLayerId,
    selectedLayer,
    searchQuery,
    setSearchQuery,
    status,
    setStatus,
    saving,
    exporting,
    rightPanelOpen,
    setRightPanelOpen,
    textEditSession,
    startTextEditSession,
    setTextEditDraft,
    commitTextEditSession,
    cancelTextEditSession,
    saveAndCloseContentEditor,
    handleInlineTextCommit,
    layers,
    activePages,
    snapshot,
    undo,
    redo,
    canUndo,
    canRedo,
    updateLayer,
    deleteLayer,
    persistLayer,
    handleCanvasClick,
    handleTextEdit,
    rotatePage,
    duplicatePage,
    deletePage,
    onDocumentLoad,
    exportPdf,
    layersForPage,
    annotationLayers,
    pendingSignature,
    setPendingSignature,
  };
}

export type PdfEditorState = ReturnType<typeof usePdfEditor>;
