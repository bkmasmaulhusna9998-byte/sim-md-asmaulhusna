# SIM Madrasah Asmaul Husna v3.3

Sistem Informasi Manajemen Madrasah & Yayasan Pendidikan dan Sosial Asmaul Husna berbasis Next.js 15, React 19, Drizzle ORM, Turso Cloud, dan Tailwind CSS.

## Pembaruan v3.3
1. **Poster Carousel Setengah Ukuran & Lebih Bersih:**
   - Di desktop (`lg`), ukuran poster kini tepat **50% lebar (`lg:col-span-6`)** dengan tinggi sekitar **setengahnya (~265px)** tanpa memotong rasio `2.3 : 1`, dan berdampingan rapi dengan 3 kartu aksi (**Masuk Wali Santri**, **Aktivasi Akun**, **Daftar Madrasah**).
   - Transisi diganti menjadi **crossfade halus** bertumpuk sehingga tidak ada tepi slide sebelumnya yang bocor di sisi kiri atau tombol yang terpotong di kanan.
   - Ukuran panah, titik indikator, dan label tombol disesuaikan agar tetap proporsional di HP, tablet, maupun PC.
2. **Pindah Halaman Bersih Saat Menu Atas Diklik:**
   - Poster dan 3 kartu aksi kini hanya tampil di halaman **Dashboard**.
   - Saat mengklik **Masuk Ortu**, **Infaq & PHBI**, **SOP & Peraturan**, atau **Aduan & Saran**, tampilan langsung berpindah bersih ke halaman menu tersebut (dengan transisi *fade* halus dan otomatis menggulir ke atas).

## Cara Upload ke GitHub & Deploy ke Vercel
Ekstrak ZIP v3.3, lalu unggah dan timpa 4 file yang berubah ke repositori GitHub Anda:
1. `src/components/PosterCarousel.tsx`
2. `src/app/page.tsx`
3. `package.json`
4. `README.md`
