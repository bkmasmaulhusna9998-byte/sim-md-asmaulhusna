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
    return {
      status: isLunas ? "LUNAS" : "BELUM",
      tanggalBayar: isLunas ? (matched.tanggalBayar || "") : "",
      nominal: isLunas ? Number(matched.nominal || defaultNominal) : 0,
      metode: isLunas ? (matched.metode || "Tunai") : "",
      catatan: matched.catatan || "",
      updatedBy: matched.updatedBy || "",
      updatedAt: matched.updatedAt || "",
      isLegacyNoDate: isLunas && !matched.tanggalBayar,
      isFromLog: true,
    };
  }
  if (bulan === currentBulan && santri.statusInfaqBulanIni === "LUNAS") {
    return {
      status: "LUNAS",
      tanggalBayar: santri.tanggalBayarInfaq || "",
      nominal: Number(santri.nominalBayarInfaq || defaultNominal),
      metode: santri.metodeInfaq || "",
      catatan: santri.catatanInfaq || "",
      updatedBy: "",
      updatedAt: "",
      isLegacyNoDate: !santri.tanggalBayarInfaq,
      isFromLog: false,
    };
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
