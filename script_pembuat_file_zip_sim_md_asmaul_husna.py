#!/usr/bin/env python3
# ==============================================================================
# SCRIPT PEMBUAT FILE ZIP SIAP GITHUB — PROYEK SIM MD ASMAUL HUSNA
# ==============================================================================
# Kegunaan:
#   Mengemas file proyek SIM MD Asmaul Husna menjadi arsip .zip yang bersih
#   dan langsung siap diunggah atau di-push ke repository GitHub (serta
#   siap deploy ke Vercel / GitHub Pages).
#
# Isi otomatis di dalam file ZIP:
#   - index.html      (diambil otomatis dari sim_md_asmaul_husna.html)
#   - README.md       (dokumentasi proyek & daftar akun demo untuk GitHub)
#   - .gitignore      (mencegah file sampah masuk ke GitHub)
#   - vercel.json     (konfigurasi routing statis untuk Vercel)
#
# Cara menjalankan:
#   1. Simpan file ini di folder yang sama dengan "sim_md_asmaul_husna.html".
#   2. Jalankan di terminal / Command Prompt:
#        python buat_zip.py
# ==============================================================================

import os
import sys
import zipfile
from datetime import datetime
from pathlib import Path

# Daftar folder & file yang dikecualikan agar repository GitHub tetap bersih
EXCLUDED_DIRS = {
    ".git",
    "node_modules",
    ".vercel",
    "__pycache__",
    ".vscode",
    ".idea",
}

EXCLUDED_FILES = {
    ".DS_Store",
    "Thumbs.db",
    ".env",
    ".env.local",
    "buat_zip.py",              # Jangan ikutkan script pembuat ZIP ke repo GitHub
    "materi_ngaji_hari_ini.md", # Jangan ikutkan catatan pribadi mengajar
}

EXCLUDED_EXTENSIONS = {".zip", ".log", ".tmp"}

# Template file standar GitHub (otomatis dimasukkan ke ZIP jika belum ada di folder)
DEFAULT_GITIGNORE = """# File Sistem & Editor
.DS_Store
Thumbs.db
.vscode/
.idea/

# Environment & Dependencies
.env
.env.local
node_modules/
.vercel/

# Arsip & Log
*.zip
*.log
*.tmp
"""

DEFAULT_README = """# SIM MD Asmaul Husna

Sistem Informasi Manajemen (SIM) Madrasah Diniyah **Asmaul Husna** berbasis web dengan 3 portal terintegrasi (*real-time* melalui `localStorage`).

## Fitur Utama
1. **Portal Orangtua** (Login dengan Nama Santri + PIN):
   - Memantau perkembangan Iqro, Hafalan, dan Mutabaah harian anak.
   - Melihat riwayat kehadiran (Hadir, Sakit, Izin, Alpa).
   - Lembar Kontrol Infaq 12 bulan lengkap dengan info rekening khusus sesuai kelas & konfirmasi pembayaran.
   - Khusus **Kelas B**: Melihat perolehan Poin & **Klasemen Peringkat Kelas B**.
2. **Portal Guru (Kelas A, B, C)** (Akses terkunci sesuai kelas akun):
   - Input cepat format **List Kiri – Aksi Kanan** untuk Presensi, Iqro, Hafalan, dan Mutabaah.
   - Khusus **Guru Kelas B**: Input Poin Kuis Mingguan, Poin Menulis (Jumat & Sabtu), serta Podium & Tabel Klasemen Peringkat.
3. **Portal Admin**:
   - Mengelola Infaq (rekening bank berbeda per kelas A/B/C & Cash) serta filter santri yang belum masuk di lembar kontrol orangtua.
   - Manajemen Data Santri, PIN Orangtua, dan Akun Guru/Admin.
   - Manajemen Kurikulum (Iqro, Hafalan, Mutabaah) per kelas A, B, C.

## Akun Demo
- **Admin:** `admin` / `admin123`
- **Guru Kelas A:** `guru.a` / `guru123`
- **Guru Kelas B:** `guru.b` / `guru123`
- **Guru Kelas C:** `guru.c` / `guru123`
- **Orangtua (Contoh Kelas B):** `Ahmad Fauzan` / PIN `1234`

## Cara Deploy
- **GitHub Pages:** Masuk ke *Settings → Pages → Branch: main → Save*.
- **Vercel:** Impor repository ini di [vercel.com](https://vercel.com), langsung klik **Deploy**.
"""

DEFAULT_VERCEL_JSON = """{
  "cleanUrls": true,
  "trailingSlash": false
}
"""

# ==============================================================================
# Kegunaan:
#   Mengemas seluruh file proyek di folder ini menjadi satu file .zip yang rapi,
#   siap dibagikan, dicadangkan (backup), atau diunggah ke hosting/GitHub.
#
# Cara menjalankan:
#   1. Simpan file ini di folder yang sama dengan "sim_md_asmaul_husna.html".
#   2. Jalankan di terminal / Command Prompt:
#        python buat_zip.py
# ==============================================================================

import os
import sys
import zipfile
from datetime import datetime
from pathlib import Path

# Daftar folder & file yang dikecualikan agar arsip ZIP tetap bersih dan ringan
EXCLUDED_DIRS = {
    ".git",
    "node_modules",
    ".vercel",
    "__pycache__",
    ".vscode",
    ".idea",
}

