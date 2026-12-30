# SIM Madrasah Asmaul Husna v3.7

Sistem Informasi Manajemen Madrasah & Yayasan Pendidikan dan Sosial Asmaul Husna berbasis Next.js 15, React 19, Drizzle ORM, Turso Cloud, dan Tailwind CSS (melanjutkan seluruh fitur **v3.5 & v3.6** + pembaruan **v3.7**).

## Pembaruan v3.7 (Pembagian Santri Khusus Kelas A Kecil & Kelas A Besar)
1. **Tab Baru `Bagi A Kecil/Besar` di Ruang Wali Kelas A (+ Tombol di Master SIM):**
   - Tampilan terpisah yang rapi untuk **`Belum Diatur`**, **`Kelas A Kecil`**, dan **`Kelas A Besar`** lengkap dengan hitungan jumlah santri masing-masing dan kolom pencarian.
   - **Pindah 1-klik** (`A Kecil`, `A Besar`, atau `↺` kembalikan ke *Belum Diatur*) langsung di setiap nama santri.
   - **Pindah Massal (Multi-Select):** centang beberapa santri (atau tekan `Pilih Semua` per kelompok), lalu pindahkan sekaligus ke **`A Kecil`** atau **`A Besar`**.
   - **Export Excel Pembagian** (`Pembagian_Santri_Kelas_A_Kecil_Besar.xlsx`) terurut rapi per sub-kelas.
2. **Tombol Cepat Langsung di Kartu Santri & Dropdown `RoundedSelect`:**
   - Di tab **`Data Santri` (Kelas A)** dan **Master SIM → `2. Upload & Kelola Santri` (Kelas A)**, setiap kartu santri kini dilengkapi tombol pilihan cepat **`A Kecil` | `A Besar`**.
   - Modal **`+ Tambah Santri` / `Edit Data`** khusus Kelas A memakai dropdown `RoundedSelect` (`A Kecil`, `A Besar`, `Belum Diatur`) — termasuk perbaikan di Master SIM yang sebelumnya belum menampilkan field edit Sub-Kelas.
3. **Normalisasi & Sinkronisasi Lintas Modul (`Presensi`, `Impor Excel`, `Rekap Bulanan`, `Portal Ortu`):**
   - Data impor lama yang `Sub_Kelas`-nya kosong atau berisi `"Kelas A"` tidak lagi otomatis dianggap `A Kecil`, melainkan masuk daftar **`Belum Diatur`** sehingga wali kelas tahu persis santri mana yang perlu dibagi.
   - Re-impor file Excel dengan kolom `Sub_Kelas` kosong tidak akan menimpa pembagian `A Kecil` / `A Besar` yang sudah ditetapkan guru.
   - Filter **`Belum Diatur`** ditambahkan di `Presensi & Capaian`, `Data Santri`, `Master SIM`, dan `Rekap Bulanan` agar tidak ada santri yang tersembunyi.
4. **API Baru di `src/app/api/sim/route.ts`:**
   - `SET_SUB_KELAS_A` (ubah 1 santri Kelas A) & `BULK_SET_SUB_KELAS_A` (ubah banyak santri Kelas A sekaligus), keduanya dilindungi validasi `verifyWaliKelasAccess`.

## Seluruh Fitur v3.5 & v3.6 Tetap Utuh
Wali kelas kelola santri lengkap, akun orang tua mandiri (ubah username & password pribadi dengan hash `scrypt$`), master mata pelajaran manual, jadwal multi-slot semua kelas + 6 desain poster unik (PNG 1080×1350 & PDF A4), Rekap Bulanan 5-sheet, Log Infaq, Multi-surah setoran + Nilai, Bot WA, Infaq & PHBI, SOP, dan Pendaftaran Santri Baru.

## Cara Upload ke GitHub & Deploy ke Vercel
Ekstrak `sim-madrasah-asmaul-husna-v3.7.zip`, lalu unggah dan timpa file berikut ke repositori GitHub Anda (tanpa ubah database/env/dependency):
- **1 File Baru v3.7:**
  1. `src/components/PembagianKelasAPanel.tsx`
- **File yang Diperbarui dari v3.6:**
  1. `package.json`
  2. `src/lib/constants.ts`
  3. `src/app/api/sim/route.ts`
  4. `src/components/RuangKelasWorkspace.tsx`
  5. `src/components/MasterSimWorkspace.tsx`
  6. `src/components/RekapBulananView.tsx`
  7. `src/app/page.tsx`
  8. `README.md`
