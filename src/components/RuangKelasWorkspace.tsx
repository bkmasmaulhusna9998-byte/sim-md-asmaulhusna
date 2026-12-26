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

function getCapaianSummary(st: any, defaultMateri: string): string {
  const jenis = st.jenisCapaian || normalizeJenisFromSchedule(defaultMateri);
  if (jenis === "Iqra") {
    if (!st.iqraJilid && !st.iqraHalaman && !st.iqraBaris) return "";
    const jilid = st.iqraJilid || "Iqra 1";
    const hal = st.iqraHalaman || "1";
    const baris = st.iqraBarisMode === "MANUAL"
      ? (st.iqraBarisManual ? `Baris ${st.iqraBarisManual}` : "")
      : (st.iqraBarisMode || "FULL 1 Halaman");
    return `${jilid} • Hal ${hal}${baris ? ` (${baris})` : ""}`;
  }
  if (jenis === "Hafalan Al-Quran") {
    if (!st.quranSurat && !st.quranAyat && !st.quranFull) return "";
    const surat = st.quranSurat || "An-Naba";
    const juz = st.quranJuz ? `${st.quranJuz} • ` : "";
    const ayat = st.quranFull ? "FULL 1 Surat" : (st.quranAyat ? `Ayat ${st.quranAyat}` : "");
    return `${juz}${surat}${ayat ? ` (${ayat})` : ""}`;
  }
  const doa = st.doaAdab || "";
  const cat = st.catatanGuru || "";
  return [doa, cat].filter(Boolean).join(" — ");
}

