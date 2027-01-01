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

export interface QuranSetoranItem {
  quranJuz: string;
  quranSurat: string;
  quranAyat: string;
  nilai?: string;
}

export const PILIHAN_NILAI = [
  { value: "", label: "Belum Dinilai" },
  { value: "100 (A+)", label: "100 • A+ (Mumtaz Istimewa)" },
  { value: "95 (A)", label: "95 • A (Mumtaz)" },
  { value: "90 (A-)", label: "90 • A- (Mumtaz)" },
  { value: "85 (B+)", label: "85 • B+ (Jayyid Jiddan)" },
  { value: "80 (B)", label: "80 • B (Jayyid)" },
  { value: "75 (B-)", label: "75 • B- (Cukup Baik)" },
  { value: "70 (C)", label: "70 • C (Maqbul / Cukup)" },
  { value: "65 (C-)", label: "65 • C- (Perlu Murojaah)" },
  { value: "60 (D)", label: "60 • D (Ulang Setoran)" },
  { value: "MANUAL", label: "Ketik angka manual (0-100)..." },
];

export function extractScoreNumber(raw?: string): number | null {
  if (!raw) return null;
  const m = String(raw).match(/(\d+(?:\.\d+)?)/);
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isFinite(n) || n < 0 || n > 100) return null;
  return n;
}

export function formatScoreWithPredikat(score: number): string {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  if (s >= 98) return `${s} (A+)`;
  if (s >= 93) return `${s} (A)`;
  if (s >= 88) return `${s} (A-)`;
  if (s >= 83) return `${s} (B+)`;
  if (s >= 78) return `${s} (B)`;
  if (s >= 73) return `${s} (B-)`;
  if (s >= 68) return `${s} (C)`;
  if (s >= 63) return `${s} (C-)`;
  return `${s} (D)`;
}

export function computeAverageNilai(items: { nilai?: string }[]): string {
  const nums = items
    .map((x) => extractScoreNumber(x.nilai))
    .filter((n): n is number => n !== null);
  if (nums.length === 0) {
    const firstNonEmpty = items.find((x) => x.nilai && x.nilai.trim())?.nilai?.trim();
    return firstNonEmpty || "";
  }
  const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
  return formatScoreWithPredikat(avg);
}

export function parseQuranList(pr: any): QuranSetoranItem[] {
  if (!pr) return [];
  if (pr.quranList && typeof pr.quranList === "string" && pr.quranList.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(pr.quranList);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
          .filter((x: any) => x && (x.quranSurat || x.surat))
          .map((x: any) => ({
            quranJuz: String(x.quranJuz || x.juz || "Juz 30"),
            quranSurat: String(x.quranSurat || x.surat || "An-Naba"),
            quranAyat: String(x.quranAyat ?? x.ayat ?? ""),
            nilai: String(x.nilai || ""),
          }));
      }
    } catch {
      // fall back to legacy single-surah fields
    }
  }
  if (pr.quranSurat || pr.quranAyat) {
    return [
      {
        quranJuz: String(pr.quranJuz || "Juz 30"),
        quranSurat: String(pr.quranSurat || "Al-Qur'an"),
        quranAyat: String(pr.quranAyat || ""),
        nilai: String(pr.nilai || ""),
      },
    ];
  }
  return [];
}

export const METODE_INFAQ = [
  { value: "Tunai", label: "Tunai (Cash)" },
  { value: "Transfer", label: "Transfer Bank" },
  { value: "QRIS", label: "QRIS" },
];

export const NAMA_BULAN_INDO = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export function getTodayWib(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    const now = new Date();
    const wib = new Date(now.getTime() + 7 * 3600000);
    return wib.toISOString().slice(0, 10);
  }
}

export function getCurrentMonthWib(): string {
  return getTodayWib().slice(0, 7);
}

export function getTimestampWib(): string {
  try {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date());
    // "27/12/2026, 19:50" -> "2026-12-27 19:50 WIB"
    const m = fmt.match(/(\d{2})\/(\d{2})\/(\d{4}),?\s*(\d{2}:\d{2})/);
    if (m) return `${m[3]}-${m[2]}-${m[1]} ${m[4]} WIB`;
  } catch {}
  return `${getTodayWib()} WIB`;
}

