/**
 * Historique undo/redo pour l'éditeur PDF.
 * Conserve jusqu'à {@link MAX_HISTORY} snapshots (calques + métadonnées de pages).
 */
"use client";
import { useCallback, useRef, useState } from "react";
import type { EditorSnapshot } from "../types";

const MAX_HISTORY = 50;

export function useEditorHistory(initial: EditorSnapshot) {
  const [snapshot, setSnapshot] = useState(initial);
  const past = useRef<EditorSnapshot[]>([]);
  const future = useRef<EditorSnapshot[]>([]);

  const commit = useCallback((next: EditorSnapshot) => {
    past.current = [...past.current.slice(-MAX_HISTORY + 1), snapshot];
    future.current = [];
    setSnapshot(next);
  }, [snapshot]);

  const replace = useCallback((next: EditorSnapshot) => {
    setSnapshot(next);
  }, []);

  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current = [snapshot, ...future.current];
    setSnapshot(prev);
  }, [snapshot]);

  const redo = useCallback(() => {
    const next = future.current.shift();
    if (!next) return;
    past.current = [...past.current, snapshot];
    setSnapshot(next);
  }, [snapshot]);

  const canUndo = past.current.length > 0;
  const canRedo = future.current.length > 0;

  return { snapshot, commit, replace, undo, redo, canUndo, canRedo };
}
