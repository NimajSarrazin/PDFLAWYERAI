-- Enable Row Level Security (RLS) on public."File"
ALTER TABLE public."File" ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only read their own files (userId matches auth.uid())
CREATE POLICY "Users can read own files"
  ON public."File"
  FOR SELECT
  USING (auth.uid()::text = "userId");

-- Policy: Users can only insert files for themselves
CREATE POLICY "Users can insert own files"
  ON public."File"
  FOR INSERT
  WITH CHECK (auth.uid()::text = "userId");

-- Policy: Users can only update their own files
CREATE POLICY "Users can update own files"
  ON public."File"
  FOR UPDATE
  USING (auth.uid()::text = "userId")
  WITH CHECK (auth.uid()::text = "userId");

-- Policy: Users can only delete their own files
CREATE POLICY "Users can delete own files"
  ON public."File"
  FOR DELETE
  USING (auth.uid()::text = "userId");
