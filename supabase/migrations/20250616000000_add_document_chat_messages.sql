CREATE TABLE IF NOT EXISTS "DocumentChatMessage" (
  id TEXT PRIMARY KEY,
  "fileId" TEXT NOT NULL REFERENCES "File"(id) ON DELETE CASCADE,
  "userId" TEXT NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "DocumentChatMessage_fileId_idx" ON "DocumentChatMessage"("fileId");
CREATE INDEX IF NOT EXISTS "DocumentChatMessage_fileId_userId_idx" ON "DocumentChatMessage"("fileId", "userId");

ALTER TABLE public."DocumentChatMessage" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own document chat messages"
  ON public."DocumentChatMessage"
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public."File"
      WHERE "File".id = "DocumentChatMessage"."fileId"
        AND "File"."userId" = auth.uid()::text
    )
  );

CREATE POLICY "Users can insert own document chat messages"
  ON public."DocumentChatMessage"
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public."File"
      WHERE "File".id = "DocumentChatMessage"."fileId"
        AND "File"."userId" = auth.uid()::text
    )
  );

CREATE POLICY "Users can delete own document chat messages"
  ON public."DocumentChatMessage"
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public."File"
      WHERE "File".id = "DocumentChatMessage"."fileId"
        AND "File"."userId" = auth.uid()::text
    )
  );
