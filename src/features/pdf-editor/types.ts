/**
 * Types du domaine de l'éditeur PDF.
 *
 * Coordonnées : origine en haut-gauche de la page, en pixels CSS (aligné sur react-pdf).
 * Les opérations persistées (`layerToOperation`) utilisent ces mêmes coordonnées ;
 * l'export serveur les convertit en coordonnées PDF (origine bas-gauche).
 */
export type EditorTool =  | "select"
  | "hand"
  | "content-editor"
  | "draw"
  | "signature"
  | "image"
  | "note"
  | "text"
  | "line"
  | "pages"
  | "search";

export type SidebarView =
  | "thumbnails"
  | "outline"
  | "annotations"
  | "bookmarks"
  | "signatures"
  | "layers";

export type LayerType =
  | "text"
  | "highlight"
  | "image"
  | "draw"
  | "signature"
  | "note"
  | "line";

/**
 * Calque superposé sur une page PDF (texte, surlignage, signature, etc.).
 * Chaque calque possède un `id` stable utilisé pour la persistance en base.
 */
export type PdfLayer = {  id: string;
  type: LayerType;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  visible: boolean;
  locked: boolean;
  zIndex: number;
  props: LayerProps;
};

/** Propriétés visuelles d'un calque, selon son `type`. */
export type LayerProps = {  text?: string;
  fontSize?: number;
  color?: string;
  fontFamily?: string;
  fontWeight?: string;
  fontStyle?: string;
  textAlign?: string;
  textDecoration?: string;
  backgroundColor?: string;
  opacity?: number;
  strokeWidth?: number;
  points?: { x: number; y: number }[];
  imageSrc?: string;
  note?: string;
  editOriginal?: boolean;
  originalText?: string;
  spanKey?: string;
  signatureName?: string;
  signatureSource?: "draw" | "type" | "upload";
};

export type SavedSignature = {
  id: string;
  name: string;
  imageDataUrl: string;
  source: "draw" | "type" | "upload";
  createdAt: number;
};

export type SignatureTab = "draw" | "type" | "upload";

export type PageMeta = {
  pageNumber: number;
  rotation: number;
  deleted: boolean;
};

export type FileOption = {
  id: string;
  name: string;
};

export type TextEditSession = {
  pageNumber: number;
  originalText: string;
  draftText: string;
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

export type EditorSnapshot = {
  layers: PdfLayer[];
  pages: PageMeta[];
};
