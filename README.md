# SIM Madrasah Asmaul Husna — Modul Tahsin & Tahfidz Harian (Turso + Vercel)

Paket awal siap pakai untuk **Form Isian Harian Tahsin & Tahfidz** santri Madrasah Diniyah (MD) Asmaul Husna menggunakan **Next.js 15**, **Drizzle ORM**, dan **Turso (libSQL)**, siap di-push ke **GitHub** dan di-deploy ke **Vercel**.

## Struktur File
- `src/db/index.ts` — Koneksi Drizzle ORM ke database Turso.
- `src/db/schema.ts` — Definisi tabel `tahsin_tahfidz_log`.
- `drizzle.config.ts` — Konfigurasi `drizzle-kit` untuk push skema ke Turso.
- `src/app/api/tahsin-tahfidz/route.ts` — Endpoint `GET` (filter tanggal & pencarian) dan `POST` (simpan setoran harian).
- `src/app/tahsin-tahfidz/page.tsx` — Halaman form isian harian dan tabel riwayat responsif.
- `.env.example` — Contoh variabel lingkungan Turso.

## Langkah Cepat Menjalankan & Deploy
1. Salin `.env.example` menjadi `.env.local` lalu isi `TURSO_DATABASE_URL` dan `TURSO_AUTH_TOKEN`.
2. Jalankan instalasi paket dan push skema ke Turso:
   ```bash
   npm install
   npm run db:push
   ```
3. Unggah proyek ke repositori **GitHub** (pastikan `.env` dan `.env.local` tidak ikut terunggah).
4. Impor repositori di **Vercel**, tambahkan Environment Variables (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `ADMIN_MASTER_PIN`), lalu klik **Deploy**.
