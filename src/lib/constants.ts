export const DAFTAR_MENU_INTERNAL = [
  { id: "1", label: "1. Ikhtisar SIM", short: "Ikhtisar" },
  { id: "2", label: "2. Kelas A", short: "Kelas A" },
  { id: "3", label: "3. Kelas B (Point)", short: "Kelas B" },
  { id: "4", label: "4. Kelas C", short: "Kelas C" },
  { id: "5", label: "5. Bot & Broadcast WA", short: "Bot WA" },
  { id: "6", label: "6. Infaq & PHBI", short: "Infaq & PHBI" },
  { id: "7", label: "7. Master SIM", short: "Master SIM" },
  { id: "8", label: "8. Aduan & Saran", short: "Aduan" },
  { id: "9", label: "9. SOP & Peraturan", short: "SOP" },
  { id: "10", label: "10. Pendaftaran Baru", short: "Pendaftaran" },
];

export const SEMUA_ID_MENU = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];

export const DAFTAR_FONT = [
  "Plus Jakarta Sans",
  "Poppins",
  "Nunito",
  "Inter",
  "Merriweather",
  "Playfair Display",
  "Amiri",
  "JetBrains Mono",
];

export const PILIHAN_BENTUK = [
  { id: "rounded-none", label: "Kotak Tegas (0px)" },
  { id: "rounded-lg", label: "Sudut Halus (8px)" },
  { id: "rounded-2xl", label: "Membulat Standar (16px)" },
  { id: "rounded-3xl", label: "Kapsul Lembut (24px)" },
];

export const TEMA_LATAR_KELAS = [
  { id: "striping-gold-green", label: "Striping Hijau Emas Biru (Default)" },
  { id: "tema-hijau-lembut", label: "Hijau Zamrud Islami" },
  { id: "tema-biru-emas", label: "Biru Safir & Aksen Emas" },
  { id: "tema-emerald-klasik", label: "Krem Kaligrafi Klasik" },
  { id: "tema-polos-bersih", label: "Putih Bersih Minimalis" },
];

export const BANNER_STANDARD_WIDTH = 1150;
export const BANNER_STANDARD_HEIGHT = 500;
export const BANNER_STANDARD_RATIO = "2.3:1";

export const KATEGORI_PHBI_IKLAN = [
  "PHBI",
  "Program Masjid",
  "Santunan",
  "Kegiatan Santri",
  "Iklan / Banner",
];

export const POSTER_PHBI_PRESET = [
  { label: "PHBI — Maulid Nabi (Hijau Emas)", url: "/posters/phbi-maulid-nabi.png", group: "PHBI" },
  { label: "PHBI — Isra' Mi'raj (Biru Safir)", url: "/posters/phbi-isra-miraj.png", group: "PHBI" },
  { label: "PHBI — Ramadhan & Santunan (Krem)", url: "/posters/phbi-ramadhan.png", group: "PHBI" },
  { label: "Iklan — Pendaftaran Santri Baru (Hijau)", url: "/posters/iklan-psb-madrasah.png", group: "IKLAN" },
  { label: "Iklan — Gerakan Infaq Masjid (Krem)", url: "/posters/iklan-infaq-masjid.png", group: "IKLAN" },
];

export const KATEGORI_SOP = [
  "Tata Tertib",
  "Kehadiran & Penjemputan",
  "KBM & Evaluasi",
  "Infaq & PHBI",
  "Adab & Keamanan",
  "Umum",
];

export const HARI_MINGGUAN = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
];

export const MATERI_JADWAL = [
  "Iqra",
  "Hafalan Al-Quran",
  "Doa-Doa Harian",
  "Materi Adab",
  "Libur",
  "Lainnya",
];

export const SURAT_JUZ_30_DAN_UMUM = [
  "Al-Fatihah", "An-Naba", "An-Nazi'at", "'Abasa", "At-Takwir", "Al-Infitar",
  "Al-Mutaffifin", "Al-Insyiqaq", "Al-Buruj", "At-Tariq", "Al-A'la", "Al-Ghasyiyah",
  "Al-Fajr", "Al-Balad", "Asy-Syams", "Al-Lail", "Ad-Duha", "Asy-Syarh", "At-Tin",
  "Al-'Alaq", "Al-Qadr", "Al-Bayyinah", "Az-Zalzalah", "Al-'Adiyat", "Al-Qari'ah",
  "At-Takatsur", "Al-'Asr", "Al-Humazah", "Al-Fil", "Quraisy", "Al-Ma'un",
  "Al-Kautsar", "Al-Kafirun", "An-Nasr", "Al-Lahab", "Al-Ikhlas", "Al-Falaq",
  "An-Nas", "Yasin", "Al-Mulk", "Al-Waqi'ah",
];

export const DOA_HARIAN_KELAS_A = [
  "Doa Sebelum Makan", "Doa Sesudah Makan", "Doa Sebelum Tidur", "Doa Bangun Tidur",
  "Doa Masuk Kamar Mandi", "Doa Keluar Kamar Mandi", "Doa Kedua Orang Tua",
  "Doa Kebaikan Dunia Akhirat", "Doa Sebelum Belajar", "Doa Keluar Rumah",
  "Doa Naik Kendaraan", "Niat Wudhu & Doa Sesudah Wudhu",
];

export function formatWaNumber(raw: string): string {
  const digits = (raw || "").replace(/[^0-9]/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("8")) return "62" + digits;
  return digits;
}

export function formatRupiah(nominal: number | string | undefined | null): string {
  const n = Number(nominal || 0);
  return "Rp " + n.toLocaleString("id-ID");
}
