import type { EditorTool, SidebarView } from "./types";

export const ACCENT = "#2563EB";

export const SIDEBAR_VIEWS: { id: SidebarView; label: string }[] = [
  { id: "thumbnails", label: "Vignettes" },
  { id: "outline", label: "Plan" },
  { id: "annotations", label: "Annotations" },
  { id: "bookmarks", label: "Signets" },
  { id: "signatures", label: "Signatures" },
  { id: "layers", label: "Calques" },
];

export const TOOLBAR_TOOLS: {
  id: EditorTool;
  label: string;
  group: "nav" | "edit" | "utility";
}[] = [
  { id: "select", label: "Sélection", group: "nav" },
  { id: "hand", label: "Main", group: "nav" },
  { id: "search", label: "Recherche", group: "utility" },
  { id: "content-editor", label: "Éditeur de contenu", group: "edit" },
  { id: "draw", label: "Dessin", group: "edit" },
  { id: "signature", label: "Signature", group: "edit" },
  { id: "image", label: "Image", group: "edit" },
  { id: "note", label: "Note", group: "edit" },
  { id: "text", label: "Texte", group: "edit" },
  { id: "line", label: "Ligne", group: "edit" },
  { id: "pages", label: "Pages", group: "utility" },
];

export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 2.5;
export const ZOOM_STEP = 0.1;

export const LAYER_TYPE_LABELS: Record<string, string> = {
  text: "Texte",
  highlight: "Surlignage",
  image: "Image",
  draw: "Dessin",
  signature: "Signature",
  note: "Note",
  line: "Ligne",
};
