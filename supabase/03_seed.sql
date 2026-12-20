-- =============================================================================
-- FASE 1: Data Seed Awal untuk Demo Project Marketplace
-- Jalankan skrip ini setelah 01_schema.sql dan 02_storage.sql.
-- Password default seluruh akun demo: Password123! (di-hash dengan bcrypt)
-- =============================================================================

-- 1. Seed Users: 1 Admin, 2 Client, 2 Freelancer
INSERT INTO public."Users" ("ID_User", "Username", "Email", "Password", "Role", "Phone", "Address")
VALUES
  (
    '11111111-1111-1111-1111-111111111101',
    'admin_marketplace',
    'admin@marketplace.local',
    crypt('Password123!', gen_salt('bf')),
    'admin',
    '081100000001',
    'Jl. Sudirman No. 1, Jakarta Pusat'
  ),
  (
    '22222222-2222-2222-2222-222222222201',
    'client_andi',
    'andi@client.local',
    crypt('Password123!', gen_salt('bf')),
    'client',
    '081200000001',
    'Jl. Dago No. 45, Bandung'
  ),
  (
    '22222222-2222-2222-2222-222222222202',
    'client_sinta',
    'sinta@client.local',
    crypt('Password123!', gen_salt('bf')),
    'client',
    '081200000002',
    'Jl. Diponegoro No. 12, Surabaya'
  ),
  (
    '33333333-3333-3333-3333-333333333301',
    'freelancer_budi',
    'budi@freelancer.local',
    crypt('Password123!', gen_salt('bf')),
    'freelancer',
    '081300000001',
    'Jl. Kaliurang KM 6, Yogyakarta'
  ),
  (
    '33333333-3333-3333-3333-333333333302',
    'freelancer_dewi',
    'dewi@freelancer.local',
    crypt('Password123!', gen_salt('bf')),
    'freelancer',
    '081300000002',
    'Jl. Setiabudi No. 88, Bandung'
  )
ON CONFLICT ("ID_User") DO NOTHING;

-- 2. Seed Projects (3 contoh proyek dengan status berbeda)
INSERT INTO public."Projects" ("ID_Project", "ID_User", "Title", "Desc", "Budget", "Deadline", "Status")
VALUES
  (
    'aaaa1111-1111-1111-1111-111111111101',
    '22222222-2222-2222-2222-222222222201',
    'Pembuatan Landing Page UMKM Kopi Nusantara',
    'Membangun landing page responsif dengan katalog produk, form pemesanan WhatsApp, dan optimasi SEO dasar.',
    3500000.00,
    '2027-01-31',
    'open'
  ),
  (
    'aaaa1111-1111-1111-1111-111111111102',
    '22222222-2222-2222-2222-222222222202',
    'Redesign UI/UX Aplikasi Kasir Mobile',
    'Merancang ulang alur kasir, manajemen stok, dan laporan harian di Figma lengkap dengan design system.',
    5000000.00,
    '2027-02-15',
    'in_progress'
  ),
  (
    'aaaa1111-1111-1111-1111-111111111103',
    '22222222-2222-2222-2222-222222222201',
    'Integrasi API Pembayaran & Notifikasi Email',
    'Menghubungkan webhook payment gateway ke backend web dan mengirim invoice otomatis via email.',
    4200000.00,
    '2027-01-15',
    'completed'
  )
ON CONFLICT ("ID_Project") DO NOTHING;

-- 3. Seed Proposals (contoh penawaran freelancer ke proyek)
INSERT INTO public."Proposals" ("ID_Proposal", "ID_Project", "ID_User", "BidAmount", "Duration", "Status")
VALUES
  (
    'bbbb1111-1111-1111-1111-111111111101',
    'aaaa1111-1111-1111-1111-111111111101',
    '33333333-3333-3333-3333-333333333301',
    3200000.00,
    10,
    'pending'
  ),
  (
    'bbbb1111-1111-1111-1111-111111111102',
    'aaaa1111-1111-1111-1111-111111111101',
    '33333333-3333-3333-3333-333333333302',
    3400000.00,
    7,
    'pending'
  ),
  (
    'bbbb1111-1111-1111-1111-111111111103',
    'aaaa1111-1111-1111-1111-111111111102',
    '33333333-3333-3333-3333-333333333302',
    4800000.00,
    14,
    'accepted'
  ),
  (
    'bbbb1111-1111-1111-1111-111111111104',
    'aaaa1111-1111-1111-1111-111111111103',
    '33333333-3333-3333-3333-333333333301',
    4000000.00,
    12,
    'accepted'
  )
ON CONFLICT ("ID_Proposal") DO NOTHING;

-- 4. Seed Payment & WorkDelivery contoh untuk proyek yang berstatus completed
INSERT INTO public."Payments" ("ID_Payment", "ID_Project", "ID_User", "Amount", "PaymentDate", "Status")
VALUES
  (
    'cccc1111-1111-1111-1111-111111111101',
    'aaaa1111-1111-1111-1111-111111111103',
    '22222222-2222-2222-2222-222222222201',
    4000000.00,
    NOW() - INTERVAL '2 days',
    'paid'
  )
ON CONFLICT ("ID_Payment") DO NOTHING;

INSERT INTO public."WorkDeliveries" ("ID_Delivery", "ID_Project", "ID_User", "File", "SubmissionDate", "Status")
VALUES
  (
    'dddd1111-1111-1111-1111-111111111101',
    'aaaa1111-1111-1111-1111-111111111103',
    '33333333-3333-3333-3333-333333333301',
    'aaaa1111-1111-1111-1111-111111111103/final-deliverable-v1.zip',
    NOW() - INTERVAL '3 days',
    'approved'
  )
ON CONFLICT ("ID_Delivery") DO NOTHING;
