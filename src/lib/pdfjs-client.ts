/**
 * Point d'entrée client pour react-pdf.
 * Configure le worker PDF.js via CDN (unpkg) — doit être importé côté client uniquement.
 */
"use client";
import { pdfjs } from "react-pdf";

if (typeof window !== "undefined" && !pdfjs.GlobalWorkerOptions.workerSrc) {
  pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
}

export { Document, Page, pdfjs } from "react-pdf";