export function formatBulanIndo(ym: string): string {
  const m = String(ym || "").match(/^(\d{4})-(\d{2})$/);
  if (!m) return ym || "";
  const idx = Math.max(0, Math.min(11, Number(m[2]) - 1));
  return `${NAMA_BULAN_INDO[idx]} ${m[1]}`;
}

export function formatTanggalIndo(isoDate?: string, short = false): string {
  if (!isoDate) return "—";
  const m = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(isoDate);
  const idx = Math.max(0, Math.min(11, Number(m[2]) - 1));
  const bln = short ? NAMA_BULAN_INDO[idx].slice(0, 3) : NAMA_BULAN_INDO[idx];
  return `${Number(m[3])} ${bln} ${m[1]}`;
}

export function getDaysInMonth(ym: string): number {
  const m = String(ym || "").match(/^(\d{4})-(\d{2})$/);
  if (!m) return 30;
  return new Date(Number(m[1]), Number(m[2]), 0).getDate();
}

export function shiftMonth(ym: string, delta: number): string {
  const m = String(ym || "").match(/^(\d{4})-(\d{2})$/);
  if (!m) return getCurrentMonthWib();
  const d = new Date(Number(m[1]), Number(m[2]) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function isWeekendDay(ym: string, day: number): boolean {
  const m = String(ym || "").match(/^(\d{4})-(\d{2})$/);
  if (!m) return false;
  const dow = new Date(Number(m[1]), Number(m[2]) - 1, day).getDay();
  return dow === 0 || dow === 6;
}

export function formatBulanSingkat(ym: string): string {
  const m = String(ym || "").match(/^(\d{4})-(\d{2})$/);
  if (!m) return ym || "";
  const idx = Math.max(0, Math.min(11, Number(m[2]) - 1));
  return `${NAMA_BULAN_INDO[idx].slice(0, 3)} ${m[1].slice(2)}`;
}

export function getPreviousMonths(baseYm: string, count = 3): string[] {
  const arr: string[] = [];
  for (let i = count; i >= 1; i--) {
    arr.push(shiftMonth(baseYm, -i));
  }
  return arr;
}

export function resolveInfaqRecordForMonth(
  santri: any,
  infaqLog: any[],
  bulan: string,
  defaultNominal = 50000
): {
  status: "LUNAS" | "BELUM";
  tanggalBayar: string;
  nominal: number;
  metode: string;
  catatan: string;
  updatedBy: string;
  updatedAt: string;
  isLegacyNoDate: boolean;
  isFromLog: boolean;
} {
  const currentBulan = getCurrentMonthWib();
  const matched = (infaqLog || []).find(
    (l: any) => Number(l.santriId) === Number(santri.id) && l.bulan === bulan
  );
  if (matched) {
    const isLunas = matched.status === "LUNAS";
    const updatedDateFallback =
      typeof matched.updatedAt === "string" && /^\d{4}-\d{2}-\d{2}/.test(matched.updatedAt)
        ? matched.updatedAt.slice(0, 10)
        : "";
    const resolvedDate = isLunas ? (matched.tanggalBayar || updatedDateFallback) : "";
    return {
      status: isLunas ? "LUNAS" : "BELUM",
      tanggalBayar: resolvedDate,
      nominal: isLunas ? Number(matched.nominal || defaultNominal) : 0,
      metode: isLunas ? (matched.metode || "Tunai") : "",
      catatan: matched.catatan || "",
      updatedBy: matched.updatedBy || "",
      updatedAt: matched.updatedAt || "",
      isLegacyNoDate: isLunas && !resolvedDate,
      isFromLog: true,
    };
  }
  const legacyDate = String(santri.tanggalBayarInfaq || "").trim();
  if (santri.statusInfaqBulanIni === "LUNAS") {
    if (legacyDate && legacyDate.startsWith(bulan)) {
      return {
        status: "LUNAS",
        tanggalBayar: legacyDate,
        nominal: Number(santri.nominalBayarInfaq || defaultNominal),
        metode: santri.metodeInfaq || "Tunai",
        catatan: santri.catatanInfaq || "",
        updatedBy: "",
        updatedAt: "",
        isLegacyNoDate: false,
        isFromLog: false,
      };
    }
    if (!legacyDate && bulan === currentBulan) {
      return {
        status: "LUNAS",
        tanggalBayar: "",
        nominal: Number(santri.nominalBayarInfaq || defaultNominal),
        metode: santri.metodeInfaq || "",
        catatan: santri.catatanInfaq || "",
        updatedBy: "",
        updatedAt: "",
        isLegacyNoDate: true,
        isFromLog: false,
      };
    }
  }
  return {
    status: "BELUM",
    tanggalBayar: "",
    nominal: 0,
    metode: "",
    catatan: "",
    updatedBy: "",
    updatedAt: "",
    isLegacyNoDate: false,
    isFromLog: false,
  };
}
// ===================== v3.6: AKUN ORTU MANDIRI, MAPEL MANUAL & DESAIN JADWAL UNIK =====================

export const DEFAULT_MAPEL_LIST = [
  { nama: "Iqra / Baca Tulis Al-Qur'an", singkatan: "BTQ", kelasTarget: "SEMUA", urutan: 1 },
  { nama: "Hafalan Al-Qur'an (Tahfidz)", singkatan: "THF", kelasTarget: "SEMUA", urutan: 2 },
  { nama: "Tahsin & Tajwid", singkatan: "TAJ", kelasTarget: "SEMUA", urutan: 3 },
  { nama: "Doa-Doa Harian", singkatan: "DOA", kelasTarget: "SEMUA", urutan: 4 },
  { nama: "Akidah Akhlak / Adab", singkatan: "AA", kelasTarget: "SEMUA", urutan: 5 },
  { nama: "Fiqih Ibadah & Praktik Sholat", singkatan: "FQH", kelasTarget: "SEMUA", urutan: 6 },
  { nama: "Bahasa Arab Dasar", singkatan: "BAR", kelasTarget: "SEMUA", urutan: 7 },
  { nama: "Menulis Arab / Pegon", singkatan: "PGN", kelasTarget: "SEMUA", urutan: 8 },
  { nama: "Hadits Pilihan", singkatan: "HDT", kelasTarget: "SEMUA", urutan: 9 },
  { nama: "Sirah Nabawiyah", singkatan: "SRH", kelasTarget: "SEMUA", urutan: 10 },
];

export interface DesainJadwalPreset {
  id: string;
  nama: string;
  deskripsi: string;
  rekomendasi: string;
  layout: "playful" | "columns" | "editorial" | "ribbon" | "frame" | "parchment";
  bgStart: string;
  bgEnd: string;
  headerBg: string;
  headerText: string;
  accentBg: string;
  accentText: string;
  cardBg: string;
  cardBorder: string;
  ink: string;
  muted: string;
  dayBadgeBg: string;
  dayBadgeText: string;
  timeBg: string;
  timeText: string;
  isDark: boolean;
  radius: number;
}

export const DESAIN_JADWAL_PRESETS: DesainJadwalPreset[] = [
  {
    id: "ceria-sage",
    nama: "Ceria Sage & Krem",
    deskripsi: "Kartu membulat ramah anak dengan aksen sage lembut dan emas hangat.",
    rekomendasi: "Bawaan Kelas A",
    layout: "playful",
    bgStart: "#EDF6F0",
    bgEnd: "#FDF7EA",
    headerBg: "#2B6A44",
    headerText: "#FFFDF7",
    accentBg: "#F2CE72",
    accentText: "#1A3B26",
    cardBg: "#FFFFFF",
    cardBorder: "#B4D5BE",
    ink: "#1A3624",
    muted: "#55705E",
    dayBadgeBg: "#2B6A44",
    dayBadgeText: "#FDF8EC",
    timeBg: "#FBF1D4",
    timeText: "#7D5B14",
    isDark: false,
    radius: 26,
  },
  {
    id: "modern-teal",
    nama: "Teal Masjid Modern",
    deskripsi: "Dua kolom rapi bernuansa teal safir & pasir emas geometris.",
    rekomendasi: "Bawaan Kelas B",
    layout: "columns",
    bgStart: "#E6F3F2",
    bgEnd: "#F7F3EA",
    headerBg: "#0F4C5C",
    headerText: "#F6FBF9",
    accentBg: "#D4AF37",
    accentText: "#0B2F39",
    cardBg: "#FFFFFF",
    cardBorder: "#9DC4C2",
    ink: "#103635",
    muted: "#4A6F6D",
    dayBadgeBg: "#0F4C5C",
    dayBadgeText: "#F5E7C4",
    timeBg: "#E6F2F3",
    timeText: "#0F4C5C",
    isDark: false,
    radius: 16,
  },
  {
    id: "zamrud-elegan",
    nama: "Zamrud & Emas Resmi",
    deskripsi: "Editorial elegan hijau hutan gelap & emas sampanye senada logo madrasah.",
    rekomendasi: "Bawaan Kelas C",
    layout: "editorial",
    bgStart: "#0B2618",
    bgEnd: "#17422A",
    headerBg: "#07180E",
    headerText: "#FAF5EB",
    accentBg: "#E5CE93",
    accentText: "#0E2618",
    cardBg: "rgba(255,255,255,0.09)",
    cardBorder: "rgba(229,206,147,0.5)",
    ink: "#FAF5EB",
    muted: "#D6CEBC",
    dayBadgeBg: "#E5CE93",
    dayBadgeText: "#0E2618",
    timeBg: "rgba(229,206,147,0.20)",
    timeText: "#F5E6BF",
    isDark: true,
    radius: 18,
  },
  {
    id: "langit-biru",
    nama: "Biru Langit Tenang",
    deskripsi: "Pita hari horizontal penuh dengan nuansa biru dongker & langit.",
    rekomendasi: "Variasi Tambahan",
    layout: "ribbon",
    bgStart: "#EDF4FC",
    bgEnd: "#F8FBFF",
    headerBg: "#1D4269",
    headerText: "#F7FBFF",
    accentBg: "#BFD9F4",
    accentText: "#14304D",
    cardBg: "#FFFFFF",
    cardBorder: "#B7CFE8",
    ink: "#16324F",
    muted: "#4E6B89",
    dayBadgeBg: "#27598C",
    dayBadgeText: "#FFFFFF",
    timeBg: "#EAF3FD",
    timeText: "#1D4269",
    isDark: false,
    radius: 20,
  },
  {
    id: "mawar-hangat",
    nama: "Terakota & Gading",
    deskripsi: "Bingkai bergaya majalah dengan sentuhan maroon lembut & krem hangat.",
    rekomendasi: "Variasi Tambahan",
    layout: "frame",
    bgStart: "#FBF2EE",
    bgEnd: "#F6E8DF",
    headerBg: "#6E2E35",
    headerText: "#FDF7F4",
    accentBg: "#E6C29F",
    accentText: "#4B1F24",
    cardBg: "#FFFDFB",
    cardBorder: "#D8B2A5",
    ink: "#3C1D20",
    muted: "#785659",
    dayBadgeBg: "#6E2E35",
    dayBadgeText: "#FAF0EC",
    timeBg: "#F6E5DE",
    timeText: "#6E2E35",
    isDark: false,
    radius: 14,
  },
  {
    id: "zaitun-klasik",
    nama: "Zaitun Klasik",
    deskripsi: "Nuansa perkamen klasik dua kolom hijau zaitun & krem antik.",
    rekomendasi: "Variasi Tambahan",
    layout: "parchment",
    bgStart: "#F5F3E9",
    bgEnd: "#E8E3D0",
    headerBg: "#46522E",
    headerText: "#FBF9F2",
    accentBg: "#D4C592",
    accentText: "#2E361D",
    cardBg: "#FCFBF5",
    cardBorder: "#BDB797",
    ink: "#2F3621",
    muted: "#61664F",
    dayBadgeBg: "#46522E",
    dayBadgeText: "#F7F3E6",
    timeBg: "#ECE8D7",
    timeText: "#46522E",
    isDark: false,
    radius: 12,
  },
];

export function getDefaultTemaKelas(kelas: string): string {
  const k = (kelas || "").toUpperCase();
  if (k === "B") return "modern-teal";
  if (k === "C") return "zamrud-elegan";
  return "ceria-sage";
}

export function getDesainJadwalPreset(temaId?: string, kelasFallback?: string): DesainJadwalPreset {
  const fallbackId = getDefaultTemaKelas(kelasFallback || "A");
  return (
    DESAIN_JADWAL_PRESETS.find((t) => t.id === temaId) ||
    DESAIN_JADWAL_PRESETS.find((t) => t.id === fallbackId) ||
    DESAIN_JADWAL_PRESETS[0]
  );
}

export function generateShortUsername(nis?: string, fallbackId?: number): string {
  const cleanNis = String(nis || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  if (cleanNis.length >= 4 && cleanNis.length <= 20) return cleanNis;
  if (cleanNis.length > 0 && cleanNis.length < 4) {
    return `${cleanNis}${fallbackId || 1}`;
  }
  return `santri${fallbackId || Date.now().toString().slice(-4)}`;
}

export function validateUsernameFormat(raw: string): string | null {
  const u = (raw || "").trim().toLowerCase();
  if (u.length < 4) return "Username minimal 4 karakter.";
  if (u.length > 24) return "Username maksimal 24 karakter.";
  if (!/^[a-z0-9._-]+$/.test(u)) {
    return "Username hanya boleh huruf kecil, angka, titik (.), garis bawah (_), atau strip (-) tanpa spasi.";
  }
  return null;
}

export function isWeakOrDefaultPassword(pass: string, extraBlocked: string[] = []): boolean {
  const p = (pass || "").trim().toLowerCase();
  const weak = [
    "123456", "1234567", "12345678", "123456789", "1234567890",
    "password", "qwerty123", "admin123", "santri123", "asmaulhusna",
    "000000", "00000000", "111111", "11111111", "madrasah",
  ];
  if (weak.includes(p)) return true;
  if (/^(\d)\1+$/.test(p)) return true;
  for (const b of extraBlocked) {
    const clean = (b || "").trim().toLowerCase();
    if (clean.length >= 3 && p === clean) return true;
  }
  return false;
}
// ===================== v3.7: PEMBAGIAN KHUSUS KELAS A KECIL & A BESAR =====================

export const SUB_KELAS_A_OPTIONS = [
  { value: "A Kecil", label: "A Kecil" },
  { value: "A Besar", label: "A Besar" },
  { value: "", label: "Belum Diatur" },
] as const;

/**
 * Menormalkan nilai subKelas khusus Kelas A menjadi "A Kecil", "A Besar", atau "" (Belum Diatur).
 * Nilai impor lama seperti "Kelas A", "Reguler", atau kosong dianggap "" agar guru jelas mana yang belum dipilih.
 */
export function normalizeSubKelasA(raw?: string | null): "A Kecil" | "A Besar" | "" {
  const s = String(raw || "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!s) return "";
  if (s === "a kecil" || s === "kecil" || s === "a-kecil" || s === "akecil" || s === "kelas a kecil") {
    return "A Kecil";
  }
  if (s === "a besar" || s === "besar" || s === "a-besar" || s === "abesar" || s === "kelas a besar") {
    return "A Besar";
  }
  return "";
}

export function formatSubKelasALabel(raw?: string | null): string {
  const norm = normalizeSubKelasA(raw);
  return norm || "Belum Diatur";
}
// ===================== v3.8: BINTANG KESOLEHAN TIAP KELAS (TOP 3 + FOTO) =====================

export const IKON_BINTANG_OPTIONS = [
  { value: "⭐", label: "⭐ Bintang Emas" },
  { value: "🏆", label: "🏆 Piala Juara" },
  { value: "🌟", label: "🌟 Bintang Bersinar" },
  { value: "📖", label: "📖 Al-Qur'an / Iqra" },
  { value: "🕌", label: "🕌 Adab & Ibadah" },
  { value: "🏅", label: "🏅 Medali Prestasi" },
  { value: "💎", label: "💎 Istiqamah" },
  { value: "🌙", label: "🌙 Akhlak Mulia" },
];

export const DEFAULT_KRITERIA_BINTANG = [
  {
    kelas: "A",
    namaKriteria: "Bintang Adab & Kesolehan",
    deskripsi: "Santri dengan akhlak mulia, sopan santun, dan doa harian terbaik di Kelas A.",
    tipeSumber: "MANUAL",
    ikon: "⭐",
    urutan: 1,
  },
  {
    kelas: "A",
    namaKriteria: "Bintang Iqra & Semangat Mengaji",
    deskripsi: "Santri paling rajin membaca Iqra dan aktif mengikuti pembelajaran Kelas A.",
    tipeSumber: "MANUAL",
    ikon: "📖",
    urutan: 2,
  },
  {
    kelas: "B",
    namaKriteria: "Top 3 Point Terbaik",
    deskripsi: "3 santri dengan perolehan total point tertinggi di Kelas B (termasuk tambahan point).",
    tipeSumber: "AUTO_POIN_B",
    ikon: "🏆",
    urutan: 1,
  },
  {
    kelas: "B",
    namaKriteria: "Top 3 Capaian Terbaik",
    deskripsi: "3 santri dengan capaian ngaji (Iqra/Al-Qur'an) dan nilai rata-rata terbaik di Kelas B.",
    tipeSumber: "AUTO_CAPAIAN_B",
    ikon: "🌟",
    urutan: 2,
  },
  {
    kelas: "C",
    namaKriteria: "Bintang Tahfidz & Tajwid",
    deskripsi: "Santri dengan kelancaran hafalan Al-Qur'an dan tajwid terbaik di Kelas C.",
    tipeSumber: "MANUAL",
    ikon: "📖",
    urutan: 1,
  },
  {
    kelas: "C",
    namaKriteria: "Bintang Kesolehan & Istiqamah",
    deskripsi: "Santri paling disiplin ibadah, adab, dan istiqamah hadir di Kelas C.",
    tipeSumber: "MANUAL",
    ikon: "🕌",
    urutan: 2,
  },
];

export function getSantriInitials(nama?: string | null): string {
  const parts = String(nama || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function formatShortCapaianFromPresensi(pr: any): string {
  if (!pr) return "";
  if (pr.jenisCapaian === "Iqra") {
    const jilid = pr.iqraJilid || "Iqra";
    const hal = pr.iqraHalaman ? ` Hal ${pr.iqraHalaman}` : "";
    return `${jilid}${hal}`;
  }
  if (pr.jenisCapaian === "Hafalan Al-Quran") {
    const qList = parseQuranList(pr);
    if (qList.length > 1) return `${qList.length} Surat (${qList[0].quranSurat} dll.)`;
    if (qList.length === 1) return `${qList[0].quranSurat}${qList[0].quranAyat ? ` (${qList[0].quranAyat})` : ""}`;
    return "Hafalan Al-Qur'an";
  }
  return pr.doaAdab || pr.jenisCapaian || "";
}

export interface ResolvedBintangItem {
  peringkat: number;
  santriId: number;
  nama: string;
  nis: string;
  kelas: string;
  subKelasLabel: string;
  fotoUrl: string;
  jumlahBintang: number;
  labelNilai: string;
  catatan: string;
  isAuto: boolean;
}

export function computeAutoTop3KelasB(
  santriAll: any[],
  presensiAll: any[],
  tipeSumber: "AUTO_POIN_B" | "AUTO_CAPAIAN_B"
): ResolvedBintangItem[] {
  const santriB = (santriAll || []).filter((s: any) => String(s.kelas || "").toUpperCase() === "B");
  if (santriB.length === 0) return [];

  if (tipeSumber === "AUTO_POIN_B") {
    const sorted = [...santriB].sort(
      (a, b) =>
        Number(b.totalPoin || 0) - Number(a.totalPoin || 0) ||
        Number(b.totalHadir || 0) - Number(a.totalHadir || 0) ||
        String(a.nama || "").localeCompare(String(b.nama || ""), "id")
    );
    return sorted.slice(0, 3).map((s, idx) => ({
      peringkat: idx + 1,
      santriId: Number(s.id),
      nama: String(s.nama || ""),
      nis: String(s.nis || ""),
      kelas: "B",
      subKelasLabel: String(s.subKelas || "Reguler"),
      fotoUrl: String(s.fotoUrl || ""),
      jumlahBintang: idx === 0 ? 5 : idx === 1 ? 4 : 3,
      labelNilai: `${Number(s.totalPoin || 0)} pts`,
      catatan: `Hadir ${Number(s.totalHadir || 0)}x • Klasemen Point Kelas B`,
      isAuto: true,
    }));
  }

  // AUTO_CAPAIAN_B: nilai rata-rata + jumlah setoran + capaian terbaru
  const presensiB = (presensiAll || []).filter(
    (p: any) => String(p.kelas || "").toUpperCase() === "B" && p.statusHadir === "Masuk"
  );

  const scored = santriB.map((s) => {
    const logs = presensiB.filter((p: any) => Number(p.santriId) === Number(s.id));
    const nums: number[] = [];
    for (const p of logs) {
      const qList = parseQuranList(p);
      if (qList.length > 0) {
        for (const q of qList) {
          const n = extractScoreNumber(q.nilai);
          if (n !== null) nums.push(n);
        }
      }
      const nMain = extractScoreNumber(p.nilai);
      if (nMain !== null && qList.length <= 1) nums.push(nMain);
    }
    const avgScore = nums.length > 0 ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
    const latest = logs[0] || null;
    const latestCap = latest ? formatShortCapaianFromPresensi(latest) : "";
    return {
      s,
      avgScore,
      hasScore: nums.length > 0 ? 1 : 0,
      setoranCount: logs.length,
      latestCap,
    };
  });

  scored.sort(
    (a, b) =>
      b.hasScore - a.hasScore ||
      b.avgScore - a.avgScore ||
      b.setoranCount - a.setoranCount ||
      Number(b.s.totalHadir || 0) - Number(a.s.totalHadir || 0) ||
      Number(b.s.totalPoin || 0) - Number(a.s.totalPoin || 0)
  );

  return scored.slice(0, 3).map((item, idx) => {
    const labelNilai =
      item.hasScore
        ? formatScoreWithPredikat(item.avgScore)
        : item.setoranCount > 0
        ? `${item.setoranCount} Setoran`
        : `${Number(item.s.totalHadir || 0)}x Hadir`;
    const catatan = item.latestCap
      ? `${item.latestCap}${item.setoranCount > 0 ? ` • ${item.setoranCount}x capaian` : ""}`
      : `Hadir ${Number(item.s.totalHadir || 0)}x`;

    return {
      peringkat: idx + 1,
      santriId: Number(item.s.id),
      nama: String(item.s.nama || ""),
      nis: String(item.s.nis || ""),
      kelas: "B",
      subKelasLabel: String(item.s.subKelas || "Reguler"),
      fotoUrl: String(item.s.fotoUrl || ""),
      jumlahBintang: idx === 0 ? 5 : idx === 1 ? 4 : 3,
      labelNilai,
      catatan,
      isAuto: true,
    };
  });
}

export function resolveTop3BintangForKriteria(
  kriteria: any,
  santriAll: any[],
  presensiAll: any[],
  perolehanAll: any[]
): ResolvedBintangItem[] {
  const manualRows = (perolehanAll || [])
    .filter((p: any) => Number(p.kriteriaId) === Number(kriteria.id))
    .sort((a: any, b: any) => Number(a.peringkat || 9) - Number(b.peringkat || 9))
    .slice(0, 3);

  if (manualRows.length > 0) {
    const out: ResolvedBintangItem[] = [];
    for (const row of manualRows) {
      const s = (santriAll || []).find((x: any) => Number(x.id) === Number(row.santriId));
      if (!s) continue;
      const kls = String(s.kelas || kriteria.kelas || "").toUpperCase();
      out.push({
        peringkat: Number(row.peringkat || out.length + 1),
        santriId: Number(s.id),
        nama: String(s.nama || ""),
        nis: String(s.nis || ""),
        kelas: kls,
        subKelasLabel: kls === "A" ? formatSubKelasALabel(s.subKelas) : String(s.subKelas || "Reguler"),
        fotoUrl: String(s.fotoUrl || ""),
        jumlahBintang: Number(row.jumlahBintang || 5),
        labelNilai: String(row.labelNilai || (kls === "B" ? `${Number(s.totalPoin || 0)} pts` : `${Number(row.jumlahBintang || 5)} Bintang`)),
        catatan: String(row.catatan || ""),
        isAuto: false,
      });
    }
    if (out.length > 0) return out;
  }

  if (kriteria.tipeSumber === "AUTO_POIN_B" || kriteria.tipeSumber === "AUTO_CAPAIAN_B") {
    return computeAutoTop3KelasB(santriAll, presensiAll, kriteria.tipeSumber);
  }
  return [];
}

export function compressSantriPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file foto."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("File bukan gambar yang valid."));
      img.onload = () => {
        // Rasio vertikal 3:4 (300x400) agar pas full sebatang di kartu Bintang Kesolehan vertikal
        const targetW = 300;
        const targetH = 400;
        const targetRatio = targetW / targetH;
        const srcRatio = img.width / img.height;

        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;

        if (srcRatio > targetRatio) {
          sw = img.height * targetRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / targetRatio;
          sy = Math.max(0, (img.height - sh) * 0.18);
        }

        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Browser tidak mendukung Canvas."));
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
