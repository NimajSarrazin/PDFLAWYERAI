-- Enable pgvector extension (Supabase has it pre-installed)
CREATE EXTENSION IF NOT EXISTS vector;

-- PdfChunk table for RAG: chunks with embeddings
-- Isolation: each file has its own chunks, no cross-document
CREATE TABLE IF NOT EXISTS "PdfChunk" (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "fileId" TEXT NOT NULL REFERENCES "File"(id) ON DELETE CASCADE,
  "pageNumber" INTEGER NOT NULL,
  content TEXT NOT NULL,
  embedding vector(1536),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "PdfChunk_fileId_idx" ON "PdfChunk"("fileId");
-- ivfflat index for vector similarity (optional, helps with large datasets)
-- CREATE INDEX IF NOT EXISTS "PdfChunk_embedding_idx" ON "PdfChunk" USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
