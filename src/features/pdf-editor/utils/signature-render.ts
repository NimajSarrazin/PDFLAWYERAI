const SIGNATURE_FONTS = [
  { id: "dancing", label: "Élégante", family: '"Dancing Script", cursive' },
  { id: "great-vibes", label: "Classique", family: '"Great Vibes", cursive' },
  { id: "caveat", label: "Naturelle", family: '"Caveat", cursive' },
  { id: "sacramento", label: "Fine", family: '"Sacramento", cursive' },
] as const;

export type SignatureFontId = (typeof SIGNATURE_FONTS)[number]["id"];

export { SIGNATURE_FONTS };

export function trimCanvas(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const { width, height } = canvas;
  const imageData = ctx.getImageData(0, 0, width, height);
  const { data } = imageData;

  let top = height;
  let left = width;
  let right = 0;
  let bottom = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 8) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }

  if (right < left || bottom < top) return canvas;

  const pad = 12;
  const cropW = right - left + 1 + pad * 2;
  const cropH = bottom - top + 1 + pad * 2;
  const cropped = document.createElement("canvas");
  cropped.width = cropW;
  cropped.height = cropH;
  const cropCtx = cropped.getContext("2d");
  if (!cropCtx) return canvas;

  cropCtx.drawImage(canvas, left - pad, top - pad, cropW, cropH, 0, 0, cropW, cropH);
  return cropped;
}

export function renderTypedSignature(
  text: string,
  fontId: SignatureFontId = "dancing",
  color = "#1e3a8a"
): string {
  const font = SIGNATURE_FONTS.find((f) => f.id === fontId) ?? SIGNATURE_FONTS[0];
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 200;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.font = `italic 64px ${font.family}`;
  ctx.fillText(text.trim(), canvas.width / 2, canvas.height / 2);

  return trimCanvas(canvas).toDataURL("image/png");
}

export async function fileToSignatureDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 640;
        const maxH = 200;
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = Math.round(img.width * ratio);
        const h = Math.round(img.height * ratio);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(trimCanvas(canvas).toDataURL("image/png"));
      };
      img.onerror = () => reject(new Error("Invalid image"));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error("Read failed"));
    reader.readAsDataURL(file);
  });
}
