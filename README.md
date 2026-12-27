# SIM Madrasah Asmaul Husna v3.2

Sistem Informasi Manajemen Madrasah & Yayasan Pendidikan dan Sosial Asmaul Husna berbasis Next.js 15, React 19, Drizzle ORM, Turso Cloud, dan Tailwind CSS.

## Pembaruan v3.2
1. **Ganti Label ke `Aktivasi Akun`:** Tombol di halaman depan, tautan login orangtua, modal aktivasi, toast konfirmasi, serta pesan WA otomatis diseragamkan menjadi **Aktivasi Akun**.
2. **Posisi Menu Portal Umum di Atas Iklan:** Bar menu **Dashboard | Masuk Ortu | Infaq & PHBI | SOP & Peraturan | Aduan & Saran** dipindahkan ke bagian paling atas tepat di bawah header, di atas slider iklan/poster.
3. **Hapus Garis 5px di Atas Header:** Garis *striping* hijau-emas-biru dihapus dari `layout.tsx` dan `globals.css`.
4. **Latar Belakang Wavy Halus:** Menggunakan lapisan gelombang (*wave*) SVG responsif berwarna hijau tua, biru safir, dan aksen emas tipis di atas latar krem hangat (`#F6F5EE`) — tetap bersih dan otomatis putih polos saat mencetak Surat Persetujuan A4.

## Cara Upload ke GitHub & Deploy ke Vercel
Ekstrak ZIP v3.2, lalu unggah dan timpa 6 file yang berubah ke repositori GitHub Anda:
1. `src/app/layout.tsx`
2. `src/app/globals.css`
3. `src/app/page.tsx`
4. `src/components/AktivasiOrtuModal.tsx`
5. `src/app/api/sim/route.ts`
6. `package.json` (dan `README.md`)
