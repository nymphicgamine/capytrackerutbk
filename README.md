# CAPYTRACKER — Ruang Belajar UTBK-SNBT 2027

> **Status: Development Phase 3/5 (Beta Publik)** — Aplikasi sudah dapat dipakai penuh untuk persiapan UTBK-SNBT 2027. Menemukan bug, error, atau data yang belum sinkron? Gunakan tombol **Lapor Kendala / Kritik & Saran** langsung di dalam aplikasi.

**CAPYTRACKER** adalah ekosistem belajar **UTBK-SNBT 2027** bergaya RPG *pixel-art* yang hangat, terstruktur, dan ramah fokus. Belajar bareng teman Capybara di kabin isometrik *The Burrow* sambil memantau progres 7 subtes resmi (160 soal • 195 menit).

---

## Fitur Utama (Phase 3/5)

- **The Burrow (Beranda `/`)**: Kabin isometrik hangat dengan Capybara yang bisa berjalan, *real-time* kehadiran teman online, obrolan kabin & DM, serta kustomisasi Capybara 5-slot.
- **Peta Belajar (`/study-map`)**:
  - Ringkasan progres **TPS** vs **Literasi** (Mode Standar & Berbobot P1–P3), rekomendasi langkah berikutnya, dan ekspor kartu progres PNG/JPG/JSON.
  - **Acuan Resmi UTBK-SNBT 2027**: Struktur **7 subtes (160 soal • 195 menit)** termasuk **Literasi Ilmu Pengetahuan (30 soal)**, jadwal resmi SNPMB 2027 (`13 Jan – 23 Jul 2027`), serta aturan biaya, kuota, dan SNBP.
- **Bank Materi (`/materials`)**: 153 submateri terstruktur Bagian A–H, playlist video, rating 1–5 bintang, jadwal *review*, kirim materi ke teman, dan tombol **Pecah 5 Menit** berbasis AI.
- **Bank Soal & Ujian CBT (`/question-bank`)**: Unggah catatan/PDF/gambar, generate latihan soal AI sesuai 7 subtes UTBK 2027, dan simulasi ujian CBT berwaktu.
- **Jadwal Belajar (`/study-planner`)**: Generator jadwal 7 hari otomatis, *parser* instruksi bahasa santai instan (`<10ms`), dan aksi cepat atur ulang sesi.
- **7 Subtes & Tryout (`/analitik`)**: Pemetaan skor 7 subtes, pencatat skor tryout, evaluasi kategori salah (*Konsep / Hitung / Waktu*), dan ringkasan efisiensi belajar.
- **Kebiasaan Belajar (`/habits`)**: Timer fokus, *English Breakfast* (LBE), **42+ pasangan KBBI Baku/Tidak Baku** (*flashcard*), pemanasan logika, dan ekspor kartu progres pixel PNG.
- **Tutor AI Feynman (`/feynman-tutor`)**: Jelaskan konsep dengan bahasamu sendiri ke Prof. Capy untuk mendapat skor 1–5 bintang dan pertanyaan Socratic lanjutan.
- **Capybara & Toko (`/capybara-shop`)**: 5 slot kosmetik (*fur, head, outfit, prop, face*), Blind Box 3 tingkat, dan Kebun Tumbuh.
- **Kenyamanan, Privasi & Keamanan (`/settings`, `/admin`)**:
  - 5 tema backdrop pixel tanpa grid (*Jurnal Krem, Hutan Moss, Langit Pagi, Senja Lavender, Malam Burrow*), mode fokus tenang, kurangi animasi, dan efek suara (SFX) Web Audio *toggleable*.
  - **Username unik** dengan batas ubah **1x setiap 7 hari**, ekspor data JSON, hapus data belajar, serta dashboard `/admin` yang terkunci `ADMIN_EMAILS` + Row Level Security (RLS).

---

## Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4 + custom pixel-art CSS & GPU-accelerated animations
- **Database & Auth**: Supabase SSR + Row Level Security (RLS)
- **AI**: Google Gemini API (`gemini-3.8-flash`) dengan *timeout guard* & *fallback* lokal

---

## Setup Lokal & Self-Host

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Siapkan `.env.local`** (lihat `.env.example`):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   GEMINI_API_KEY=...
   ADMIN_EMAILS=emailadmin@kamu.com
   ```
3. **Jalankan SQL Migration di Supabase SQL Editor**:
   - `supabase/schema.sql`
   - `supabase/phase2_migration.sql`
   - `supabase/phase2_complete_migration.sql`
   - `supabase/phase3_migration.sql`
   - `supabase/phase3_5_launch_migration.sql`
   - Daftarkan email admin: `insert into public.admin_emails (email) values ('emailadmin@kamu.com') on conflict do nothing;`
4. **Jalankan & Verifikasi**:
   ```bash
   npm test
   npm run typecheck
   npm run dev
   ```
