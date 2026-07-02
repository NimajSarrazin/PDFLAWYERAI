/**
 * Édition inline du texte natif PDF (mode « Éditeur de contenu »).
 *
 * Attache des gestionnaires aux spans du text layer react-pdf,
 * active `contentEditable`, et suit chaque span via un `spanKey` stable (`data-pdf-edit-key`).
 */
"use client";
import { useEffect, useRef, type MutableRefObject, type RefObject } from "react";
import { getPageTextLayer, readVisibleTextColor } from "../utils/pdf-text-layer";

export type TextEditPayload = {
  pageNumber: number;
  originalText: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  color: string;
  fontFamily: string;
  fontWeight: string;
  fontStyle: string;
  textAlign: string;
  textDecoration: string;
  spanKey: string;
};

type Options = {
  pageRef: RefObject<HTMLDivElement | null>;
  pageNumber: number;
  active: boolean;
  scale: number;
  renderKey: number;
  selectedSpanKey: string | null;
  editingSpanKey: string | null;
  onSelectText: (payload: TextEditPayload) => void;
  onStartEdit: (payload: TextEditPayload) => void;
  onCommitEdit: (payload: TextEditPayload & { newText: string }) => void;
  onCancelEdit: () => void;
};

export function getSpanByKey(spanKey: string): HTMLSpanElement | null {
  const el = document.querySelector(`[data-pdf-edit-key="${spanKey}"]`);
  return el instanceof HTMLSpanElement ? el : null;
}

export function hidePdfTextSpan(spanKey: string) {
  const span = getSpanByKey(spanKey);
  if (!span) return;
  span.style.visibility = "hidden";
  span.classList.remove("pdf-text-editing", "pdf-text-selected");
  span.contentEditable = "false";
}

export function getActiveEditingSpan(): HTMLSpanElement | null {
  const el = document.querySelector(".pdf-text-editing");
  return el instanceof HTMLSpanElement ? el : null;
}

export function getFormattingSpan(selectedSpanKey: string | null): HTMLSpanElement | null {
  return getActiveEditingSpan() ?? (selectedSpanKey ? getSpanByKey(selectedSpanKey) : null);
}

export function ensureSpanEditing(span: HTMLSpanElement) {
  if (span.classList.contains("pdf-text-editing")) return;
  span.dataset.originalText = span.textContent ?? "";
  span.contentEditable = "true";
  span.classList.add("pdf-text-editing");
  span.setAttribute("spellcheck", "true");
  applyEditableSpanStyles(span);
  span.focus();
}

function applyEditableSpanStyles(span: HTMLSpanElement) {
  const visibleColor = readVisibleTextColor(window.getComputedStyle(span));
  span.style.color = visibleColor;
  span.style.webkitTextFillColor = visibleColor;
  span.style.caretColor = "#2563EB";
  span.style.minWidth = `${Math.max(span.getBoundingClientRect().width, 24)}px`;
  span.style.whiteSpace = "pre-wrap";
  span.style.wordBreak = "break-word";
  span.style.zIndex = "30";
}

export function commitActiveEditingSpan(
  onCommit: (payload: TextEditPayload & { newText: string }) => void
) {
  const span = getActiveEditingSpan();
  if (!span) return false;

  const originalText = span.dataset.originalText ?? "";
  const newText = span.textContent ?? "";
  span.contentEditable = "false";
  span.classList.remove("pdf-text-editing");

  if (newText !== originalText) {
    const payload = buildPayloadFromSpan(span);
    if (payload) {
      onCommit({ ...payload, originalText, newText });
      span.style.visibility = "hidden";
      span.classList.remove("pdf-text-selected");
      return true;
    }
  }
  return false;
}

export function cancelActiveEditingSpan() {
  const span = getActiveEditingSpan();
  if (!span) return;
  span.textContent = span.dataset.originalText ?? span.textContent;
  span.contentEditable = "false";
  span.classList.remove("pdf-text-editing");
  span.blur();
}

function readSpanStyles(span: HTMLSpanElement, scale: number) {
  const computed = window.getComputedStyle(span);
  return {
    fontSize: parseFloat(computed.fontSize) / scale || 12,
    color: readVisibleTextColor(computed),
    fontFamily: computed.fontFamily || "sans-serif",
    fontWeight: computed.fontWeight || "400",
    fontStyle: computed.fontStyle || "normal",
    textAlign: computed.textAlign || "left",
    textDecoration: computed.textDecorationLine || computed.textDecoration || "none",
  };
}

