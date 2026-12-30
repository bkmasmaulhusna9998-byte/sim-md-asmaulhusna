# SIM Madrasah Asmaul Husna v3.9

Sistem Informasi Manajemen Madrasah & Yayasan Pendidikan dan Sosial Asmaul Husna berbasis Next.js 15, React 19, Drizzle ORM, Turso Cloud, dan Tailwind CSS (melanjutkan seluruh fitur **v3.5–v3.8** + pembaruan **v3.9**).

## Pembaruan v3.9 (Kartu Foto Bintang Kesolehan — 3 Batang Vertikal Full Foto Tiap Kategori)
1. **Tampilan 3 Batang Vertikal Full Foto (`grid-cols-3`) di Semua Kelas (Kelas A, B, C):**
   - Setiap kategori pada papan **Perolehan Bintang Kesolehan** di Dashboard Umum (dan pratinjau di tab **`⭐ Bintang Kesolehan`** Wali Kelas) kini dibagi menjadi **3 batang vertikal sejajar** seukuran area kategori sebelumnya (`h-[245px] sm:h-[295px]`).
   - Foto santri mengisi penuh seluruh bidang batang vertikal (`object-cover object-top`) dengan gradasi halus atas-bawah sehingga nomor juara (`#1/#2/#3`), lencana nilai/poin, bintang, nama santri, kelas/sub-kelas, dan catatan tetap tajam terbaca.
   - Jika santri belum memiliki foto, batang vertikal tetap seragam menggunakan latar gradasi tema kelas dan inisial santri.
2. **Kompresi Foto Otomatis Rasio Vertikal 3:4 (`300×400`):**
   - Fungsi `compressSantriPhoto()` pada `src/lib/constants.ts` diperbarui ke proporsi potret vertikal **3:4 (`300×400`)** agar foto yang diunggah wali kelas langsung pas mengisi seluruh batang vertikal tanpa terpotong bagian kepala.

## Seluruh Fitur v3.5–v3.8 Tetap Utuh
Papan Bintang Kesolehan tiap kelas (kriteria kustom wali kelas + otomatis Top 3 Point & Capaian Kelas B + bonus point), pembagian khusus **Kelas A Kecil & A Besar** (1-klik & massal), Wali Kelas kelola santri lengkap, akun orang tua mandiri (`scrypt$`), master mata pelajaran manual, jadwal multi-slot + 6 desain poster unik (PNG 1080×1350 & PDF A4), Rekap Bulanan 5-sheet, Log Infaq, Multi-surah setoran + Nilai, Bot WA, Infaq & PHBI, SOP, dan Pendaftaran Santri Baru.

## Cara Upload ke GitHub & Deploy ke Vercel
Ekstrak `sim-madrasah-asmaul-husna-v3.9.zip`, lalu unggah dan timpa 5 file yang berubah ke repositori GitHub Anda (tanpa ubah database/env/dependency):
1. `package.json`
2. `src/lib/constants.ts`
3. `src/components/BintangKesolehanShowcase.tsx`
4. `src/components/BintangKesolehanManager.tsx`
5. `README.md`
