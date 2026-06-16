/**
 * RAG (Retrieval Augmented Generation) pipeline for PDF documents.
 * Chunks stored in DB only; retrieval by keyword relevance (no vector DB).
 * Legal context: strict isolation per document, no extrapolation.
 */

import { extractText, getDocumentProxy } from "unpdf";
import { db } from "@/db";

const CHUNK_SIZE = 800;
const CHUNK_OVERLAP = 150;
const TOP_K = 10;
const STOP_WORDS = new Set([
  "alors",
  "au",
  "aucun",
  "aussi",
  "autre",
  "avant",
  "avec",
  "avoir",
  "car",
  "ce",
  "cela",
  "ces",
  "cet",
  "cette",
  "comme",
  "dans",
  "de",
  "des",
  "du",
  "elle",
  "en",
  "est",
  "et",
  "eux",
  "il",
  "je",
  "la",
  "le",
  "les",
  "leur",
  "lui",
  "ma",
  "mais",
  "me",
  "mes",
  "moi",
  "mon",
  "ne",
  "nos",
  "notre",
  "nous",
  "on",
  "ou",
  "par",
  "pas",
  "pour",
  "qu",
  "que",
  "qui",
  "sa",
  "se",
  "ses",
  "si",
  "son",
  "sur",
  "ta",
  "te",
  "tes",
  "toi",
  "ton",
  "tu",
  "un",
  "une",
  "vos",
  "votre",
  "vous",
]);

export interface PdfChunkWithPage {
  content: string;
  pageNumber: number;
}

/**
 * Extract text from PDF buffer with page numbers.
 * Uses unpdf (serverless PDF.js) - works in Next.js API routes without worker.
 */
export async function extractPdfText(buffer: Buffer): Promise<PdfChunkWithPage[]> {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: false });
  return (text ?? []).map((content, i) => ({
    content: content || "",
    pageNumber: i + 1,
  }));
}

/**
 * Split pages into overlapping chunks.
 */
export function chunkPages(
  pages: PdfChunkWithPage[]
): Array<{ content: string; pageNumber: number }> {
  const chunks: Array<{ content: string; pageNumber: number }> = [];
  for (const page of pages) {
    const text = page.content.replace(/\s+/g, " ").trim();
    if (!text) continue;
    let start = 0;
    while (start < text.length) {
      const end = Math.min(start + CHUNK_SIZE, text.length);
      let slice = text.slice(start, end);
      if (end < text.length) {
        const lastSpace = slice.lastIndexOf(" ");
        if (lastSpace > CHUNK_SIZE / 2) slice = slice.slice(0, lastSpace + 1);
      }
      if (slice.trim()) {
        chunks.push({ content: slice.trim(), pageNumber: page.pageNumber });
      }
      start = end - (end < text.length ? CHUNK_OVERLAP : 0);
    }
  }
  return chunks;
}

/**
 * Score a chunk by how many query words (min 2 chars) appear in content.
 */
function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function tokenize(text: string): string[] {
  return normalizeText(text)
    .split(/[^\p{L}\p{N}]+/u)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

function scoreChunk(content: string, queryText: string): number {
  const words = tokenize(queryText);
  if (words.length === 0) return 0;
  const normalizedContent = normalizeText(content);
  return words.filter((w) => normalizedContent.includes(w)).length;
}

/**
 * Retrieve relevant chunks for a query from the DB (keyword-based).
 */
export async function retrieveChunks(
  fileId: string,
  queryText: string
): Promise<Array<{ content: string; pageNumber: number; score: number }>> {
  const chunks = await db.pdfChunk.findMany({
    where: { fileId },
    orderBy: { pageNumber: "asc" },
  });

  const scored = chunks.map((c) => ({
    content: c.content,
    pageNumber: c.pageNumber,
    score: scoreChunk(c.content, queryText),
  }));

  scored.sort((a, b) => b.score - a.score);
  const queryTermsCount = Math.max(1, tokenize(queryText).length);
  const matched = scored.filter((c) => c.score > 0);
  const selected =
    matched.length > 0 ? matched.slice(0, TOP_K) : scored.slice(0, TOP_K);

  return selected.map(({ content, pageNumber, score }) => ({
    content,
    pageNumber,
    score: score / queryTermsCount,
  }));
}

export async function getIndexedChunkCount(fileId: string): Promise<number> {
  return db.pdfChunk.count({ where: { fileId } });
}

/**
 * Index a PDF file: extract text, chunk, store in DB only.
 */
export async function indexPdf(fileId: string, buffer: Buffer): Promise<number> {
  const pages = await extractPdfText(buffer);
  const chunks = chunkPages(pages);

  await db.pdfChunk.deleteMany({ where: { fileId } });
  for (const chunk of chunks) {
    await db.pdfChunk.create({
      data: {
        fileId,
        pageNumber: chunk.pageNumber,
        content: chunk.content,
      },
    });
  }

  return chunks.length;
}