EXCLUDED_FILES = {
    ".DS_Store",
    "Thumbs.db",
    ".env",
    ".env.local",
}

EXCLUDED_EXTENSIONS = {".zip", ".log", ".tmp"}


def format_ukuran(size_bytes: int) -> str:
    """Mengubah ukuran byte menjadi format yang mudah dibaca (B, KB, MB)."""
    if size_bytes < 1024:
        return f"{size_bytes} B"
    if size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.2f} KB"
    return f"{size_bytes / (1024 * 1024):.2f} MB"


def buat_arsip_zip_github(folder_sumber: Path, nama_prefix: str = "sim_md_asmaul_husna_github") -> Path:
    """
    Mengemas file proyek ke dalam file ZIP yang bersih dan siap push ke GitHub.
    Secara otomatis menyertakan index.html, README.md, .gitignore, dan vercel.json
    di dalam arsip ZIP apabila file tersebut belum tersedia di folder lokal.
    """
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    output_zip = folder_sumber / f"{nama_prefix}_{timestamp}.zip"
    file_tercatat = set()

    try:
        with zipfile.ZipFile(output_zip, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
            file_utama = folder_sumber / "sim_md_asmaul_husna.html"

            # 1. Masukkan seluruh file proyek yang valid (kecuali file terlarang/pribadi)
            for root, dirs, files in os.walk(folder_sumber):
                dirs[:] = [d for d in dirs if d not in EXCLUDED_DIRS]

                for nama_file in files:
                    path_lengkap = Path(root) / nama_file

                    if path_lengkap.resolve() == output_zip.resolve():
                        continue
                    if nama_file in EXCLUDED_FILES or path_lengkap.suffix.lower() in EXCLUDED_EXTENSIONS:
                        continue

                    path_relatif = path_lengkap.relative_to(folder_sumber).as_posix()
                    zf.write(path_lengkap, arcname=path_relatif)
                    file_tercatat.add(path_relatif)
                    print(f"  [+] Menambahkan: {path_relatif}")

            # 2. Pastikan index.html selalu ada agar langsung jalan di GitHub Pages & Vercel
            if "index.html" not in file_tercatat and file_utama.exists():
                zf.write(file_utama, arcname="index.html")
                file_tercatat.add("index.html")
                print("  [+] Menambahkan otomatis: index.html (salinan dari sim_md_asmaul_husna.html)")

            # 3. Tambahkan file pendukung standar GitHub jika belum ada di folder
            file_standar_github = {
                ".gitignore": DEFAULT_GITIGNORE,
                "README.md": DEFAULT_README,
                "vercel.json": DEFAULT_VERCEL_JSON,
            }

            for nama_standar, isi_default in file_standar_github.items():
                if nama_standar not in file_tercatat:
                    zf.writestr(nama_standar, isi_default)
                    file_tercatat.add(nama_standar)
                    print(f"  [+] Membuat otomatis di dalam ZIP: {nama_standar}")

        ukuran_akhir = output_zip.stat().st_size
        print("\n============================================================")
        print("  SELESAI! File ZIP siap GitHub berhasil dibuat.")
        print(f"  Nama File  : {output_zip.name}")
        print(f"  Total File : {len(file_tercatat)} file")
        print(f"  Ukuran     : {format_ukuran(ukuran_akhir)}")
        print("============================================================")
        tampilkan_panduan_push_github(output_zip.name)
        return output_zip

    except PermissionError as err:
        print(f"\n[GALAT] Izin akses ditolak saat membuat ZIP: {err}")
        sys.exit(1)
    except OSError as err:
        print(f"\n[GALAT] Terjadi kesalahan sistem file: {err}")
        sys.exit(1)
    except Exception as err:
        print(f"\n[GALAT] Gagal membuat file ZIP: {err}")
        sys.exit(1)


def tampilkan_panduan_push_github(nama_zip: str) -> None:
    """Menampilkan langkah singkat mengunggah/push isi ZIP ke GitHub."""
    print("\nLANGKAH PUSH / UPLOAD KE GITHUB:")
    print("Catatan: GitHub tidak otomatis mengekstrak file .zip, jadi ekstrak dulu isinya.\n")
    print("Cara A — Lewat Terminal (Git Push):")
    print(f"  1. Ekstrak '{nama_zip}' ke folder baru, lalu masuk ke folder tersebut.")
    print("  2. Jalankan perintah berikut:")
    print("       git init")
    print("       git add .")
    print('       git commit -m "Initial commit SIM MD Asmaul Husna"')
    print("       git branch -M main")
    print("       git remote add origin https://github.com/USERNAME/sim-md-asmaul-husna.git")
    print("       git push -u origin main\n")
    print("Cara B — Tanpa Terminal (Upload di Web GitHub):")
    print(f"  1. Ekstrak '{nama_zip}' di komputer/HP Anda.")
    print("  2. Buka repository baru di https://github.com/new")
    print("  3. Klik 'uploading an existing file' -> seret semua file hasil ekstrak")
    print("     (index.html, README.md, .gitignore, vercel.json) -> klik 'Commit changes'.")


if __name__ == "__main__":
    print("============================================================")
    print("  Pembuat File ZIP Siap GitHub — SIM MD Asmaul Husna")
    print("============================================================")
    folder_sekarang = Path.cwd()
    buat_arsip_zip_github(folder_sekarang)