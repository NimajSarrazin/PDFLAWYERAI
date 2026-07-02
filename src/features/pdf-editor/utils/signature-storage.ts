import type { SavedSignature } from "../types";

const STORAGE_KEY = "pdf-lawyer-signatures";
const MAX_SIGNATURES = 12;

export function loadSavedSignatures(): SavedSignature[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedSignature[];
    return Array.isArray(parsed) ? parsed.filter((s) => s.imageDataUrl) : [];
  } catch {
    return [];
  }
}

export function saveSignatures(signatures: SavedSignature[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(signatures.slice(0, MAX_SIGNATURES)));
}

export function addSavedSignature(signature: Omit<SavedSignature, "id" | "createdAt">): SavedSignature {
  const entry: SavedSignature = {
    ...signature,
    id: `sig-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
  };
  const next = [entry, ...loadSavedSignatures()].slice(0, MAX_SIGNATURES);
  saveSignatures(next);
  return entry;
}

export function removeSavedSignature(id: string) {
  saveSignatures(loadSavedSignatures().filter((s) => s.id !== id));
}
