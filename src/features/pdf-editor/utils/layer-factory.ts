/**
 * Fabrique de calques et conversion bidirectionnelle calque ↔ opération DB.
 *
 * Types d'opération supportés :
 * - `add_text`    : nouveau texte superposé
 * - `edit_text`   : modification de texte existant (masque l'original à l'export)
 * - `highlight`   : surlignage rectangulaire
 * - `signature`   : image de signature (data URL)
 */
import type { LayerType, PdfLayer } from "../types";
let layerCounter = 0;

export function createLayerId(): string {
  layerCounter += 1;
  const suffix =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${layerCounter}`;
  return `layer-${suffix}`;
}

export function findDuplicateLayerIds(layers: PdfLayer[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const layer of layers) {
    if (seen.has(layer.id)) duplicates.add(layer.id);
    seen.add(layer.id);
  }
  return [...duplicates];
}

/** Keep the last occurrence when the same layer id appears more than once. */
export function dedupeLayersById(layers: PdfLayer[]): PdfLayer[] {
  const byId = new Map<string, PdfLayer>();
  for (const layer of layers) {
    byId.set(layer.id, layer);
  }
  return [...byId.values()];
}

export function createLayer(
  type: LayerType,
  pageNumber: number,
  x: number,
  y: number,
  overrides?: Partial<PdfLayer>
): PdfLayer {
  const defaults: Record<LayerType, Partial<PdfLayer>> = {
    text: {
      width: 180,
      height: 28,
      props: { text: "Nouveau texte", fontSize: 14, color: "#111827" },
    },
    highlight: {
      width: 200,
      height: 18,
      props: { backgroundColor: "#FDE047", opacity: 0.5 },
    },
    image: {
      width: 120,
      height: 80,
      props: { imageSrc: "" },
    },
    draw: {
      width: 100,
      height: 100,
      props: { color: "#2563EB", strokeWidth: 2, points: [] },
    },
    signature: {
      width: 200,
      height: 72,
      props: { imageSrc: "", opacity: 1 },
    },
    note: {
      width: 160,
      height: 80,
      props: { note: "Commentaire...", backgroundColor: "#FEF9C3" },
    },
    line: {
      width: 120,
      height: 4,
      props: { color: "#111827", strokeWidth: 2 },
    },
  };

  return {
    type,
    pageNumber,
    x,
    y,
    width: defaults[type].width ?? 100,
    height: defaults[type].height ?? 40,
    rotation: 0,
    visible: true,
    locked: false,
    zIndex: Date.now(),
    props: defaults[type].props ?? {},
    ...overrides,
    id: overrides?.id ?? createLayerId(),
  };
}

/** Convertit un calque UI en opération persistable (`opType` + `opPayload`). */
export function layerToOperation(layer: PdfLayer) {  if (layer.type === "text" && layer.props.editOriginal) {
    return {
      opType: "edit_text" as const,
      opPayload: {
        pageNumber: layer.pageNumber,
        x: layer.x,
        y: layer.y,
        width: layer.width,
        height: layer.height,
        text: layer.props.text ?? "",
        originalText: layer.props.originalText ?? "",
        fontSize: layer.props.fontSize ?? 14,
        color: layer.props.color ?? "#111827",
        fontFamily: layer.props.fontFamily,
        fontWeight: layer.props.fontWeight,
        fontStyle: layer.props.fontStyle,
        textAlign: layer.props.textAlign,
        textDecoration: layer.props.textDecoration,
        spanKey: layer.props.spanKey,
        layerId: layer.id,
      },
    };
  }
  if (layer.type === "text") {
    return {
      opType: "add_text" as const,
      opPayload: {
        pageNumber: layer.pageNumber,
        x: layer.x,
        y: layer.y,
        text: layer.props.text ?? "",
        fontSize: layer.props.fontSize ?? 14,
        color: layer.props.color ?? "#111827",
        layerId: layer.id,
      },
    };
  }
  if (layer.type === "highlight") {
    return {
      opType: "highlight" as const,
      opPayload: {
        pageNumber: layer.pageNumber,
        x: layer.x,
        y: layer.y,
        width: layer.width,
        height: layer.height,
        color: layer.props.backgroundColor ?? "#FDE047",
        opacity: layer.props.opacity ?? 0.5,
        layerId: layer.id,
      },
    };
  }
  return {
    opType: layer.type,
    opPayload: {
      pageNumber: layer.pageNumber,
      x: layer.x,
      y: layer.y,
      width: layer.width,
      height: layer.height,
      rotation: layer.rotation,
      ...layer.props,
      layerId: layer.id,
    },
  };
}

/** Reconstruit un calque UI à partir d'une opération stockée en base. */
export function operationToLayer(op: {  id: string;
  opType: string;
  opPayload: Record<string, unknown>;
}): PdfLayer | null {
  const p = op.opPayload;
  const pageNumber = typeof p.pageNumber === "number" ? p.pageNumber : 1;
  const x = typeof p.x === "number" ? p.x : 80;
  const y = typeof p.y === "number" ? p.y : 700;

  if (op.opType === "edit_text") {
    return {
      id: (p.layerId as string) ?? op.id,
      type: "text",
      pageNumber,
      x,
      y,
      width: typeof p.width === "number" ? p.width : 180,
      height: typeof p.height === "number" ? p.height : 28,
      rotation: 0,
      visible: true,
      locked: false,
      zIndex: 0,
      props: {
        text: typeof p.text === "string" ? p.text : "",
        originalText: typeof p.originalText === "string" ? p.originalText : "",
        fontSize: typeof p.fontSize === "number" ? p.fontSize : 14,
        color: typeof p.color === "string" ? p.color : "#111827",
        fontFamily: typeof p.fontFamily === "string" ? p.fontFamily : undefined,
        fontWeight: typeof p.fontWeight === "string" ? p.fontWeight : undefined,
        fontStyle: typeof p.fontStyle === "string" ? p.fontStyle : undefined,
        textAlign: typeof p.textAlign === "string" ? p.textAlign : undefined,
        textDecoration: typeof p.textDecoration === "string" ? p.textDecoration : undefined,
        spanKey: typeof p.spanKey === "string" ? p.spanKey : undefined,
        editOriginal: true,
      },
    };
  }
  if (op.opType === "add_text") {
    return {
      id: (p.layerId as string) ?? op.id,
      type: "text",
      pageNumber,
      x,
      y,
      width: 180,
      height: 28,
      rotation: 0,
      visible: true,
      locked: false,
      zIndex: 0,
      props: {
        text: typeof p.text === "string" ? p.text : "",
        fontSize: typeof p.fontSize === "number" ? p.fontSize : 14,
        color: typeof p.color === "string" ? p.color : "#111827",
      },
    };
  }
  if (op.opType === "highlight") {
    return {
      id: (p.layerId as string) ?? op.id,
      type: "highlight",
      pageNumber,
      x,
      y,
      width: typeof p.width === "number" ? p.width : 200,
      height: typeof p.height === "number" ? p.height : 18,
      rotation: 0,
      visible: true,
      locked: false,
      zIndex: 0,
      props: {
        backgroundColor: typeof p.color === "string" ? p.color : "#FDE047",
        opacity: typeof p.opacity === "number" ? p.opacity : 0.5,
      },
    };
  }
  if (op.opType === "signature") {
    return {
      id: (p.layerId as string) ?? op.id,
      type: "signature",
      pageNumber,
      x,
      y,
      width: typeof p.width === "number" ? p.width : 200,
      height: typeof p.height === "number" ? p.height : 72,
      rotation: typeof p.rotation === "number" ? p.rotation : 0,
      visible: true,
      locked: false,
      zIndex: 0,
      props: {
        imageSrc: typeof p.imageSrc === "string" ? p.imageSrc : "",
        opacity: typeof p.opacity === "number" ? p.opacity : 1,
        signatureName: typeof p.signatureName === "string" ? p.signatureName : undefined,
        signatureSource:
          p.signatureSource === "draw" || p.signatureSource === "type" || p.signatureSource === "upload"
            ? p.signatureSource
            : undefined,
      },
    };
  }
  return null;
}
