-- Create the "files" storage bucket used for PDF uploads.
-- If this migration fails (e.g. storage schema read-only), create the bucket manually:
-- Dashboard → Storage → New bucket → name "files" → set Public to ON.

INSERT INTO storage.buckets (id, name, public)
VALUES ('files', 'files', true)
ON CONFLICT (id) DO NOTHING;
