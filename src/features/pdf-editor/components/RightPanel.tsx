"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Copy,
  RotateCw,
  Trash2,
  X,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/Components/ui/button";
import { Input } from "@/Components/ui/input";
import { ACCENT, LAYER_TYPE_LABELS } from "../constants";
import type { PdfEditorState } from "../hooks/usePdfEditor";
import type { EditorTool } from "../types";
import { SignaturePanel } from "./SignaturePanel";

type Props = {
  editor: PdfEditorState;
};

export function RightPanel({ editor }: Props) {
  if (!editor.rightPanelOpen) return null;

  const title = panelTitle(editor.activeTool, editor.selectedLayer?.type);

  return (
    <AnimatePresence>
      <motion.aside
        initial={{ width: 0, opacity: 0 }}
        animate={{ width: 300, opacity: 1 }}
        exit={{ width: 0, opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="flex shrink-0 flex-col overflow-hidden border-l border-zinc-200 bg-white"
      >
        <div className="flex h-11 items-center justify-between border-b border-zinc-200 px-3">
          <h2 className="text-sm font-semibold text-zinc-800">{title}</h2>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => editor.setRightPanelOpen(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <PanelContent editor={editor} />
        </div>

        {editor.status && (
          <p className="border-t border-zinc-100 px-4 py-2 text-xs text-zinc-500">{editor.status}</p>
        )}
      </motion.aside>
    </AnimatePresence>
  );
}

function panelTitle(tool: EditorTool, layerType?: string) {
  if (layerType) return `Propriétés — ${LAYER_TYPE_LABELS[layerType] ?? layerType}`;
  const map: Partial<Record<EditorTool, string>> = {
    select: "Sélection",
    text: "Texte",
    note: "Note",
    signature: "Signature",
    image: "Image",
    draw: "Dessin",
    line: "Ligne",
    pages: "Gestion des pages",
    search: "Recherche",
    "content-editor": "Éditeur de contenu",
  };
  return map[tool] ?? "Propriétés";
}

function PanelContent({ editor }: { editor: PdfEditorState }) {
  if (editor.activeTool === "search") {
    return (
      <div className="space-y-3">
        <label className="text-xs font-medium text-zinc-600">Rechercher dans le document</label>
        <Input
          value={editor.searchQuery}
          onChange={(e) => editor.setSearchQuery(e.target.value)}
          placeholder="Mot-clé..."
          className="text-sm"
        />
        <p className="text-xs text-zinc-500">
          La recherche textuelle complète sera disponible après indexation du document.
        </p>
      </div>
    );
  }

  if (editor.activeTool === "pages") {
    return (
      <div className="space-y-3">
        <p className="text-xs text-zinc-500">Page active : {editor.currentPage}</p>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1 text-xs"
            onClick={() => editor.rotatePage(editor.currentPage, 90)}
          >
            <RotateCw className="h-3.5 w-3.5" />
            Pivoter 90°
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1 text-xs"
            onClick={() => editor.duplicatePage(editor.currentPage)}
          >
            <Copy className="h-3.5 w-3.5" />
            Dupliquer
          </Button>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-1 text-xs text-red-600 hover:text-red-700"
          onClick={() => editor.deletePage(editor.currentPage)}
        >
          <Trash2 className="h-3.5 w-3.5" />
          Supprimer la page
        </Button>
      </div>
    );
  }

  if (editor.activeTool === "content-editor") {
    if (editor.textEditSession) {
      return (
        <div className="space-y-3">
          <p className="text-xs text-zinc-500">
            Texte sélectionné sur la page {editor.textEditSession.pageNumber}. Modifiez-le dans la
            zone de saisie en bas de l&apos;écran.
          </p>
          <Field label="Aperçu">
            <textarea
              value={editor.textEditSession.draftText}
              onChange={(e) => editor.setTextEditDraft(e.target.value)}
              rows={4}
              inputMode="text"
              className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-base leading-relaxed outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </Field>
          <div className="flex gap-2">
            <Button
              size="sm"
              className="flex-1 text-xs text-white"
              style={{ backgroundColor: ACCENT }}
              onClick={() => void editor.commitTextEditSession()}
            >
              Appliquer
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-xs"
              onClick={editor.cancelTextEditSession}
            >
              Annuler
            </Button>
          </div>
        </div>
      );
    }
    return (
      <div className="space-y-3 text-sm text-zinc-500">
        <p>
          Les zones de texte sont entourées en <strong className="text-blue-600">pointillés bleus</strong>.
          Cliquez sur une zone puis tapez directement avec votre clavier pour modifier le texte du PDF.
        </p>
        {editor.selectedTextBlock && (
          <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-800">
            Zone sélectionnée — page {editor.selectedTextBlock.pageNumber}. Cliquez pour éditer.
          </p>
        )}
        <ToolHints tool={editor.activeTool} />
      </div>
    );
  }

  if (editor.activeTool === "signature" && !editor.selectedLayer) {
    return <SignaturePanel editor={editor} />;
  }

  if (editor.selectedLayer) {
    return <LayerProperties editor={editor} />;
  }

  return (
    <div className="space-y-3 text-sm text-zinc-500">
      <p>Sélectionnez un outil ou cliquez sur le document pour ajouter un élément.</p>
      <ToolHints tool={editor.activeTool} />
    </div>
  );
}

function LayerProperties({ editor }: { editor: PdfEditorState }) {
  const layer = editor.selectedLayer!;
  const { props } = layer;

  return (
    <div className="space-y-4">
      <Field label="Position X">
        <Input
          type="number"
          value={Math.round(layer.x)}
          onChange={(e) => editor.updateLayer(layer.id, { x: Number(e.target.value) })}
          className="h-8 text-xs"
        />
      </Field>
      <Field label="Position Y">
        <Input
          type="number"
          value={Math.round(layer.y)}
          onChange={(e) => editor.updateLayer(layer.id, { y: Number(e.target.value) })}
          className="h-8 text-xs"
        />
      </Field>

      {layer.type === "signature" && layer.props.imageSrc && (
        <>
          <div className="flex min-h-[80px] items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={layer.props.imageSrc}
              alt={layer.props.signatureName ?? "Signature"}
              className="max-h-20 max-w-full object-contain"
            />
          </div>
          <Field label="Largeur">
            <Input
              type="number"
              value={Math.round(layer.width)}
              onChange={(e) => editor.updateLayer(layer.id, { width: Number(e.target.value) })}
              className="h-8 text-xs"
            />
          </Field>
          <Field label="Hauteur">
            <Input
              type="number"
              value={Math.round(layer.height)}
              onChange={(e) => editor.updateLayer(layer.id, { height: Number(e.target.value) })}
              className="h-8 text-xs"
            />
          </Field>
          <Field label="Opacité">
            <input
              type="range"
              min={0.2}
              max={1}
              step={0.05}
              value={layer.props.opacity ?? 1}
              onChange={(e) =>
                editor.updateLayer(layer.id, {
                  props: { ...props, opacity: Number(e.target.value) },
                })
              }
              className="w-full accent-blue-600"
            />
          </Field>
        </>
      )}

      {layer.type === "text" && (
        <>
          <Field label="Texte">
            <textarea
              value={props.text ?? ""}
              onChange={(e) =>
                editor.updateLayer(layer.id, { props: { ...props, text: e.target.value } })
              }
              rows={3}
              inputMode="text"
              className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-base leading-relaxed outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </Field>
          <Field label="Taille">
            <Input
              type="number"
              value={props.fontSize ?? 14}
              onChange={(e) =>
                editor.updateLayer(layer.id, {
                  props: { ...props, fontSize: Number(e.target.value) },
                })
              }
              className="h-8 text-xs"
            />
          </Field>
          <Field label="Couleur">
            <input
              type="color"
              value={props.color ?? "#111827"}
              onChange={(e) =>
                editor.updateLayer(layer.id, { props: { ...props, color: e.target.value } })
              }
              className="h-8 w-full cursor-pointer rounded border border-zinc-200"
            />
          </Field>
        </>
      )}

      {layer.type === "note" && (
        <Field label="Commentaire">
          <textarea
            value={props.note ?? ""}
            onChange={(e) =>
              editor.updateLayer(layer.id, { props: { ...props, note: e.target.value } })
            }
            className="min-h-24 w-full rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-base leading-relaxed outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </Field>
      )}

      {layer.type === "highlight" && (
        <Field label="Couleur">
          <input
            type="color"
            value={props.backgroundColor ?? "#FDE047"}
            onChange={(e) =>
              editor.updateLayer(layer.id, {
                props: { ...props, backgroundColor: e.target.value },
              })
            }
            className="h-8 w-full cursor-pointer rounded border border-zinc-200"
          />
        </Field>
      )}

      {layer.type === "image" && (
        <Field label="Image">
          <Input
            type="file"
            accept="image/*"
            className="text-xs"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => {
                editor.updateLayer(layer.id, {
                  props: { ...props, imageSrc: reader.result as string },
                });
              };
              reader.readAsDataURL(file);
            }}
          />
        </Field>
      )}

      <div className="flex gap-2 pt-2">
        <Button
          size="sm"
          className="flex-1 text-xs text-white"
          style={{ backgroundColor: ACCENT }}
          disabled={editor.saving}
          onClick={() => void editor.persistLayer(layer)}
        >
          Enregistrer
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="text-xs text-red-600"
          onClick={() => void editor.deleteLayer(layer.id)}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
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

function ToolHints({ tool }: { tool: EditorTool }) {
  const hints: Partial<Record<EditorTool, string>> = {
    text: "Cliquez sur la page pour placer une zone de texte.",
    note: "Cliquez pour ajouter un commentaire.",
    signature: "Créez votre signature dans le panneau, puis cliquez sur le document pour la placer.",
    image: "Cliquez pour placer une image, puis importez-la dans le panneau.",
    draw: "Cliquez pour démarrer un tracé libre.",
    line: "Cliquez pour ajouter une ligne.",
    "content-editor":
      "Double-cliquez sur une zone en pointillés bleus pour éditer le texte directement.",
    hand: "Faites glisser pour naviguer dans le document.",
    select: "Cliquez sur un élément pour le sélectionner et le déplacer.",
  };
  if (!hints[tool]) return null;
  return (
    <p className="flex items-start gap-2 rounded-lg bg-zinc-50 p-3 text-xs">
      <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: ACCENT }} />
      {hints[tool]}
    </p>
  );
}
