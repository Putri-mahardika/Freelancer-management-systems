-- =============================================================================
-- FASE 2: Grant Akses Role anon/authenticated & Policy CRUD Users + Projects
-- Jalankan skrip ini di Supabase Dashboard -> SQL Editor untuk mengatasi error
-- "permission denied for table Users" dan mengaktifkan CRUD Fase 2.
-- =============================================================================

-- 1. Berikan hak akses schema & tabel ke role API Supabase (anon & authenticated)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public."Users",
  public."Projects",
  public."Proposals",
  public."Payments",
  public."WorkDeliveries"
TO anon, authenticated;

-- 2. Pastikan RLS aktif dan policy baca untuk 5 tabel tersedia
ALTER TABLE public."Users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Projects" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Proposals" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Payments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."WorkDeliveries" ENABLE ROW LEVEL SECURITY;

-- Policy SELECT (Fase 1 & 2)
DROP POLICY IF EXISTS "phase1_read_users" ON public."Users";
CREATE POLICY "phase1_read_users" ON public."Users"
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "phase1_read_projects" ON public."Projects";
CREATE POLICY "phase1_read_projects" ON public."Projects"
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "phase1_read_proposals" ON public."Proposals";
CREATE POLICY "phase1_read_proposals" ON public."Proposals"
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "phase1_read_payments" ON public."Payments";
CREATE POLICY "phase1_read_payments" ON public."Payments"
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "phase1_read_work_deliveries" ON public."WorkDeliveries";
CREATE POLICY "phase1_read_work_deliveries" ON public."WorkDeliveries"
  FOR SELECT USING (true);

-- 3. Policy Write (INSERT, UPDATE, DELETE) untuk Modul User & Project (Fase 2)
-- Validasi sesi, password bcrypt, kepemilikan proyek, dan hak Admin dijaga oleh
-- Next.js API Route Handlers dengan HTTP-only signed session cookie.
DROP POLICY IF EXISTS "phase2_insert_users" ON public."Users";
CREATE POLICY "phase2_insert_users" ON public."Users"
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "phase2_update_users" ON public."Users";
CREATE POLICY "phase2_update_users" ON public."Users"
  FOR UPDATE USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "phase2_delete_users" ON public."Users";
CREATE POLICY "phase2_delete_users" ON public."Users"
  FOR DELETE USING (true);

DROP POLICY IF EXISTS "phase2_insert_projects" ON public."Projects";
CREATE POLICY "phase2_insert_projects" ON public."Projects"
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "phase2_update_projects" ON public."Projects";
CREATE POLICY "phase2_update_projects" ON public."Projects"
  FOR UPDATE USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "phase2_delete_projects" ON public."Projects";
CREATE POLICY "phase2_delete_projects" ON public."Projects"
  FOR DELETE USING (true);
