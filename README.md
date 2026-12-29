# SIM Madrasah Asmaul Husna v3.6

Sistem Informasi Manajemen Madrasah & Yayasan Pendidikan dan Sosial Asmaul Husna berbasis Next.js 15, React 19, Drizzle ORM, Turso Cloud, dan Tailwind CSS (melanjutkan seluruh fitur **v3.5** + pembaruan **v3.6**).

## Pembaruan v3.6 (Melanjutkan v3.5 Tanpa Menghapus Fitur Lama)
1. **Wali Kelas Mengelola Data Santri Penuh (Khusus Kelasnya):**
   - Tab **`Data Santri`** di setiap Ruang Wali Kelas (**Kelas A, B, C**) kini dilengkapi tombol **`+ Tambah Santri`**, **pencarian** (nama/NIS/wali/username), filter sub-kelas (Kelas A), **`Export Excel`**, **`Template`** *(username & password kosong)*, **`Edit Data`**, **`🔑 Reset Akun`**, dan **`Hapus`**.
   - Validasi server (`verifyWaliKelasAccess`) menjaga agar akun wali kelas tidak dapat mengubah/menghapus santri maupun jadwal dari kelas lain.
   - Memperbaiki bug v3.5 pada `UPDATE_SANTRI_ORTU` yang sebelumnya menimpa password kembali ke `"123456"` ketika kolom password dikosongkan saat mengedit data lain.
2. **Akun Orang Tua: Awal Default → Atur Username & Password Sendiri:**
   - Username awal otomatis dibuat **pendek & unik berbasis NIS** (mis. `a001`, `a003`, `c001`) sehingga aman meski nama santri panjang.
   - Password disimpan aman menggunakan **`scrypt$` hashing bawaan Node.js `crypto`** (tanpa menambah *dependency* baru!) serta tetap mendukung login password teks biasa lama dari database v3.5.
   - Menambahkan **tab ke-6 `Atur Akun`** di Portal Wali Santri + banner pengingat wajib ganti bila masih memakai password default (`wajibGantiPassword = 1`). Orang tua bebas mengubah **username** (4–24 karakter unik, tanpa mengubah NIS atau nama asli santri) dan **password pribadi** (minimal 8 karakter, menolak password lemah/default/NIS).
   - Password pribadi tidak lagi ditampilkan terbuka di kartu/modal admin maupun modal aktivasi WA.
3. **Jadwal Pelajaran Semua Kelas + Tambah/Kurang Nama Pelajaran Manual:**
   - Tabel baru `master_mapel` (10 mata pelajaran bawaan) yang bisa **ditambah, diubah, dinonaktifkan, atau dihapus manual** langsung dari panel.
   - Jadwal mendukung **multi-slot pelajaran per hari** lengkap dengan `Jam Mulai–Selesai`, `Ustadz/ah`, `Catatan`, dan urutan, dapat dikelola dari **Ruang Wali Kelas → Atur Jadwal** maupun **Master SIM → 4. Mapel & Jadwal Semua Kelas**.
4. **Download Poster Jadwal dengan Desain Berbeda Tiap Kelas:**
   - Tabel baru `desain_jadwal_kelas` + **6 preset desain poster unik**: *Ceria Sage & Krem* (bawaan **Kelas A**), *Teal Masjid Modern* (bawaan **Kelas B**), *Zamrud & Emas Resmi* (bawaan **Kelas C**), *Biru Langit Tenang*, *Terakota & Gading*, dan *Zaitun Klasik*.
   - Mendukung **Pratinjau Langsung**, **Download PNG 1080×1350** (dirender langsung lewat HTML5 Canvas di browser tanpa masalah font server Vercel!), dan **Cetak / Simpan PDF A4**.

## Seluruh Fitur v3.5 Tetap Utuh
Rekap Tabel Bulanan Lengkap (5 sheet Excel + Cetak A4 Landscape + Salin WA Bendahara), Log Infaq Santri (`log_infaq_santri`), Multi-surah setoran Al-Qur'an + Nilai, Bot & Broadcast WA, Infaq & PHBI, SOP, Pendaftaran Santri Baru, Poster Carousel, `RoundedSelect`, dan `ToastSystem`.

## Cara Upload ke GitHub & Deploy ke Vercel
Ekstrak `sim-madrasah-asmaul-husna-v3.6.zip`, lalu unggah dan timpa file berikut ke repositori GitHub Anda (tidak perlu mengubah Environment Variables maupun `npm install` tambahan):
- **2 File Baru v3.6:**
  1. `src/components/JadwalPosterModal.tsx`
  2. `src/components/JadwalKelasSection.tsx`
- **File yang Diperbarui dari v3.5:**
  1. `package.json`
  2. `src/db/schema.ts`
  3. `src/lib/constants.ts`
  4. `src/app/globals.css`
  5. `src/app/api/sim/route.ts`
  6. `src/components/AktivasiOrtuModal.tsx`
  7. `src/components/RuangKelasWorkspace.tsx`
  8. `src/components/MasterSimWorkspace.tsx`
  9. `src/app/page.tsx`
  10. `README.md`

Database Turso v3.5 lama tetap aman: tabel `master_mapel`, `desain_jadwal_kelas`, serta kolom tambahan pada `akun_orangtua` dan `jadwal_kelas` dibuat otomatis saat API pertama kali berjalan.
