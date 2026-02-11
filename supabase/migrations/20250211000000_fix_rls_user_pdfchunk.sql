-- Fix: Ensure Row Level Security (RLS) is enabled on public."User" and public."PdfChunk"
-- (Idempotent: enabling when already enabled is a no-op)

ALTER TABLE public."User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PdfChunk" ENABLE ROW LEVEL SECURITY;
