-- =============================================================================
-- FASE 3: Policy CRUD Proposals, Payments, WorkDeliveries & Storage Bucket
-- Jalankan skrip ini di Supabase Dashboard -> SQL Editor sebelum menguji Fase 3.
-- =============================================================================

-- 1. Pastikan hak akses schema & seluruh 5 tabel diberikan ke anon & authenticated
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public."Users",
  public."Projects",
  public."Proposals",
  public."Payments",
  public."WorkDeliveries"
TO anon, authenticated;

-- 2. Perluas constraint Status pada Payments agar mendukung simulasi 'withdrawn'
ALTER TABLE public."Payments"
  DROP CONSTRAINT IF EXISTS "Payments_Status_check";

ALTER TABLE public."Payments"
  ADD CONSTRAINT "Payments_Status_check"
  CHECK ("Status" IN ('pending', 'paid', 'failed', 'refunded', 'withdrawn'));

-- 3. Policy CRUD untuk Proposals, Payments, dan WorkDeliveries
-- Validasi sesi, role, kepemilikan proyek, dan transisi status dijaga oleh
-- Next.js API Route Handlers dengan HTTP-only signed session cookie.
DROP POLICY IF EXISTS "phase3_insert_proposals" ON public."Proposals";
CREATE POLICY "phase3_insert_proposals" ON public."Proposals"
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "phase3_update_proposals" ON public."Proposals";
CREATE POLICY "phase3_update_proposals" ON public."Proposals"
  FOR UPDATE USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "phase3_delete_proposals" ON public."Proposals";
CREATE POLICY "phase3_delete_proposals" ON public."Proposals"
  FOR DELETE USING (true);

DROP POLICY IF EXISTS "phase3_insert_payments" ON public."Payments";
CREATE POLICY "phase3_insert_payments" ON public."Payments"
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "phase3_update_payments" ON public."Payments";
CREATE POLICY "phase3_update_payments" ON public."Payments"
  FOR UPDATE USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "phase3_insert_work_deliveries" ON public."WorkDeliveries";
CREATE POLICY "phase3_insert_work_deliveries" ON public."WorkDeliveries"
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "phase3_update_work_deliveries" ON public."WorkDeliveries";
CREATE POLICY "phase3_update_work_deliveries" ON public."WorkDeliveries"
  FOR UPDATE USING (true) WITH CHECK (true);

-- 4. Policy Supabase Storage untuk bucket 'work-deliveries'
-- Mengizinkan upload & baca/unduh melalui server Next.js (Publishable Key / anon role)
DROP POLICY IF EXISTS "Authenticated users can upload work deliveries" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can read work deliveries" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update own work deliveries" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete own work deliveries" ON storage.objects;

DROP POLICY IF EXISTS "phase3_storage_read_work_deliveries" ON storage.objects;
CREATE POLICY "phase3_storage_read_work_deliveries"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'work-deliveries');

DROP POLICY IF EXISTS "phase3_storage_insert_work_deliveries" ON storage.objects;
CREATE POLICY "phase3_storage_insert_work_deliveries"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'work-deliveries');

DROP POLICY IF EXISTS "phase3_storage_update_work_deliveries" ON storage.objects;
CREATE POLICY "phase3_storage_update_work_deliveries"
ON storage.objects FOR UPDATE
TO anon, authenticated
USING (bucket_id = 'work-deliveries')
WITH CHECK (bucket_id = 'work-deliveries');

DROP POLICY IF EXISTS "phase3_storage_delete_work_deliveries" ON storage.objects;
CREATE POLICY "phase3_storage_delete_work_deliveries"
ON storage.objects FOR DELETE
TO anon, authenticated
USING (bucket_id = 'work-deliveries');
