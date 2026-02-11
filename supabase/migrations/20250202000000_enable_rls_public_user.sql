-- Enable Row Level Security (RLS) on public."User"
ALTER TABLE public."User" ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only read their own row (when using Supabase Auth, id matches auth.uid())
CREATE POLICY "Users can read own row"
  ON public."User"
  FOR SELECT
  USING (auth.uid()::text = id);

-- Policy: Users can only update their own row
CREATE POLICY "Users can update own row"
  ON public."User"
  FOR UPDATE
  USING (auth.uid()::text = id)
  WITH CHECK (auth.uid()::text = id);

-- Policy: Users can only insert their own row (e.g. on first sign-in via API)
CREATE POLICY "Users can insert own row"
  ON public."User"
  FOR INSERT
  WITH CHECK (auth.uid()::text = id);
