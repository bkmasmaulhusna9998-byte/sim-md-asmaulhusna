# SIM Madrasah Asmaul Husna v3.1

Sistem Informasi Manajemen Madrasah & Yayasan Pendidikan dan Sosial Asmaul Husna berbasis Next.js 15, React 19, Drizzle ORM, Turso Cloud, dan Tailwind CSS.

## Pembaruan v3.1
1. **Tab `Atur Infaq` di Setiap Kelas (A, B, C):**
   - Wali kelas bisa langsung menandai santri **Lunas / Belum Lunas**, mencari/filter santri, mengirim **Alert WA** (satuan/massal dengan fallback tautan WhatsApp manual), menekan **Reset Bulan Baru**, serta mengatur rekening, nominal, dan QRIS kelasnya langsung dari ruang kelas.
2. **Sinkronisasi Otomatis Kelas di Menu Upload Master SIM:**
   - Saat memilih **Kelas A / B / C** di bagian atas upload, daftar data santri di bagian bawah otomatis berpindah ke kelas yang sama beserta indikator jumlah santri di tiap kelas.
3. **Manajemen Acara PHBI & Iklan Banner Standar SIM (`1150 × 500 px`, rasio `2.3 : 1`):**
   - Tersedia tombol **`+ Tambah Acara PHBI`** dan **`+ Tambah Iklan Banner`**.
   - Upload gambar langsung dari HP/PC otomatis dirapikan & dikompresi ke ukuran standar **`1150 × 500 px`** dengan pilihan mode **`Penuh (Crop Rapi — Atas/Tengah/Bawah)`** atau **`Utuh (Tidak Terpotong)`**, plus live preview, pengatur urutan slide (`▲` / `▼`), link tujuan opsional, dan 2 preset iklan baru (`Penerimaan Santri Baru` & `Gerakan Infaq Masjid`).
4. **SOP & Tata Tertib Model Hybrid (Teks + Lampiran PDF Opsional):**
   - Teks langsung tetap menjadi isi utama (untuk fitur wajib-scroll persetujuan pendaftaran dan Kop Surat A4), ditambah kolom opsional **Link Lampiran PDF Resmi (Google Drive / URL)** jika ingin melampirkan dokumen bertanda tangan.

## Cara Upload ke GitHub & Deploy ke Vercel
1. Ekstrak file ZIP ini ke folder kosong.
2. Upload seluruh isi folder ke repositori GitHub Anda (pastikan folder `public/posters/` ikut terunggah!).
3. Pastikan 3 Environment Variables di Vercel sudah terisi: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `ADMIN_MASTER_PIN`.
4. Deploy otomatis berjalan. Database Turso lama Anda aman—kolom baru ditambahkan otomatis tanpa menghapus data yang ada.
