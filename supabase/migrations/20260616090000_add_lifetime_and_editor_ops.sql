ALTER TABLE public."User"
ADD COLUMN IF NOT EXISTS lifetime_subscriber boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.billing_events (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES public."User"(id) ON DELETE CASCADE,
  stripe_event_id text NOT NULL UNIQUE,
  stripe_checkout_session_id text,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS billing_events_user_id_idx
ON public.billing_events(user_id);

CREATE TABLE IF NOT EXISTS public.pdf_edit_operations (
  id text PRIMARY KEY,
  file_id text NOT NULL REFERENCES public."File"(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES public."User"(id) ON DELETE CASCADE,
  op_type text NOT NULL,
  op_payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pdf_edit_operations_file_id_idx
ON public.pdf_edit_operations(file_id);

CREATE INDEX IF NOT EXISTS pdf_edit_operations_file_user_idx
ON public.pdf_edit_operations(file_id, user_id);

ALTER TABLE public.billing_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdf_edit_operations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own billing events" ON public.billing_events;
CREATE POLICY "Users can read own billing events"
ON public.billing_events
FOR SELECT TO authenticated
USING (user_id = auth.uid()::text);

DROP POLICY IF EXISTS "Users can read own pdf edit operations" ON public.pdf_edit_operations;
CREATE POLICY "Users can read own pdf edit operations"
ON public.pdf_edit_operations
FOR SELECT TO authenticated
USING (user_id = auth.uid()::text);

DROP POLICY IF EXISTS "Users can insert own pdf edit operations" ON public.pdf_edit_operations;
CREATE POLICY "Users can insert own pdf edit operations"
ON public.pdf_edit_operations
FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid()::text);
