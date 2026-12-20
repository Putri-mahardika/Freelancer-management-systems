-- =============================================================================
-- FASE 1: Skema 5 Tabel Utama Project Marketplace (Supabase / PostgreSQL)
-- Jalankan skrip ini pertama kali di Supabase Dashboard -> SQL Editor.
-- Catatan: Identifier menggunakan double-quote ("Users", "ID_User", "Desc", dll.)
-- agar 100% sesuai dengan Data Design dan menghindari bentrok kata kunci SQL (DESC).
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Tabel Users
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."Users" (
  "ID_User"  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "Username" VARCHAR(50) NOT NULL UNIQUE,
  "Email"    VARCHAR(255) NOT NULL UNIQUE,
  "Password" TEXT NOT NULL,
  "Role"     VARCHAR(20) NOT NULL CHECK ("Role" IN ('admin', 'client', 'freelancer')),
  "Phone"    VARCHAR(30),
  "Address"  TEXT
);

-- -----------------------------------------------------------------------------
-- 2. Tabel Projects (Pemilik proyek: Client di tabel Users)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."Projects" (
  "ID_Project" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "ID_User"    UUID NOT NULL REFERENCES public."Users"("ID_User") ON DELETE CASCADE,
  "Title"      VARCHAR(200) NOT NULL,
  "Desc"       TEXT NOT NULL,
  "Budget"     NUMERIC(14, 2) NOT NULL CHECK ("Budget" > 0),
  "Deadline"   DATE NOT NULL,
  "Status"     VARCHAR(30) NOT NULL DEFAULT 'open'
               CHECK ("Status" IN ('open', 'in_progress', 'completed', 'cancelled'))
);

-- -----------------------------------------------------------------------------
-- 3. Tabel Proposals (Pengaju proposal: Freelancer di tabel Users)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."Proposals" (
  "ID_Proposal" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "ID_Project"  UUID NOT NULL REFERENCES public."Projects"("ID_Project") ON DELETE CASCADE,
  "ID_User"     UUID NOT NULL REFERENCES public."Users"("ID_User") ON DELETE CASCADE,
  "BidAmount"   NUMERIC(14, 2) NOT NULL CHECK ("BidAmount" > 0),
  "Duration"    INTEGER NOT NULL CHECK ("Duration" > 0), -- Estimasi durasi pengerjaan (hari)
  "Status"      VARCHAR(30) NOT NULL DEFAULT 'pending'
                CHECK ("Status" IN ('pending', 'accepted', 'rejected', 'withdrawn')),
  CONSTRAINT "UQ_Proposals_Project_User" UNIQUE ("ID_Project", "ID_User")
);

-- -----------------------------------------------------------------------------
-- 4. Tabel Payments (Pembayaran terkait Project & User)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."Payments" (
  "ID_Payment"  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "ID_Project"  UUID NOT NULL REFERENCES public."Projects"("ID_Project") ON DELETE CASCADE,
  "ID_User"     UUID NOT NULL REFERENCES public."Users"("ID_User") ON DELETE CASCADE,
  "Amount"      NUMERIC(14, 2) NOT NULL CHECK ("Amount" > 0),
  "PaymentDate" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "Status"      VARCHAR(30) NOT NULL DEFAULT 'pending'
                CHECK ("Status" IN ('pending', 'paid', 'failed', 'refunded'))
);

-- -----------------------------------------------------------------------------
-- 5. Tabel WorkDeliveries (Pengumpulan hasil kerja ke Storage Bucket)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."WorkDeliveries" (
  "ID_Delivery"    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "ID_Project"     UUID NOT NULL REFERENCES public."Projects"("ID_Project") ON DELETE CASCADE,
  "ID_User"        UUID NOT NULL REFERENCES public."Users"("ID_User") ON DELETE CASCADE,
  "File"           TEXT NOT NULL, -- Path file di Supabase Storage bucket 'work-deliveries'
  "SubmissionDate" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "Status"         VARCHAR(30) NOT NULL DEFAULT 'submitted'
                   CHECK ("Status" IN ('submitted', 'approved', 'revision_requested'))
);

-- -----------------------------------------------------------------------------
-- Indexes untuk performa query relasi & filter
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS "IDX_Users_Role" ON public."Users"("Role");
CREATE INDEX IF NOT EXISTS "IDX_Projects_User" ON public."Projects"("ID_User");
CREATE INDEX IF NOT EXISTS "IDX_Projects_Status" ON public."Projects"("Status");
CREATE INDEX IF NOT EXISTS "IDX_Proposals_Project" ON public."Proposals"("ID_Project");
CREATE INDEX IF NOT EXISTS "IDX_Proposals_User" ON public."Proposals"("ID_User");
CREATE INDEX IF NOT EXISTS "IDX_Payments_Project" ON public."Payments"("ID_Project");
CREATE INDEX IF NOT EXISTS "IDX_Payments_User" ON public."Payments"("ID_User");
CREATE INDEX IF NOT EXISTS "IDX_WorkDeliveries_Project" ON public."WorkDeliveries"("ID_Project");
CREATE INDEX IF NOT EXISTS "IDX_WorkDeliveries_User" ON public."WorkDeliveries"("ID_User");

-- -----------------------------------------------------------------------------
-- Row Level Security (RLS) - Pengaturan Awal Fase 1
-- Catatan Fase 1: Mengaktifkan RLS dengan policy SELECT publik terbatas untuk
-- pengecekan koneksi & demo awal. Pada Fase 2 (saat Auth diimplementasikan),
-- ganti policy ini dengan aturan berbasis auth.uid() dan Role.
-- -----------------------------------------------------------------------------
ALTER TABLE public."Users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Projects" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Proposals" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Payments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."WorkDeliveries" ENABLE ROW LEVEL SECURITY;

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