export function buildPayloadFromSpan(span: HTMLSpanElement): TextEditPayload | null {
  const pageEl = span.closest("[data-pdf-page]") as HTMLElement | null;
  if (!pageEl) return null;

  const pageNumber = Number(pageEl.dataset.pdfPage ?? 1);
  const scale = Number(pageEl.dataset.pdfScale ?? 1);
  const pageRect = pageEl.getBoundingClientRect();
  const rect = span.getBoundingClientRect();
  const styles = readSpanStyles(span, scale);

  return {
    pageNumber,
    originalText: span.dataset.originalText ?? span.textContent ?? "",
    x: (rect.left - pageRect.left) / scale,
    y: (rect.top - pageRect.top) / scale,
    width: Math.max(rect.width / scale, 40),
    height: Math.max(rect.height / scale, 12),
    spanKey: span.dataset.pdfEditKey ?? "",
    ...styles,
  };
}

function buildPayload(
  span: HTMLSpanElement,
  pageRef: HTMLDivElement,
  pageNumber: number,
  scale: number
): TextEditPayload {
  const pageRect = pageRef.getBoundingClientRect();
  const rect = span.getBoundingClientRect();
  const styles = readSpanStyles(span, scale);

  return {
    pageNumber,
    originalText: span.textContent ?? "",
    x: (rect.left - pageRect.left) / scale,
    y: (rect.top - pageRect.top) / scale,
    width: Math.max(rect.width / scale, 40),
    height: Math.max(rect.height / scale, 12),
    spanKey: span.dataset.pdfEditKey ?? "",
    ...styles,
  };
}

function getEditableSpans(textLayer: HTMLElement): HTMLSpanElement[] {
  return Array.from(textLayer.querySelectorAll("span")).filter((node) => {
    const span = node as HTMLSpanElement;
    if (span.closest(".endOfContent")) return false;
    return Boolean(span.textContent?.trim());
  }) as HTMLSpanElement[];
}

function bindEditableSpans(
  pageRef: HTMLDivElement,
  pageNumber: number,
  scale: number,
  selectedSpanKey: string | null,
  callbacksRef: MutableRefObject<{
    onSelectText: (payload: TextEditPayload) => void;
    onStartEdit: (payload: TextEditPayload) => void;
    onCommitEdit: (payload: TextEditPayload & { newText: string }) => void;
    onCancelEdit: () => void;
  }>
) {
  const textLayer = getPageTextLayer(pageRef);
  if (!textLayer) return { count: 0, cleanup: () => {} };

  const spans = getEditableSpans(textLayer);
  const cleanups: (() => void)[] = [];

  spans.forEach((span, index) => {
    const text = span.textContent ?? "";
    const spanKey = `p${pageNumber}-s${index}`;
    span.dataset.pdfEditKey = spanKey;
    span.classList.add("pdf-text-editable");
    span.style.pointerEvents = "auto";
    span.style.userSelect = "text";
    span.classList.toggle("pdf-text-selected", selectedSpanKey === spanKey);

    let originalText = text;

    const commitOtherEditingSpans = () => {
      document.querySelectorAll<HTMLSpanElement>(".pdf-text-editing").forEach((other) => {
        if (other !== span) other.blur();
      });
    };

    const startInlineEdit = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();

      commitOtherEditingSpans();

      originalText = span.dataset.originalText || span.textContent || "";
      span.dataset.originalText = originalText;
      span.contentEditable = "true";
      span.classList.add("pdf-text-editing", "pdf-text-selected");
      span.setAttribute("spellcheck", "true");
      applyEditableSpanStyles(span);

      const payload = buildPayload(span, pageRef, pageNumber, scale);
      callbacksRef.current.onSelectText(payload);
      callbacksRef.current.onStartEdit(payload);

      requestAnimationFrame(() => {
        span.focus();
        const selection = window.getSelection();
        if (!selection) return;

        if (e instanceof MouseEvent && document.caretRangeFromPoint) {
          const range = document.caretRangeFromPoint(e.clientX, e.clientY);
          if (range) {
            selection.removeAllRanges();
            selection.addRange(range);
            return;
          }
        }

        const rangeAtEnd = document.createRange();
        rangeAtEnd.selectNodeContents(span);
        rangeAtEnd.collapse(false);
        selection.removeAllRanges();
        selection.addRange(rangeAtEnd);
      });
    };

    const onClick = (e: MouseEvent) => {
      e.stopPropagation();
      if (span.classList.contains("pdf-text-editing")) return;

      document.querySelectorAll(".pdf-text-selected").forEach((el) => {
        if (el !== span) el.classList.remove("pdf-text-selected");
      });
      span.classList.add("pdf-text-selected");
      callbacksRef.current.onSelectText(buildPayload(span, pageRef, pageNumber, scale));
    };

    const onMouseDown = (e: MouseEvent) => {
      e.stopPropagation();
    };

    const onBlur = () => {
      if (!span.classList.contains("pdf-text-editing")) return;

      span.contentEditable = "false";
      span.classList.remove("pdf-text-editing");

      const updated = span.textContent ?? "";
      if (updated !== originalText) {
        const payload = buildPayloadFromSpan(span);
        if (payload) {
          callbacksRef.current.onCommitEdit({
            ...payload,
            originalText,
            newText: updated,
          });
          span.style.visibility = "hidden";
          span.classList.remove("pdf-text-selected");
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!span.classList.contains("pdf-text-editing")) return;

      e.stopPropagation();

      if (e.key === "Escape") {
        e.preventDefault();
        span.textContent = originalText;
        span.contentEditable = "false";
        span.classList.remove("pdf-text-editing");
        callbacksRef.current.onCancelEdit();
      }
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        span.blur();
      }
    };

    const onInput = () => {
      if (!span.classList.contains("pdf-text-editing")) return;
      span.style.minWidth = `${Math.max(span.scrollWidth, 24)}px`;
    };

    span.addEventListener("mousedown", onMouseDown);
    span.addEventListener("click", onClick);
    span.addEventListener("dblclick", startInlineEdit);
    span.addEventListener("blur", onBlur);
    span.addEventListener("keydown", onKeyDown);
    span.addEventListener("input", onInput);

    cleanups.push(() => {
      span.removeEventListener("mousedown", onMouseDown);
      span.removeEventListener("click", onClick);
      span.removeEventListener("dblclick", startInlineEdit);
      span.removeEventListener("blur", onBlur);
      span.removeEventListener("keydown", onKeyDown);
      span.removeEventListener("input", onInput);
      if (!span.classList.contains("pdf-text-editing")) {
        span.contentEditable = "false";
        span.classList.remove("pdf-text-editable", "pdf-text-selected", "pdf-text-editing");
        span.style.pointerEvents = "";
        span.style.userSelect = "";
        span.style.color = "";
        span.style.webkitTextFillColor = "";
        delete span.dataset.pdfEditKey;
        delete span.dataset.originalText;
      }
    });
  });

  return {
    count: spans.length,
    cleanup: () => cleanups.forEach((fn) => fn()),
  };
}

