# SIM Madrasah Asmaul Husna v2.5 (GitHub & Vercel Ready)

Sistem Informasi Manajemen Madrasah Asmaul Husna berbasis Next.js 15, Drizzle ORM, Turso Cloud, dan Tailwind CSS.
Sudah diperbaiki untuk upload langsung ke GitHub dan deploy otomatis di Vercel tanpa perlu terminal VS Code.

## Cara Upload ke GitHub & Deploy ke Vercel
1. Ekstrak file ZIP ini ke folder kosong.
2. Buat repositori baru yang kosong di GitHub, lalu upload seluruh isi folder hasil ekstrak (bukan file `.zip`-nya).
3. Hubungkan repositori ke **Vercel** dan tambahkan 3 Environment Variables:
   - `TURSO_DATABASE_URL`
   - `TURSO_AUTH_TOKEN`
   - `ADMIN_MASTER_PIN`
4. Klik **Deploy**. Tabel database Turso akan otomatis dibuat saat aplikasi pertama kali dibuka.
5. Login internal awal: username `admin`, password `asmaulhusna`.
