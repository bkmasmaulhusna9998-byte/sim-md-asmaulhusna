# SIM Madrasah Asmaul Husna v3.0

Sistem Informasi Manajemen Madrasah & Yayasan Pendidikan dan Sosial Asmaul Husna berbasis Next.js 15, React 19, Drizzle ORM, Turso Cloud, dan Tailwind CSS.

## Pembaruan Utama v3.0 (14 Poin Pengembangan)
1. **Kunci Navigasi Saat Login** — tidak bisa pindah antara Portal Umum / Internal sebelum logout.
2. **Desain Box Rounded & Custom Dropdown** — menggantikan tampilan tabel Excel kaku dengan kartu rounded modern & dropdown halus.
3. **QRIS Masjid & Menu Acara PHBI** — termasuk 3 poster editorial bawaan Masjid Asmaul Husna (`Maulid Nabi`, `Isra' Mi'raj`, `Ramadhan Berkah`).
4. **Pengaturan Bot WA Lebih Jelas** — status koneksi, preset Fonnte/Wablas, tombol Lihat Token, salin Webhook URL, tes kirim, dan toggle notifikasi otomatis.
5. **Alert WA Infaq Otomatis** — pengingat sopan ke nomor WA wali santri yang belum lunas (satuan & massal) dengan fallback tautan WhatsApp manual.
6. **Popup Toast & Modal Halus** — seluruh `alert()` / `confirm()` bawaan browser diganti popup halus dari bawah & modal konfirmasi modern.
7. **Responsif HP, Tablet & PC** — layout proporsional tanpa overflow horizontal.
8. **Aktivasi SIM Wali Santri (WA)** — orangtua mendaftarkan nomor WA untuk mendapatkan ID & password utama.
9. **Portal Wali Santri Fokus 5 Menu** — Proses Belajar Ananda, Capaian, Kehadiran, Infaq, dan Saran & Kritik.
10. **Pendaftaran Santri Baru + Scroll Wajib Peraturan** — tombol Setuju & Simpan baru aktif setelah peraturan di-scroll sampai bawah, dengan notifikasi ke grup guru sesuai wali kelas.
11. **Menu 9 SOP & Poster Geser 3 Lembar** — SOP dapat di-publish ke Portal Umum; tombol header khusus `Login Internal`, sedangkan login orangtua & daftar berada di Dashboard depan.
12. **Logo Resmi Madrasah Asmaul Husna** — terpasang otomatis sebagai logo header, favicon, poster, dan kop surat.
13. **Surat Izin & Persetujuan Versi Cetak A4** — lengkap dengan Kop Surat resmi, logo, biodata, dan tanda tangan.
14. **Enter untuk Login** — seluruh form login mendukung submit menggunakan tombol Enter.

## Cara Upload ke GitHub & Deploy ke Vercel
1. Ekstrak ZIP ini ke folder kosong.
2. Upload seluruh isi folder ke repositori GitHub Anda (jika menimpa repo lama, pastikan folder `public/` ikut terunggah!).
3. Pastikan 3 Environment Variables di Vercel sudah terisi: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `ADMIN_MASTER_PIN`.
4. Deploy otomatis berjalan. Database Turso lama Anda aman—tabel & kolom baru dibuat otomatis tanpa menghapus data lama.