export function useEditableTextLayer({
  pageRef,
  pageNumber,
  active,
  scale,
  renderKey,
  selectedSpanKey,
  editingSpanKey,
  onSelectText,
  onStartEdit,
  onCommitEdit,
  onCancelEdit,
}: Options) {
  const callbacksRef = useRef({
    onSelectText,
    onStartEdit,
    onCommitEdit,
    onCancelEdit,
  });
  callbacksRef.current = { onSelectText, onStartEdit, onCommitEdit, onCancelEdit };

  const selectedSpanKeyRef = useRef(selectedSpanKey);
  selectedSpanKeyRef.current = selectedSpanKey;

  useEffect(() => {
    if (!active || !pageRef.current) return;

    let disposed = false;
    let boundCleanup = () => {};
    let observer: MutationObserver | null = null;

    const attach = () => {
      if (disposed || !pageRef.current) return 0;
      boundCleanup();
      const result = bindEditableSpans(
        pageRef.current,
        pageNumber,
        scale,
        selectedSpanKeyRef.current,
        callbacksRef
      );
      boundCleanup = result.cleanup;
      return result.count;
    };

    if (attach() === 0) {
      observer = new MutationObserver(() => {
        if (disposed) return;
        if (attach() > 0) {
          observer?.disconnect();
          observer = null;
        }
      });
      observer.observe(pageRef.current, { childList: true, subtree: true });
    }

    return () => {
      disposed = true;
      observer?.disconnect();
      boundCleanup();
    };
  }, [active, pageNumber, pageRef, renderKey, scale]);

  useEffect(() => {
    if (!active || !pageRef.current) return;
    const textLayer = getPageTextLayer(pageRef.current);
    if (!textLayer) return;

    textLayer.querySelectorAll<HTMLSpanElement>("span[data-pdf-edit-key]").forEach((span) => {
      const key = span.dataset.pdfEditKey ?? "";
      const isEditing = span.classList.contains("pdf-text-editing");
      span.classList.toggle("pdf-text-selected", !isEditing && selectedSpanKey === key);
    });
  }, [active, selectedSpanKey, editingSpanKey, pageRef, renderKey]);
}
