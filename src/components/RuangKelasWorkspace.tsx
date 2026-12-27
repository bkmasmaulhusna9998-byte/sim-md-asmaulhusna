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
import { formatRupiah } from "@/lib/constants";
import { useToast } from "@/components/ToastSystem";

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
    if (!st.iqraJilid && !st.iqraHalaman && !st.iqraBarisMode) return "";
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
  return [st.doaAdab || "", st.catatanGuru || ""].filter(Boolean).join(" — ");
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

  // State khusus tab Atur Infaq per kelas
  const [filterInfaq, setFilterInfaq] = useState<"SEMUA" | "BELUM" | "LUNAS">("SEMUA");
  const [cariInfaq, setCariInfaq] = useState("");
  const [sendingAlert, setSendingAlert] = useState(false);
  const [waLinksModal, setWaLinksModal] = useState<{ nama: string; noWa: string; url: string }[] | null>(null);
  const [showRekKelas, setShowRekKelas] = useState(false);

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

  const tandaiSemuaMasuk = () => {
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

  const toggleInfaqQuick = async (s: any) => {
    const next = s.statusInfaqBulanIni === "LUNAS" ? "BELUM" : "LUNAS";
    await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_STATUS_INFAQ_SANTRI", payload: { santriId: s.id, statusInfaqBulanIni: next } }),
    });
    onRefresh();
    notify(`Infaq ${s.nama} ditandai ${next === "LUNAS" ? "LUNAS" : "BELUM LUNAS"}.`, next === "LUNAS" ? "success" : "warning");
  };

  const bulkInfaqKelas = async (targetStatus: "LUNAS" | "BELUM") => {
    if (allSantriKelas.length === 0) return;
    const ok = await askConfirm({
      title: targetStatus === "BELUM" ? `Reset Infaq Kelas ${kelas}?` : `Tandai Semua Lunas (Kelas ${kelas})?`,
      message:
        targetStatus === "BELUM"
          ? `Seluruh ${allSantriKelas.length} santri di Kelas ${kelas} akan diubah menjadi BELUM LUNAS (cocok saat memulai bulan baru).`
          : `Seluruh ${allSantriKelas.length} santri di Kelas ${kelas} akan ditandai LUNAS.`,
      confirmText: targetStatus === "BELUM" ? "Ya, Reset Bulan Baru" : "Ya, Tandai Semua Lunas",
      danger: targetStatus === "BELUM",
    });
    if (!ok) return;
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "BULK_STATUS_INFAQ_KELAS",
        payload: { kelas, statusInfaqBulanIni: targetStatus },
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
        NIS: `${kelas}-001`, Nama_Santri: "Nama Santri", Sub_Kelas: kelas === "A" ? "A Kecil" : "Reguler",
        Nama_Orangtua: "Nama Wali", No_WA_Ortu: "081234567890", Username_Ortu: "santri01", Password_Ortu: "123456",
      },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Santri_Kelas_${kelas}`);
    XLSX.writeFile(wb, `Template_Santri_Kelas_${kelas}.xlsx`);
    notify("Template Excel diunduh.", "info");
  };

  const handleUploadExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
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
      onRefresh();
      notify(`${rows.length} santri berhasil diimpor ke Kelas ${kelas}.`, "success");
    } catch {
      notify("Gagal membaca file Excel.", "error");
    }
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
      setSheetUrl("");
      onRefresh();
      notify(`${rows.length} santri diimpor dari Google Sheets.`, "success");
    } catch {
      notify("Gagal membaca Google Sheets. Pastikan izin akses link dibuka.", "error");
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

  const totalLunasKelas = allSantriKelas.filter((s: any) => s.statusInfaqBulanIni === "LUNAS").length;
  const totalBelumKelas = allSantriKelas.length - totalLunasKelas;
  const santriInfaqList = allSantriKelas.filter((s: any) => {
    if (filterInfaq === "LUNAS" && s.statusInfaqBulanIni !== "LUNAS") return false;
    if (filterInfaq === "BELUM" && s.statusInfaqBulanIni === "LUNAS") return false;
    if (cariInfaq.trim()) {
      const q = cariInfaq.toLowerCase();
      return s.nama.toLowerCase().includes(q) || (s.namaOrtu || "").toLowerCase().includes(q);
    }
    return true;
  });

  const subMenus = [
    { id: "presensi", label: "Presensi & Capaian" },
    ...(isKelasB ? [{ id: "klasemen", label: "Klasemen Point" }] : []),
    { id: "jadwal", label: "Atur Jadwal" },
    { id: "santri", label: "Data Santri" },
    { id: "infaq", label: "Atur Infaq" },
    { id: "dokumentasi", label: "Dokumentasi" },
  ];

  const jadwalUtamaHariIni = getJadwalSantri(kelas === "A" ? (filterSubA === "SEMUA" ? "A Kecil" : filterSubA) : "UMUM");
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
      <div className={`grid grid-cols-2 sm:grid-cols-3 ${isKelasB ? "lg:grid-cols-6" : "lg:grid-cols-5"} gap-2`}>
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
                  {["SEMUA", "A Kecil", "A Besar"].map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setFilterSubA(sub)}
                      className={`px-3 py-1 text-[11px] font-bold rounded-full border transition ${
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
                          {kelas === "A" && s.subKelas && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200">
                              {s.subKelas}
                            </span>
                          )}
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
                              {summary && !isOpen && (
                                <span className="text-slate-500 truncate max-w-[210px] sm:max-w-xs">
                                  {summary}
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
                          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                            <select
                              value={st.iqraJilid || "Iqra 1"}
                              onChange={(e) => updateRow(s.id, { iqraJilid: e.target.value })}
                              className="app-select px-3 py-2.5 text-xs font-bold rounded-xl border border-slate-200 w-full sm:w-auto"
                            >
                              {["Iqra 1", "Iqra 2", "Iqra 3", "Iqra 4", "Iqra 5", "Iqra 6"].map((iq) => (
                                <option key={iq} value={iq}>{iq}</option>
                              ))}
                            </select>
                            <select
                              value={st.iqraHalaman || "1"}
                              onChange={(e) => updateRow(s.id, { iqraHalaman: e.target.value })}
                              className="app-select px-3 py-2.5 text-xs font-bold rounded-xl border border-slate-200 w-full sm:w-auto"
                            >
                              {Array.from({ length: 32 }, (_, i) => String(i + 1)).map((hal) => (
                                <option key={hal} value={hal}>Hal {hal}</option>
                              ))}
                            </select>
                            <select
                              value={st.iqraBarisMode || "FULL 1 Halaman"}
                              onChange={(e) => updateRow(s.id, { iqraBarisMode: e.target.value })}
                              className="app-select col-span-2 sm:col-span-1 px-3 py-2.5 text-xs font-bold rounded-xl border border-slate-200 w-full sm:w-auto"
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
                                className="app-input col-span-2 sm:col-span-1 px-3 py-2.5 text-xs rounded-xl border border-slate-200 bg-white w-full sm:w-32"
                              />
                            )}
                          </div>
                        ) : jenisAktif === "Hafalan Al-Quran" ? (
                          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                            <select
                              value={st.quranJuz || "Juz 30"}
                              onChange={(e) => updateRow(s.id, { quranJuz: e.target.value })}
                              className="app-select px-3 py-2.5 text-xs font-bold rounded-xl border border-slate-200 w-full sm:w-auto"
                            >
                              {Array.from({ length: 30 }, (_, i) => `Juz ${i + 1}`).map((j) => (
                                <option key={j} value={j}>{j}</option>
                              ))}
                            </select>
                            <select
                              value={st.quranSurat || "An-Naba"}
                              onChange={(e) => updateRow(s.id, { quranSurat: e.target.value })}
                              className="app-select px-3 py-2.5 text-xs font-bold rounded-xl border border-slate-200 w-full sm:w-auto"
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
                              className="app-input px-3 py-2.5 text-xs rounded-xl border border-slate-200 bg-white w-full sm:w-32 disabled:bg-amber-50 disabled:font-bold disabled:text-amber-900"
                            />
                            <button
                              type="button"
                              onClick={() => updateRow(s.id, { quranFull: !st.quranFull })}
                              className={`px-3.5 py-2.5 text-xs font-bold rounded-xl border whitespace-nowrap transition ${
                                st.quranFull
                                  ? "bg-[#D4AF37] text-slate-950 border-[#D4AF37]"
                                  : "bg-white text-slate-700 border-slate-200"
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
                              className="app-select px-3 py-2.5 text-xs font-bold rounded-xl border border-slate-200"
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
                              className="app-input px-3 py-2.5 text-xs rounded-xl border border-slate-200 bg-white flex-1 w-full"
                            />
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="bg-white p-4 rounded-2xl border-2 border-[#D4AF37]/80 shadow-sm space-y-2">
              <h3 className="font-extrabold text-sm text-[#0F5132]">Top 3 Point Terbesar</h3>
              {top3Poin.map((s: any, i: number) => (
                <div key={s.id} className="flex justify-between items-center p-2.5 rounded-xl bg-amber-50/70 text-xs">
                  <span className="font-bold truncate">#{i + 1} {s.nama}</span>
                  <span className="font-extrabold text-[#0F5132] shrink-0">{s.totalPoin || 0} pts</span>
                </div>
              ))}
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

      {/* JADWAL MINGGUAN */}
      {subMenu === "jadwal" && (
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="font-extrabold text-sm sm:text-base text-[#0F4C5C]">Jadwal Mingguan Kelas {kelas}</h3>
            {kelas === "A" && (
              <div className="flex gap-2">
                {["A Kecil", "A Besar"].map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setSubKelasJadwal(sub)}
                    className={`px-3.5 py-1.5 text-xs font-bold rounded-full border ${
                      subKelasJadwal === sub ? "bg-[#0F5132] text-white border-[#0F5132]" : "bg-slate-50 text-slate-700 border-slate-200"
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
                <div key={hari} className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 bg-slate-50 gap-2">
                  <span className="font-extrabold text-xs sm:text-sm text-slate-800">{hari}</span>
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
                      notify(`Jadwal ${hari} diperbarui.`, "success");
                    }}
                    className="app-select px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 text-[#0F5132]"
                  >
                    {MATERI_JADWAL.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DATA SANTRI — BOX ROUNDED (bukan tabel Excel) */}
      {subMenu === "santri" && (
        <div className="space-y-4">
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="font-extrabold text-sm sm:text-base text-[#0F4C5C]">Impor Data Santri Kelas {kelas}</h3>
              <button type="button" onClick={downloadTemplateExcel} className="px-4 py-2 text-xs font-bold rounded-xl bg-[#D4AF37] text-slate-950 w-full sm:w-auto">
                ⬇ Template Excel Kelas {kelas}
              </button>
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {santriKelas.map((s: any) => {
              const akun = (data?.ortu || []).find((o: any) => o.santriId === s.id);
              const lunas = s.statusInfaqBulanIni === "LUNAS";
              return (
                <div key={s.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600">{s.nis}</span>
                      <h4 className="text-sm font-extrabold text-slate-900 mt-1 truncate">{s.nama}</h4>
                      <p className="text-[11px] text-slate-500">{s.subKelas} • Wali: {s.namaOrtu}</p>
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
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                    <span className="font-mono text-[#0F5132] bg-emerald-50 px-2 py-0.5 rounded-lg">
                      ID: {akun?.username || "-"}
                    </span>
                    <span className="text-slate-500">WA: {s.noWaOrtu || "Belum daftar"}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ATUR INFAQ PER KELAS (A / B / C) */}
      {subMenu === "infaq" && (
        <div className="space-y-4">
          {/* Ringkasan Lunas vs Belum */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm text-center">
              <p className="text-[11px] font-bold text-slate-500">Total Santri</p>
              <p className="text-xl sm:text-2xl font-extrabold text-[#0F4C5C] mt-0.5">{allSantriKelas.length}</p>
            </div>
            <div className="bg-emerald-50 p-3.5 rounded-2xl border border-emerald-200 shadow-sm text-center">
              <p className="text-[11px] font-bold text-emerald-700">Sudah Lunas</p>
              <p className="text-xl sm:text-2xl font-extrabold text-[#0F5132] mt-0.5">{totalLunasKelas}</p>
            </div>
            <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-200 shadow-sm text-center">
              <p className="text-[11px] font-bold text-amber-800">Belum Lunas</p>
              <p className="text-xl sm:text-2xl font-extrabold text-amber-900 mt-0.5">{totalBelumKelas}</p>
            </div>
          </div>

          {/* Kontrol Filter, Alert WA & Reset Bulan Baru */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex flex-wrap gap-1.5">
                {([
                  { id: "SEMUA", label: `Semua (${allSantriKelas.length})` },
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
                const lunas = s.statusInfaqBulanIni === "LUNAS";
                return (
                  <div
                    key={s.id}
                    className={`bg-white p-4 rounded-2xl border shadow-sm flex items-center justify-between gap-3 transition ${
                      lunas ? "border-emerald-200/90" : "border-amber-200"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-lg bg-slate-100 text-slate-600">#{idx + 1}</span>
                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${lunas ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                          {lunas ? "LUNAS" : "BELUM LUNAS"}
                        </span>
                      </div>
                      <h4 className="text-sm font-extrabold text-slate-900 mt-1 truncate">{s.nama}</h4>
                      <p className="text-[11px] text-slate-500 truncate">
                        Wali: {s.namaOrtu} • WA: {s.noWaOrtu || "Belum ada"}
                      </p>
                      {s.terakhirAlertInfaq && (
                        <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                          Alert terakhir: {s.terakhirAlertInfaq}
                        </p>
                      )}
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
