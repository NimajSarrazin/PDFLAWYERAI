import { NextResponse } from "next/server";
import { rgb, PDFDocument } from "pdf-lib";
import { requireAuth, handleApiError } from "@/lib/api-auth";
import { getEditOperationsForExport } from "@/lib/services/pdf";

function toNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function hexToRgb(hex: string) {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return rgb(0, 0, 0);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

function cssTopToPdfY(pageHeight: number, cssTop: number, height: number) {
  return pageHeight - cssTop - height;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array | null {
  const match = dataUrl.match(/^data:image\/(png|jpe?g|webp);base64,(.+)$/i);
  if (!match) return null;
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  try {
    const user = await requireAuth();
    const { fileId } = await params;
    const { fileName, originalBytes, operations } = await getEditOperationsForExport(
      user.id,
      fileId
    );

    const pdfDoc = await PDFDocument.load(originalBytes);
    const pages = pdfDoc.getPages();

    for (const op of operations) {
      const payload = op.opPayload as Record<string, unknown>;
      const pageNumber = toNumber(payload.pageNumber, 1);
      const page = pages[pageNumber - 1];
      if (!page) continue;

      if (op.opType === "add_text") {
        const text = typeof payload.text === "string" ? payload.text : "";
        if (!text) continue;
        const fontSize = toNumber(payload.fontSize, 12);
        const cssY = toNumber(payload.y, 700);
        const { height: pageHeight } = page.getSize();
        page.drawText(text, {
          x: toNumber(payload.x, 80),
          y: cssTopToPdfY(pageHeight, cssY, fontSize),
          size: fontSize,
          color: hexToRgb(typeof payload.color === "string" ? payload.color : "#111111"),
        });
      }

      if (op.opType === "edit_text") {
        const text = typeof payload.text === "string" ? payload.text : "";
        const fontSize = toNumber(payload.fontSize, 12);
        const cssY = toNumber(payload.y, 0);
        const boxHeight = Math.max(toNumber(payload.height, fontSize + 4), fontSize + 2);
        const boxWidth = Math.max(toNumber(payload.width, 120), 8);
        const { height: pageHeight } = page.getSize();
        const pdfY = cssTopToPdfY(pageHeight, cssY, boxHeight);

        page.drawRectangle({
          x: toNumber(payload.x, 80),
          y: pdfY,
          width: boxWidth,
          height: boxHeight,
          color: rgb(1, 1, 1),
        });

        if (text.trim()) {
          page.drawText(text, {
            x: toNumber(payload.x, 80),
            y: cssTopToPdfY(pageHeight, cssY, fontSize),
            size: fontSize,
            color: hexToRgb(typeof payload.color === "string" ? payload.color : "#111111"),
          });
        }
      }

      if (op.opType === "highlight") {
        const boxHeight = toNumber(payload.height, 16);
        const cssY = toNumber(payload.y, 680);
        const { height: pageHeight } = page.getSize();
        page.drawRectangle({
          x: toNumber(payload.x, 80),
          y: cssTopToPdfY(pageHeight, cssY, boxHeight),
          width: toNumber(payload.width, 220),
          height: boxHeight,
          opacity: toNumber(payload.opacity, 0.45),
          color: hexToRgb(typeof payload.color === "string" ? payload.color : "#ffe066"),
        });
      }

      if (op.opType === "signature") {
        const imageSrc = typeof payload.imageSrc === "string" ? payload.imageSrc : "";
        const bytes = imageSrc ? dataUrlToUint8Array(imageSrc) : null;
        if (!bytes) continue;

        const boxWidth = toNumber(payload.width, 200);
        const boxHeight = toNumber(payload.height, 72);
        const cssY = toNumber(payload.y, 0);
        const { height: pageHeight } = page.getSize();
        const pdfY = cssTopToPdfY(pageHeight, cssY, boxHeight);
        const opacity = toNumber(payload.opacity, 1);

        try {
          const isJpeg = imageSrc.includes("image/jpeg") || imageSrc.includes("image/jpg");
          const image = isJpeg ? await pdfDoc.embedJpg(bytes) : await pdfDoc.embedPng(bytes);
          page.drawImage(image, {
            x: toNumber(payload.x, 80),
            y: pdfY,
            width: boxWidth,
            height: boxHeight,
            opacity,
          });
        } catch {
          /* skip invalid image payload */
        }
      }
    }

    const bytes = await pdfDoc.save();
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(fileName.replace(/\.pdf$/i, ""))}-edited.pdf"`,
        "Cache-Control": "private, max-age=0, no-store",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
