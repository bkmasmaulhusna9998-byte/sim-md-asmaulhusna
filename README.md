# SIM Madrasah Asmaul Husna (Full Version)

Sistem Informasi Manajemen Madrasah Asmaul Husna berbasis Next.js 15 App Router, Drizzle ORM, Turso Cloud, dan Tailwind CSS.

## Cara Menjalankan & Deploy ke Vercel

1. Ekstrak file ZIP ini dan buka foldernya di VS Code.
2. Jalankan instalasi paket:
   ```bash
   npm install
   ```
3. Salin `.env.example` menjadi `.env` dan isi `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, serta `ADMIN_MASTER_PIN`.
4. Dorong 13 tabel database ke Turso Cloud:
   ```bash
   npx drizzle-kit push
   ```
5. Jalankan di lokal:
   ```bash
   npm run dev
   ```
6. **Login Bawaan Pertama Kali:**
   - Username: `admin`
   - Password: `asmaulhusna`
