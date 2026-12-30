# SIM Madrasah Asmaul Husna v3.8

Sistem Informasi Manajemen Madrasah & Yayasan Pendidikan dan Sosial Asmaul Husna berbasis Next.js 15, React 19, Drizzle ORM, Turso Cloud, dan Tailwind CSS (melanjutkan seluruh fitur **v3.5–v3.7** + pembaruan **v3.8**).

## Pembaruan v3.8 (Papan Perolehan Bintang Kesolehan 3 Teratas Tiap Kelas + Foto)
1. **Menghapus "Aktivitas & Presensi Harian Terbaru" di Dashboard Umum & Menggantinya dengan "Perolehan Bintang Kesolehan":**
   - Menampilkan **3 santri teratas** untuk setiap kategori di **Kelas A, Kelas B, dan Kelas C** lengkap dengan **Foto Santri**, **Nama Santri**, **Kelas & Sub-Kelas**, **Peringkat (#1/#2/#3)**, **Bintang**, dan **Nilai/Point/Capaian**.
   - Dilengkapi tombol filter cepat (`Semua Kelas`, `Kelas A`, `Kelas B`, `Kelas C`).
2. **Setiap Wali Kelas Berhak Mengatur Kriteria & Perolehan Bintang Kesolehan Kelasnya Sendiri:**
   - Tab baru **`⭐ Bintang Kesolehan`** di setiap Ruang Wali Kelas (**Kelas A, B, C**).
   - Wali kelas dapat **menambah, mengedit, mengaktifkan/nonaktifkan, atau menghapus kriteria** sesuai standar kelasnya, serta memilih **Juara 1, 2, dan 3** lengkap dengan label nilai/capaian dan catatan.
   - **Upload Foto Santri 1-Klik** (otomatis dikompresi ringan 260×260 JPEG) langsung dari menu `⭐ Bintang Kesolehan`, modal `Data Santri`, maupun `Master SIM`. Foto juga tampil otomatis di header **Portal Wali Santri**.
3. **Khusus Kelas B — Integrasi Point & Capaian Terbaik:**
   - Kriteria bawaan Kelas B otomatis menampilkan **`🏆 Top 3 Point Terbaik`** (dari klasemen Point) dan **`🌟 Top 3 Capaian Terbaik`** (dari capaian Iqra/Al-Qur'an & rata-rata nilai terbaik) lengkap dengan foto, nama, dan kelas.
   - Tersedia panel **`Tambah / Sesuaikan Point Tambahan`** langsung di tab `⭐ Bintang Kesolehan` (serta pintasan dari `Klasemen Point`) sehingga wali kelas B cukup menambah poin bila ada prestasi kesolehan dan klasemen Top 3 langsung ikut terbarui. Tetap mendukung opsi **Atur Manual 3 Teratas** atau menambah kategori ekstra bila diperlukan.

## Seluruh Fitur v3.5, v3.6 & v3.7 Tetap Utuh
Pembagian khusus **Kelas A Kecil & A Besar** (1-klik & massal), Wali Kelas kelola santri lengkap, akun orang tua mandiri (ubah username & password pribadi dengan hash `scrypt$`), master mata pelajaran manual, jadwal multi-slot semua kelas + 6 desain poster unik (PNG 1080×1350 & PDF A4), Rekap Bulanan 5-sheet, Log Infaq, Multi-surah setoran + Nilai, Bot WA, Infaq & PHBI, SOP, dan Pendaftaran Santri Baru.

## Cara Upload ke GitHub & Deploy ke Vercel
Ekstrak `sim-madrasah-asmaul-husna-v3.8.zip`, lalu unggah dan timpa file berikut ke repositori GitHub Anda (tanpa ubah Environment Variables maupun `npm install` tambahan):
- **2 File Baru v3.8:**
  1. `src/components/BintangKesolehanShowcase.tsx`
  2. `src/components/BintangKesolehanManager.tsx`
- **File yang Diperbarui dari v3.7:**
  1. `package.json`
  2. `src/db/schema.ts`
  3. `src/lib/constants.ts`
  4. `src/app/api/sim/route.ts`
  5. `src/app/page.tsx`
  6. `src/components/RuangKelasWorkspace.tsx`
  7. `src/components/MasterSimWorkspace.tsx`
  8. `README.md`

Database Turso lama tetap aman: kolom `foto_url` pada `data_santri` serta tabel `kriteria_bintang_kelas` dan `perolehan_bintang_santri` dibuat dan diisi kriteria bawaan secara otomatis saat API pertama kali diakses.
