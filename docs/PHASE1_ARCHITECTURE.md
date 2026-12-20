# Rencana Arsitektur & Struktur Folder — Fase 1

## 1. Pilihan Stack Web (Praktis & Cepat di Lokal)
- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript
  - Satu repositori full-stack (UI + Server Components / Route Handlers) sehingga tidak perlu menjalankan server backend terpisah di lokal.
  - Cukup jalankan `npm run dev` dan langsung aktif di `http://localhost:3000`.
- **Styling**: Tailwind CSS v4 (ringan, tanpa konfigurasi rumit).
- **Database, Storage & Auth**: Supabase (`@supabase/supabase-js` + `@supabase/ssr`).

## 2. Rencana Struktur Folder
```text
├── docs/
│   └── PHASE1_ARCHITECTURE.md   # Dokumentasi arsitektur, stack, dan rencana fase
├── src/
│   ├── app/                     # Next.js App Router (halaman & API routes pada fase lanjutan)
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx             # Fase 1: Halaman cek koneksi & status 5 tabel
│   ├── lib/
│   │   └── supabase/
│   │       ├── env.ts           # Pembacaan & validasi env NEXT_PUBLIC_SUPABASE_*
│   │       ├── client.ts        # Supabase client untuk browser
│   │       └── server.ts        # Supabase client untuk Server Components / Route Handlers
│   └── types/
│       └── database.ts          # Definisi tipe TypeScript sesuai 5 tabel Data Design
├── supabase/
│   ├── 01_schema.sql            # 5 tabel utama, relasi FK, constraints, indexes, RLS awal
│   ├── 02_storage.sql           # Konfigurasi bucket 'work-deliveries' + Storage policies
│   └── 03_seed.sql              # Data awal (Admin, Client, Freelancer, Projects, Proposals, dll.)
├── .env.example                 # Template environment variables
├── .env.local                   # Konfigurasi lokal (diabaikan oleh Git)
└── README.md                    # Panduan setup & menjalankan aplikasi di lokal
```

## 3. Relasi Data Design (5 Tabel Utama)
- `Users (ID_User)` **1 : N** `Projects (ID_User)` — Client membuat proyek.
- `Projects (ID_Project)` **1 : N** `Proposals (ID_Project)` — Proyek menerima banyak proposal.
- `Users (ID_User)` **1 : N** `Proposals (ID_User)` — Freelancer mengajukan proposal.
- `Projects (ID_Project)` **1 : N** `Payments (ID_Project)` dan `Users (ID_User)` **1 : N** `Payments (ID_User)`.
- `Projects (ID_Project)` **1 : N** `WorkDeliveries (ID_Project)` dan `Users (ID_User)` **1 : N** `WorkDeliveries (ID_User)` — File disimpan di bucket `work-deliveries`.
