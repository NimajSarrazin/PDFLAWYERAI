"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  ImagePlus,
  MousePointerClick,
  PenLine,
  Save,
  Trash2,
  Type,
  Upload,
} from "lucide-react";
import { Button } from "@/Components/ui/button";
import { Input } from "@/Components/ui/input";
import { cn } from "@/lib/utils";
import { ACCENT } from "../constants";
import type { PdfEditorState } from "../hooks/usePdfEditor";
import type { SavedSignature, SignatureTab } from "../types";
import {
  SIGNATURE_FONTS,
  fileToSignatureDataUrl,
  renderTypedSignature,
  type SignatureFontId,
} from "../utils/signature-render";
import {
  addSavedSignature,
  loadSavedSignatures,
  removeSavedSignature,
} from "../utils/signature-storage";
import { SignaturePad } from "./SignaturePad";

type Props = {
  editor: PdfEditorState;
};

const TABS: { id: SignatureTab; label: string; icon: React.ReactNode }[] = [
  { id: "draw", label: "Dessiner", icon: <PenLine className="h-3.5 w-3.5" /> },
  { id: "type", label: "Taper", icon: <Type className="h-3.5 w-3.5" /> },
  { id: "upload", label: "Importer", icon: <Upload className="h-3.5 w-3.5" /> },
];

export function SignaturePanel({ editor }: Props) {
  const [tab, setTab] = useState<SignatureTab>("draw");
  const [draftUrl, setDraftUrl] = useState<string | null>(editor.pendingSignature);
  const [typedName, setTypedName] = useState("");
  const [fontId, setFontId] = useState<SignatureFontId>("dancing");
  const [inkColor, setInkColor] = useState("#1e3a8a");
  const [saveName, setSaveName] = useState("Ma signature");
  const [saved, setSaved] = useState<SavedSignature[]>([]);
  const [uploading, setUploading] = useState(false);

  const refreshSaved = useCallback(() => setSaved(loadSavedSignatures()), []);

  useEffect(() => {
    refreshSaved();
    const id = "pdf-signature-fonts";
    if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href =
        "https://fonts.googleapis.com/css2?family=Caveat:wght@400;600&family=Dancing+Script:wght@400;600&family=Great+Vibes&family=Sacramento&display=swap";
      document.head.appendChild(link);
    }
  }, [refreshSaved]);

  useEffect(() => {
    if (tab === "type" && typedName.trim()) {
      setDraftUrl(renderTypedSignature(typedName, fontId, inkColor));
    }
  }, [tab, typedName, fontId, inkColor]);

  const applySignature = (url: string | null, source?: SavedSignature["source"], name?: string) => {
    setDraftUrl(url);
    editor.setPendingSignature(url, source, name);
  };

  const handleSaveToLibrary = () => {
    if (!draftUrl) return;
    const entry = addSavedSignature({
      name: saveName.trim() || "Ma signature",
      imageDataUrl: draftUrl,
      source: tab,
    });
    refreshSaved();
    applySignature(entry.imageDataUrl, entry.source, entry.name);
    editor.setStatus("Signature enregistrée dans votre bibliothèque.");
  };

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await fileToSignatureDataUrl(file);
      applySignature(url, "upload", file.name);
    } catch {
      editor.setStatus("Impossible de charger cette image.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-3">
        <div className="flex items-start gap-2">
          <MousePointerClick className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
          <p className="text-xs leading-relaxed text-blue-900">
            Créez votre signature ci-dessous, puis{" "}
            <strong>cliquez sur le document</strong> pour la placer à l&apos;emplacement souhaité.
          </p>
        </div>
      </div>

      <div className="flex rounded-xl border border-zinc-200 bg-zinc-50 p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition-all",
              tab === t.id
                ? "bg-white text-blue-700 shadow-sm ring-1 ring-blue-100"
                : "text-zinc-600 hover:text-zinc-900"
            )}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {tab === "draw" && (
        <SignaturePad strokeColor={inkColor} onChange={(url) => applySignature(url, "draw")} />
      )}

      {tab === "type" && (
        <div className="space-y-3">
          <Field label="Votre nom">
            <Input
              value={typedName}
              onChange={(e) => setTypedName(e.target.value)}
              placeholder="Jean Dupont"
              className="h-9 text-sm"
            />
          </Field>
          <Field label="Style">
            <div className="grid grid-cols-2 gap-1.5">
              {SIGNATURE_FONTS.map((font) => (
                <button
                  key={font.id}
                  type="button"
                  onClick={() => setFontId(font.id)}
                  className={cn(
                    "rounded-lg border px-2 py-2 text-left text-xs transition-colors",
                    fontId === font.id
                      ? "border-blue-300 bg-blue-50 text-blue-800"
                      : "border-zinc-200 hover:border-zinc-300"
                  )}
                >
                  <span className="block text-[10px] text-zinc-500">{font.label}</span>
                  <span style={{ fontFamily: font.family }} className="text-lg leading-none">
                    {typedName.trim() || "Signature"}
                  </span>
                </button>
              ))}
            </div>
          </Field>
        </div>
      )}

      {tab === "upload" && (
        <label
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50 px-4 py-8 transition-colors hover:border-blue-300 hover:bg-blue-50/50",
            uploading && "pointer-events-none opacity-60"
          )}
        >
          <ImagePlus className="h-8 w-8 text-zinc-400" />
          <span className="text-xs font-medium text-zinc-700">Glissez une image ou cliquez</span>
          <span className="text-[10px] text-zinc-400">PNG, JPG — fond transparent recommandé</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => void handleUpload(e.target.files?.[0])}
          />
        </label>
      )}

      <Field label="Couleur de l'encre">
        <div className="flex items-center gap-2">
          {["#1e3a8a", "#111827", "#7c2d12", "#1d4ed8"].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setInkColor(c)}
              className={cn(
                "h-7 w-7 rounded-full border-2 transition-transform hover:scale-110",
                inkColor === c ? "border-blue-500 ring-2 ring-blue-200" : "border-white shadow"
              )}
              style={{ backgroundColor: c }}
              title={c}
            />
          ))}
          <input
            type="color"
            value={inkColor}
            onChange={(e) => setInkColor(e.target.value)}
            className="h-7 w-10 cursor-pointer rounded border-0 bg-transparent"
          />
        </div>
      </Field>

      {draftUrl && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm"
        >
          <p className="text-xs font-medium text-zinc-600">Aperçu</p>
          <div className="flex min-h-[72px] items-center justify-center rounded-lg bg-zinc-50 px-4 py-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={draftUrl} alt="Aperçu signature" className="max-h-16 max-w-full object-contain" />
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              className="flex-1 gap-1.5 text-xs text-white"
              style={{ backgroundColor: ACCENT }}
              onClick={() => applySignature(draftUrl, tab)}
            >
              <Check className="h-3.5 w-3.5" />
              Utiliser
            </Button>
          </div>
        </motion.div>
      )}

      {draftUrl && (
        <div className="space-y-2 rounded-xl border border-zinc-100 bg-zinc-50 p-3">
          <Field label="Enregistrer dans la bibliothèque">
            <div className="flex gap-2">
              <Input
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                className="h-8 flex-1 text-xs"
                placeholder="Nom de la signature"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1 text-xs"
                onClick={handleSaveToLibrary}
              >
                <Save className="h-3.5 w-3.5" />
                Sauver
              </Button>
            </div>
          </Field>
        </div>
      )}

      <SavedSignaturesList
        signatures={saved}
        activeUrl={editor.pendingSignature}
        onSelect={(sig) => applySignature(sig.imageDataUrl, sig.source, sig.name)}
        onDelete={(id) => {
          removeSavedSignature(id);
          refreshSaved();
        }}
      />

      {editor.pendingSignature && (
        <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          Signature prête — cliquez sur le PDF pour la placer
        </p>
      )}
    </div>
  );
}

