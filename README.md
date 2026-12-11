# SIM MADRASAH ASMAUL HUSNA

Sistem Informasi Manajemen TPA / Madrasah Asmaul Husna (Next.js + Turso + GitHub + Netlify).

## Cara Upload ke GitHub & Deploy ke Netlify
1. Ekstrak file ZIP ini (`sim-madrasah-asmaul-husna-github.zip`).
2. Buat repository baru di GitHub (`sim-madrasah-asmaul-husna`).
3. Klik **uploading an existing file**, lalu unggah **seluruh isi folder** `sim-madrasah-asmaul-husna` (`src`, `public`, `package.json`, `netlify.toml`, `next.config.ts`, `tailwind.config.ts`, `tsconfig.json`, `drizzle.config.ts`, `postcss.config.mjs`, `.gitignore`, `.env.example`).
4. Masuk ke [app.netlify.com](https://app.netlify.com) -> **Add new site** -> **Import an existing project** -> pilih **GitHub** -> pilih `sim-madrasah-asmaul-husna`.
5. Tambahkan **Environment Variables**:
   - `TURSO_DATABASE_URL` = URL database Turso Anda
   - `TURSO_AUTH_TOKEN` = Token database Turso Anda
6. Klik **Deploy**.
