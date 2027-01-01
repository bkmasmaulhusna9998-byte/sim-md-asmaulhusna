"use client";
import React, { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import {
  HARI_MINGGUAN,
  MATERI_JADWAL,
  SURAT_JUZ_30_DAN_UMUM,
  DOA_HARIAN_KELAS_A,
} from "@/lib/constants";
import { normalizeDriveImageUrl } from "@/lib/drive";
import {
  PILIHAN_NILAI,
  computeAverageNilai,
  formatBulanIndo,
  formatRupiah,
  formatScoreWithPredikat,
  formatTanggalIndo,
  getCurrentMonthWib,
  getTodayWib,
  parseQuranList,
  resolveInfaqRecordForMonth,
  formatBulanSingkat,
  getPreviousMonths,
  shiftMonth,
  SUB_KELAS_A_OPTIONS,
  normalizeSubKelasA,
  formatSubKelasALabel,
  compressSantriPhoto,
  computeAutoTop3KelasB,
  getSantriInitials,
} from "@/lib/constants";
import { useToast } from "@/components/ToastSystem";
import RoundedSelect from "@/components/RoundedSelect";
import RekapBulananView from "@/components/RekapBulananView";
import InfaqDetailModal, { InfaqEditTarget } from "@/components/InfaqDetailModal";
import JadwalKelasSection from "@/components/JadwalKelasSection";
import PembagianKelasAPanel from "@/components/PembagianKelasAPanel";
import BintangKesolehanManager from "@/components/BintangKesolehanManager";

const PILIHAN_BARIS_IQRA = [
  "FULL 1 Halaman",
  "Baris 1-2",
  "Baris 1-3",
  "Baris 1-4",
  "Baris 1-5",
  "Baris 1-6",
  "Baris 1-7",
  "Baris 2-4",
  "Baris 3-5",
  "Baris 4-6",
  "Baris 4-8",
  "Baris 5-8",
  "Baris 6-8",
  "Baris 1",
  "Baris 2",
  "Baris 3",
  "Baris 4",
  "Baris 5",
  "Baris 6",
  "Baris 7",
  "Baris 8",
  "MANUAL",
];

const STATUS_OPTIONS = [
  { key: "Masuk", short: "M", activeClass: "bg-emerald-600 text-white border-emerald-600 shadow-sm", title: "Masuk" },
  { key: "Izin", short: "I", activeClass: "bg-amber-500 text-white border-amber-500 shadow-sm", title: "Izin" },
  { key: "Sakit", short: "S", activeClass: "bg-sky-600 text-white border-sky-600 shadow-sm", title: "Sakit" },
  { key: "Tanpa Keterangan", short: "A", activeClass: "bg-rose-600 text-white border-rose-600 shadow-sm", title: "Tanpa Keterangan (Alpa)" },
];

function getTodayLocal(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function normalizeJenisFromSchedule(raw?: string): string {
  if (!raw) return "Iqra";
  if (raw === "Hafalan Al-Quran") return "Hafalan Al-Quran";
  if (raw === "Doa-Doa Harian" || raw === "Materi Adab" || raw === "Lainnya") return raw;
  return "Iqra";
}

interface QuranFormItem {
  quranJuz: string;
  quranSurat: string;
  quranFull: boolean;
  quranAyat: string;
  nilaiMode: string;
  nilaiManual: string;
}

const PRESET_NILAI_VALUES = PILIHAN_NILAI.map((n) => n.value).filter((v) => v && v !== "MANUAL");

function splitNilaiToForm(raw?: string): { nilaiMode: string; nilaiManual: string } {
  const val = String(raw || "").trim();
  if (!val) return { nilaiMode: "", nilaiManual: "" };
  if (PRESET_NILAI_VALUES.includes(val)) return { nilaiMode: val, nilaiManual: "" };
  const numMatch = val.match(/^(\d+(?:\.\d+)?)/);
  return { nilaiMode: "MANUAL", nilaiManual: numMatch ? numMatch[1] : val };
}

function resolveNilaiFromForm(mode?: string, manual?: string): string {
  if (!mode) return "";
  if (mode === "MANUAL") {
    const clean = String(manual || "").trim();
    if (!clean) return "";
    const num = Number(clean);
    if (Number.isFinite(num) && num >= 0 && num <= 100) {
      return formatScoreWithPredikat(num);
    }
    return clean;
  }
  return mode;
}

function makeDefaultQuranItem(juz = "Juz 30", surat = "An-Naba"): QuranFormItem {
  return {
    quranJuz: juz,
    quranSurat: surat,
    quranFull: false,
    quranAyat: "",
    nilaiMode: "",
    nilaiManual: "",
  };
}

function getNextSurat(currentSurat: string): string {
  const idx = SURAT_JUZ_30_DAN_UMUM.indexOf(currentSurat);
  if (idx >= 0 && idx + 1 < SURAT_JUZ_30_DAN_UMUM.length) {
    return SURAT_JUZ_30_DAN_UMUM[idx + 1];
  }
  return currentSurat || "An-Naba";
}

function getCapaianSummaryInfo(
  st: any,
  defaultMateri: string
): { text: string; nilaiBadge: string } {
  const jenis = st.jenisCapaian || normalizeJenisFromSchedule(defaultMateri);
  if (jenis === "Iqra") {
    if (!st.iqraJilid && !st.iqraHalaman && !st.iqraBarisMode) {
      return { text: "", nilaiBadge: "" };
    }
    const jilid = st.iqraJilid || "Iqra 1";
    const hal = st.iqraHalaman || "1";
    const baris =
      st.iqraBarisMode === "MANUAL"
        ? st.iqraBarisManual
          ? `Baris ${st.iqraBarisManual}`
          : ""
        : st.iqraBarisMode || "FULL 1 Halaman";
    return {
      text: `${jilid} • Hal ${hal}${baris ? ` (${baris})` : ""}`,
      nilaiBadge: resolveNilaiFromForm(st.nilaiMode, st.nilaiManual),
    };
  }
  if (jenis === "Hafalan Al-Quran") {
    const items: QuranFormItem[] = Array.isArray(st.quranItems) && st.quranItems.length > 0
      ? st.quranItems
      : [makeDefaultQuranItem(st.quranJuz, st.quranSurat)];
    const valid = items.filter((q) => q.quranSurat);
    if (valid.length === 0) return { text: "", nilaiBadge: "" };
    const nilaiResolved = computeAverageNilai(
      valid.map((q) => ({ nilai: resolveNilaiFromForm(q.nilaiMode, q.nilaiManual) }))
    );
    if (valid.length === 1) {
      const q = valid[0];
      const juz = q.quranJuz ? `${q.quranJuz} • ` : "";
      const ayat = q.quranFull ? "FULL 1 Surat" : q.quranAyat ? `Ayat ${q.quranAyat}` : "";
      return {
        text: `${juz}${q.quranSurat}${ayat ? ` (${ayat})` : ""}`,
        nilaiBadge: nilaiResolved,
      };
    }
    const ringkas = valid
      .map((q) => {
        const ayat = q.quranFull ? "FULL" : q.quranAyat ? `${q.quranAyat}` : "";
        return `${q.quranSurat}${ayat ? ` (${ayat})` : ""}`;
      })
      .join(", ");
    return {
      text: `${valid.length} surat: ${ringkas}`,
      nilaiBadge: nilaiResolved,
    };
  }
  return {
    text: [st.doaAdab || "", st.catatanGuru || ""].filter(Boolean).join(" — "),
    nilaiBadge: resolveNilaiFromForm(st.nilaiMode, st.nilaiManual),
  };
}

export default function RuangKelasWorkspace({
  kelas,
  data,
  staffUser,
  onRefresh,
}: {
  kelas: "A" | "B" | "C";
  data: any;
  staffUser?: any;
  onRefresh: () => void;
}) {
  const { notify, askConfirm } = useToast();
  const isKelasB = kelas === "B";
  const [subMenu, setSubMenu] = useState<string>("presensi");
  const [tanggal, setTanggal] = useState<string>(getTodayLocal());
  const [filterSubA, setFilterSubA] = useState<string>("SEMUA");
  const [savingAll, setSavingAll] = useState<boolean>(false);
  const [formState, setFormState] = useState<Record<number, any>>({});
  const [expandedMap, setExpandedMap] = useState<Record<number, boolean>>({});
  const [subKelasJadwal, setSubKelasJadwal] = useState<string>(kelas === "A" ? "A Kecil" : "UMUM");
  const [sheetUrl, setSheetUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [dokJudul, setDokJudul] = useState("");
  const [dokDesk, setDokDesk] = useState("");
  const [dokUrl, setDokUrl] = useState("");

  // State khusus tab Atur Infaq & Rekap Bulanan per kelas
  const [filterInfaq, setFilterInfaq] = useState<"SEMUA" | "HARI_INI" | "BELUM" | "LUNAS">("SEMUA");
  const [infaqBulan, setInfaqBulan] = useState<string>(getCurrentMonthWib());
  const [cariInfaq, setCariInfaq] = useState("");
  const [sendingAlert, setSendingAlert] = useState(false);
  const [waLinksModal, setWaLinksModal] = useState<{ nama: string; noWa: string; url: string }[] | null>(null);
  const [showRekKelas, setShowRekKelas] = useState(false);
  const [infaqEditTarget, setInfaqEditTarget] = useState<InfaqEditTarget | null>(null);
  const [rekapInitTab, setRekapInitTab] = useState<"ringkasan" | "presensi" | "capaian" | "infaq">("ringkasan");
  const [rekapInitFilter, setRekapInitFilter] = useState<"SEMUA" | "HARI_INI" | "LUNAS" | "BELUM">("SEMUA");

  const [cariSantriKelas, setCariSantriKelas] = useState("");
  const [santriFormModal, setSantriFormModal] = useState<any>(null);
  const [savingSantri, setSavingSantri] = useState(false);
  const [resetOrtuTarget, setResetOrtuTarget] = useState<any>(null);
  const [resetUsernameOpt, setResetUsernameOpt] = useState(false);
  const [resetTempPassInput, setResetTempPassInput] = useState("");
  const [resetResult, setResetResult] = useState<{ username: string; tempPassword: string } | null>(null);

  const waliTarget =
    (data?.staff || []).find((st: any) => st.waliKelas === kelas) ||
    (staffUser?.waliKelas === kelas ? staffUser : null);
  const [rekForm, setRekForm] = useState({
    staffId: waliTarget?.id || 0,
    namaBank: waliTarget?.namaBank || "",
    noRekening: waliTarget?.noRekening || "",
    atasNama: waliTarget?.atasNama || "",
    nominalInfaq: waliTarget?.nominalInfaq || 50000,
    qrisUrl: waliTarget?.qrisUrl || "",
  });

  useEffect(() => {
    const wt =
      (data?.staff || []).find((st: any) => st.waliKelas === kelas) ||
      (staffUser?.waliKelas === kelas ? staffUser : null);
    setRekForm({
      staffId: wt?.id || 0,
      namaBank: wt?.namaBank || "",
      noRekening: wt?.noRekening || "",
      atasNama: wt?.atasNama || "",
      nominalInfaq: wt?.nominalInfaq || 50000,
      qrisUrl: wt?.qrisUrl || "",
    });
  }, [kelas, data?.staff, staffUser]);

  const radius = data?.sim?.borderRadius || "rounded-2xl";
  const latarClass =
    kelas === "A" ? data?.sim?.latarKelasA : kelas === "B" ? data?.sim?.latarKelasB : data?.sim?.latarKelasC;

  const allSantriKelas = (data?.santri || []).filter((s: any) => s.kelas === kelas);
  const countAKecil = kelas === "A" ? allSantriKelas.filter((s: any) => normalizeSubKelasA(s.subKelas) === "A Kecil").length : 0;
  const countABesar = kelas === "A" ? allSantriKelas.filter((s: any) => normalizeSubKelasA(s.subKelas) === "A Besar").length : 0;
  const countABelum = kelas === "A" ? allSantriKelas.filter((s: any) => normalizeSubKelasA(s.subKelas) === "").length : 0;
  const santriKelas = allSantriKelas.filter((s: any) => {
    if (kelas === "A" && filterSubA !== "SEMUA") {
      const norm = normalizeSubKelasA(s.subKelas);
      if (filterSubA === "BELUM") return norm === "";
      return norm === filterSubA;
    }
    return true;
  });

  const hariNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const hariIni = hariNames[new Date(`${tanggal}T12:00:00`).getDay()] || "Senin";

  const getJadwalSantri = (subKelas?: string) => {
    const targetSub = kelas === "A" ? subKelas || "A Kecil" : "UMUM";
    const found = (data?.jadwal || []).find(
      (j: any) => j.kelas === kelas && j.subKelas === targetSub && j.hari === hariIni
    );
    if (found) return found.materi;
    return kelas === "C" ? "Hafalan Al-Quran" : "Iqra";
  };

  useEffect(() => {
    const nextState: Record<number, any> = {};
    const presensiHari = (data?.presensi || []).filter(
      (p: any) => p.kelas === kelas && p.tanggal === tanggal
    );
    const poinHariB = isKelasB
      ? (data?.poinB || []).filter((p: any) => p.tanggal === tanggal)
      : [];

    for (const s of allSantriKelas) {
      const existing = presensiHari.find((p: any) => p.santriId === s.id);
      const existingPoin = poinHariB.find((p: any) => p.santriId === s.id);
      const jadwalDefault = getJadwalSantri(s.subKelas);

      if (existing) {
        const rawBaris = existing.iqraBaris || "FULL 1 Halaman";
        const isPresetBaris = PILIHAN_BARIS_IQRA.includes(rawBaris) && rawBaris !== "MANUAL";
        const parsedQ = parseQuranList(existing);
        const qItems: QuranFormItem[] =
          parsedQ.length > 0
            ? parsedQ.map((q) => {
                const nSplit = splitNilaiToForm(q.nilai || (parsedQ.length === 1 ? existing.nilai : ""));
                return {
                  quranJuz: q.quranJuz || "Juz 30",
                  quranSurat: q.quranSurat || "An-Naba",
                  quranFull: q.quranAyat === "FULL 1 Surat",
                  quranAyat: q.quranAyat === "FULL 1 Surat" ? "" : q.quranAyat || "",
                  nilaiMode: nSplit.nilaiMode,
                  nilaiManual: nSplit.nilaiManual,
                };
              })
            : [makeDefaultQuranItem()];
        const overallNilai = splitNilaiToForm(existing.nilai);

        nextState[s.id] = {
          alreadySaved: true,
          statusHadir: existing.statusHadir || "Masuk",
          jenisCapaian: existing.jenisCapaian || normalizeJenisFromSchedule(jadwalDefault),
          iqraJilid: existing.iqraJilid || "Iqra 1",
          iqraHalaman: existing.iqraHalaman || "1",
          iqraBarisMode: isPresetBaris ? rawBaris : "MANUAL",
          iqraBarisManual: isPresetBaris ? "" : rawBaris.replace(/^Baris\s*/i, ""),
          quranItems: qItems,
          nilaiMode: overallNilai.nilaiMode,
          nilaiManual: overallNilai.nilaiManual,
          doaAdab: existing.doaAdab || DOA_HARIAN_KELAS_A[0],
          catatanGuru: existing.catatanGuru || "",
          poinInput: isKelasB
            ? {
                menulis: (existingPoin?.menulisPlus10 || 0) > 0,
                sholatRapih: (existingPoin?.sholatRapihPlus5 || 0) > 0,
                sholatBercanda: (existingPoin?.sholatBercandaMin10 || 0) < 0,
                bercandaBelajar: (existingPoin?.bercandaBelajarMin5 || 0) < 0,
              }
            : null,
        };
      } else {
        nextState[s.id] = {
          alreadySaved: false,
          statusHadir: "Masuk",
          jenisCapaian: normalizeJenisFromSchedule(jadwalDefault),
          iqraJilid: "Iqra 1",
          iqraHalaman: "1",
          iqraBarisMode: "FULL 1 Halaman",
          iqraBarisManual: "",
          quranItems: [makeDefaultQuranItem()],
          nilaiMode: "",
          nilaiManual: "",
          doaAdab: DOA_HARIAN_KELAS_A[0],
          catatanGuru: "",
          poinInput: isKelasB ? {} : null,
        };
      }
    }
    setFormState(nextState);
    setExpandedMap({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tanggal, kelas, data?.presensi, data?.poinB, data?.santri?.length, data?.jadwal]);

  const updateRow = (santriId: number, patch: any) => {
    setFormState((prev) => ({
      ...prev,
      [santriId]: { ...(prev[santriId] || { statusHadir: "Masuk", poinInput: isKelasB ? {} : null }), ...patch },
    }));
  };

  const setStatusSantri = (santriId: number, status: string) => {
    updateRow(santriId, { statusHadir: status });
    if (status !== "Masuk") {
      setExpandedMap((prev) => ({ ...prev, [santriId]: false }));
    }
  };

  const toggleExpand = (santriId: number) => {
    setExpandedMap((prev) => ({ ...prev, [santriId]: !prev[santriId] }));
  };

  const updateQuranItem = (santriId: number, idx: number, patch: Partial<QuranFormItem>) => {
    setFormState((prev) => {
      const row = prev[santriId] || { statusHadir: "Masuk", quranItems: [makeDefaultQuranItem()] };
      const list: QuranFormItem[] = Array.isArray(row.quranItems) && row.quranItems.length > 0
        ? [...row.quranItems]
        : [makeDefaultQuranItem()];
      list[idx] = { ...list[idx], ...patch };
      return { ...prev, [santriId]: { ...row, quranItems: list } };
    });
  };

  const addQuranItem = (santriId: number) => {
    setFormState((prev) => {
      const row = prev[santriId] || { statusHadir: "Masuk", quranItems: [makeDefaultQuranItem()] };
      const list: QuranFormItem[] = Array.isArray(row.quranItems) && row.quranItems.length > 0
        ? [...row.quranItems]
        : [makeDefaultQuranItem()];
      const last = list[list.length - 1] || makeDefaultQuranItem();
      list.push(makeDefaultQuranItem(last.quranJuz || "Juz 30", getNextSurat(last.quranSurat)));
      return { ...prev, [santriId]: { ...row, quranItems: list } };
    });
  };

  const removeQuranItem = (santriId: number, idx: number) => {
    setFormState((prev) => {
      const row = prev[santriId] || { statusHadir: "Masuk", quranItems: [makeDefaultQuranItem()] };
      const list: QuranFormItem[] = Array.isArray(row.quranItems) ? [...row.quranItems] : [];
      if (list.length <= 1) return prev;
      list.splice(idx, 1);
      return { ...prev, [santriId]: { ...row, quranItems: list } };
    });
  };

  const tandaiSemuaMasuk = () => {
    setFormState((prev) => {
      const next = { ...prev };
      for (const s of santriKelas) {
        next[s.id] = {
          ...(next[s.id] || {
            iqraJilid: "Iqra 1",
            iqraHalaman: "1",
            iqraBarisMode: "FULL 1 Halaman",
            quranItems: [makeDefaultQuranItem()],
            nilaiMode: "",
            nilaiManual: "",
            doaAdab: DOA_HARIAN_KELAS_A[0],
            poinInput: isKelasB ? {} : null,
          }),
          statusHadir: "Masuk",
        };
      }
      return next;
    });
    notify("Semua santri ditandai Masuk.", "info");
  };

  const simpanSemuaPresensi = async () => {
    if (santriKelas.length === 0) return;
    setSavingAll(true);

    const entries = santriKelas.map((s: any) => {
      const defaultMateri = getJadwalSantri(s.subKelas);
      const st = formState[s.id] || { statusHadir: "Masuk" };
      const statusHadir = st.statusHadir || "Masuk";
      const jenisCapaian = statusHadir === "Masuk"
        ? (st.jenisCapaian || normalizeJenisFromSchedule(defaultMateri))
        : "";
      const iqraBaris = st.iqraBarisMode === "MANUAL"
        ? (st.iqraBarisManual?.trim() ? `Baris ${st.iqraBarisManual.trim()}` : "")
        : (st.iqraBarisMode || "FULL 1 Halaman");

      const qItemsRaw: QuranFormItem[] = Array.isArray(st.quranItems) && st.quranItems.length > 0
        ? st.quranItems
        : [makeDefaultQuranItem()];
      const quranList = qItemsRaw.map((qi) => ({
        quranJuz: qi.quranJuz || "Juz 30",
        quranSurat: qi.quranSurat || "An-Naba",
        quranAyat: qi.quranFull ? "FULL 1 Surat" : (qi.quranAyat?.trim() || ""),
        nilai: resolveNilaiFromForm(qi.nilaiMode, qi.nilaiManual),
      }));
      const nilaiFinal =
        jenisCapaian === "Hafalan Al-Quran"
          ? computeAverageNilai(quranList)
          : resolveNilaiFromForm(st.nilaiMode, st.nilaiManual);

      return {
        tanggal,
        santriId: s.id,
        kelas,
        statusHadir,
        jenisCapaian,
        iqraJilid: st.iqraJilid || "Iqra 1",
        iqraHalaman: st.iqraHalaman || "1",
        iqraBaris,
        quranJuz: quranList[0]?.quranJuz || "Juz 30",
        quranSurat: quranList[0]?.quranSurat || "An-Naba",
        quranAyat: quranList[0]?.quranAyat || "",
        quranList,
        nilai: nilaiFinal,
        doaAdab: st.doaAdab || DOA_HARIAN_KELAS_A[0],
        catatanGuru: st.catatanGuru || "",
        poinInput: isKelasB && statusHadir === "Masuk" ? (st.poinInput || {}) : null,
      };
    });

    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SAVE_PRESENSI_MASSAL",
          payload: { entries },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        onRefresh();
        const countM = entries.filter((e: any) => e.statusHadir === "Masuk").length;
        const countI = entries.filter((e: any) => e.statusHadir === "Izin").length;
        const countS = entries.filter((e: any) => e.statusHadir === "Sakit").length;
        const countA = entries.filter((e: any) => e.statusHadir === "Tanpa Keterangan").length;
        notify(
          `${entries.length} santri tersimpan — M: ${countM}, I: ${countI}, S: ${countS}, A: ${countA}`,
          "success",
          "Presensi Tersimpan"
        );
      } else {
        notify(json.error || "Gagal menyimpan presensi.", "error");
      }
    } catch {
      notify("Gangguan koneksi saat menyimpan presensi.", "error");
    }
    setSavingAll(false);
  };

  const todayWib = getTodayWib();
  const currentMonthWib = getCurrentMonthWib();
  const classNominalDefault = Number(waliTarget?.nominalInfaq || 50000);
  const updaterName = staffUser?.nama || waliTarget?.nama || `Wali Kelas ${kelas}`;

  const toggleInfaqQuick = async (s: any, targetBulan = infaqBulan) => {
    const rec = resolveInfaqRecordForMonth(s, data?.infaqLog || [], targetBulan, classNominalDefault);
    const next = rec.status === "LUNAS" ? "BELUM" : "LUNAS";
    await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_STATUS_INFAQ_SANTRI",
        payload: {
          santriId: s.id,
          bulan: targetBulan,
          statusInfaqBulanIni: next,
          tanggalBayar: next === "LUNAS" ? todayWib : "",
          nominal: next === "LUNAS" ? classNominalDefault : 0,
          metode: next === "LUNAS" ? "Tunai" : "",
          catatan: rec.catatan || "",
          updatedBy: updaterName,
        },
      }),
    });
    onRefresh();
    notify(
      next === "LUNAS"
        ? `Infaq ${s.nama} (${formatBulanIndo(targetBulan)}) LUNAS tgl ${formatTanggalIndo(todayWib, true)} (${formatRupiah(classNominalDefault)}).`
        : `Infaq ${s.nama} (${formatBulanIndo(targetBulan)}) ditandai BELUM LUNAS.`,
      next === "LUNAS" ? "success" : "warning"
    );
  };

  const openRekapShortcut = (tab: "ringkasan" | "presensi" | "capaian" | "infaq", filt: "SEMUA" | "HARI_INI" | "LUNAS" | "BELUM" = "SEMUA") => {
    setRekapInitTab(tab);
    setRekapInitFilter(filt);
    setSubMenu("rekap");
  };

  const bulkInfaqKelas = async (targetStatus: "LUNAS" | "BELUM") => {
    if (allSantriKelas.length === 0) return;
    const ok = await askConfirm({
      title: targetStatus === "BELUM" ? `Reset Infaq Kelas ${kelas} (${formatBulanIndo(infaqBulan)})?` : `Tandai Semua Lunas Kelas ${kelas} (${formatBulanIndo(infaqBulan)})?`,
      message:
        targetStatus === "BELUM"
          ? `Seluruh ${allSantriKelas.length} santri di Kelas ${kelas} untuk bulan ${formatBulanIndo(infaqBulan)} akan diubah menjadi BELUM LUNAS. Riwayat bulan sebelumnya tetap tersimpan aman untuk laporan Bendahara.`
          : `Santri Kelas ${kelas} yang belum lunas akan ditandai LUNAS hari ini (${formatTanggalIndo(todayWib)}) dengan nominal ${formatRupiah(classNominalDefault)}.`,
      confirmText: targetStatus === "BELUM" ? "Ya, Reset Bulan Ini" : "Ya, Tandai Semua Lunas",
      danger: targetStatus === "BELUM",
    });
    if (!ok) return;
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "BULK_STATUS_INFAQ_KELAS",
        payload: {
          kelas,
          bulan: infaqBulan,
          statusInfaqBulanIni: targetStatus,
          tanggalBayar: targetStatus === "LUNAS" ? todayWib : "",
          nominal: targetStatus === "LUNAS" ? classNominalDefault : 0,
          metode: targetStatus === "LUNAS" ? "Tunai" : "",
          updatedBy: updaterName,
        },
      }),
    });
    const json = await res.json();
    if (json.ok) {
      onRefresh();
      notify(
        targetStatus === "BELUM"
          ? `Status infaq Kelas ${kelas} direset untuk bulan baru.`
          : `Seluruh santri Kelas ${kelas} ditandai LUNAS.`,
        targetStatus === "BELUM" ? "warning" : "success"
      );
    } else {
      notify(json.error || "Gagal memperbarui status massal.", "error");
    }
  };

  const kirimAlertInfaqKelas = async (santriIds?: number[]) => {
    const belumIds = allSantriKelas
      .filter((s: any) => s.statusInfaqBulanIni !== "LUNAS")
      .map((s: any) => s.id);
    const ids = santriIds || belumIds;
    if (ids.length === 0) {
      notify("Semua santri di kelas ini sudah LUNAS.", "info");
      return;
    }
    setSendingAlert(true);
    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "KIRIM_ALERT_INFAQ_WA",
          payload: { santriIds: ids, kelas, pengirim: staffUser?.nama || `Wali Kelas ${kelas}` },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        onRefresh();
        if (json.sentCount > 0) {
          notify(
            `Pengingat WA terkirim ke ${json.sentCount} wali santri Kelas ${kelas}.`,
            "success",
            "Alert WA Infaq"
          );
        } else if (json.waLinks?.length > 0) {
          setWaLinksModal(json.waLinks);
          notify("Token Bot WA belum aktif — gunakan tombol Kirim WA Manual.", "warning");
        } else {
          notify(
            json.skippedNoWa > 0
              ? `${json.skippedNoWa} santri belum memiliki nomor WA terdaftar.`
              : "Tidak ada pengingat yang perlu dikirim.",
            "info"
          );
        }
      } else {
        notify(json.error || "Gagal mengirim alert WA.", "error");
      }
    } catch {
      notify("Gangguan koneksi saat mengirim alert WA.", "error");
    }
    setSendingAlert(false);
  };

  const simpanRekKelas = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SAVE_INFAQ_PERSONAL", payload: rekForm }),
    });
    const json = await res.json();
    if (json.ok) {
      onRefresh();
      notify(`Rekening & QRIS Infaq Kelas ${kelas} disimpan.`, "success");
    } else {
      notify(json.error || "Gagal menyimpan rekening kelas.", "error");
    }
  };

  const downloadTemplateExcel = () => {
    const ws = XLSX.utils.json_to_sheet([
      {
        NIS: `${kelas}-001`, Nama_Santri: "Nama Santri", Sub_Kelas: kelas === "A" ? "A Kecil / A Besar (boleh kosong)" : "Reguler",
        Nama_Orangtua: "", No_WA_Ortu: "", Username_Ortu: "", Password_Ortu: "",
      },
    ]);
    ws["!cols"] = [{ wch: 12 }, { wch: 32 }, { wch: 14 }, { wch: 24 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Santri_Kelas_${kelas}`);
    XLSX.writeFile(wb, `Template_Santri_Kelas_${kelas}.xlsx`);
    notify("Template Excel diunduh (kolom username & password boleh dikosongkan).", "info");
  };

  const exportSantriKelasExcel = () => {
    const exportRows = allSantriKelas.map((s: any) => {
      const akun = (data?.ortu || []).find((o: any) => o.santriId === s.id);
      return {
        NIS: s.nis || "",
        Nama_Santri: s.nama || "",
        Sub_Kelas: kelas === "A" ? formatSubKelasALabel(s.subKelas) : (s.subKelas || ""),
        Nama_Orangtua: s.namaOrtu || "",
        No_WA_Ortu: s.noWaOrtu || "",
        Username_Ortu: akun?.username || "",
        Status_Password: Number(akun?.wajibGantiPassword ?? 1) === 1 ? "Default (Wajib Ganti)" : "Pribadi",
      };
    });
    const ws = XLSX.utils.json_to_sheet(exportRows);
    ws["!cols"] = [{ wch: 12 }, { wch: 34 }, { wch: 14 }, { wch: 24 }, { wch: 18 }, { wch: 18 }, { wch: 22 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Santri_Kelas_${kelas}`);
    XLSX.writeFile(wb, `Data_Santri_Kelas_${kelas}.xlsx`);
    notify(`Data ${exportRows.length} santri Kelas ${kelas} diunduh.`, "success");
  };

  const handleUploadExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { raw: false });
      const json: any[] = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "", raw: false });
      const rows = json.map((r) => ({
        nis: String(r.NIS || r.nis || "").trim(),
        nama: String(r.Nama_Santri || r.Nama || r.nama || "").trim(),
        subKelas: kelas === "A" ? String(r.Sub_Kelas || r.sub_kelas || "").trim() : String(r.Sub_Kelas || r.sub_kelas || "Reguler").trim(),
        namaOrtu: String(r.Nama_Orangtua || r.Orangtua || r.nama_ortu || "").trim(),
        noWaOrtu: String(r.No_WA_Ortu || r.no_wa_ortu || "").trim(),
        usernameOrtu: String(r.Username_Ortu || r.username_ortu || "").trim(),
        passwordOrtu: String(r.Password_Ortu || r.password_ortu || "").trim(),
      }));
      const res = await fetch("/api/sim", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "IMPORT_SANTRI", payload: { actorStaffId: Number(staffUser?.id || 0), kelas, rows } }),
      });
      const result = await res.json();
      if (result.ok) {
        onRefresh();
        notify(result.message || `${result.inserted || 0} santri diimpor ke Kelas ${kelas}.`, "success");
      } else {
        notify(result.error || "Gagal mengimpor santri.", "error");
      }
    } catch {
      notify("Gagal membaca file Excel.", "error");
    }
    e.target.value = "";
    setImporting(false);
  };

  const handleImportSheet = async () => {
    if (!sheetUrl) return;
    setImporting(true);
    try {
      const match = sheetUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
      const csvUrl = match ? `https://docs.google.com/spreadsheets/d/${match[1]}/export?format=csv` : sheetUrl;
      const res = await fetch(csvUrl);
      const text = await res.text();
      const wb = XLSX.read(text, { type: "string", raw: false });
      const json: any[] = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "", raw: false });
      const rows = json.map((r) => ({
        nis: String(r.NIS || r.nis || "").trim(),
        nama: String(r.Nama_Santri || r.Nama || r.nama || "").trim(),
        subKelas: kelas === "A" ? String(r.Sub_Kelas || "").trim() : String(r.Sub_Kelas || "Reguler").trim(),
        namaOrtu: String(r.Nama_Orangtua || r.Orangtua || "").trim(),
        noWaOrtu: String(r.No_WA_Ortu || "").trim(),
        usernameOrtu: String(r.Username_Ortu || "").trim(),
        passwordOrtu: String(r.Password_Ortu || "").trim(),
      }));
      const impRes = await fetch("/api/sim", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "IMPORT_SANTRI", payload: { actorStaffId: Number(staffUser?.id || 0), kelas, rows } }),
      });
      const result = await impRes.json();
      if (result.ok) {
        setSheetUrl("");
        onRefresh();
        notify(result.message || "Santri diimpor dari Google Sheets.", "success");
      } else {
        notify(result.error || "Gagal mengimpor Google Sheets.", "error");
      }
    } catch {
      notify("Gagal membaca Google Sheets. Pastikan izin akses link dibuka.", "error");
    }
    setImporting(false);
  };

  const handleSaveSantriKelas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!santriFormModal) return;
    setSavingSantri(true);
    try {
      const isEdit = Boolean(santriFormModal.santriId);
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: isEdit ? "UPDATE_SANTRI_ORTU" : "ADD_SANTRI",
          payload: { ...santriFormModal, kelas, actorStaffId: Number(staffUser?.id || 0) },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setSantriFormModal(null);
        onRefresh();
        notify(
          isEdit
            ? "Data santri berhasil diperbarui."
            : `Santri ditambahkan! Username default ortu: ${json.username} (Pass: ${json.defaultPassword})`,
          "success"
        );
      } else {
        notify(json.error || "Gagal menyimpan data santri.", "error");
      }
    } catch {
      notify("Koneksi gagal saat menyimpan santri.", "error");
    }
    setSavingSantri(false);
  };

  const handleHapusSantriKelas = async (s: any) => {
    const ok = await askConfirm({
      title: `Hapus Santri ${s.nama}?`,
      message: "Data santri beserta riwayat dan akun orangtua akan dihapus dari Kelas " + kelas + ".",
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "DELETE_SANTRI", payload: { santriId: s.id, actorStaffId: Number(staffUser?.id || 0) } }),
    });
    const json = await res.json();
    if (json.ok) {
      onRefresh();
      notify(`Santri ${s.nama} dihapus.`, "info");
    } else {
      notify(json.error || "Gagal menghapus santri.", "error");
    }
  };

  const handleQuickSubKelasA = async (s: any, target: "A Kecil" | "A Besar" | "") => {
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "SET_SUB_KELAS_A",
        payload: { santriId: s.id, subKelas: target, actorStaffId: Number(staffUser?.id || 0) },
      }),
    });
    const json = await res.json();
    if (json.ok) {
      onRefresh();
      notify(`${s.nama} → ${target || "Belum Diatur"}.`, "success");
    } else {
      notify(json.error || "Gagal mengubah sub-kelas.", "error");
    }
  };

  const handleResetOrtuKelas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetOrtuTarget) return;
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "RESET_AKUN_ORTU",
        payload: {
          santriId: resetOrtuTarget.id,
          actorStaffId: Number(staffUser?.id || 0),
          resetUsername: resetUsernameOpt,
          customPassword: resetTempPassInput,
        },
      }),
    });
    const json = await res.json();
    if (json.ok) {
      setResetResult({ username: json.username, tempPassword: json.tempPassword });
      onRefresh();
      notify(json.message || "Akun orang tua berhasil direset.", "success");
    } else {
      notify(json.error || "Gagal reset akun orang tua.", "error");
    }
  };

  const countHadir = santriKelas.filter((s: any) => (formState[s.id]?.statusHadir || "Masuk") === "Masuk").length;
  const countIzin = santriKelas.filter((s: any) => formState[s.id]?.statusHadir === "Izin").length;
  const countSakit = santriKelas.filter((s: any) => formState[s.id]?.statusHadir === "Sakit").length;
  const countAlpa = santriKelas.filter((s: any) => formState[s.id]?.statusHadir === "Tanpa Keterangan").length;

  const urutPoinB = [...santriKelas].sort((a, b) => (b.totalPoin || 0) - (a.totalPoin || 0));
  const top3Poin = urutPoinB.slice(0, 3);
  const top3Hadir = [...santriKelas].sort((a, b) => (b.totalHadir || 0) - (a.totalHadir || 0)).slice(0, 3);
  const bottomThree = [...santriKelas].sort((a, b) => (a.totalPoin || 0) - (b.totalPoin || 0)).slice(0, 3);

  const infaqPrevMonths = getPreviousMonths(infaqBulan, 3);
  const infaqQuickMonths = [...getPreviousMonths(currentMonthWib, 3), currentMonthWib].map((ym) => {
    const belum = allSantriKelas.filter((s: any) => {
      const r = resolveInfaqRecordForMonth(s, data?.infaqLog || [], ym, classNominalDefault);
      return r.status !== "LUNAS";
    }).length;
    return { ym, belum };
  });
  const infaqResolvedMap = new Map<number, ReturnType<typeof resolveInfaqRecordForMonth>>();
  for (const s of allSantriKelas) {
    infaqResolvedMap.set(
      Number(s.id),
      resolveInfaqRecordForMonth(s, data?.infaqLog || [], infaqBulan, classNominalDefault)
    );
  }
  const lunasKelasArr = allSantriKelas.filter((s: any) => infaqResolvedMap.get(Number(s.id))?.status === "LUNAS");
  const paidTodayKelasArr = lunasKelasArr.filter((s: any) => infaqResolvedMap.get(Number(s.id))?.tanggalBayar === todayWib);
  const totalLunasKelas = lunasKelasArr.length;
  const totalBelumKelas = allSantriKelas.length - totalLunasKelas;
  const totalRpHariIni = paidTodayKelasArr.reduce(
    (sum: number, s: any) => sum + (infaqResolvedMap.get(Number(s.id))?.nominal || 0),
    0
  );
  const totalRpBulanIni = lunasKelasArr.reduce(
    (sum: number, s: any) => sum + (infaqResolvedMap.get(Number(s.id))?.nominal || 0),
    0
  );
  const totalRpBelum = totalBelumKelas * classNominalDefault;

  const santriInfaqList = allSantriKelas.filter((s: any) => {
    const rec = infaqResolvedMap.get(Number(s.id));
    if (filterInfaq === "HARI_INI" && !(rec?.status === "LUNAS" && rec?.tanggalBayar === todayWib)) return false;
    if (filterInfaq === "LUNAS" && rec?.status !== "LUNAS") return false;
    if (filterInfaq === "BELUM" && rec?.status === "LUNAS") return false;
    if (cariInfaq.trim()) {
      const q = cariInfaq.toLowerCase();
      return s.nama.toLowerCase().includes(q) || (s.namaOrtu || "").toLowerCase().includes(q);
    }
    return true;
  });

  const subMenus = [
    { id: "presensi", label: "Presensi & Capaian" },
    ...(isKelasB ? [{ id: "klasemen", label: "Klasemen Point" }] : []),
    { id: "bintang", label: "⭐ Bintang Kesolehan" },
    { id: "jadwal", label: "Atur Jadwal" },
    { id: "santri", label: "Data Santri" },
    ...(kelas === "A" ? [{ id: "pembagian_a", label: countABelum > 0 ? `Bagi A Kecil/Besar (${countABelum})` : "Bagi A Kecil/Besar" }] : []),
    { id: "infaq", label: "Atur Infaq" },
    { id: "rekap", label: "Rekap Bulanan" },
    { id: "dokumentasi", label: "Dokumentasi" },
  ];

  const jadwalUtamaHariIni = getJadwalSantri(kelas === "A" ? (filterSubA === "A Besar" ? "A Besar" : "A Kecil") : "UMUM");
  const dokKelas = (data?.dok || []).filter((d: any) => d.kelas === kelas);

  return (
    <div className={`p-3.5 sm:p-5 ${radius} ${latarClass} border border-slate-200/90 shadow-sm space-y-4`}>
      {/* Header Ruang Kelas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 pb-3.5">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#0F5132] text-white">
            Ruang Wali Kelas {kelas}
          </span>
          <h2 className="text-lg sm:text-2xl font-extrabold text-[#0F4C5C] mt-1 leading-tight">
            Manajemen Kelas {kelas} {isKelasB ? "— Sistem Point" : ""}
          </h2>
        </div>

        <div className="flex items-center justify-between sm:justify-start gap-2 bg-white px-3.5 py-2 rounded-2xl border border-slate-200 shadow-sm w-full sm:w-auto">
          <span className="text-xs font-bold text-slate-500 whitespace-nowrap">{hariIni}:</span>
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="text-xs sm:text-sm font-bold text-[#0F5132] outline-none bg-transparent cursor-pointer"
          />
        </div>
      </div>

      {/* Sub-Menu Pill Rounded */}
      <div className={`grid grid-cols-2 sm:grid-cols-4 ${isKelasB ? "lg:grid-cols-7" : "lg:grid-cols-6"} gap-2`}>
        {subMenus.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setSubMenu(m.id)}
            className={`px-3.5 py-2.5 text-center font-bold text-xs sm:text-sm transition border rounded-2xl ${
              subMenu === m.id
                ? "bg-[#0F5132] text-white border-[#D4AF37] shadow-md"
                : "bg-white text-slate-700 border-slate-200 hover:border-[#0F5132]"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* SUB-MENU 1: PRESENSI RINGKAS & SIMPEL */}
      {subMenu === "presensi" && (
        <div className="space-y-3">
          <div className="bg-white px-4 py-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                <span className="font-extrabold text-[#0F4C5C]">Jadwal {hariIni}: {jadwalUtamaHariIni}</span>
                <span className="text-slate-300">|</span>
                <span className="text-slate-500">
                  <b>M</b> Masuk &nbsp;<b>I</b> Izin &nbsp;<b>S</b> Sakit &nbsp;<b>A</b> Alpa
                </span>
              </div>
              {kelas === "A" && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {[
                    { id: "SEMUA", label: `Semua A (${allSantriKelas.length})` },
                    { id: "A Kecil", label: `A Kecil (${countAKecil})` },
                    { id: "A Besar", label: `A Besar (${countABesar})` },
                    ...(countABelum > 0 ? [{ id: "BELUM", label: `Belum Diatur (${countABelum})` }] : []),
                  ].map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setFilterSubA(sub.id)}
                      className={`px-3 py-1 text-[11px] font-bold rounded-full border transition ${
                        filterSubA === sub.id
                          ? sub.id === "BELUM" ? "bg-amber-600 text-white border-amber-600" : "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                          : sub.id === "BELUM" ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-slate-50 text-slate-600 border-slate-200"
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {santriKelas.length > 0 && (
              <button
                type="button"
                onClick={tandaiSemuaMasuk}
                className="px-3.5 py-2 text-xs font-bold rounded-xl bg-emerald-50 text-[#0F5132] border border-emerald-200 hover:bg-emerald-100 whitespace-nowrap self-start sm:self-center transition"
              >
                ✓ Tandai Semua Masuk
              </button>
            )}
          </div>

          {santriKelas.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl text-center text-sm text-slate-500 border border-slate-200">
              Belum ada santri di Kelas {kelas}. Tambahkan lewat tab <b>Data Santri</b>.
            </div>
          ) : (
            <div className="space-y-2.5">
              {santriKelas.map((s: any, idx: number) => {
                const defaultMateri = getJadwalSantri(s.subKelas);
                const st = formState[s.id] || {
                  statusHadir: "Masuk",
                  jenisCapaian: normalizeJenisFromSchedule(defaultMateri),
                  iqraJilid: "Iqra 1",
                  iqraHalaman: "1",
                  iqraBarisMode: "FULL 1 Halaman",
                  iqraBarisManual: "",
                  quranItems: [makeDefaultQuranItem()],
                  nilaiMode: "",
                  nilaiManual: "",
                  doaAdab: DOA_HARIAN_KELAS_A[0],
                  catatanGuru: "",
                  poinInput: isKelasB ? {} : null,
                };
                const status = st.statusHadir || "Masuk";
                const isMasuk = status === "Masuk";
                const isOpen = isMasuk && !!expandedMap[s.id];
                const jenisAktif = st.jenisCapaian || normalizeJenisFromSchedule(defaultMateri);
                const pIn = st.poinInput || {};
                const previewPoinB = isKelasB && isMasuk
                  ? 3 + (pIn.menulis ? 10 : 0) + (pIn.sholatRapih ? 5 : 0) + (pIn.sholatBercanda ? -10 : 0) + (pIn.bercandaBelajar ? -5 : 0)
                  : 0;
                const summaryInfo = isMasuk ? getCapaianSummaryInfo(st, defaultMateri) : { text: "", nilaiBadge: "" };
                const quranItemsRow: QuranFormItem[] = Array.isArray(st.quranItems) && st.quranItems.length > 0
                  ? st.quranItems
                  : [makeDefaultQuranItem()];
                const avgQuranNilai = computeAverageNilai(
                  quranItemsRow.map((qi) => ({ nilai: resolveNilaiFromForm(qi.nilaiMode, qi.nilaiManual) }))
                );

                return (
                  <div
                    key={s.id}
                    className={`bg-white px-4 py-3 rounded-2xl border shadow-sm transition ${
                      isOpen ? "border-[#0F5132]/40 ring-2 ring-[#0F5132]/5" : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {/* Baris Utama Ringkas */}
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-extrabold inline-flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="text-sm sm:text-[15px] font-extrabold text-slate-900 truncate">{s.nama}</span>
                          {kelas === "A" && (() => {
                            const normA = normalizeSubKelasA(s.subKelas);
                            return (
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                normA === "A Kecil"
                                  ? "bg-emerald-50 text-[#0F5132] border-emerald-200"
                                  : normA === "A Besar"
                                  ? "bg-sky-50 text-[#0F4C5C] border-sky-200"
                                  : "bg-amber-50 text-amber-800 border-amber-200"
                              }`}>
                                {normA || "Belum Diatur"}
                              </span>
                            );
                          })()}
                          {isKelasB && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                              {s.totalPoin || 0} pts
                            </span>
                          )}
                          {st.alreadySaved && (
                            <span className="w-2 h-2 rounded-full bg-emerald-500" title="Sudah tersimpan pada tanggal ini" />
                          )}
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                          {!isMasuk ? (
                            <span className="text-slate-500 italic">
                              Status: <b>{status}</b> (tanpa capaian)
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => toggleExpand(s.id)}
                                className={`px-2.5 py-1 rounded-full font-bold transition ${
                                  isOpen
                                    ? "bg-[#0F4C5C] text-white"
                                    : "bg-slate-100 text-[#0F4C5C] hover:bg-emerald-50 hover:text-[#0F5132]"
                                }`}
                              >
                                {isOpen
                                  ? "▲ Tutup"
                                  : isKelasB
                                  ? "✎ Isi Capaian & Poin"
                                  : jenisAktif === "Iqra"
                                  ? "✎ Isi Iqra"
                                  : jenisAktif === "Hafalan Al-Quran"
                                  ? "✎ Isi Al-Qur'an"
                                  : "✎ Isi Capaian"}
                              </button>
                              {isKelasB && (
                                <span className="font-bold px-2 py-0.5 rounded-full bg-[#0F5132] text-[#E6C768] text-[10px]">
                                  Hari ini: {previewPoinB > 0 ? `+${previewPoinB}` : previewPoinB}
                                </span>
                              )}
                              {summaryInfo.text && !isOpen && (
                                <span className="text-slate-500 truncate max-w-[200px] sm:max-w-sm">
                                  {summaryInfo.text}
                                </span>
                              )}
                              {summaryInfo.nilaiBadge && !isOpen && (
                                <span className="font-bold px-2 py-0.5 rounded-full bg-amber-50 text-[#0F5132] border border-[#D4AF37]/60 text-[10px] shrink-0">
                                  Nilai: {summaryInfo.nilaiBadge}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {STATUS_OPTIONS.map((opt) => {
                          const active = status === opt.key;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              title={opt.title}
                              onClick={() => setStatusSantri(s.id, opt.key)}
                              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border text-xs font-extrabold transition ${
                                active
                                  ? opt.activeClass
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-400"
                              }`}
                            >
                              {opt.short}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Panel Expandable */}
                    {isOpen && (
                      <div className="mt-3 p-3.5 rounded-2xl bg-slate-50/90 border border-slate-200 space-y-3 animate-modal-pop">
                        {isKelasB && (
                          <div className="bg-amber-50/90 border border-amber-200 p-3 rounded-xl space-y-2">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-extrabold text-amber-900">Point Harian (Masuk otomatis +3)</span>
                              <span className="font-extrabold text-[#0F5132]">
                                Total: {previewPoinB > 0 ? `+${previewPoinB}` : previewPoinB}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {[
                                { key: "menulis", label: "Menulis +10", pos: true },
                                { key: "sholatRapih", label: "Sholat Rapih +5", pos: true },
                                { key: "sholatBercanda", label: "Sholat Bercanda -10", pos: false },
                                { key: "bercandaBelajar", label: "Ganggu -5", pos: false },
                              ].map((item) => {
                                const checked = !!pIn[item.key];
                                return (
                                  <button
                                    key={item.key}
                                    type="button"
                                    onClick={() => updateRow(s.id, { poinInput: { ...pIn, [item.key]: !checked } })}
                                    className={`px-3 py-1.5 text-[11px] font-bold rounded-xl border transition ${
                                      checked
                                        ? item.pos
                                          ? "bg-emerald-700 text-white border-emerald-700 shadow-sm"
                                          : "bg-rose-700 text-white border-rose-700 shadow-sm"
                                        : "bg-white text-slate-700 border-slate-200"
                                    }`}
                                  >
                                    {checked ? "✓ " : ""}{item.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-bold text-slate-500 mr-1">Materi:</span>
                          {[
                            { id: "Iqra", label: "Iqra" },
                            { id: "Hafalan Al-Quran", label: "Al-Qur'an" },
                            { id: "Doa-Doa Harian", label: "Doa / Adab" },
                          ].map((mat) => {
                            const active =
                              mat.id === "Doa-Doa Harian"
                                ? jenisAktif !== "Iqra" && jenisAktif !== "Hafalan Al-Quran"
                                : jenisAktif === mat.id;
                            return (
                              <button
                                key={mat.id}
                                type="button"
                                onClick={() => updateRow(s.id, { jenisCapaian: mat.id })}
                                className={`px-3 py-1.5 text-[11px] font-bold rounded-full border transition ${
                                  active
                                    ? "bg-[#0F4C5C] text-white border-[#0F4C5C] shadow-sm"
                                    : "bg-white text-slate-600 border-slate-200 hover:border-[#0F4C5C]"
                                }`}
                              >
                                {mat.label}
                              </button>
                            );
                          })}
                        </div>

                        {jenisAktif === "Iqra" ? (
                          <div className="space-y-2.5">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              <RoundedSelect
                                size="sm"
                                value={st.iqraJilid || "Iqra 1"}
                                onChange={(val) => updateRow(s.id, { iqraJilid: val })}
                                options={["Iqra 1", "Iqra 2", "Iqra 3", "Iqra 4", "Iqra 5", "Iqra 6"].map((iq) => ({ value: iq, label: iq }))}
                                ariaLabel="Jilid Iqra"
                              />
                              <RoundedSelect
                                size="sm"
                                value={st.iqraHalaman || "1"}
                                onChange={(val) => updateRow(s.id, { iqraHalaman: val })}
                                options={Array.from({ length: 32 }, (_, i) => ({ value: String(i + 1), label: `Hal ${i + 1}` }))}
                                searchPlaceholder="Cari halaman..."
                                ariaLabel="Halaman Iqra"
                              />
                              <RoundedSelect
                                size="sm"
                                className="col-span-2"
                                value={st.iqraBarisMode || "FULL 1 Halaman"}
                                onChange={(val) => updateRow(s.id, { iqraBarisMode: val })}
                                options={PILIHAN_BARIS_IQRA.map((b) => ({
                                  value: b,
                                  label: b === "FULL 1 Halaman" ? "★ FULL 1 Halaman" : b === "MANUAL" ? "Ketik baris manual..." : b,
                                }))}
                                searchPlaceholder="Cari baris..."
                                ariaLabel="Baris Iqra"
                              />
                            </div>
                            {st.iqraBarisMode === "MANUAL" && (
                              <input
                                type="text"
                                placeholder="Contoh baris: 2-5"
                                value={st.iqraBarisManual || ""}
                                onChange={(e) => updateRow(s.id, { iqraBarisManual: e.target.value })}
                                className="app-input px-3.5 py-2 text-xs rounded-2xl border border-slate-200 bg-white w-full sm:w-44"
                              />
                            )}
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-bold text-slate-600">Nilai:</span>
                              <RoundedSelect
                                size="sm"
                                className="w-56"
                                value={st.nilaiMode || ""}
                                onChange={(val) => updateRow(s.id, { nilaiMode: val })}
                                options={PILIHAN_NILAI}
                                placeholder="Pilih Nilai..."
                                searchable={false}
                                ariaLabel="Nilai Iqra"
                              />
                              {st.nilaiMode === "MANUAL" && (
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  placeholder="0–100"
                                  value={st.nilaiManual || ""}
                                  onChange={(e) => updateRow(s.id, { nilaiManual: e.target.value })}
                                  className="app-input px-3 py-2 text-xs font-bold rounded-2xl border border-slate-200 bg-white w-24"
                                />
                              )}
                            </div>
                          </div>
                        ) : jenisAktif === "Hafalan Al-Quran" ? (
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <span className="font-bold text-[#0F4C5C]">
                                Setoran Al-Qur&apos;an sekali duduk <span className="font-medium text-slate-500">(bisa lebih dari 2 surat)</span>
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 font-bold">
                                  {quranItemsRow.length} surat
                                </span>
                                {avgQuranNilai && (
                                  <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-[#D4AF37]/60 text-[#0F5132] font-extrabold">
                                    Rata-rata: {avgQuranNilai}
                                  </span>
                                )}
                              </div>
                            </div>

                            {quranItemsRow.map((qi, qIdx) => (
                              <div
                                key={qIdx}
                                className="p-3 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#0F5132]">
                                    <span className="w-5 h-5 rounded-lg bg-emerald-50 border border-emerald-200 inline-flex items-center justify-center text-[10px]">
                                      {qIdx + 1}
                                    </span>
                                    Surat {qIdx + 1}
                                  </span>
                                  {quranItemsRow.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => removeQuranItem(s.id, qIdx)}
                                      className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold hover:bg-rose-100 transition"
                                    >
                                      ✕ Hapus
                                    </button>
                                  )}
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-center">
                                  <RoundedSelect
                                    size="sm"
                                    className="col-span-1 sm:col-span-2"
                                    value={qi.quranJuz || "Juz 30"}
                                    onChange={(val) => updateQuranItem(s.id, qIdx, { quranJuz: val })}
                                    options={Array.from({ length: 30 }, (_, i) => ({ value: `Juz ${i + 1}`, label: `Juz ${i + 1}` }))}
                                    searchPlaceholder="Cari juz..."
                                    ariaLabel={`Juz surat ${qIdx + 1}`}
                                  />
                                  <RoundedSelect
                                    size="sm"
                                    className="col-span-1 sm:col-span-3"
                                    value={qi.quranSurat || "An-Naba"}
                                    onChange={(val) => updateQuranItem(s.id, qIdx, { quranSurat: val })}
                                    options={SURAT_JUZ_30_DAN_UMUM.map((sr) => ({ value: sr, label: sr }))}
                                    searchPlaceholder="Cari nama surat..."
                                    ariaLabel={`Nama surat ${qIdx + 1}`}
                                  />
                                  <div className="col-span-2 sm:col-span-4 flex items-center gap-1.5">
                                    <input
                                      type="text"
                                      disabled={!!qi.quranFull}
                                      placeholder="Ayat (mis: 1-5)"
                                      value={qi.quranFull ? "FULL 1 Surat" : (qi.quranAyat || "")}
                                      onChange={(e) => updateQuranItem(s.id, qIdx, { quranAyat: e.target.value })}
                                      className="app-input flex-1 min-w-0 px-3 py-2 text-xs rounded-2xl border border-slate-200 bg-white disabled:bg-amber-50 disabled:font-bold disabled:text-amber-900"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => updateQuranItem(s.id, qIdx, { quranFull: !qi.quranFull })}
                                      className={`px-3 py-2 text-xs font-bold rounded-2xl border whitespace-nowrap transition shrink-0 ${
                                        qi.quranFull
                                          ? "bg-[#D4AF37] text-slate-950 border-[#D4AF37]"
                                          : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#D4AF37]"
                                      }`}
                                    >
                                      ★ FULL
                                    </button>
                                  </div>
                                  <div className="col-span-2 sm:col-span-3 flex items-center gap-1.5">
                                    <RoundedSelect
                                      size="sm"
                                      className="flex-1 min-w-0"
                                      value={qi.nilaiMode || ""}
                                      onChange={(val) => updateQuranItem(s.id, qIdx, { nilaiMode: val })}
                                      options={PILIHAN_NILAI}
                                      placeholder="Nilai..."
                                      searchable={false}
                                      ariaLabel={`Nilai surat ${qIdx + 1}`}
                                    />
                                    {qi.nilaiMode === "MANUAL" && (
                                      <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        placeholder="0-100"
                                        value={qi.nilaiManual || ""}
                                        onChange={(e) => updateQuranItem(s.id, qIdx, { nilaiManual: e.target.value })}
                                        className="app-input w-20 px-2.5 py-2 text-xs font-bold rounded-2xl border border-slate-200 bg-white shrink-0"
                                      />
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}

                            <button
                              type="button"
                              onClick={() => addQuranItem(s.id)}
                              className="w-full py-2.5 px-4 rounded-2xl border-2 border-dashed border-[#0F5132]/40 bg-emerald-50/40 hover:bg-emerald-50 hover:border-[#0F5132] text-[#0F5132] text-xs font-extrabold transition flex items-center justify-center gap-1.5"
                            >
                              <span>+ Tambah Surat Lagi (Setoran Sekali Duduk)</span>
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                              <RoundedSelect
                                size="sm"
                                className="sm:col-span-5"
                                value={st.doaAdab || DOA_HARIAN_KELAS_A[0]}
                                onChange={(val) => updateRow(s.id, { doaAdab: val })}
                                options={DOA_HARIAN_KELAS_A.map((d) => ({ value: d, label: d }))}
                                searchPlaceholder="Cari doa / adab..."
                                ariaLabel="Pilih doa atau adab"
                              />
                              <div className="sm:col-span-4 flex items-center gap-1.5">
                                <RoundedSelect
                                  size="sm"
                                  className="flex-1 min-w-0"
                                  value={st.nilaiMode || ""}
                                  onChange={(val) => updateRow(s.id, { nilaiMode: val })}
                                  options={PILIHAN_NILAI}
                                  placeholder="Nilai..."
                                  searchable={false}
                                  ariaLabel="Nilai doa atau adab"
                                />
                                {st.nilaiMode === "MANUAL" && (
                                  <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    placeholder="0-100"
                                    value={st.nilaiManual || ""}
                                    onChange={(e) => updateRow(s.id, { nilaiManual: e.target.value })}
                                    className="app-input w-20 px-2.5 py-2 text-xs font-bold rounded-2xl border border-slate-200 bg-white shrink-0"
                                  />
                                )}
                              </div>
                              <input
                                type="text"
                                placeholder="Catatan..."
                                value={st.catatanGuru || ""}
                                onChange={(e) => updateRow(s.id, { catatanGuru: e.target.value })}
                                className="app-input sm:col-span-3 px-3 py-2 text-xs rounded-2xl border border-slate-200 bg-white w-full"
                              />
                            </div>
                          </div>
                        )}

                        {jenisAktif !== "Doa-Doa Harian" && jenisAktif !== "Materi Adab" && jenisAktif !== "Lainnya" && (
                          <input
                            type="text"
                            placeholder="Catatan guru (opsional)..."
                            value={st.catatanGuru || ""}
                            onChange={(e) => updateRow(s.id, { catatanGuru: e.target.value })}
                            className="app-input w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {santriKelas.length > 0 && (
            <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="text-xs flex flex-wrap gap-2 font-bold">
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">Masuk: {countHadir}</span>
                <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700">Izin: {countIzin}</span>
                <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700">Sakit: {countSakit}</span>
                <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700">Alpa: {countAlpa}</span>
              </div>
              <button
                type="button"
                disabled={savingAll}
                onClick={simpanSemuaPresensi}
                className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#0F5132] text-white font-bold text-sm hover:bg-[#0c4228] disabled:opacity-60 shadow transition"
              >
                {savingAll ? "Menyimpan..." : `Simpan Semua Presensi (${santriKelas.length})`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* KLASEMEN KELAS B — BOX ROUNDED (bukan tabel Excel) */}
      {subMenu === "klasemen" && isKelasB && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="bg-white p-4 rounded-2xl border-2 border-[#D4AF37]/80 shadow-sm space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm text-[#0F5132]">🏆 Top 3 Point Terbesar</h3>
                <button
                  type="button"
                  onClick={() => setSubMenu("bintang")}
                  className="text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-[#0F5132] text-[#F3DC92]"
                >
                  + Tambah Point
                </button>
              </div>
              {top3Poin.map((s: any, i: number) => {
                const fotoSrc = s.fotoUrl ? (s.fotoUrl.startsWith("data:image/") ? s.fotoUrl : normalizeDriveImageUrl(s.fotoUrl)) : "";
                return (
                  <div key={s.id} className="flex justify-between items-center gap-2 p-2 rounded-xl bg-amber-50/70 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      {fotoSrc ? (
                        <img src={fotoSrc} alt={s.nama} className="w-8 h-8 rounded-lg object-cover border border-[#D4AF37] shrink-0" />
                      ) : (
                        <span className="w-8 h-8 rounded-lg bg-[#0F5132] text-[#F3DC92] flex items-center justify-center text-[10px] font-extrabold shrink-0">
                          {getSantriInitials(s.nama)}
                        </span>
                      )}
                      <span className="font-bold truncate">#{i + 1} {s.nama}</span>
                    </div>
                    <span className="font-extrabold text-[#0F5132] shrink-0">{s.totalPoin || 0} pts</span>
                  </div>
                );
              })}
            </div>
            <div className="bg-white p-4 rounded-2xl border-2 border-emerald-300 shadow-sm space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm text-[#0F4C5C]">🌟 Top 3 Capaian Terbaik</h3>
                <button
                  type="button"
                  onClick={() => setSubMenu("bintang")}
                  className="text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-emerald-50 text-[#0F5132] border border-emerald-200"
                >
                  Atur / Foto
                </button>
              </div>
              {computeAutoTop3KelasB(data?.santri || [], data?.presensi || [], "AUTO_CAPAIAN_B").map((item) => {
                const fotoSrc = item.fotoUrl ? (item.fotoUrl.startsWith("data:image/") ? item.fotoUrl : normalizeDriveImageUrl(item.fotoUrl)) : "";
                return (
                  <div key={item.santriId} className="flex justify-between items-center gap-2 p-2 rounded-xl bg-emerald-50/60 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      {fotoSrc ? (
                        <img src={fotoSrc} alt={item.nama} className="w-8 h-8 rounded-lg object-cover border border-emerald-300 shrink-0" />
                      ) : (
                        <span className="w-8 h-8 rounded-lg bg-[#0F4C5C] text-white flex items-center justify-center text-[10px] font-extrabold shrink-0">
                          {getSantriInitials(item.nama)}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="font-bold truncate">#{item.peringkat} {item.nama}</p>
                        <p className="text-[10px] text-slate-500 truncate">{item.catatan}</p>
                      </div>
                    </div>
                    <span className="font-extrabold text-[#0F5132] shrink-0">{item.labelNilai}</span>
                  </div>
                );
              })}
            </div>
            <div className="bg-white p-4 rounded-2xl border border-sky-200 shadow-sm space-y-2">
              <h3 className="font-extrabold text-sm text-[#0F4C5C]">1–3 Paling Sering Hadir</h3>
              {top3Hadir.map((s: any, i: number) => (
                <div key={s.id} className="flex justify-between items-center p-2.5 rounded-xl bg-sky-50/70 text-xs">
                  <span className="font-bold truncate">#{i + 1} {s.nama}</span>
                  <span className="font-extrabold text-sky-700 shrink-0">{s.totalHadir || 0}x</span>
                </div>
              ))}
            </div>
            <div className="bg-white p-4 rounded-2xl border border-rose-200 shadow-sm space-y-2">
              <h3 className="font-extrabold text-sm text-rose-700">Perlu Semangat (Bottom 3)</h3>
              {bottomThree.map((s: any, i: number) => (
                <div key={s.id} className="flex justify-between items-center p-2.5 rounded-xl bg-rose-50/70 text-xs">
                  <span className="font-bold truncate">#{i + 1} {s.nama}</span>
                  <span className="font-extrabold text-rose-600 shrink-0">{s.totalPoin || 0} pts</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-extrabold text-sm sm:text-base text-[#0F4C5C]">Klasemen Keseluruhan Kelas B</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {urutPoinB.map((s: any, idx: number) => (
                <div key={s.id} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 ${idx < 3 ? "bg-[#D4AF37] text-slate-950" : "bg-white text-slate-600 border border-slate-200"}`}>
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">{s.nama}</p>
                      <p className="text-[11px] text-slate-500">Hadir: {s.totalHadir || 0} hari</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#0F5132] text-[#E6C768] text-xs font-extrabold shrink-0">
                    {s.totalPoin || 0} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BINTANG KESOLEHAN TIAP KELAS (3 TERATAS + KRITERIA + FOTO SANTRI) */}
      {subMenu === "bintang" && (
        <BintangKesolehanManager kelas={kelas} data={data} staffUser={staffUser} onRefresh={onRefresh} />
      )}

      {/* JADWAL PELAJARAN MULTI-SLOT, MAPEL MANUAL & DESAIN POSTER UNIK */}
      {subMenu === "jadwal" && (
        <JadwalKelasSection mode="wali" kelasAwal={kelas} data={data} staffUser={staffUser} onRefresh={onRefresh} />
      )}

      {/* DATA SANTRI — KELOLA LENGKAP PER WALI KELAS */}
      {subMenu === "santri" && (
        <div className="space-y-4">
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-[#0F4C5C]">Kelola Data Santri Kelas {kelas}</h3>
                <p className="text-[11px] text-slate-500">Tambah, edit data santri, atur akun orang tua, impor/ekspor Excel (username &amp; password boleh kosong).</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSantriFormModal({
                      santriId: null, nis: "", nama: "", subKelas: kelas === "A" ? "A Kecil" : "Reguler",
                      namaOrtu: "", noWaOrtu: "", fotoUrl: "", username: "", password: "", statusInfaqBulanIni: "BELUM",
                    })
                  }
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-[#0F5132] text-white shadow-sm"
                >
                  + Tambah Santri
                </button>
                <button type="button" onClick={exportSantriKelasExcel} className="px-3.5 py-2 text-xs font-bold rounded-xl bg-emerald-50 text-[#0F5132] border border-emerald-200">
                  ⬇ Export Excel
                </button>
                <button type="button" onClick={downloadTemplateExcel} className="px-3.5 py-2 text-xs font-bold rounded-xl bg-[#D4AF37] text-slate-950">
                  📄 Template
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                <p className="text-xs font-bold text-slate-700">1. Upload File Excel (.xlsx / .csv)</p>
                <input type="file" accept=".xlsx,.xls,.csv" disabled={importing} onChange={handleUploadExcel} className="text-xs w-full bg-white p-2 rounded-xl border border-slate-200" />
              </div>
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                <p className="text-xs font-bold text-slate-700">2. Impor dari Google Sheets</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input type="text" placeholder="Link Google Sheets..." value={sheetUrl} onChange={(e) => setSheetUrl(e.target.value)} className="app-input text-xs flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white" />
                  <button type="button" disabled={importing} onClick={handleImportSheet} className="px-4 py-2 text-xs font-bold rounded-xl bg-[#0F4C5C] text-white">Impor</button>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <input
                type="text"
                placeholder="Cari nama santri, NIS, username ortu, atau wali..."
                value={cariSantriKelas}
                onChange={(e) => setCariSantriKelas(e.target.value)}
                className="app-input px-3.5 py-2 text-xs rounded-xl border border-slate-200 flex-1"
              />
              {kelas === "A" && (
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "SEMUA", label: `Semua (${allSantriKelas.length})` },
                    { id: "A Kecil", label: `A Kecil (${countAKecil})` },
                    { id: "A Besar", label: `A Besar (${countABesar})` },
                    ...(countABelum > 0 ? [{ id: "BELUM", label: `Belum Diatur (${countABelum})` }] : []),
                  ].map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setFilterSubA(sub.id)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold border ${
                        filterSubA === sub.id
                          ? sub.id === "BELUM" ? "bg-amber-600 text-white border-amber-600" : "bg-[#0F5132] text-white border-[#0F5132]"
                          : sub.id === "BELUM" ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-slate-50 text-slate-600 border-slate-200"
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setSubMenu("pembagian_a")}
                    className="px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-[#0F4C5C] text-white hover:opacity-90"
                  >
                    ⇄ Atur Massal
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {santriKelas
              .filter((s: any) => {
                if (!cariSantriKelas.trim()) return true;
                const q = cariSantriKelas.toLowerCase();
                const akun = (data?.ortu || []).find((o: any) => o.santriId === s.id);
                return (
                  String(s.nama || "").toLowerCase().includes(q) ||
                  String(s.nis || "").toLowerCase().includes(q) ||
                  String(s.namaOrtu || "").toLowerCase().includes(q) ||
                  String(akun?.username || "").toLowerCase().includes(q)
                );
              })
              .map((s: any) => {
                const akun = (data?.ortu || []).find((o: any) => o.santriId === s.id);
                const lunas = s.statusInfaqBulanIni === "LUNAS";
                const wajibGanti = Number(akun?.wajibGantiPassword ?? 1) === 1;
                return (
                  <div key={s.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {s.fotoUrl ? (
                          <img
                            src={s.fotoUrl.startsWith("data:image/") ? s.fotoUrl : normalizeDriveImageUrl(s.fotoUrl)}
                            alt={s.nama}
                            className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0 mt-0.5"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0F5132] flex items-center justify-center text-xs font-extrabold shrink-0 mt-0.5">
                            {getSantriInitials(s.nama)}
                          </div>
                        )}
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600">{s.nis}</span>
                        <h4 className="text-sm font-extrabold text-slate-900 mt-1 truncate">{s.nama}</h4>
                        <p className="text-[11px] text-slate-500">
                          {kelas === "A" ? formatSubKelasALabel(s.subKelas) : s.subKelas} • Wali: {s.namaOrtu}
                        </p>
                        {kelas === "A" && (() => {
                          const normA = normalizeSubKelasA(s.subKelas);
                          return (
                            <div className="flex flex-wrap items-center gap-1 mt-1.5">
                              {(["A Kecil", "A Besar"] as const).map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => handleQuickSubKelasA(s, normA === opt ? "" : opt)}
                                  className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold border transition ${
                                    normA === opt
                                      ? opt === "A Kecil"
                                        ? "bg-[#0F5132] text-white border-[#0F5132]"
                                        : "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                                      : "bg-slate-50 text-slate-500 border-slate-200 hover:border-slate-400"
                                  }`}
                                  title={normA === opt ? `Klik untuk kosongkan dari ${opt}` : `Masukkan ke ${opt}`}
                                >
                                  {normA === opt ? `✓ ${opt}` : opt}
                                </button>
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleInfaqQuick(s)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 transition ${
                          lunas ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {lunas ? "Infaq Lunas" : "Belum Lunas"}
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-slate-100 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[#0F5132] bg-emerald-50 px-2 py-0.5 rounded-lg">
                          ID: <b>{akun?.username || "-"}</b>
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${wajibGanti ? "bg-amber-50 text-amber-800 border border-amber-200" : "bg-emerald-50 text-emerald-800 border border-emerald-200"}`}>
                          {wajibGanti ? "Pass Default" : "Pass Pribadi ✓"}
                        </span>
                      </div>
                      <span className="text-slate-500">WA: {s.noWaOrtu || "Belum ada"}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setSantriFormModal({
                            santriId: s.id, nis: s.nis || "", nama: s.nama || "",
                            subKelas: kelas === "A" ? normalizeSubKelasA(s.subKelas) : (s.subKelas || "Reguler"),
                            namaOrtu: s.namaOrtu || "", noWaOrtu: s.noWaOrtu || "", fotoUrl: s.fotoUrl || "",
                            username: akun?.username || "", password: "", statusInfaqBulanIni: s.statusInfaqBulanIni || "BELUM",
                          })
                        }
                        className="flex-1 py-1.5 px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-bold text-[#0F4C5C] hover:border-[#0F4C5C]"
                      >
                        Edit Data
                      </button>
                      <button
                        type="button"
                        onClick={() => { setResetOrtuTarget(s); setResetUsernameOpt(false); setResetTempPassInput(""); setResetResult(null); }}
                        className="py-1.5 px-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
                      >
                        🔑 Reset Akun
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHapusSantriKelas(s)}
                        className="py-1.5 px-2.5 rounded-xl bg-rose-50 text-rose-700 text-[11px] font-bold hover:bg-rose-100"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>

          {santriFormModal && (
            <div className="fixed inset-0 z-[90] bg-slate-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 animate-soft-fade">
              <form
                onSubmit={handleSaveSantriKelas}
                className="bg-white w-full max-w-lg rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-3.5 animate-modal-pop"
              >
                <h4 className="font-extrabold text-base text-[#0F4C5C]">
                  {santriFormModal.santriId ? `Edit Santri: ${santriFormModal.nama}` : `Tambah Santri Baru (Kelas ${kelas})`}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">NIS</label>
                    <input type="text" placeholder={`Kosong = otomatis ${kelas}-...`} value={santriFormModal.nis} onChange={(e) => setSantriFormModal({ ...santriFormModal, nis: e.target.value })} className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Sub-Kelas</label>
                    {kelas === "A" ? (
                      <RoundedSelect
                        size="sm"
                        value={normalizeSubKelasA(santriFormModal.subKelas)}
                        onChange={(val) => setSantriFormModal({ ...santriFormModal, subKelas: val })}
                        options={[...SUB_KELAS_A_OPTIONS]}
                        searchable={false}
                        ariaLabel="Pilih sub kelas A"
                      />
                    ) : (
                      <input type="text" placeholder="Reguler" value={santriFormModal.subKelas} onChange={(e) => setSantriFormModal({ ...santriFormModal, subKelas: e.target.value })} className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-bold text-slate-600">Nama Lengkap Santri *</label>
                    <input required type="text" value={santriFormModal.nama} onChange={(e) => setSantriFormModal({ ...santriFormModal, nama: e.target.value })} className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Nama Orangtua / Wali</label>
                    <input type="text" value={santriFormModal.namaOrtu} onChange={(e) => setSantriFormModal({ ...santriFormModal, namaOrtu: e.target.value })} className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">No. WA Ortu (08xx)</label>
                    <input type="text" value={santriFormModal.noWaOrtu} onChange={(e) => setSantriFormModal({ ...santriFormModal, noWaOrtu: e.target.value })} className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Username Ortu {santriFormModal.santriId ? "(opsional)" : "(kosong = NIS)"}</label>
                    <input type="text" placeholder="huruf kecil tanpa spasi" value={santriFormModal.username} onChange={(e) => setSantriFormModal({ ...santriFormModal, username: e.target.value.toLowerCase().replace(/\s+/g, "") })} className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">
                      {santriFormModal.santriId ? "Password Baru (kosong = tidak diubah)" : "Password Awal (kosong = 123456)"}
                    </label>
                    <input type="text" placeholder={santriFormModal.santriId ? "Biarkan kosong jika tetap" : "Default 123456"} value={santriFormModal.password} onChange={(e) => setSantriFormModal({ ...santriFormModal, password: e.target.value })} className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono" />
                  </div>
                  <div className="sm:col-span-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                    {santriFormModal.fotoUrl ? (
                      <img
                        src={santriFormModal.fotoUrl.startsWith("data:image/") ? santriFormModal.fotoUrl : normalizeDriveImageUrl(santriFormModal.fotoUrl)}
                        alt="Preview Foto"
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#0F5132] text-[#F3DC92] flex items-center justify-center text-xs font-extrabold shrink-0">
                        {getSantriInitials(santriFormModal.nama || "ST")}
                      </div>
                    )}
                    <div className="flex-1 min-w-0 space-y-1">
                      <label className="text-[11px] font-bold text-slate-700 block">Foto Santri (tampil di Bintang Kesolehan)</label>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          try {
                            const url = await compressSantriPhoto(f);
                            setSantriFormModal((prev: any) => ({ ...prev, fotoUrl: url }));
                            notify("Foto siap disimpan.", "info");
                          } catch (err: any) {
                            notify(err?.message || "Gagal membaca foto.", "error");
                          }
                        }}
                        className="text-[11px] w-full"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button type="button" onClick={() => setSantriFormModal(null)} className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-100 text-slate-700">Batal</button>
                  <button type="submit" disabled={savingSantri} className="px-5 py-2 text-xs font-bold rounded-xl bg-[#0F5132] text-white disabled:opacity-60">
                    {savingSantri ? "Menyimpan..." : "Simpan"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {resetOrtuTarget && (
            <div className="fixed inset-0 z-[90] bg-slate-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 animate-soft-fade">
              <form onSubmit={handleResetOrtuKelas} className="bg-white w-full max-w-md rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-3.5 animate-modal-pop">
                <h4 className="font-extrabold text-base text-[#0F4C5C]">Reset Akun Orang Tua</h4>
                <p className="text-xs text-slate-600">Santri: <b>{resetOrtuTarget.nama}</b> ({resetOrtuTarget.nis})</p>
                {resetResult ? (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs space-y-1 text-[#0F5132]">
                    <p className="font-extrabold">Akun berhasil direset! Sampaikan ke orang tua:</p>
                    <p>Username: <b className="font-mono">{resetResult.username}</b></p>
                    <p>Password Sementara: <b className="font-mono">{resetResult.tempPassword}</b></p>
                    <p className="text-[11px] text-slate-600 pt-1">Saat login berikutnya, orang tua otomatis diarahkan mengganti password &amp; bisa mengatur username sendiri.</p>
                  </div>
                ) : (
                  <>
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <input type="checkbox" checked={resetUsernameOpt} onChange={(e) => setResetUsernameOpt(e.target.checked)} />
                      <span>Kembalikan username ke default NIS singkat</span>
                    </label>
                    <div>
                      <label className="text-[11px] font-bold text-slate-600">Password Sementara (kosong = 123456)</label>
                      <input type="text" placeholder="Default 123456" value={resetTempPassInput} onChange={(e) => setResetTempPassInput(e.target.value)} className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono" />
                    </div>
                  </>
                )}
                <div className="flex justify-end gap-2 pt-1">
                  <button type="button" onClick={() => setResetOrtuTarget(null)} className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-100 text-slate-700">Tutup</button>
                  {!resetResult && (
                    <button type="submit" className="px-5 py-2 text-xs font-bold rounded-xl bg-[#D4AF37] text-slate-950">Reset Sekarang</button>
                  )}
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* KHUSUS KELAS A: ATUR PEMBAGIAN SANTRI A KECIL & A BESAR */}
      {kelas === "A" && subMenu === "pembagian_a" && (
        <PembagianKelasAPanel data={data} staffUser={staffUser} onRefresh={onRefresh} />
      )}

      {/* ATUR INFAQ PER KELAS (A / B / C) */}
      {subMenu === "infaq" && (
        <div className="space-y-4">
          <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 bg-slate-50 p-1 rounded-2xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setInfaqBulan(shiftMonth(infaqBulan, -1))}
                  title="Bulan sebelumnya"
                  className="w-8 h-8 rounded-xl bg-white hover:bg-emerald-50 text-slate-700 font-extrabold text-sm border border-slate-200"
                >
                  ‹
                </button>
                <input
                  type="month"
                  value={infaqBulan}
                  onChange={(e) => { if (e.target.value) setInfaqBulan(e.target.value); }}
                  className="px-2 py-1 text-xs sm:text-sm font-extrabold text-[#0F5132] bg-transparent outline-none cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setInfaqBulan(shiftMonth(infaqBulan, 1))}
                  title="Bulan berikutnya"
                  className="w-8 h-8 rounded-xl bg-white hover:bg-emerald-50 text-slate-700 font-extrabold text-sm border border-slate-200"
                >
                  ›
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {infaqQuickMonths.map((qm) => {
                  const active = infaqBulan === qm.ym;
                  return (
                    <button
                      key={qm.ym}
                      type="button"
                      onClick={() => setInfaqBulan(qm.ym)}
                      className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition inline-flex items-center gap-1 ${
                        active
                          ? "bg-[#0F5132] text-white border-[#D4AF37] shadow-sm"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0F5132]"
                      }`}
                    >
                      <span>{formatBulanSingkat(qm.ym)}{qm.ym === currentMonthWib ? " (Ini)" : ""}</span>
                      {qm.belum > 0 && (
                        <span className={`px-1.5 rounded-full text-[9px] font-extrabold ${
                          active ? "bg-[#D4AF37] text-slate-950" : "bg-amber-100 text-amber-900"
                        }`}>
                          {qm.belum}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
            {infaqBulan !== currentMonthWib && (
              <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900">
                Sedang mengelola bulan sebelumnya: {formatBulanIndo(infaqBulan)}
              </span>
            )}
          </div>

          {/* Ringkasan Bayar Hari Ini & Bulan Ini (siap lapor Bendahara) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => setFilterInfaq(filterInfaq === "HARI_INI" ? "SEMUA" : "HARI_INI")}
              className="text-left p-3.5 rounded-2xl bg-gradient-to-br from-[#0F5132] to-[#0F4C5C] text-white shadow-sm hover:shadow-md transition"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#E6C768]">Bayar Hari Ini</p>
              <p className="text-lg sm:text-2xl font-extrabold mt-0.5">{paidTodayKelasArr.length} santri</p>
              <p className="text-[11px] font-bold text-emerald-100">{formatRupiah(totalRpHariIni)}</p>
            </button>
            <div className="bg-emerald-50 p-3.5 rounded-2xl border border-emerald-200 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Lunas ({formatBulanIndo(infaqBulan)})</p>
              <p className="text-lg sm:text-2xl font-extrabold text-[#0F5132] mt-0.5">{totalLunasKelas}/{allSantriKelas.length}</p>
              <p className="text-[11px] font-bold text-emerald-800">{formatRupiah(totalRpBulanIni)}</p>
            </div>
            <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-200 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">Belum Lunas</p>
              <p className="text-lg sm:text-2xl font-extrabold text-amber-900 mt-0.5">{totalBelumKelas} santri</p>
              <p className="text-[11px] font-bold text-amber-800">{formatRupiah(totalRpBelum)}</p>
            </div>
            <button
              type="button"
              onClick={() => openRekapShortcut("infaq", "SEMUA")}
              className="text-left p-3.5 rounded-2xl bg-white border-2 border-[#D4AF37]/70 shadow-sm hover:bg-[#FAF6EC] transition flex flex-col justify-between"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#8C6D1A]">Laporan Bendahara</p>
              <p className="text-xs sm:text-sm font-extrabold text-[#0F5132]">Lihat Tabel Rekap Sebulan →</p>
              <p className="text-[10px] text-slate-500">Presensi, Tahsin, Tahfidz &amp; Infaq</p>
            </button>
          </div>

          {/* Daftar cepat nama santri yang sudah bayar / selesai diupdate HARI INI */}
          {paidTodayKelasArr.length > 0 && (
            <div className="bg-emerald-50/80 border border-emerald-200 p-3.5 rounded-2xl space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[#0F5132]">
                  ✓ Sudah Bayar / Diupdate Hari Ini ({formatTanggalIndo(todayWib)}) — {paidTodayKelasArr.length} santri ({formatRupiah(totalRpHariIni)})
                </p>
                <button
                  type="button"
                  onClick={() => openRekapShortcut("infaq", "HARI_INI")}
                  className="text-[11px] font-bold text-[#0F4C5C] underline"
                >
                  Buka tabel &amp; cetak →
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {paidTodayKelasArr.map((s: any) => {
                  const rec = infaqResolvedMap.get(Number(s.id));
                  return (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-emerald-300 text-[11px] font-bold text-[#0F5132]"
                    >
                      <span>{s.nama}</span>
                      <span className="text-[10px] text-slate-500 font-semibold">
                        {formatRupiah(rec?.nominal || classNominalDefault)}{rec?.metode ? ` • ${rec.metode}` : ""}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Kontrol Filter, Alert WA & Reset Bulan Baru */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex flex-wrap gap-1.5">
                {([
                  { id: "SEMUA", label: `Semua (${allSantriKelas.length})` },
                  { id: "HARI_INI", label: `Hari Ini (${paidTodayKelasArr.length})` },
                  { id: "BELUM", label: `Belum (${totalBelumKelas})` },
                  { id: "LUNAS", label: `Lunas (${totalLunasKelas})` },
                ] as const).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterInfaq(f.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                      filterInfaq === f.id
                        ? "bg-[#0F5132] text-white border-[#0F5132]"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:border-[#0F5132]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                placeholder="Cari santri / wali..."
                value={cariInfaq}
                onChange={(e) => setCariInfaq(e.target.value)}
                className="app-input px-3.5 py-2 text-xs rounded-xl border border-slate-200 w-full sm:w-56"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={sendingAlert || totalBelumKelas === 0}
                onClick={() => kirimAlertInfaqKelas()}
                className="px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-bold shadow-sm hover:bg-[#0b3a46] disabled:bg-slate-200 disabled:text-slate-500 transition"
              >
                {sendingAlert ? "Mengirim..." : `Alert WA Belum Lunas (${totalBelumKelas})`}
              </button>
              <button
                type="button"
                onClick={() => bulkInfaqKelas("LUNAS")}
                className="px-3.5 py-2 rounded-xl bg-emerald-50 text-[#0F5132] border border-emerald-200 text-xs font-bold hover:bg-emerald-100 transition"
              >
                ✓ Tandai Semua Lunas
              </button>
              <button
                type="button"
                onClick={() => bulkInfaqKelas("BELUM")}
                className="px-3.5 py-2 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold hover:bg-amber-100 transition"
              >
                ↻ Reset Bulan Baru
              </button>
              <button
                type="button"
                onClick={() => setShowRekKelas((v) => !v)}
                className="sm:ml-auto px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition"
              >
                {showRekKelas ? "▲ Tutup Rekening" : "⚙ Rekening & QRIS Kelas"}
              </button>
            </div>

            {/* Accordion Pengaturan Rekening & QRIS Kelas */}
            {showRekKelas && (
              <form onSubmit={simpanRekKelas} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 animate-modal-pop">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-[#0F4C5C]">Rekening &amp; QRIS Infaq Kelas {kelas}</p>
                    <p className="text-[11px] text-slate-500">
                      {waliTarget
                        ? `Tersimpan pada akun wali kelas: ${waliTarget.nama} • Nominal: ${formatRupiah(rekForm.nominalInfaq)}`
                        : `Belum ada akun guru dengan tugas Wali Kelas ${kelas}. Atur dulu di Menu 7 → Akun Guru.`}
                    </p>
                  </div>
                </div>
                {waliTarget && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      <input type="text" placeholder="Bank (BSI/BRI)" value={rekForm.namaBank} onChange={(e) => setRekForm({ ...rekForm, namaBank: e.target.value })} className="app-input px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white" />
                      <input type="text" placeholder="No. Rekening" value={rekForm.noRekening} onChange={(e) => setRekForm({ ...rekForm, noRekening: e.target.value })} className="app-input px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-mono" />
                      <input type="text" placeholder="Atas Nama" value={rekForm.atasNama} onChange={(e) => setRekForm({ ...rekForm, atasNama: e.target.value })} className="app-input px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white" />
                      <input type="number" placeholder="Nominal (Rp)" value={rekForm.nominalInfaq} onChange={(e) => setRekForm({ ...rekForm, nominalInfaq: Number(e.target.value) })} className="app-input px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white" />
                      <input type="text" placeholder="Link Gambar QRIS Kelas (Drive/URL)" value={rekForm.qrisUrl} onChange={(e) => setRekForm({ ...rekForm, qrisUrl: e.target.value })} className="app-input sm:col-span-2 lg:col-span-4 px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white" />
                    </div>
                    <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#0F5132] text-white text-xs font-bold shadow-sm hover:bg-[#0c4228]">
                      Simpan Rekening &amp; QRIS Kelas {kelas}
                    </button>
                  </>
                )}
              </form>
            )}
          </div>

          {/* Kartu Daftar Santri Infaq */}
          {santriInfaqList.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
              {allSantriKelas.length === 0
                ? `Belum ada santri di Kelas ${kelas}. Tambahkan di tab Data Santri.`
                : "Tidak ada santri yang cocok dengan filter ini."}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {santriInfaqList.map((s: any, idx: number) => {
                const rec = infaqResolvedMap.get(Number(s.id))!;
                const lunas = rec.status === "LUNAS";
                const paidToday = lunas && rec.tanggalBayar === todayWib;
                return (
                  <div
                    key={s.id}
                    className={`bg-white p-4 rounded-2xl border shadow-sm flex items-center justify-between gap-3 transition ${
                      paidToday
                        ? "border-[#0F5132] ring-1 ring-[#0F5132]/15 bg-emerald-50/20"
                        : lunas
                        ? "border-emerald-200/90"
                        : "border-amber-200"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-lg bg-slate-100 text-slate-600">#{idx + 1}</span>
                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${lunas ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                          {lunas ? "LUNAS" : "BELUM LUNAS"}
                        </span>
                        {paidToday && (
                          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-[#0F4C5C] text-[#E6C768]">
                            HARI INI
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-extrabold text-slate-900 mt-1 truncate">{s.nama}</h4>
                      <p className="text-[11px] text-slate-500 truncate">
                        Wali: {s.namaOrtu} • WA: {s.noWaOrtu || "Belum ada"}
                      </p>
                      {lunas ? (
                        <p className="text-[10px] font-bold text-[#0F5132] mt-1">
                          {rec.tanggalBayar
                            ? `📅 Dibayar: ${formatTanggalIndo(rec.tanggalBayar, true)} • ${rec.metode || "Tunai"} • ${formatRupiah(rec.nominal)}`
                            : `Tercatat Lunas • ${formatRupiah(rec.nominal)} — klik Detail/Tgl untuk isi tanggal`}
                        </p>
                      ) : s.terakhirAlertInfaq ? (
                        <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                          Alert terakhir: {s.terakhirAlertInfaq}
                        </p>
                      ) : null}
                      {rec.catatan && (
                        <p className="text-[10px] text-slate-500 italic truncate">Catatan: {rec.catatan}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-1 mt-1.5">
                        <span className="text-[9px] font-bold text-slate-400">Bln lalu:</span>
                        {infaqPrevMonths.map((pm) => {
                          const pRec = resolveInfaqRecordForMonth(s, data?.infaqLog || [], pm, classNominalDefault);
                          const pLunas = pRec.status === "LUNAS";
                          return (
                            <button
                              key={pm}
                              type="button"
                              onClick={() =>
                                setInfaqEditTarget({
                                  santri: s,
                                  bulan: pm,
                                  defaultNominal: classNominalDefault,
                                  status: "LUNAS",
                                  tanggalBayar: pRec.tanggalBayar || todayWib,
                                  nominal: pRec.nominal > 0 ? pRec.nominal : classNominalDefault,
                                  metode: pRec.metode || "Tunai",
                                  catatan: pRec.catatan || "",
                                })
                              }
                              title={pLunas ? `${formatBulanIndo(pm)}: LUNAS (${formatTanggalIndo(pRec.tanggalBayar, true)})` : `Klik untuk lunasi ${formatBulanIndo(pm)}`}
                              className={`px-1.5 py-0.5 rounded-lg text-[9.5px] font-extrabold border transition ${
                                pLunas
                                  ? "bg-emerald-50 text-[#0F5132] border-emerald-200"
                                  : "bg-amber-50 text-amber-900 border-amber-300 hover:bg-[#0F5132] hover:text-white hover:border-[#0F5132]"
                              }`}
                            >
                              {pLunas ? `✓ ${formatBulanSingkat(pm)}` : `${formatBulanSingkat(pm)}: Belum`}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleInfaqQuick(s)}
                        className={`px-3 py-2 rounded-xl text-[11px] font-bold border transition whitespace-nowrap ${
                          lunas
                            ? "bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50 hover:border-amber-300"
                            : "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700 shadow-sm"
                        }`}
                      >
                        {lunas ? "Tandai Belum" : "✓ Lunas"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setInfaqEditTarget({
                            santri: s,
                            bulan: infaqBulan,
                            defaultNominal: classNominalDefault,
                            status: rec.status,
                            tanggalBayar: rec.tanggalBayar || todayWib,
                            nominal: rec.nominal > 0 ? rec.nominal : classNominalDefault,
                            metode: rec.metode || "Tunai",
                            catatan: rec.catatan || "",
                          })
                        }
                        className="px-3 py-1.5 rounded-xl bg-slate-100 text-[#0F4C5C] text-[10px] font-bold hover:bg-slate-200 transition whitespace-nowrap"
                      >
                        ✎ Detail / Tgl
                      </button>
                      {!lunas && (
                        <button
                          type="button"
                          disabled={sendingAlert}
                          onClick={() => kirimAlertInfaqKelas([s.id])}
                          className="px-3 py-1.5 rounded-xl bg-[#0F4C5C] text-white text-[11px] font-bold hover:bg-[#0b3a46] transition"
                        >
                          Alert WA
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Popup Fallback Kirim WA Manual */}
          {waLinksModal && (
            <div className="fixed inset-0 z-[105] bg-slate-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 animate-soft-fade">
              <div className="bg-white w-full max-w-md rounded-3xl p-5 shadow-2xl border border-slate-200 space-y-3 animate-modal-pop">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-[#0F4C5C]">Kirim Pengingat Infaq Kelas {kelas}</h3>
                  <button type="button" onClick={() => setWaLinksModal(null)} className="w-8 h-8 rounded-xl bg-slate-100 text-xs font-bold">✕</button>
                </div>
                <p className="text-xs text-slate-600">
                  Token Bot WA belum aktif. Klik tombol di bawah untuk membuka chat WhatsApp siap kirim:
                </p>
                <div className="max-h-60 overflow-y-auto space-y-2">
                  {waLinksModal.map((l, idx) => (
                    <a
                      key={idx}
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-3 rounded-2xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 truncate">{l.nama}</p>
                        <p className="text-[11px] font-mono text-slate-600">{l.noWa}</p>
                      </div>
                      <span className="px-3 py-1.5 rounded-xl bg-[#0F5132] text-white text-[11px] font-bold shrink-0">
                        Buka WA →
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* REKAP BULANAN (PRESENSI, TAHSIN, TAHFIDZ & INFAQ) */}
      {subMenu === "rekap" && (
        <RekapBulananView
          mode="KELAS"
          fixedKelas={kelas}
          initialSubTab={rekapInitTab}
          initialFilter={rekapInitFilter}
          initialBulan={infaqBulan}
          data={data}
          staffUser={staffUser}
          onRefresh={onRefresh}
        />
      )}

      {/* Modal Detail / Tanggal Pembayaran Infaq */}
      {infaqEditTarget && (
        <InfaqDetailModal
          target={infaqEditTarget}
          updatedBy={updaterName}
          onClose={() => setInfaqEditTarget(null)}
          onSaved={onRefresh}
        />
      )}

      {/* DOKUMENTASI */}
      {subMenu === "dokumentasi" && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!dokJudul.trim()) return;
              await fetch("/api/sim", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "SAVE_DOKUMENTASI",
                  payload: { tanggal, kelas, judul: dokJudul, deskripsi: dokDesk, fotoUrl: normalizeDriveImageUrl(dokUrl) },
                }),
              });
              setDokJudul(""); setDokDesk(""); setDokUrl(""); onRefresh();
              notify(`Dokumentasi dipublikasikan ke Kelas ${kelas}.`, "success");
            }}
            className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3"
          >
            <h3 className="font-extrabold text-sm sm:text-base text-[#0F4C5C]">Dokumentasi &amp; Info Proses Belajar Kelas {kelas}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input required type="text" placeholder="Judul kegiatan..." value={dokJudul} onChange={(e) => setDokJudul(e.target.value)} className="app-input px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
              <input type="text" placeholder="Link Foto / Google Drive (Opsional)..." value={dokUrl} onChange={(e) => setDokUrl(e.target.value)} className="app-input px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
            </div>
            <textarea placeholder="Deskripsi kegiatan atau pesan untuk wali santri..." value={dokDesk} onChange={(e) => setDokDesk(e.target.value)} className="app-input w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" rows={3} />
            <button type="submit" className="w-full sm:w-auto px-5 py-2.5 text-xs sm:text-sm font-bold rounded-xl bg-[#0F5132] text-white shadow">
              Publikasikan ke Kelas {kelas}
            </button>
          </form>

          {dokKelas.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {dokKelas.map((d: any) => (
                <div key={d.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  {d.fotoUrl && (
                    <img src={normalizeDriveImageUrl(d.fotoUrl)} alt={d.judul} className="w-full h-40 object-cover rounded-xl" />
                  )}
                  <p className="text-[11px] font-bold text-slate-400">{d.tanggal}</p>
                  <h4 className="text-sm font-extrabold text-[#0F4C5C]">{d.judul}</h4>
                  {d.deskripsi && <p className="text-xs text-slate-600 leading-relaxed">{d.deskripsi}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
