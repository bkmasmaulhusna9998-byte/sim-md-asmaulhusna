# SIM Madrasah Asmaul Husna v2.6 (Presensi Ringkas)

Sistem Informasi Manajemen Madrasah Asmaul Husna berbasis Next.js 15, Drizzle ORM, Turso Cloud, dan Tailwind CSS.

## Pembaruan v2.6
- Presensi ringkas 1 baris per santri untuk Kelas A, B, dan C (`M` Masuk, `I` Izin, `S` Sakit, `A` Alpa) + tombol **Tandai Semua Masuk** & **Simpan Semua Presensi**.
- Sistem **Poin harian** & **Klasemen Point** khusus **Kelas B** saja (Kelas A & C bersih tanpa poin).
- Input **Iqra** (1 dropdown baris `FULL 1 Halaman`, rentang `1-2` s/d `6-8`, atau ketik manual) & **Al-Qur'an** (Juz, Surat, Ayat + tombol `★ FULL`) yang simpel dengan pemilih cepat materi (`Iqra` / `Al-Qur'an` / `Doa / Adab`).
- Auto-update data jika tanggal yang sama disimpan ulang (tidak menggandakan presensi atau poin).

## Cara Upload ke GitHub & Deploy ke Vercel
1. Ekstrak file ZIP ini ke folder kosong.
2. Upload seluruh isi folder hasil ekstrak ke repositori GitHub Anda (timpa file lama atau gunakan repositori baru).
3. Pastikan 3 Environment Variables di Vercel sudah terisi: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `ADMIN_MASTER_PIN`.
4. Vercel akan otomatis build dan deploy ulang.
