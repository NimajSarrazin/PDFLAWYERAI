-- Enable pgvector and add embedding column for RAG
CREATE EXTENSION IF NOT EXISTS vector;
ALTER TABLE "PdfChunk" ADD COLUMN IF NOT EXISTS embedding vector(1536);
