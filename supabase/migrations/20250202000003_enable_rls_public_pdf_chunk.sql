-- Enable Row Level Security (RLS) on public."PdfChunk"
ALTER TABLE public."PdfChunk" ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only read chunks for their own files
CREATE POLICY "Users can read own file chunks"
  ON public."PdfChunk"
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public."File"
      WHERE "File".id = "PdfChunk"."fileId"
        AND "File"."userId" = auth.uid()::text
    )
  );

-- Policy: Users can only insert chunks for their own files
CREATE POLICY "Users can insert own file chunks"
  ON public."PdfChunk"
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public."File"
      WHERE "File".id = "PdfChunk"."fileId"
        AND "File"."userId" = auth.uid()::text
    )
  );

-- Policy: Users can only update chunks for their own files
CREATE POLICY "Users can update own file chunks"
  ON public."PdfChunk"
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public."File"
      WHERE "File".id = "PdfChunk"."fileId"
        AND "File"."userId" = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public."File"
      WHERE "File".id = "PdfChunk"."fileId"
        AND "File"."userId" = auth.uid()::text
    )
  );

-- Policy: Users can only delete chunks for their own files
CREATE POLICY "Users can delete own file chunks"
  ON public."PdfChunk"
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public."File"
      WHERE "File".id = "PdfChunk"."fileId"
        AND "File"."userId" = auth.uid()::text
    )
  );