export default function RuangKelasWorkspace({
  kelas,
  data,
  onRefresh,
}: {
  kelas: "A" | "B" | "C";
  data: any;
  onRefresh: () => void;
}) {
  const isKelasB = kelas === "B";
  const [subMenu, setSubMenu] = useState<string>("presensi");
  const [tanggal, setTanggal] = useState<string>(getTodayLocal());
  const [filterSubA, setFilterSubA] = useState<string>("SEMUA");
  const [savingAll, setSavingAll] = useState<boolean>(false);
  const [saveMsg, setSaveMsg] = useState<string>("");
  const [formState, setFormState] = useState<Record<number, any>>({});
  const [expandedMap, setExpandedMap] = useState<Record<number, boolean>>({});
  const [subKelasJadwal, setSubKelasJadwal] = useState<string>(kelas === "A" ? "A Kecil" : "UMUM");
  const [sheetUrl, setSheetUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [dokJudul, setDokJudul] = useState("");
  const [dokDesk, setDokDesk] = useState("");
  const [dokUrl, setDokUrl] = useState("");

  const radius = data?.sim?.borderRadius || "rounded-2xl";
  const latarClass =
    kelas === "A" ? data?.sim?.latarKelasA : kelas === "B" ? data?.sim?.latarKelasB : data?.sim?.latarKelasC;

  const allSantriKelas = (data?.santri || []).filter((s: any) => s.kelas === kelas);
  const santriKelas = allSantriKelas.filter((s: any) => {
    if (kelas === "A" && filterSubA !== "SEMUA") return (s.subKelas || "A Kecil") === filterSubA;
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

  // Sinkronisasi state awal dari data tersimpan pada tanggal & kelas terpilih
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
        nextState[s.id] = {
          alreadySaved: true,
          statusHadir: existing.statusHadir || "Masuk",
          jenisCapaian: existing.jenisCapaian || normalizeJenisFromSchedule(jadwalDefault),
          iqraJilid: existing.iqraJilid || "Iqra 1",
          iqraHalaman: existing.iqraHalaman || "1",
          iqraBarisMode: isPresetBaris ? rawBaris : "MANUAL",
          iqraBarisManual: isPresetBaris ? "" : rawBaris.replace(/^Baris\s*/i, ""),
          quranJuz: existing.quranJuz || "Juz 30",
          quranSurat: existing.quranSurat || "An-Naba",
          quranFull: existing.quranAyat === "FULL 1 Surat",
          quranAyat: existing.quranAyat === "FULL 1 Surat" ? "" : (existing.quranAyat || ""),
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
          quranJuz: "Juz 30",
          quranSurat: "An-Naba",
          quranFull: false,
          quranAyat: "",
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

  useEffect(() => {
    setSaveMsg("");
  }, [tanggal, kelas]);

  const updateRow = (santriId: number, patch: any) => {
    setSaveMsg("");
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

  const tandaiSemuaMasuk = () => {
    setSaveMsg("");
    setFormState((prev) => {
      const next = { ...prev };
      for (const s of santriKelas) {
        next[s.id] = {
          ...(next[s.id] || {
            iqraJilid: "Iqra 1",
            iqraHalaman: "1",
            iqraBarisMode: "FULL 1 Halaman",
            quranJuz: "Juz 30",
            quranSurat: "An-Naba",
            doaAdab: DOA_HARIAN_KELAS_A[0],
            poinInput: isKelasB ? {} : null,
          }),
          statusHadir: "Masuk",
        };
      }
      return next;
    });
  };

  const simpanSemuaPresensi = async () => {
    if (santriKelas.length === 0) return;
    setSavingAll(true);
    setSaveMsg("");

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

      return {
        tanggal,
        santriId: s.id,
        kelas,
        statusHadir,
        jenisCapaian,
        iqraJilid: st.iqraJilid || "Iqra 1",
        iqraHalaman: st.iqraHalaman || "1",
        iqraBaris,
        quranJuz: st.quranJuz || "Juz 30",
        quranSurat: st.quranSurat || "An-Naba",
        quranAyat: st.quranFull ? "FULL 1 Surat" : (st.quranAyat?.trim() || ""),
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
        setSaveMsg(`Tersimpan (${entries.length} santri) — M: ${countM}, I: ${countI}, S: ${countS}, A: ${countA}`);
      } else {
        alert(json.error || "Gagal menyimpan presensi.");
      }
    } catch {
      alert("Terjadi gangguan koneksi saat menyimpan presensi.");
    }
    setSavingAll(false);
  };

  const downloadTemplateExcel = () => {
    const ws = XLSX.utils.json_to_sheet([
      {
        NIS: `${kelas}-001`, Nama_Santri: "Ahmad Fauzan", Sub_Kelas: kelas === "A" ? "A Kecil" : "Reguler",
        Nama_Orangtua: "Bapak Hendra", No_WA_Ortu: "081234567890", Username_Ortu: "fauzan01", Password_Ortu: "123456",
      },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Santri_Kelas_${kelas}`);
    XLSX.writeFile(wb, `Template_Santri_Kelas_${kelas}.xlsx`);
  };

  const handleUploadExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer);
    const json: any[] = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
    const rows = json.map((r) => ({
      nis: r.NIS || r.nis || "", nama: r.Nama_Santri || r.Nama || r.nama || "",
      subKelas: r.Sub_Kelas || r.sub_kelas || (kelas === "A" ? "A Kecil" : "Reguler"),
      namaOrtu: r.Nama_Orangtua || r.Orangtua || r.nama_ortu || "",
      noWaOrtu: r.No_WA_Ortu || "", usernameOrtu: r.Username_Ortu || "", passwordOrtu: String(r.Password_Ortu || "123456"),
    }));
    await fetch("/api/sim", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "IMPORT_SANTRI", payload: { kelas, rows } }),
    });
    setImporting(false);
    onRefresh();
    alert(`Berhasil mengimpor ${rows.length} santri ke Kelas ${kelas}!`);
  };

  const handleImportSheet = async () => {
    if (!sheetUrl) return;
    setImporting(true);
    try {
      const match = sheetUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
      const csvUrl = match ? `https://docs.google.com/spreadsheets/d/${match[1]}/export?format=csv` : sheetUrl;
      const res = await fetch(csvUrl);
      const text = await res.text();
      const wb = XLSX.read(text, { type: "string" });
      const json: any[] = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
      const rows = json.map((r) => ({
        nis: r.NIS || r.nis || "", nama: r.Nama_Santri || r.Nama || r.nama || "",
        subKelas: r.Sub_Kelas || (kelas === "A" ? "A Kecil" : "Reguler"),
        namaOrtu: r.Nama_Orangtua || r.Orangtua || "", usernameOrtu: r.Username_Ortu || "", passwordOrtu: String(r.Password_Ortu || "123456"),
      }));
      await fetch("/api/sim", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "IMPORT_SANTRI", payload: { kelas, rows } }),
      });
      onRefresh();
      alert(`Berhasil mengimpor ${rows.length} santri dari Google Sheets ke Kelas ${kelas}!`);
    } catch {
      alert("Gagal membaca Google Sheets. Pastikan akses link diatur ke 'Siapa saja yang memiliki link dapat melihat'.");
    }
    setImporting(false);
  };

  const countHadir = santriKelas.filter((s: any) => (formState[s.id]?.statusHadir || "Masuk") === "Masuk").length;
  const countIzin = santriKelas.filter((s: any) => formState[s.id]?.statusHadir === "Izin").length;
  const countSakit = santriKelas.filter((s: any) => formState[s.id]?.statusHadir === "Sakit").length;
  const countAlpa = santriKelas.filter((s: any) => formState[s.id]?.statusHadir === "Tanpa Keterangan").length;

  const urutPoinB = [...santriKelas].sort((a, b) => (b.totalPoin || 0) - (a.totalPoin || 0));
  const top3Poin = urutPoinB.slice(0, 3);
  const top3Hadir = [...santriKelas].sort((a, b) => (b.totalHadir || 0) - (a.totalHadir || 0)).slice(0, 3);
  const bottomThree = [...santriKelas].sort((a, b) => (a.totalPoin || 0) - (b.totalPoin || 0)).slice(0, 3);

  const subMenus = [
    { id: "presensi", label: "1. Presensi & Capaian" },
    ...(isKelasB ? [{ id: "klasemen", label: "2. Klasemen Point" }] : []),
    { id: "jadwal", label: `${isKelasB ? "3" : "2"}. Atur Jadwal` },
    { id: "santri", label: `${isKelasB ? "4" : "3"}. Data Santri` },
    { id: "dokumentasi", label: `${isKelasB ? "5" : "4"}. Dokumentasi` },
  ];

  const jadwalUtamaHariIni = getJadwalSantri(kelas === "A" ? (filterSubA === "SEMUA" ? "A Kecil" : filterSubA) : "UMUM");

  return (
    <div className={`p-3.5 sm:p-5 ${radius} ${latarClass} border border-slate-200 shadow-sm space-y-4`}>
      {/* Header Ruang Kelas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#0F5132] text-white">
            Ruang Wali Kelas {kelas}
          </span>
          <h2 className="text-lg sm:text-2xl font-bold text-[#0F4C5C] mt-1 leading-tight">
            Manajemen Kelas {kelas} {isKelasB ? "— Sistem Point" : ""}
          </h2>
        </div>

        <div className="flex items-center justify-between sm:justify-start gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 w-full sm:w-auto">
          <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">KBM ({hariIni}):</span>
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="text-xs sm:text-sm font-bold text-[#0F5132] outline-none bg-transparent"
          />
        </div>
      </div>

      {/* Navigasi Sub-Menu */}
      <div className={`grid grid-cols-2 ${isKelasB ? "sm:grid-cols-3 lg:grid-cols-5" : "sm:grid-cols-4"} gap-2`}>
        {subMenus.map((m) => (
          <button
            key={m.id}
            onClick={() => setSubMenu(m.id)}
            className={`px-3 py-2.5 text-center sm:text-left font-bold text-xs sm:text-sm transition border ${radius} ${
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
          {/* Baris Filter + Kontrol Cepat */}
          <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                <span className="font-bold text-[#0F4C5C]">Jadwal {hariIni}: {jadwalUtamaHariIni}</span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-500">
                  <b>M</b>=Masuk &nbsp;<b>I</b>=Izin &nbsp;<b>S</b>=Sakit &nbsp;<b>A</b>=Alpa
                </span>
              </div>
              {kelas === "A" && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {["SEMUA", "A Kecil", "A Besar"].map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setFilterSubA(sub)}
                      className={`px-2.5 py-1 text-[11px] font-bold rounded-full border ${
                        filterSubA === sub ? "bg-[#0F4C5C] text-white border-[#0F4C5C]" : "bg-slate-50 text-slate-600 border-slate-200"
                      }`}
                    >
                      {sub === "SEMUA" ? "Semua A" : sub}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {santriKelas.length > 0 && (
              <button
                type="button"
                onClick={tandaiSemuaMasuk}
                className="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-50 text-[#0F5132] border border-emerald-300 hover:bg-emerald-100 whitespace-nowrap self-start sm:self-center"
              >
                ✓ Tandai Semua Masuk
              </button>
            )}
          </div>

          {saveMsg && (
            <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-between gap-2">
              <span>✓ {saveMsg}</span>
              <button type="button" onClick={() => setSaveMsg("")} className="text-emerald-700 text-xs underline">Tutup</button>
            </div>
          )}

          {/* Daftar Ringkas 1 Baris per Santri */}
          {santriKelas.length === 0 ? (
            <div className="bg-white p-6 rounded-xl text-center text-sm text-slate-500 border">
              Belum ada santri di Kelas {kelas}. Tambahkan di sub-menu <b>Data Santri</b>.
            </div>
          ) : (
            <div className={`bg-white ${radius} border border-slate-200 divide-y divide-slate-200 overflow-hidden shadow-sm`}>
              {santriKelas.map((s: any, idx: number) => {
                const defaultMateri = getJadwalSantri(s.subKelas);
                const st = formState[s.id] || {
                  statusHadir: "Masuk",
                  jenisCapaian: normalizeJenisFromSchedule(defaultMateri),
                  iqraJilid: "Iqra 1",
                  iqraHalaman: "1",
                  iqraBarisMode: "FULL 1 Halaman",
                  iqraBarisManual: "",
                  quranJuz: "Juz 30",
                  quranSurat: "An-Naba",
                  quranFull: false,
                  quranAyat: "",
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
                const summary = isMasuk ? getCapaianSummary(st, defaultMateri) : "";

                return (
                  <div key={s.id} className="px-3.5 py-2.5 sm:px-4 sm:py-3 hover:bg-slate-50/60 transition">
                    {/* Baris Utama Ringkas */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-xs font-bold text-slate-400">{idx + 1}.</span>
                          <span className="text-sm sm:text-[15px] font-bold text-slate-900 truncate">{s.nama}</span>
                          {kelas === "A" && s.subKelas && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-[#0F5132] border border-emerald-200">
                              {s.subKelas}
                            </span>
                          )}
                          {isKelasB && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                              {s.totalPoin || 0} pts
                            </span>
                          )}
                          {st.alreadySaved && (
                            <span className="text-[10px] font-semibold text-emerald-700" title="Sudah tersimpan pada tanggal ini">●</span>
                          )}
                        </div>

                        {/* Baris Aksi Mini / Status */}
                        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
                          {!isMasuk ? (
                            <span className="text-slate-500 italic">
                              Status: <b>{status}</b> (tidak perlu isi capaian)
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => toggleExpand(s.id)}
                                className="font-bold text-[#0F4C5C] hover:text-[#0F5132] inline-flex items-center gap-1"
                              >
                                <span>
                                  {isOpen
                                    ? "▲ Tutup"
                                    : isKelasB
                                    ? "✎ Isi Capaian & Poin ▼"
                                    : jenisAktif === "Iqra"
                                    ? "✎ Isi Iqra ▼"
                                    : jenisAktif === "Hafalan Al-Quran"
                                    ? "✎ Isi Al-Qur'an ▼"
                                    : "✎ Isi Capaian ▼"}
                                </span>
                              </button>
                              {isKelasB && (
                                <span className="font-bold px-1.5 py-0.5 rounded-full bg-[#0F5132] text-[#D4AF37] text-[10px]">
                                  Hari ini: {previewPoinB > 0 ? `+${previewPoinB}` : previewPoinB}
                                </span>
                              )}
                              {summary && !isOpen && (
                                <span className="text-slate-500 truncate max-w-[230px] sm:max-w-xs">
                                  {summary}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      {/* 4 Tombol Kompak M / I / S / A */}
                      <div className="flex items-center gap-1 shrink-0">
                        {STATUS_OPTIONS.map((opt) => {
                          const active = status === opt.key;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              title={opt.title}
                              onClick={() => setStatusSantri(s.id, opt.key)}
                              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg border text-xs font-extrabold transition ${
                                active
                                  ? opt.activeClass
                                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
                              }`}
                            >
                              {opt.short}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Panel Expandable (Hanya muncul saat M & diklik) */}
                    {isOpen && (
                      <div className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                        {/* Poin Harian — KHUSUS KELAS B */}
                        {isKelasB && (
                          <div className="bg-amber-50/80 border border-amber-200 p-2.5 rounded-lg space-y-1.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold text-amber-900">Point Harian (Masuk otomatis +3)</span>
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
                                    className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg border transition ${
                                      checked
                                        ? item.pos
                                          ? "bg-emerald-700 text-white border-emerald-700"
                                          : "bg-rose-700 text-white border-rose-700"
                                        : "bg-white text-slate-700 border-slate-300"
                                    }`}
                                  >
                                    {checked ? "✓ " : ""}{item.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Pilihan Cepat Jenis Materi (bisa ganti Iqra / Al-Qur'an / Doa di Kelas C dkk.) */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-slate-500 mr-1">Materi:</span>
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
                                className={`px-2.5 py-1 text-[11px] font-bold rounded-full border transition ${
                                  active
                                    ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                                    : "bg-white text-slate-600 border-slate-300 hover:border-[#0F4C5C]"
                                }`}
                              >
                                {mat.label}
                              </button>
                            );
                          })}
                        </div>

                        {/* Form Capaian Simpel */}
                        {jenisAktif === "Iqra" ? (
                          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                            <select
                              value={st.iqraJilid || "Iqra 1"}
                              onChange={(e) => updateRow(s.id, { iqraJilid: e.target.value })}
                              className="px-2.5 py-2 text-xs font-bold rounded-lg border bg-white w-full sm:w-auto"
                            >
                              {["Iqra 1", "Iqra 2", "Iqra 3", "Iqra 4", "Iqra 5", "Iqra 6"].map((iq) => (
                                <option key={iq} value={iq}>{iq}</option>
                              ))}
                            </select>
                            <select
                              value={st.iqraHalaman || "1"}
                              onChange={(e) => updateRow(s.id, { iqraHalaman: e.target.value })}
                              className="px-2.5 py-2 text-xs font-bold rounded-lg border bg-white w-full sm:w-auto"
                            >
                              {Array.from({ length: 32 }, (_, i) => String(i + 1)).map((hal) => (
                                <option key={hal} value={hal}>Hal {hal}</option>
                              ))}
                            </select>
                            <select
                              value={st.iqraBarisMode || "FULL 1 Halaman"}
                              onChange={(e) => updateRow(s.id, { iqraBarisMode: e.target.value })}
                              className="col-span-2 sm:col-span-1 px-2.5 py-2 text-xs font-bold rounded-lg border bg-white w-full sm:w-auto"
                            >
                              {PILIHAN_BARIS_IQRA.map((b) => (
                                <option key={b} value={b}>
                                  {b === "FULL 1 Halaman" ? "★ FULL 1 Halaman" : b === "MANUAL" ? "Ketik baris manual..." : b}
                                </option>
                              ))}
                            </select>
                            {st.iqraBarisMode === "MANUAL" && (
                              <input
                                type="text"
                                placeholder="Contoh: 2-5"
                                value={st.iqraBarisManual || ""}
                                onChange={(e) => updateRow(s.id, { iqraBarisManual: e.target.value })}
                                className="col-span-2 sm:col-span-1 px-2.5 py-2 text-xs rounded-lg border bg-white w-full sm:w-32"
                              />
                            )}
                          </div>
                        ) : jenisAktif === "Hafalan Al-Quran" ? (
                          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                            <select
                              value={st.quranJuz || "Juz 30"}
                              onChange={(e) => updateRow(s.id, { quranJuz: e.target.value })}
                              className="px-2.5 py-2 text-xs font-bold rounded-lg border bg-white w-full sm:w-auto"
                            >
                              {Array.from({ length: 30 }, (_, i) => `Juz ${i + 1}`).map((j) => (
                                <option key={j} value={j}>{j}</option>
                              ))}
                            </select>
                            <select
                              value={st.quranSurat || "An-Naba"}
                              onChange={(e) => updateRow(s.id, { quranSurat: e.target.value })}
                              className="px-2.5 py-2 text-xs font-bold rounded-lg border bg-white w-full sm:w-auto"
                            >
                              {SURAT_JUZ_30_DAN_UMUM.map((sr) => (
                                <option key={sr} value={sr}>{sr}</option>
                              ))}
                            </select>
                            <input
                              type="text"
                              disabled={!!st.quranFull}
                              placeholder="Ayat (mis: 1-5)"
                              value={st.quranFull ? "FULL 1 Surat" : (st.quranAyat || "")}
                              onChange={(e) => updateRow(s.id, { quranAyat: e.target.value })}
                              className="px-2.5 py-2 text-xs rounded-lg border bg-white w-full sm:w-32 disabled:bg-amber-50 disabled:font-bold disabled:text-amber-900"
                            />
                            <button
                              type="button"
                              onClick={() => updateRow(s.id, { quranFull: !st.quranFull })}
                              className={`px-3 py-2 text-xs font-bold rounded-lg border whitespace-nowrap ${
                                st.quranFull
                                  ? "bg-[#D4AF37] text-slate-900 border-[#D4AF37]"
                                  : "bg-white text-slate-700 border-slate-300"
                              }`}
                            >
                              ★ FULL
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2">
                            <select
                              value={st.doaAdab || DOA_HARIAN_KELAS_A[0]}
                              onChange={(e) => updateRow(s.id, { doaAdab: e.target.value })}
                              className="px-2.5 py-2 text-xs font-bold rounded-lg border bg-white"
                            >
                              {DOA_HARIAN_KELAS_A.map((d) => (
                                <option key={d} value={d}>{d}</option>
                              ))}
                            </select>
                            <input
                              type="text"
                              placeholder="Catatan hafalan doa / adab..."
                              value={st.catatanGuru || ""}
                              onChange={(e) => updateRow(s.id, { catatanGuru: e.target.value })}
                              className="px-2.5 py-2 text-xs rounded-lg border bg-white flex-1 w-full"
                            />
                          </div>
                        )}

                        {jenisAktif !== "Doa-Doa Harian" && jenisAktif !== "Materi Adab" && jenisAktif !== "Lainnya" && (
                          <input
                            type="text"
                            placeholder="Catatan guru (opsional)..."
                            value={st.catatanGuru || ""}
                            onChange={(e) => updateRow(s.id, { catatanGuru: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg border bg-white"
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Tombol Simpan Massal */}
          {santriKelas.length > 0 && (
            <div className="bg-white p-3 sm:p-3.5 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="text-xs text-slate-600 flex flex-wrap gap-x-3 gap-y-1 font-semibold">
                <span className="text-emerald-700">Masuk: {countHadir}</span>
                <span className="text-amber-600">Izin: {countIzin}</span>
                <span className="text-sky-700">Sakit: {countSakit}</span>
                <span className="text-rose-600">Alpa: {countAlpa}</span>
              </div>
              <button
                type="button"
                disabled={savingAll}
                onClick={simpanSemuaPresensi}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#0F5132] text-white font-bold text-sm hover:bg-[#0c4228] disabled:opacity-60 shadow"
              >
                {savingAll ? "Menyimpan..." : `💾 Simpan Semua Presensi (${santriKelas.length})`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* KLASEMEN KELAS B (KHUSUS KELAS B) */}
      {subMenu === "klasemen" && isKelasB && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className={`bg-white p-4 ${radius} border-2 border-[#D4AF37]`}>
              <h3 className="font-bold text-sm text-[#0F5132] mb-2">🏆 Top 3 Point Terbesar</h3>
              {top3Poin.map((s: any, i: number) => (
                <div key={s.id} className="flex justify-between py-1.5 border-b last:border-0 text-xs sm:text-sm">
                  <span><b>#{i + 1}</b> {s.nama}</span>
                  <span className="font-bold text-emerald-700">{s.totalPoin || 0} pts</span>
                </div>
              ))}
            </div>
            <div className={`bg-white p-4 ${radius} border border-sky-200`}>
              <h3 className="font-bold text-sm text-[#0F4C5C] mb-2">⭐ 1–3 Paling Sering Hadir</h3>
              {top3Hadir.map((s: any, i: number) => (
                <div key={s.id} className="flex justify-between py-1.5 border-b last:border-0 text-xs sm:text-sm">
                  <span><b>#{i + 1}</b> {s.nama}</span>
                  <span className="font-bold text-sky-700">{s.totalHadir || 0}x ({s.totalPoin || 0} pts)</span>
                </div>
              ))}
            </div>
            <div className={`bg-white p-4 ${radius} border border-rose-200`}>
              <h3 className="font-bold text-sm text-rose-700 mb-2">⚠️ Bottom Three</h3>
              {bottomThree.map((s: any, i: number) => (
                <div key={s.id} className="flex justify-between py-1.5 border-b last:border-0 text-xs sm:text-sm">
                  <span><b>#{i + 1}</b> {s.nama}</span>
                  <span className="font-bold text-rose-600">{s.totalPoin || 0} pts</span>
                </div>
              ))}
            </div>
          </div>

          <div className={`bg-white p-4 ${radius} border border-slate-200`}>
            <h3 className="font-bold text-sm sm:text-base text-[#0F4C5C] mb-3">Klasemen Point Keseluruhan Kelas B</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left whitespace-nowrap">
                <thead>
                  <tr className="border-b bg-slate-50 text-slate-600">
                    <th className="p-2.5">Rank</th>
                    <th className="p-2.5">Nama Santri</th>
                    <th className="p-2.5">Total Hadir</th>
                    <th className="p-2.5">Total Point</th>
                  </tr>
                </thead>
                <tbody>
                  {urutPoinB.map((s: any, idx: number) => (
                    <tr key={s.id} className="border-b">
                      <td className="p-2.5 font-bold">#{idx + 1}</td>
                      <td className="p-2.5 font-semibold">{s.nama}</td>
                      <td className="p-2.5">{s.totalHadir || 0} hari</td>
                      <td className="p-2.5 font-extrabold text-[#0F5132]">{s.totalPoin || 0} pts</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* JADWAL MINGGUAN */}
      {subMenu === "jadwal" && (
        <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="font-bold text-sm sm:text-base text-[#0F4C5C]">Jadwal Mingguan Kelas {kelas} (Senin – Minggu)</h3>
            {kelas === "A" && (
              <div className="flex gap-2">
                {["A Kecil", "A Besar"].map((sub) => (
                  <button
                    key={sub}
                    onClick={() => setSubKelasJadwal(sub)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg ${
                      subKelasJadwal === sub ? "bg-[#0F5132] text-white" : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {HARI_MINGGUAN.map((hari) => {
              const current = (data?.jadwal || []).find(
                (j: any) => j.kelas === kelas && j.subKelas === (kelas === "A" ? subKelasJadwal : "UMUM") && j.hari === hari
              );
              return (
                <div key={hari} className="flex items-center justify-between p-3 rounded-xl border bg-slate-50 gap-2">
                  <span className="font-bold text-xs sm:text-sm text-slate-800">{hari}</span>
                  <select
                    value={current?.materi || (kelas === "C" ? "Hafalan Al-Quran" : "Iqra")}
                    onChange={async (e) => {
                      await fetch("/api/sim", {
                        method: "POST", headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "SAVE_JADWAL",
                          payload: { kelas, subKelas: kelas === "A" ? subKelasJadwal : "UMUM", hari, materi: e.target.value },
                        }),
                      });
                      onRefresh();
                    }}
                    className="px-3 py-1.5 text-xs font-bold rounded-lg border bg-white text-[#0F5132]"
                  >
                    {MATERI_JADWAL.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DATA SANTRI */}
      {subMenu === "santri" && (
        <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="font-bold text-sm sm:text-base text-[#0F4C5C]">Impor & Data Santri Kelas {kelas}</h3>
            <button type="button" onClick={downloadTemplateExcel} className="px-4 py-2 text-xs font-bold rounded-lg bg-[#D4AF37] text-slate-900 w-full sm:w-auto">
              ⬇ Download Template Excel Kelas {kelas}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="p-3.5 rounded-xl border bg-slate-50 space-y-2">
              <p className="text-xs font-bold text-slate-700">1. Upload File Excel (.xlsx / .csv)</p>
              <input type="file" accept=".xlsx,.xls,.csv" disabled={importing} onChange={handleUploadExcel} className="text-xs w-full bg-white p-2 rounded border" />
            </div>
            <div className="p-3.5 rounded-xl border bg-slate-50 space-y-2">
              <p className="text-xs font-bold text-slate-700">2. Impor via Link Google Sheets</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input type="text" placeholder="https://docs.google.com/spreadsheets/d/..." value={sheetUrl} onChange={(e) => setSheetUrl(e.target.value)} className="text-xs flex-1 p-2 rounded border bg-white" />
                <button type="button" disabled={importing} onClick={handleImportSheet} className="px-3 py-2 text-xs font-bold rounded bg-[#0F4C5C] text-white">Impor</button>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border whitespace-nowrap">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-2.5 border">NIS</th>
                  <th className="p-2.5 border">Nama Santri</th>
                  <th className="p-2.5 border">Rombel</th>
                  <th className="p-2.5 border">Orangtua</th>
                  <th className="p-2.5 border">Username Ortu</th>
                </tr>
              </thead>
              <tbody>
                {santriKelas.map((s: any) => {
                  const akun = (data?.ortu || []).find((o: any) => o.santriId === s.id);
                  return (
                    <tr key={s.id}>
                      <td className="p-2.5 border">{s.nis}</td>
                      <td className="p-2.5 border font-bold">{s.nama}</td>
                      <td className="p-2.5 border">{s.subKelas}</td>
                      <td className="p-2.5 border">{s.namaOrtu}</td>
                      <td className="p-2.5 border font-mono text-[#0F5132]">{akun?.username || "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DOKUMENTASI */}
      {subMenu === "dokumentasi" && (
        <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 space-y-3.5`}>
          <h3 className="font-bold text-sm sm:text-base text-[#0F4C5C]">Dokumentasi Kegiatan & Pengumuman Kelas {kelas}</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input type="text" placeholder="Judul Kegiatan..." value={dokJudul} onChange={(e) => setDokJudul(e.target.value)} className="p-2.5 text-sm border rounded-xl" />
            <input type="text" placeholder="Link Foto / Google Drive (Opsional)..." value={dokUrl} onChange={(e) => setDokUrl(e.target.value)} className="p-2.5 text-sm border rounded-xl" />
            <button
              type="button"
              onClick={async () => {
                if (!dokJudul) return;
                await fetch("/api/sim", {
                  method: "POST", headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "SAVE_DOKUMENTASI",
                    payload: { tanggal, kelas, judul: dokJudul, deskripsi: dokDesk, fotoUrl: normalizeDriveImageUrl(dokUrl) },
                  }),
                });
                setDokJudul(""); setDokDesk(""); setDokUrl(""); onRefresh();
              }}
              className="px-4 py-2.5 text-xs sm:text-sm font-bold rounded-xl bg-[#0F5132] text-white"
            >
              Publikasikan ke Kelas {kelas}
            </button>
          </div>
          <textarea placeholder="Deskripsi kegiatan atau pengumuman khusus wali santri..." value={dokDesk} onChange={(e) => setDokDesk(e.target.value)} className="w-full p-2.5 text-sm border rounded-xl" rows={3} />
        </div>
      )}
    </div>
  );
}