function SavedSignaturesList({
  signatures,
  activeUrl,
  onSelect,
  onDelete,
}: {
  signatures: SavedSignature[];
  activeUrl: string | null;
  onSelect: (sig: SavedSignature) => void;
  onDelete: (id: string) => void;
}) {
  if (signatures.length === 0) {
    return (
      <p className="text-center text-xs text-zinc-400">
        Aucune signature enregistrée — créez-en une pour la réutiliser.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-zinc-600">Bibliothèque</p>
      <div className="grid grid-cols-2 gap-2">
        {signatures.map((sig) => (
          <div
            key={sig.id}
            className={cn(
              "group relative overflow-hidden rounded-lg border bg-white p-2 transition-all hover:shadow-md",
              activeUrl === sig.imageDataUrl
                ? "border-blue-400 ring-2 ring-blue-100"
                : "border-zinc-200"
            )}
          >
            <button
              type="button"
              onClick={() => onSelect(sig)}
              className="flex h-14 w-full items-center justify-center"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={sig.imageDataUrl} alt={sig.name} className="max-h-12 max-w-full object-contain" />
            </button>
            <p className="truncate text-center text-[10px] text-zinc-500">{sig.name}</p>
            <button
              type="button"
              onClick={() => onDelete(sig.id)}
              className="absolute right-1 top-1 rounded-md bg-white/90 p-1 opacity-0 shadow transition-opacity group-hover:opacity-100"
              title="Supprimer"
            >
              <Trash2 className="h-3 w-3 text-red-500" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-zinc-600">{label}</label>
      {children}
    </div>
  );
}
