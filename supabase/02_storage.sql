-- =============================================================================
-- FASE 1: Konfigurasi Supabase Storage Bucket untuk WorkDeliveries
-- Jalankan skrip ini setelah 01_schema.sql di Supabase Dashboard -> SQL Editor.
-- =============================================================================

-- Membuat bucket private 'work-deliveries' (maks 50 MB per file)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'work-deliveries',
  'work-deliveries',
  false,
  52428800,
  ARRAY[
    'application/zip',
    'application/x-zip-compressed',
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'text/plain'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Policy dasar untuk bucket 'work-deliveries'
-- Catatan Fase 2/3: Perketat path berbasis ID_Project/ID_User saat fitur upload aktif.
DROP POLICY IF EXISTS "Authenticated users can upload work deliveries" ON storage.objects;
CREATE POLICY "Authenticated users can upload work deliveries"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'work-deliveries');

DROP POLICY IF EXISTS "Authenticated users can read work deliveries" ON storage.objects;
CREATE POLICY "Authenticated users can read work deliveries"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'work-deliveries');

DROP POLICY IF EXISTS "Authenticated users can update own work deliveries" ON storage.objects;
CREATE POLICY "Authenticated users can update own work deliveries"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'work-deliveries' AND owner = auth.uid());

DROP POLICY IF EXISTS "Authenticated users can delete own work deliveries" ON storage.objects;
CREATE POLICY "Authenticated users can delete own work deliveries"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'work-deliveries' AND owner = auth.uid());
