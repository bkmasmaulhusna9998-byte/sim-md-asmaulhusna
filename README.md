# SIM Madrasah Asmaul Husna v3.5

Sistem Informasi Manajemen Madrasah & Yayasan Pendidikan dan Sosial Asmaul Husna berbasis Next.js 15, React 19, Drizzle ORM, Turso Cloud, dan Tailwind CSS.

## Pembaruan v3.5 (Mencakup seluruh fitur v3.4)
1. **Rekap Tabel Bulanan Lengkap (Bukan Sekadar Angka) di Setiap Wali Kelas & Bendahara:**
   - Tab baru **`Rekap Bulanan`** di Ruang Wali Kelas (**Kelas A, B, C**) dan tab **`Rekap Bendahara`** di **Menu 6 • Infaq & PHBI** (bisa melihat **Semua Kelas** maupun per kelas).
   - **4 Tampilan Tabel Sebulan:**
     1. **Tabel Lengkap Sebulan** (gabungan Presensi `M/I/S/A` & `%`, progres Tahsin/Iqra, progres Tahfidz/Al-Qur'an + total surat & rata-rata nilai, status infaq, tanggal bayar, metode, dan nominal Rp).
     2. **Matriks Presensi (Tgl 1–31)** dengan kode warna (`M`, `I`, `S`, `A`), penanda akhir pekan, sorotan hari ini, serta total akhir per santri.
     3. **Tabel Tahsin & Tahfidz** (mode *Rekap per Santri* & mode *Log Setoran Harian Sebulan* lengkap dengan multi-surah sekali duduk dan nilai).
     4. **Tabel Infaq & Bayar Hari Ini** lengkap dengan daftar khusus **Sudah Bayar / Diupdate Hari Ini**, total Rp hari ini, total Rp bulan ini, dan sisa belum lunas.
2. **Pencatatan Tanggal, Metode & Nominal Pembayaran Infaq + Riwayat Bulanan:**
   - Menambahkan tabel baru `log_infaq_santri` (tersimpan per santri per bulan `YYYY-MM`, aman saat *Reset Bulan Baru*!) dan kolom tanggal/nominal/metode/catatan di `data_santri` (zona waktu **WIB / Asia/Jakarta**).
   - Kartu santri di **Atur Infaq** kini langsung menampilkan ringkasan **Bayar Hari Ini** beserta daftar nama yang baru diupdate hari ini, badge **`HARI INI`**, tanggal bayar, metode (`Tunai`, `Transfer`, `QRIS`), nominal Rp, serta tombol **`Detail / Tgl`**.
3. **Laporan Mudah ke Bendahara:**
   - **`⬇ Excel (.xlsx)`** — 5 sheet siap olah (`Ringkasan_Bulanan`, `Presensi_Harian`, `Tahsin_Tahfidz`, `Infaq_Bulanan`, `Bayar_Hari_Ini`) dengan kolom angka asli.
   - **`🖨 Cetak A4`** — Pratinjau cetak **A4 Landscape** berkop resmi lengkap dengan kolom tanda tangan **Wali Kelas** dan **Bendahara BKM**.
   - **`📋 Salin WA Bendahara`** — Salin ringkasan rapi siap tempel ke chat Bendahara / Grup Guru.
4. **Seluruh Fitur v3.4 Tetap Tersedia:** Setoran Al-Qur'an sekali duduk lebih dari 2 surat, kolom Nilai + rata-rata otomatis, dan dropdown `RoundedSelect` di seluruh aplikasi (0 `<select>` bawaan browser).

## Cara Upload ke GitHub & Deploy ke Vercel
Ekstrak `sim-madrasah-asmaul-husna-v3.5.zip`, lalu unggah dan timpa file yang berubah ke repositori GitHub Anda (pastikan **3 file baru** ikut diunggah: `RoundedSelect.tsx` jika belum v3.4, `InfaqDetailModal.tsx`, dan `RekapBulananView.tsx`):
1. `src/components/InfaqDetailModal.tsx` *(baru v3.5)*
2. `src/components/RekapBulananView.tsx` *(baru v3.5)*
3. `src/components/RoundedSelect.tsx` *(baru sejak v3.4)*
4. `src/db/schema.ts`
5. `src/lib/constants.ts`
6. `src/app/globals.css`
7. `src/app/api/sim/route.ts`
8. `src/components/RuangKelasWorkspace.tsx`
9. `src/components/InfaqPhbiWorkspace.tsx`
10. `package.json` dan `README.md`
*(Jika repo GitHub Anda sebelumnya masih v3.3, timpa juga `src/app/page.tsx`, `BotWaWorkspace.tsx`, `MasterSimWorkspace.tsx`, `PendaftaranModal.tsx`, `PendaftaranWorkspace.tsx`, dan `SopWorkspace.tsx` dari ZIP ini.)*

Database Turso lama tetap aman: tabel `log_infaq_santri` serta kolom baru pada `data_santri` dan `presensi_capaian` dibuat otomatis saat API berjalan tanpa menghapus data lama.
