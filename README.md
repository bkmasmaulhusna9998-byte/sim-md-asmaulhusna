# SIM Madrasah Asmaul Husna v3.10

Sistem Informasi Manajemen Madrasah & Yayasan Pendidikan dan Sosial Asmaul Husna berbasis Next.js 15, React 19, Drizzle ORM, Turso Cloud, dan Tailwind CSS (melanjutkan seluruh fitur **v3.5–v3.9** + pembaruan **v3.10**).

## Pembaruan v3.10 (Tanggal Bayar Infaq Otomatis & Pelunasan Bulan Sebelumnya)
1. **Tanggal Bayar Selalu Muncul Jelas Saat Status LUNAS di Hari Tersebut:**
   - Setiap pencatatan `LUNAS` (dari **Atur Infaq**, **Tabel Rekap Infaq**, **Infaq & PHBI**, maupun form **Edit Data Santri**) kini otomatis menyimpan tanggal bayar WIB hari tersebut (`YYYY-MM-DD`, tampil sebagai `1 Jan 2027`) ke `log_infaq_santri` dan `data_santri`.
   - Untuk data lama sebelum v3.5 yang berstatus `LUNAS` tanpa tanggal bayar, kolom **`Tgl Bayar`** kini menampilkan tombol klik langsung **`📅 Isi Tgl`** beserta tombol massal **`📅 Catat Tgl Hari Ini`** (`SYNC_LEGACY_INFAQ_DATE`) agar seluruh tanggal bayar langsung rapi tanpa tulisan statis `"Tercatat"`.
   - Memperbaiki logika pergantian bulan di `resolveInfaqRecordForMonth()` sehingga pembayaran bulan lalu yang sudah memiliki tanggal tidak terbawa keliru menjadi `LUNAS` di bulan baru.
2. **Memunculkan Bulan Sebelumnya untuk Langsung Dilunasi:**
   - **Ruang Wali Kelas → `Atur Infaq`** dan **Menu 6 → `Infaq & PHBI`** kini dilengkapi **Pemilih Bulan (`‹ [Bulan] ›`)** + **tombol pintas 3 bulan sebelumnya** (lengkap dengan lencana jumlah santri belum lunas).
   - **Tabel Rekap Infaq** (`Rekap Bulanan` & `Rekap Bendahara`) kini memiliki kolom **`Bulan Sebelumnya`** berisi 3 chip interaktif (`Okt 26`, `Nov 26`, `Des 26`) dan setiap kartu santri di **`Atur Infaq`** / **`Infaq & PHBI`** juga menampilkan baris chip **`Bln lalu:`** — klik bulan yang berwarna oranye (`Belum`) untuk langsung melunasi bulan tersebut dengan tanggal bayar hari ini!
   - Tabel **`Sudah Bayar / Selesai Diupdate Hari Ini`** kini mencatat semua pelunasan yang terjadi hari ini lintas bulan (termasuk pelunasan bulan sebelumnya) lengkap dengan label **`Untuk Bulan`** dan **`Tgl Bayar`**.
   - Kolom **`Aksi` (`✓ Lunas` & `Detail`)** pada Tabel Rekap Infaq dibuat *sticky* di sisi kanan agar tidak terpotong di layar sempit.
   - **Portal Orang Tua → Tab `Infaq`** kini menampilkan tanggal bayar bulan berjalan beserta **Riwayat Infaq 3 Bulan Sebelumnya**.

## Cara Upload ke GitHub & Deploy ke Vercel
Ekstrak `sim-madrasah-asmaul-husna-v3.10.zip`, lalu unggah dan timpa 9 file yang berubah ke repositori GitHub Anda (tanpa ubah database/env/dependency):
1. `package.json`
2. `src/lib/constants.ts`
3. `src/app/api/sim/route.ts`
4. `src/components/InfaqDetailModal.tsx`
5. `src/components/RekapBulananView.tsx`
6. `src/components/RuangKelasWorkspace.tsx`
7. `src/components/InfaqPhbiWorkspace.tsx`
8. `src/app/page.tsx`
9. `README.md`
