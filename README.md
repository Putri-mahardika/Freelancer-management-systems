# ProjectMarket — Web Project Marketplace (Next.js + Supabase)

**ProjectMarket** adalah aplikasi web **Project Marketplace** full-stack yang menghubungkan **Client** (pemilik proyek), **Freelancer** (pelaksana proyek), dan **Admin** (moderator platform) dalam satu alur kerja terintegrasi—mulai dari publikasi proyek, pengajuan & seleksi proposal, pembayaran escrow, pengumpulan hasil kerja (*work delivery*) melalui Supabase Storage, persetujuan pekerjaan, hingga simulasi penarikan dana (*withdraw funds*).

---

## Ringkasan Fitur per Peran

### 1. Client
- **Registrasi, Login & Edit Profil:** Mengelola akun dan beralih peran/mode (`As Client` / `As Freelancer`).
- **Manajemen Proyek:** Posting proyek baru (`Title`, `Desc`, `Budget`, `Deadline`, `Status`), edit proyek, dan hapus proyek milik sendiri.
- **Review Proposal:** Melihat seluruh proposal masuk lalu klik **Accept** atau **Reject**. Menerima satu proposal otomatis menolak proposal lainnya pada proyek yang sama dan mengubah status proyek dari `open` menjadi `in_progress`.
- **Pembayaran Escrow:** Melakukan pembayaran proyek sesuai nominal `BidAmount` proposal yang diterima (`Status = paid`).
- **Review Hasil Kerja:** Mengunduh atau meninjau file deliverable dari Freelancer, meminta revisi (`revision_requested`), atau klik **Approve Work** (`approved`) sehingga proyek berstatus `completed`.

### 2. Freelancer
- **Pencarian & Filter Proyek:** Mencari proyek berdasarkan kata kunci judul/deskripsi, status (`open`, `in_progress`, `completed`, `cancelled`), rentang budget, dan urutan deadline/budget.
- **Ajukan Proposal:** Mengirim penawaran (`BidAmount` dan estimasi `Duration` dalam hari) pada proyek berstatus `open`.
- **Submit Work:** Mengunggah file hasil kerja ke Supabase Storage bucket `work-deliveries` (tersedia juga input link/nama file opsional) setelah proyek dibayar oleh Client (`in_progress` + `paid`).
- **Saldo & Withdraw Funds:** Memantau pendapatan dari proyek yang telah selesai (`completed`, payment `paid`, delivery `approved`) pada tab **Payments & Saldo** serta melakukan simulasi pencairan dana (`withdrawn`).

### 3. Admin
- **Manajemen User:** Melihat seluruh daftar user terdaftar dan menghapus akun user non-aktif pada tab **Kelola Users**.
- **Moderasi Proyek & Transaksi:** Mengedit/menghapus proyek jika diperlukan serta memantau seluruh riwayat transaksi pada tab **Payments & Saldo**.

---

## Tech Stack & Desain

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + Lucide React Icons
- **Database & Storage:** Supabase (PostgreSQL + Supabase Storage)
- **Autentikasi & Keamanan:** Password hash `bcrypt` (`bcryptjs`, kompatibel dengan `pgcrypto` `gen_salt('bf')`) + HTTP-only signed session cookie (`HMAC-SHA256`)
- **Palet Warna UI:**
  - Latar & Permukaan: Soft Warm Alabaster (`#F8F7F4`), Kartu Putih (`#FFFFFF`), Garis Tipis (`#E2E8F0`)
  - Struktur & Navigasi: Deep Slate Navy (`#1E293B`)
  - Aksi Utama & Fokus: Vibrant Coral Orange (`#FF5A36`)

---

## Arsitektur 5 Modul & Skema Database

Aplikasi dibangun dengan 5 modul utama yang memetakan langsung 5 tabel Data Design:

| Modul | Tabel / Resource | Endpoint API | Komponen UI |
| :--- | :--- | :--- | :--- |
| **ManageUser** | `Users` | `/api/auth/{login,register,logout,mode}`, `/api/users`, `/api/users/profile`, `/api/users/[id]` | `AuthModal`, `ProfileModal`, `AdminUsersPanel` |
| **ManageProject** | `Projects` | `/api/projects`, `/api/projects/[id]`, `/api/projects/[id]/detail` | `MarketplaceApp`, `ProjectFormModal` |
| **ManageProposal** | `Proposals` | `/api/proposals`, `/api/proposals/[id]/decision` | `ProjectDetailModal` |
| **ManagePayment** | `Payments` | `/api/payments`, `/api/payments/withdraw` | `ProjectDetailModal`, `PaymentsFinancePanel` |
| **ManageDelivery** | `WorkDeliveries` + Bucket `work-deliveries` | `/api/deliveries`, `/api/deliveries/[id]/download`, `/api/deliveries/[id]/decision` | `ProjectDetailModal` |

### Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    Users ||--o{ Projects : "posts (ID_User)"
    Users ||--o{ Proposals : "submits (ID_User)"
    Users ||--o{ Payments : "records (ID_User)"
    Users ||--o{ WorkDeliveries : "uploads (ID_User)"
    Projects ||--o{ Proposals : "receives (ID_Project)"
    Projects ||--o{ Payments : "has (ID_Project)"
    Projects ||--o{ WorkDeliveries : "receives (ID_Project)"

    Users {
        uuid ID_User PK
        varchar Username UK
        varchar Email UK
        text Password
        varchar Role
        varchar Phone
        text Address
    }
    Projects {
        uuid ID_Project PK
        uuid ID_User FK
        varchar Title
        text Desc
        numeric Budget
        date Deadline
        varchar Status
    }
    Proposals {
        uuid ID_Proposal PK
        uuid ID_Project FK
        uuid ID_User FK
        numeric BidAmount
        integer Duration
        varchar Status
    }
    Payments {
        uuid ID_Payment PK
        uuid ID_Project FK
        uuid ID_User FK
        numeric Amount
        timestamptz PaymentDate
        varchar Status
    }
    WorkDeliveries {
        uuid ID_Delivery PK
        uuid ID_Project FK
        uuid ID_User FK
        text File
        timestamptz SubmissionDate
        varchar Status
    }
```

### Siklus Status Proyek

```mermaid
flowchart LR
    A["open + Proposal pending"] -->|Client Accept Proposal| B["in_progress + Proposal accepted"]
    B -->|Client Bayar Escrow| C["Payment paid"]
    C -->|Freelancer Submit Work| D["WorkDelivery submitted"]
    D -->|Client Approve Work| E["approved + Project completed"]
    E -->|Freelancer Withdraw| F["Payment withdrawn"]
```

---

## Struktur Folder

```text
├── docs/
│   └── PHASE1_ARCHITECTURE.md          # Dokumentasi arsitektur awal
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/                   # login, register, logout, mode switcher
│   │   │   ├── deliveries/             # submit work, download file, approve/revision
│   │   │   ├── payments/               # list/bayar escrow, withdraw funds
│   │   │   ├── projects/               # search/post, edit/delete, detail bundle
│   │   │   ├── proposals/              # submit proposal, accept/reject
│   │   │   └── users/                  # list users, edit profile, delete user
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/                     # Komponen UI modular (Client Components)
│   ├── lib/
│   │   ├── auth/session.ts             # Signed HTTP-only session cookie helper
│   │   ├── projects/enrich.ts          # Helper ringkasan jumlah proposal/payment/delivery
│   │   └── supabase/                   # Client, Server, Env validator & error formatter
│   ├── modules/index.ts                # Pemetaan 5 modul utama
│   └── types/                          # Tipe TypeScript database & marketplace
├── supabase/
│   ├── 01_schema.sql                   # Skema 5 tabel utama, FK, CHECK, indexes, RLS
│   ├── 02_storage.sql                  # Bucket private 'work-deliveries'
│   ├── 03_seed.sql                     # Data awal (Admin, Client, Freelancer, proyek, proposal)
│   ├── 04_phase2_permissions.sql       # GRANT & policy CRUD Users + Projects
│   └── 05_phase3_permissions.sql       # Policy CRUD Proposals, Payments, WorkDeliveries & Storage
├── .env.example                        # Template environment variables (aman untuk Git)
├── .gitignore                          # Mengecualikan .env*.local, node_modules, .next
├── eslint.config.mjs
├── next.config.ts
├── package.json
└── README.md
```

---

## Panduan Setup & Menjalankan Lokal

### Prasyarat
- **Node.js** v20+ (direkomendasikan v22/v25) & **npm**
- Akun & Project **Supabase**

### 1. Clone & Instal Dependensi
```bash
git clone <url-repository-anda>
cd <nama-folder-project>
npm install
```

### 2. Konfigurasi Environment Variable
Salin `.env.example` menjadi `.env.local` (file `.env.local` sudah diabaikan oleh `.gitignore` sehingga tidak ikut ter-push ke GitHub):
```bash
cp .env.example .env.local
```

Isi `.env.local` dengan kredensial dari **Supabase Dashboard → Project Settings → API**:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
NEXT_PUBLIC_SUPABASE_DELIVERIES_BUCKET=work-deliveries
AUTH_SESSION_SECRET=ganti-dengan-string-acak-minimal-32-karakter
```

### 3. Setup Database & Storage di Supabase
Buka **Supabase Dashboard → SQL Editor**, lalu jalankan 5 skrip berikut **secara berurutan**:
1. `supabase/01_schema.sql` — Membuat 5 tabel utama (`Users`, `Projects`, `Proposals`, `Payments`, `WorkDeliveries`), relasi foreign key, constraint `CHECK`, dan index.
2. `supabase/02_storage.sql` — Membuat private bucket `work-deliveries` (maks 50 MB per file).
3. `supabase/03_seed.sql` — Mengisi data awal (1 Admin, 2 Client, 2 Freelancer, 3 proyek, 4 proposal, 1 payment, 1 work delivery).
4. `supabase/04_phase2_permissions.sql` — Memberikan `GRANT` dan policy CRUD untuk `Users` dan `Projects`.
5. `supabase/05_phase3_permissions.sql` — Memberikan policy CRUD `Proposals`, `Payments` (termasuk status `'withdrawn'`), `WorkDeliveries`, dan akses Storage `work-deliveries`.

### 4. Jalankan Development Server
```bash
npm run dev
```
Buka **`http://localhost:3000`** di browser.

### Perintah Verifikasi Kualitas Kode
```bash
npm run lint       # Menjalankan ESLint
npm run typecheck  # Mengecek tipe TypeScript (tsc --noEmit)
npm run build      # Membangun production bundle Next.js
```

---

## Akun Demo (Seed Data)

Seluruh akun bawaan dari `supabase/03_seed.sql` menggunakan password: **`Password123!`**  
Di bagian atas antarmuka aplikasi juga tersedia tombol cepat **Demo Akun** untuk langsung berpindah akun/peran.

| Peran | Label Tombol | Username | Email | Data Bawaan |
| :--- | :--- | :--- | :--- | :--- |
| **Client** | `As Client (Andi)` | `client_andi` | `andi@client.local` | Pemilik proyek `open` & `completed` |
| **Client** | `As Client (Sinta)` | `client_sinta` | `sinta@client.local` | Pemilik proyek `in_progress` |
| **Freelancer** | `As Freelancer (Budi)` | `freelancer_budi` | `budi@freelancer.local` | Memiliki proposal + saldo Rp 4.000.000 siap **Withdraw Funds** |
| **Freelancer** | `As Freelancer (Dewi)` | `freelancer_dewi` | `dewi@freelancer.local` | Memiliki proposal `pending` & `accepted` |
| **Admin** | `Admin Marketplace` | `admin_marketplace` | `admin@marketplace.local` | Akses kelola/hapus user & moderasi proyek |

---

## Panduan Pengujian End-to-End

1. **Register & Login:** Klik **Daftar** atau **Login** (atau pilih akun pada bar **Demo Akun**).
2. **Edit Profil:** Klik **Edit Profil** di navbar kanan atas untuk mengubah `Username`, `Email`, `Phone`, `Address`, `Role`, atau password baru.
3. **Post, Search, Edit, & Delete Project:** Pada mode **As Client**, klik **+ Post Project** untuk membuat proyek baru, gunakan panel **Search & Filter Project** untuk menyaring daftar proyek, serta uji tombol **Edit** dan **Delete**.
4. **Submit Proposal:** Pindah ke mode **As Freelancer**, klik **Lihat Detail** pada proyek berstatus `open`, isi `BidAmount` dan `Duration`, lalu klik **Submit Proposal**.
5. **Review Proposals:** Kembali ke akun Client pemilik proyek, buka **Lihat Detail**, lalu klik **Accept** (proyek menjadi `in_progress`, proposal lain otomatis `rejected`) atau **Reject**.
6. **Bayar Escrow:** Pada proyek yang proposalnya sudah `accepted`, klik **Bayar Escrow** (`Payments.Status = paid`).
7. **Submit Work:** Masuk sebagai Freelancer pemenang proposal, buka **Lihat Detail**, unggah file ke `work-deliveries` (atau isi link/nama file opsional), lalu klik **Submit Work** (`submitted`).
8. **Approve Work & Withdraw Funds:** Masuk sebagai Client pemilik proyek, klik **Unduh / Tinjau** lalu **Approve Work** (`approved` & proyek menjadi `completed`). Selanjutnya masuk sebagai Freelancer, buka tab **Payments & Saldo**, dan klik **Withdraw Funds** / **Withdraw Semua Saldo**.
9. **Delete User (Admin):** Pilih **Admin Marketplace**, buka tab **Kelola Users**, lalu klik **Delete User** pada akun uji non-aktif.
