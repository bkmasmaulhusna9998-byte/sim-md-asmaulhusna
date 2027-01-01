"use client";
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import * as XLSX from "xlsx";
import RoundedSelect from "@/components/RoundedSelect";
import LogoMadrasah from "@/components/LogoMadrasah";
import InfaqDetailModal, { InfaqEditTarget } from "@/components/InfaqDetailModal";
import { useToast } from "@/components/ToastSystem";
import {
  computeAverageNilai,
  formatBulanIndo,
  formatRupiah,
  formatTanggalIndo,
  getCurrentMonthWib,
  getDaysInMonth,
  getTodayWib,
  isWeekendDay,
  parseQuranList,
  resolveInfaqRecordForMonth,
  shiftMonth,
} from "@/lib/constants";
import { formatSubKelasALabel, normalizeSubKelasA, formatBulanSingkat, getPreviousMonths } from "@/lib/constants";

type RekapSubTab = "ringkasan" | "presensi" | "capaian" | "infaq";
type InfaqQuickFilter = "SEMUA" | "HARI_INI" | "LUNAS" | "BELUM";

function formatIqraText(p: any): string {
  const jilid = p.iqraJilid || "Iqra";
  const hal = p.iqraHalaman ? ` Hal ${p.iqraHalaman}` : "";
  const baris = p.iqraBaris ? ` (${p.iqraBaris})` : "";
  return `${jilid}${hal}${baris}`;
}

function formatTahfidzText(p: any): { text: string; surahCount: number; nilai: string } {
  const qList = parseQuranList(p);
  if (qList.length > 1) {
    const joined = qList
      .map((q) => {
        const ayat = q.quranAyat === "FULL 1 Surat" ? "FULL" : q.quranAyat;
        const n = q.nilai ? ` [${q.nilai}]` : "";
        return `${q.quranSurat}${ayat ? ` (${ayat})` : ""}${n}`;
      })
      .join(", ");
    return {
      text: joined,
      surahCount: qList.length,
      nilai: p.nilai || computeAverageNilai(qList),
    };
  }
  if (qList.length === 1) {
    const q = qList[0];
    const juz = q.quranJuz ? `${q.quranJuz} • ` : "";
    const ayat = q.quranAyat ? ` (${q.quranAyat})` : "";
    return {
      text: `${juz}${q.quranSurat}${ayat}`,
      surahCount: 1,
      nilai: p.nilai || q.nilai || "",
    };
  }
  return {
    text: [p.quranJuz, p.quranSurat, p.quranAyat ? `(${p.quranAyat})` : ""].filter(Boolean).join(" "),
    surahCount: p.quranSurat ? 1 : 0,
    nilai: p.nilai || "",
  };
}

function statusShort(status: string): string {
  if (status === "Masuk") return "M";
  if (status === "Izin") return "I";
  if (status === "Sakit") return "S";
  if (status === "Tanpa Keterangan") return "A";
  return "";
}

export default function RekapBulananView({
  mode,
  fixedKelas,
  initialSubTab = "ringkasan",
  initialFilter = "SEMUA",
  initialBulan,
  data,
  staffUser,
  onRefresh,
}: {
  mode: "KELAS" | "BENDAHARA";
  fixedKelas?: "A" | "B" | "C";
  initialSubTab?: RekapSubTab;
  initialFilter?: InfaqQuickFilter;
  initialBulan?: string;
  data: any;
  staffUser?: any;
  onRefresh: () => void;
}) {
  const { notify } = useToast();
  const todayWib = getTodayWib();
  const currentMonthWib = getCurrentMonthWib();

  const [bulan, setBulan] = useState<string>(initialBulan || currentMonthWib);
  const [syncingLegacy, setSyncingLegacy] = useState(false);
  const [pilihKelas, setPilihKelas] = useState<string>(fixedKelas || "SEMUA");
  const [subKelasA, setSubKelasA] = useState<string>("SEMUA");
  const [subTab, setSubTab] = useState<RekapSubTab>(initialSubTab);
  const [capaianMode, setCapaianMode] = useState<"santri" | "log">("santri");
  const [capaianJenisFilter, setCapaianJenisFilter] = useState<string>("SEMUA");
  const [infaqFilter, setInfaqFilter] = useState<InfaqQuickFilter>(initialFilter);
  const [cari, setCari] = useState<string>("");
  const [editTarget, setEditTarget] = useState<InfaqEditTarget | null>(null);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (fixedKelas) setPilihKelas(fixedKelas);
  }, [fixedKelas]);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    setInfaqFilter(initialFilter);
  }, [initialFilter]);

  const activeKelas = mode === "KELAS" && fixedKelas ? fixedKelas : pilihKelas;
  const daysInMonth = getDaysInMonth(bulan);
  const daysArray = useMemo(() => Array.from({ length: daysInMonth }, (_, i) => i + 1), [daysInMonth]);

  const staffAll: any[] = data?.staff || [];
  const infaqLogAll: any[] = data?.infaqLog || [];
  const presensiAll: any[] = data?.presensi || [];

  const getWali = (kls: string) => staffAll.find((st) => st.waliKelas === kls);
  const getDefaultNominal = (kls: string) => Number(getWali(kls)?.nominalInfaq || 50000);

  // Daftar santri sesuai filter kelas & sub-kelas (belum filter status/search)
  const baseSantri = useMemo(() => {
    return (data?.santri || [])
      .filter((s: any) => {
        if (activeKelas !== "SEMUA" && s.kelas !== activeKelas) return false;
        if (activeKelas === "A" && subKelasA !== "SEMUA") {
          const norm = normalizeSubKelasA(s.subKelas);
          if (subKelasA === "BELUM") return norm === "";
          return norm === subKelasA;
        }
        return true;
      })
      .sort((a: any, b: any) => {
        if (a.kelas !== b.kelas) return String(a.kelas).localeCompare(String(b.kelas));
        return String(a.nama).localeCompare(String(b.nama), "id");
      });
  }, [data?.santri, activeKelas, subKelasA]);

  // Presensi bulan terpilih (terurut dari tanggal terbaru ke terlama untuk ambil capaian terakhir)
  const presensiBulan = useMemo(() => {
    const ids = new Set(baseSantri.map((s: any) => Number(s.id)));
    return presensiAll
      .filter((p: any) => ids.has(Number(p.santriId)) && String(p.tanggal || "").startsWith(bulan))
      .sort((a: any, b: any) => {
        if (b.tanggal !== a.tanggal) return b.tanggal.localeCompare(a.tanggal);
        return Number(b.id) - Number(a.id);
      });
  }, [presensiAll, baseSantri, bulan]);

  // Kompilasi data lengkap per santri untuk sebulan penuh
  const rowsAll = useMemo(() => {
    return baseSantri.map((s: any, idx: number) => {
      const defNom = getDefaultNominal(s.kelas);
      const infaq = resolveInfaqRecordForMonth(s, infaqLogAll, bulan, defNom);
      const isPaidToday = infaq.status === "LUNAS" && infaq.tanggalBayar === todayWib;

      const logs = presensiBulan.filter((p: any) => Number(p.santriId) === Number(s.id));
      const dayMap: Record<number, string> = {};
      let cntM = 0, cntI = 0, cntS = 0, cntA = 0;

      // Sort asc when populating dayMap so latest id wins for a day
      const logsAsc = [...logs].sort((a, b) => Number(a.id) - Number(b.id));
      for (const l of logsAsc) {
        const dMatch = String(l.tanggal || "").match(/^\d{4}-\d{2}-(\d{2})$/);
        if (dMatch) {
          dayMap[Number(dMatch[1])] = l.statusHadir;
        }
      }
      for (const st of Object.values(dayMap)) {
        if (st === "Masuk") cntM++;
        else if (st === "Izin") cntI++;
        else if (st === "Sakit") cntS++;
        else if (st === "Tanpa Keterangan") cntA++;
      }
      const totalHariTercatat = cntM + cntI + cntS + cntA;
      const persenHadir = totalHariTercatat > 0 ? Math.round((cntM / totalHariTercatat) * 100) : 0;

      // Capaian Tahsin (Iqra)
      const tahsinLogs = logs.filter((p: any) => p.statusHadir === "Masuk" && p.jenisCapaian === "Iqra");
      const tahsinTerakhir = tahsinLogs[0] || null;
      const tahsinNilaiList = tahsinLogs.filter((p: any) => p.nilai).map((p: any) => ({ nilai: p.nilai }));
      const tahsinAvgNilai = tahsinNilaiList.length > 0 ? computeAverageNilai(tahsinNilaiList) : "";

      // Capaian Tahfidz (Hafalan Al-Quran)
      const tahfidzLogs = logs.filter((p: any) => p.statusHadir === "Masuk" && p.jenisCapaian === "Hafalan Al-Quran");
      let totalSuratTahfidz = 0;
      const tahfidzScoreItems: { nilai?: string }[] = [];
      for (const tl of tahfidzLogs) {
        const qList = parseQuranList(tl);
        if (qList.length > 0) {
          totalSuratTahfidz += qList.length;
          for (const qi of qList) {
            if (qi.nilai) tahfidzScoreItems.push({ nilai: qi.nilai });
          }
          if (qList.every((qi) => !qi.nilai) && tl.nilai) {
            tahfidzScoreItems.push({ nilai: tl.nilai });
          }
        } else if (tl.nilai) {
          tahfidzScoreItems.push({ nilai: tl.nilai });
        }
      }
      const tahfidzTerakhirObj = tahfidzLogs[0] ? formatTahfidzText(tahfidzLogs[0]) : null;
      const tahfidzAvgNilai = tahfidzScoreItems.length > 0 ? computeAverageNilai(tahfidzScoreItems) : "";

      // Doa / Adab
      const doaLogs = logs.filter(
        (p: any) =>
          p.statusHadir === "Masuk" &&
          p.jenisCapaian !== "Iqra" &&
          p.jenisCapaian !== "Hafalan Al-Quran" &&
          (p.doaAdab || p.catatanGuru)
      );
      const doaTerakhir = doaLogs[0] || null;

      return {
        no: idx + 1,
        santri: s,
        defNom,
        infaq,
        isPaidToday,
        dayMap,
        cntM,
        cntI,
        cntS,
        cntA,
        totalHariTercatat,
        persenHadir,
        tahsinCount: tahsinLogs.length,
        tahsinTerakhirText: tahsinTerakhir ? formatIqraText(tahsinTerakhir) : "",
        tahsinTerakhirNilai: tahsinTerakhir?.nilai || "",
        tahsinTerakhirTgl: tahsinTerakhir?.tanggal || "",
        tahsinAvgNilai,
        tahfidzCount: tahfidzLogs.length,
        totalSuratTahfidz,
        tahfidzTerakhirText: tahfidzTerakhirObj?.text || "",
        tahfidzTerakhirNilai: tahfidzTerakhirObj?.nilai || "",
        tahfidzTerakhirTgl: tahfidzLogs[0]?.tanggal || "",
        tahfidzAvgNilai,
        doaCount: doaLogs.length,
        doaTerakhirText: doaTerakhir ? [doaTerakhir.doaAdab, doaTerakhir.catatanGuru].filter(Boolean).join(" — ") : "",
        doaTerakhirNilai: doaTerakhir?.nilai || "",
      };
    });
  }, [baseSantri, infaqLogAll, bulan, presensiBulan, todayWib, staffAll]);

  const prevMonths = useMemo(() => getPreviousMonths(bulan, 3), [bulan]);
  const quickMonthTabs = useMemo(() => {
    const base = [...getPreviousMonths(currentMonthWib, 3), currentMonthWib];
    return base.map((ym) => {
      const belum = baseSantri.filter((s: any) => {
        const rec = resolveInfaqRecordForMonth(s, infaqLogAll, ym, getDefaultNominal(s.kelas));
        return rec.status !== "LUNAS";
      }).length;
      return { ym, belum };
    });
  }, [currentMonthWib, baseSantri, infaqLogAll, staffAll]);

  const paidTodayAllMonths = useMemo(() => {
    const santriMap = new Map<number, any>();
    for (const s of baseSantri) santriMap.set(Number(s.id), s);
    const items: {
      key: string;
      santri: any;
      bulan: string;
      nominal: number;
      metode: string;
      updatedBy: string;
      catatan: string;
      tanggalBayar: string;
    }[] = [];
    const seen = new Set<string>();
    for (const l of infaqLogAll) {
      const sid = Number(l.santriId);
      const s = santriMap.get(sid);
      if (!s) continue;
      if (l.status === "LUNAS" && l.tanggalBayar === todayWib) {
        const k = `${sid}-${l.bulan}`;
        if (seen.has(k)) continue;
        seen.add(k);
        items.push({
          key: k,
          santri: s,
          bulan: String(l.bulan || bulan),
          nominal: Number(l.nominal || getDefaultNominal(s.kelas)),
          metode: l.metode || "Tunai",
          updatedBy: l.updatedBy || "",
          catatan: l.catatan || "",
          tanggalBayar: l.tanggalBayar,
        });
      }
    }
    return items.sort((a, b) => String(a.santri.nama || "").localeCompare(String(b.santri.nama || ""), "id"));
  }, [baseSantri, infaqLogAll, todayWib, bulan, staffAll]);

  const legacyNoDateRows = useMemo(
    () => rowsAll.filter((r) => r.infaq.status === "LUNAS" && r.infaq.isLegacyNoDate),
    [rowsAll]
  );

  // Statistik KPI (berdasarkan baseSantri bulan terpilih)
  const kpi = useMemo(() => {
    const paidTodayRows = rowsAll.filter((r) => r.isPaidToday);
    const lunasRows = rowsAll.filter((r) => r.infaq.status === "LUNAS");
    const belumRows = rowsAll.filter((r) => r.infaq.status !== "LUNAS");
    const rpHariIni = paidTodayRows.reduce((sum, r) => sum + r.infaq.nominal, 0);
    const rpBulanIni = lunasRows.reduce((sum, r) => sum + r.infaq.nominal, 0);
    const rpBelum = belumRows.reduce((sum, r) => sum + r.defNom, 0);
    const rpTarget = rpBulanIni + rpBelum;

    const totalM = rowsAll.reduce((s, r) => s + r.cntM, 0);
    const totalAllAbs = rowsAll.reduce((s, r) => s + r.totalHariTercatat, 0);
    const avgHadir = totalAllAbs > 0 ? Math.round((totalM / totalAllAbs) * 100) : 0;
    const totalSetoranTahsin = rowsAll.reduce((s, r) => s + r.tahsinCount, 0);
    const totalSetoranTahfidz = rowsAll.reduce((s, r) => s + r.tahfidzCount, 0);
    const totalSuratTahfidz = rowsAll.reduce((s, r) => s + r.totalSuratTahfidz, 0);

    // Breakdown per kelas (berguna untuk Bendahara!)
    const perKelas = (["A", "B", "C"] as const).map((k) => {
      const subset = rowsAll.filter((r) => r.santri.kelas === k);
      const l = subset.filter((r) => r.infaq.status === "LUNAS");
      const b = subset.filter((r) => r.infaq.status !== "LUNAS");
      const h = subset.filter((r) => r.isPaidToday);
      return {
        kelas: k,
        waliNama: getWali(k)?.nama || `Wali Kelas ${k}`,
        total: subset.length,
        lunas: l.length,
        belum: b.length,
        hariIni: h.length,
        rpHariIni: h.reduce((acc, x) => acc + x.infaq.nominal, 0),
        rpLunas: l.reduce((acc, x) => acc + x.infaq.nominal, 0),
        rpBelum: b.reduce((acc, x) => acc + x.defNom, 0),
      };
    });

    return {
      totalSantri: rowsAll.length,
      paidTodayRows,
      lunasCount: lunasRows.length,
      belumCount: belumRows.length,
      rpHariIni,
      rpBulanIni,
      rpBelum,
      rpTarget,
      avgHadir,
      totalSetoranTahsin,
      totalSetoranTahfidz,
      totalSuratTahfidz,
      perKelas,
    };
  }, [rowsAll, staffAll]);

  // Filter rows untuk tabel
  const filteredRows = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return rowsAll.filter((r) => {
      if (infaqFilter === "HARI_INI" && !r.isPaidToday) return false;
      if (infaqFilter === "LUNAS" && r.infaq.status !== "LUNAS") return false;
      if (infaqFilter === "BELUM" && r.infaq.status === "LUNAS") return false;
      if (q) {
        return (
          String(r.santri.nama || "").toLowerCase().includes(q) ||
          String(r.santri.namaOrtu || "").toLowerCase().includes(q) ||
          String(r.santri.nis || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rowsAll, infaqFilter, cari]);

  // Log setoran harian Tahsin & Tahfidz untuk mode "log"
  const logSetoranBulan = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const santriMap = new Map<number, any>();
    for (const s of baseSantri) santriMap.set(Number(s.id), s);

    return presensiBulan
      .filter((p: any) => p.statusHadir === "Masuk")
      .filter((p: any) => {
        if (capaianJenisFilter === "TAHSIN" && p.jenisCapaian !== "Iqra") return false;
        if (capaianJenisFilter === "TAHFIDZ" && p.jenisCapaian !== "Hafalan Al-Quran") return false;
        if (
          capaianJenisFilter === "DOA" &&
          (p.jenisCapaian === "Iqra" || p.jenisCapaian === "Hafalan Al-Quran")
        ) {
          return false;
        }
        const s = santriMap.get(Number(p.santriId));
        if (q && s && !String(s.nama || "").toLowerCase().includes(q)) return false;
        return true;
      })
      .map((p: any) => {
        const s = santriMap.get(Number(p.santriId));
        let kategori = "Doa / Adab";
        let detail = [p.doaAdab, p.catatanGuru].filter(Boolean).join(" — ") || p.jenisCapaian || "—";
        let nilai = p.nilai || "";
        if (p.jenisCapaian === "Iqra") {
          kategori = "Tahsin (Iqra)";
          detail = formatIqraText(p);
        } else if (p.jenisCapaian === "Hafalan Al-Quran") {
          kategori = "Tahfidz (Al-Qur'an)";
          const tf = formatTahfidzText(p);
          detail = tf.text || "—";
          nilai = tf.nilai || "";
        }
        return {
          id: p.id,
          tanggal: p.tanggal,
          nama: s?.nama || "Santri",
          kelas: p.kelas,
          kategori,
          detail,
          nilai,
          catatan: p.jenisCapaian === "Iqra" || p.jenisCapaian === "Hafalan Al-Quran" ? (p.catatanGuru || "") : "",
        };
      });
  }, [presensiBulan, baseSantri, capaianJenisFilter, cari]);

  const labelKelasJudul =
    activeKelas === "SEMUA"
      ? "Semua Kelas (A, B, C)"
      : activeKelas === "A" && subKelasA !== "SEMUA"
      ? `Kelas A (${subKelasA})`
      : `Kelas ${activeKelas}`;

  const handleQuickMarkLunas = async (r: any) => {
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_STATUS_INFAQ_SANTRI",
        payload: {
          santriId: r.santri.id,
          bulan,
          statusInfaqBulanIni: "LUNAS",
          tanggalBayar: todayWib,
          nominal: r.defNom,
          metode: "Tunai",
          catatan: r.infaq.catatan || "",
          updatedBy: staffUser?.nama || getWali(r.santri.kelas)?.nama || `Wali Kelas ${r.santri.kelas}`,
        },
      }),
    });
    const json = await res.json();
    if (json.ok) {
      onRefresh();
      notify(
        `${r.santri.nama} dicatat LUNAS hari ini (${formatRupiah(r.defNom)}).`,
        "success",
        "Infaq Diperbarui"
      );
    } else {
      notify(json.error || "Gagal menyimpan status infaq.", "error");
    }
  };

  const openEditModal = (r: any, forceLunas = false) => {
    setEditTarget({
      santri: r.santri,
      bulan,
      defaultNominal: r.defNom,
      status: forceLunas ? "LUNAS" : r.infaq.status,
      tanggalBayar: r.infaq.tanggalBayar || todayWib,
      nominal: r.infaq.nominal > 0 ? r.infaq.nominal : r.defNom,
      metode: r.infaq.metode || "Tunai",
      catatan: r.infaq.catatan || "",
    });
  };

  const openEditModalForMonth = (santri: any, targetBulan: string, defNom: number) => {
    const rec = resolveInfaqRecordForMonth(santri, infaqLogAll, targetBulan, defNom);
    setEditTarget({
      santri,
      bulan: targetBulan,
      defaultNominal: defNom,
      status: "LUNAS",
      tanggalBayar: rec.tanggalBayar || todayWib,
      nominal: rec.nominal > 0 ? rec.nominal : defNom,
      metode: rec.metode || "Tunai",
      catatan: rec.catatan || "",
    });
  };

  const handleSyncLegacyDates = async () => {
    if (legacyNoDateRows.length === 0) return;
    setSyncingLegacy(true);
    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SYNC_LEGACY_INFAQ_DATE",
          payload: {
            bulan,
            tanggalBayar: todayWib,
            santriIds: legacyNoDateRows.map((r) => r.santri.id),
            updatedBy: staffUser?.nama || "Admin / Wali Kelas",
          },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        onRefresh();
        notify(json.message || "Tanggal bayar berhasil dilengkapi.", "success", "Tanggal Bayar Tercatat");
      } else {
        notify(json.error || "Gagal melengkapi tanggal bayar.", "error");
      }
    } catch {
      notify("Koneksi gagal saat melengkapi tanggal bayar.", "error");
    }
    setSyncingLegacy(false);
  };

  // EXPORT EXCEL MULTI-SHEET (.xlsx) SIAP LAPOR BENDAHARA
  const handleExportExcel = () => {
    if (rowsAll.length === 0) {
      notify("Tidak ada data santri untuk diekspor.", "warning");
      return;
    }
    const wb = XLSX.utils.book_new();

    // Sheet 1: Ringkasan Sebulan
    const s1 = rowsAll.map((r, i) => ({
      No: i + 1,
      NIS: r.santri.nis,
      Nama_Santri: r.santri.nama,
      Kelas: r.santri.kelas,
      Sub_Kelas: r.santri.kelas === "A" ? formatSubKelasALabel(r.santri.subKelas) : (r.santri.subKelas || "-"),
      Wali: r.santri.namaOrtu,
      Masuk: r.cntM,
      Izin: r.cntI,
      Sakit: r.cntS,
      Alpa: r.cntA,
      Persen_Hadir: r.totalHariTercatat > 0 ? `${r.persenHadir}%` : "-",
      Setoran_Tahsin: r.tahsinCount,
      Tahsin_Terakhir: r.tahsinTerakhirText || "-",
      Nilai_Tahsin: r.tahsinAvgNilai || r.tahsinTerakhirNilai || "-",
      Setoran_Tahfidz: r.tahfidzCount,
      Total_Surat: r.totalSuratTahfidz,
      Tahfidz_Terakhir: r.tahfidzTerakhirText || "-",
      Nilai_Tahfidz: r.tahfidzAvgNilai || r.tahfidzTerakhirNilai || "-",
      Status_Infaq: r.infaq.status,
      Bayar_Hari_Ini: r.isPaidToday ? "YA" : "TIDAK",
      Tanggal_Bayar: r.infaq.tanggalBayar || (r.infaq.isLegacyNoDate ? "Tercatat" : "-"),
      Metode: r.infaq.metode || "-",
      Nominal_Masuk_Rp: r.infaq.status === "LUNAS" ? r.infaq.nominal : 0,
      Sisa_Belum_Rp: r.infaq.status === "LUNAS" ? 0 : r.defNom,
      Catatan_Infaq: r.infaq.catatan || "",
    }));
    s1.push({
      No: "" as any,
      NIS: "",
      Nama_Santri: "TOTAL",
      Kelas: activeKelas,
      Sub_Kelas: "",
      Wali: "",
      Masuk: rowsAll.reduce((a, b) => a + b.cntM, 0),
      Izin: rowsAll.reduce((a, b) => a + b.cntI, 0),
      Sakit: rowsAll.reduce((a, b) => a + b.cntS, 0),
      Alpa: rowsAll.reduce((a, b) => a + b.cntA, 0),
      Persen_Hadir: `${kpi.avgHadir}%`,
      Setoran_Tahsin: kpi.totalSetoranTahsin,
      Tahsin_Terakhir: "",
      Nilai_Tahsin: "",
      Setoran_Tahfidz: kpi.totalSetoranTahfidz,
      Total_Surat: kpi.totalSuratTahfidz,
      Tahfidz_Terakhir: "",
      Nilai_Tahfidz: "",
      Status_Infaq: `${kpi.lunasCount}/${kpi.totalSantri} LUNAS`,
      Bayar_Hari_Ini: `${kpi.paidTodayRows.length} santri`,
      Tanggal_Bayar: todayWib,
      Metode: "",
      Nominal_Masuk_Rp: kpi.rpBulanIni,
      Sisa_Belum_Rp: kpi.rpBelum,
      Catatan_Infaq: `Hari ini: Rp ${kpi.rpHariIni.toLocaleString("id-ID")}`,
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(s1), "Ringkasan_Bulanan");

    // Sheet 2: Presensi Harian (1..31)
    const s2 = rowsAll.map((r, i) => {
      const obj: Record<string, any> = {
        No: i + 1,
        Nama_Santri: r.santri.nama,
        Kelas: r.santri.kelas,
      };
      for (const d of daysArray) {
        obj[`Tgl_${d}`] = r.dayMap[d] ? statusShort(r.dayMap[d]) : "";
      }
      obj.Masuk = r.cntM;
      obj.Izin = r.cntI;
      obj.Sakit = r.cntS;
      obj.Alpa = r.cntA;
      obj.Persen_Hadir = r.totalHariTercatat > 0 ? `${r.persenHadir}%` : "-";
      return obj;
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(s2), "Presensi_Harian");

    // Sheet 3: Tahsin & Tahfidz (Log Sebulan)
    const s3 = logSetoranBulan.length > 0
      ? logSetoranBulan.map((l, i) => ({
          No: i + 1,
          Tanggal: l.tanggal,
          Nama_Santri: l.nama,
          Kelas: l.kelas,
          Kategori: l.kategori,
          Rincian_Setoran: l.detail,
          Nilai: l.nilai || "-",
          Catatan_Guru: l.catatan || "",
        }))
      : [{ Info: `Belum ada log setoran Tahsin/Tahfidz pada ${formatBulanIndo(bulan)}.` }];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(s3), "Tahsin_Tahfidz");

    // Sheet 4: Infaq Bulanan
    const s4 = rowsAll.map((r, i) => ({
      No: i + 1,
      Nama_Santri: r.santri.nama,
      Kelas: r.santri.kelas,
      Wali: r.santri.namaOrtu,
      Status: r.infaq.status,
      Tanggal_Bayar: r.infaq.tanggalBayar || (r.infaq.isLegacyNoDate ? "Tercatat" : "-"),
      Update_Hari_Ini: r.isPaidToday ? "YA" : "TIDAK",
      Metode: r.infaq.metode || "-",
      Nominal_Masuk_Rp: r.infaq.status === "LUNAS" ? r.infaq.nominal : 0,
      Sisa_Tagihan_Rp: r.infaq.status === "LUNAS" ? 0 : r.defNom,
      Diupdate_Oleh: r.infaq.updatedBy || "-",
      Catatan: r.infaq.catatan || "",
    }));
    s4.push({
      No: "" as any,
      Nama_Santri: "TOTAL BULAN INI",
      Kelas: activeKelas,
      Wali: "",
      Status: `${kpi.lunasCount}/${kpi.totalSantri} LUNAS`,
      Tanggal_Bayar: "",
      Update_Hari_Ini: `${kpi.paidTodayRows.length} (Rp ${kpi.rpHariIni.toLocaleString("id-ID")})`,
      Metode: "",
      Nominal_Masuk_Rp: kpi.rpBulanIni,
      Sisa_Tagihan_Rp: kpi.rpBelum,
      Diupdate_Oleh: "",
      Catatan: `Target: Rp ${kpi.rpTarget.toLocaleString("id-ID")}`,
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(s4), "Infaq_Bulanan");

    // Sheet 5: Bayar Hari Ini
    const s5 = kpi.paidTodayRows.length > 0
      ? kpi.paidTodayRows.map((r, i) => ({
          No: i + 1,
          Tanggal: todayWib,
          Nama_Santri: r.santri.nama,
          Kelas: r.santri.kelas,
          Wali: r.santri.namaOrtu,
          Metode: r.infaq.metode || "Tunai",
          Nominal_Rp: r.infaq.nominal,
          Diupdate_Oleh: r.infaq.updatedBy || "-",
          Catatan: r.infaq.catatan || "",
        }))
      : [{ Info: `Belum ada pembayaran infaq yang dicatat hari ini (${formatTanggalIndo(todayWib)}).` }];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(s5), "Bayar_Hari_Ini");

    const fileKelas = activeKelas === "SEMUA" ? "Semua_Kelas" : `Kelas_${activeKelas}`;
    XLSX.writeFile(wb, `Rekap_SIM_${fileKelas}_${bulan}.xlsx`);
    notify(`File Excel 5-sheet diunduh: Rekap_SIM_${fileKelas}_${bulan}.xlsx`, "success", "Export Excel Berhasil");
  };

  // SALIN LAPORAN WA SIAP KIRIM KE BENDAHARA
  const handleCopyWaBendahara = async () => {
    const namaWali =
      activeKelas === "SEMUA"
        ? "Seluruh Wali Kelas"
        : getWali(activeKelas)?.nama || `Wali Kelas ${activeKelas}`;
    const listHariIni = kpi.paidTodayRows.length > 0
      ? kpi.paidTodayRows
          .map(
            (r, i) =>
              `${i + 1}. ${r.santri.nama} (Kls ${r.santri.kelas}) — ${formatRupiah(r.infaq.nominal)} [${r.infaq.metode || "Tunai"}]`
          )
          .join("\n")
      : "- Belum ada pembayaran dicatat hari ini";
    const belumList = rowsAll.filter((r) => r.infaq.status !== "LUNAS");
    const belumStr =
      belumList.length > 0
        ? belumList.map((r, i) => `${i + 1}. ${r.santri.nama} (Kls ${r.santri.kelas})`).join("\n")
        : "- Alhamdulillah seluruh santri sudah LUNAS";

    const pesan = [
      `*LAPORAN REKAP ${labelKelasJudul.toUpperCase()}*`,
      `Bulan: *${formatBulanIndo(bulan)}*`,
      `Tanggal Laporan: ${formatTanggalIndo(todayWib)}`,
      `Pelapor: ${staffUser?.nama || namaWali}`,
      ``,
      `*1. INFAQ BAYAR / UPDATE HARI INI*`,
      `Jumlah: *${kpi.paidTodayRows.length} santri* • Total: *${formatRupiah(kpi.rpHariIni)}*`,
      listHariIni,
      ``,
      `*2. REKAP INFAQ BULAN ${formatBulanIndo(bulan).toUpperCase()}*`,
      `Sudah Lunas: *${kpi.lunasCount}/${kpi.totalSantri} santri* (*${formatRupiah(kpi.rpBulanIni)}*)`,
      `Belum Lunas: *${kpi.belumCount} santri* (*${formatRupiah(kpi.rpBelum)}*)`,
      `Target Total: ${formatRupiah(kpi.rpTarget)}`,
      ``,
      `*3. RINGKASAN PRESENSI & CAPAIAN*`,
      `Rata-rata Hadir: *${kpi.avgHadir}%*`,
      `Setoran Tahsin (Iqra): *${kpi.totalSetoranTahsin}x*`,
      `Setoran Tahfidz (Al-Qur'an): *${kpi.totalSetoranTahfidz}x* (*${kpi.totalSuratTahfidz} surat*)`,
      ``,
      `*4. DAFTAR BELUM LUNAS*`,
      belumStr,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(pesan);
      notify("Laporan WA siap kirim ke Bendahara berhasil disalin!", "success", "Tersalin ke Clipboard");
    } catch {
      notify("Browser memblokir salin otomatis — gunakan tombol Export Excel atau Cetak A4.", "warning");
    }
  };

  const sim = data?.sim || {};

  return (
    <div className="space-y-4">
      {/* Header & Kontrol Bulan / Kelas / Export */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200">
              {mode === "BENDAHARA" ? "Laporan Bendahara BKM" : `Rekap Wali Kelas ${fixedKelas}`} • {formatBulanIndo(bulan)}
            </span>
            <h3 className="text-base sm:text-xl font-extrabold text-[#0F4C5C] mt-1">
              Rekap Tabel Bulanan: Presensi, Tahsin, Tahfidz &amp; Infaq
            </h3>
            <p className="text-xs text-slate-500">
              Menampilkan rincian sebulan penuh &amp; daftar santri yang bayar/diupdate hari ini ({formatTanggalIndo(todayWib)}).
            </p>
          </div>

          {/* Tombol Aksi Laporan ke Bendahara */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyWaBendahara}
              className="px-3.5 py-2 rounded-xl bg-emerald-50 text-[#0F5132] border border-emerald-200 text-xs font-bold hover:bg-emerald-100 transition whitespace-nowrap"
            >
              📋 Salin WA Bendahara
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="px-3.5 py-2 rounded-xl bg-[#D4AF37] text-slate-950 text-xs font-extrabold shadow-sm hover:brightness-95 transition whitespace-nowrap"
            >
              ⬇ Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => setShowPrintModal(true)}
              className="px-3.5 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-bold shadow-sm hover:bg-[#0b3a46] transition whitespace-nowrap"
            >
              🖨 Cetak A4
            </button>
          </div>
        </div>

        {/* Baris Kontrol Bulan, Kelas, Search */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
          {/* Month Switcher */}
          <div className="inline-flex items-center gap-1 bg-slate-50 p-1 rounded-2xl border border-slate-200">
            <button
              type="button"
              onClick={() => setBulan(shiftMonth(bulan, -1))}
              title="Bulan sebelumnya"
              className="w-8 h-8 rounded-xl bg-white hover:bg-emerald-50 text-slate-700 font-extrabold text-sm border border-slate-200 transition"
            >
              ‹
            </button>
            <input
              type="month"
              value={bulan}
              onChange={(e) => {
                if (e.target.value) setBulan(e.target.value);
              }}
              className="px-2 py-1 text-xs sm:text-sm font-extrabold text-[#0F5132] bg-transparent outline-none cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setBulan(shiftMonth(bulan, 1))}
              title="Bulan berikutnya"
              className="w-8 h-8 rounded-xl bg-white hover:bg-emerald-50 text-slate-700 font-extrabold text-sm border border-slate-200 transition"
            >
              ›
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {quickMonthTabs.map((qm) => {
              const active = bulan === qm.ym;
              const isCurr = qm.ym === currentMonthWib;
              return (
                <button
                  key={qm.ym}
                  type="button"
                  onClick={() => setBulan(qm.ym)}
                  className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition inline-flex items-center gap-1 ${
                    active
                      ? "bg-[#0F5132] text-white border-[#D4AF37] shadow-sm"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0F5132]"
                  }`}
                >
                  <span>{formatBulanSingkat(qm.ym)}{isCurr ? " (Ini)" : ""}</span>
                  {qm.belum > 0 && (
                    <span
                      className={`px-1.5 rounded-full text-[9px] font-extrabold ${
                        active ? "bg-[#D4AF37] text-slate-950" : "bg-amber-100 text-amber-900"
                      }`}
                      title={`${qm.belum} santri belum lunas di ${formatBulanIndo(qm.ym)}`}
                    >
                      {qm.belum}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Class selector for Bendahara mode */}
          {mode === "BENDAHARA" && (
            <RoundedSelect
              size="sm"
              className="w-40"
              value={pilihKelas}
              onChange={(val) => {
                setPilihKelas(val);
                setSubKelasA("SEMUA");
              }}
              options={[
                { value: "SEMUA", label: "Semua Kelas" },
                { value: "A", label: "Kelas A" },
                { value: "B", label: "Kelas B" },
                { value: "C", label: "Kelas C" },
              ]}
              searchable={false}
              ariaLabel="Pilih kelas rekap"
            />
          )}

          {/* Sub-kelas A filter */}
          {activeKelas === "A" && (
            <RoundedSelect
              size="sm"
              className="w-36"
              value={subKelasA}
              onChange={setSubKelasA}
              options={[
                { value: "SEMUA", label: "Semua A" },
                { value: "A Kecil", label: "A Kecil" },
                { value: "A Besar", label: "A Besar" },
                { value: "BELUM", label: "Belum Diatur" },
              ]}
              searchable={false}
              ariaLabel="Filter sub kelas A"
            />
          )}

          <input
            type="text"
            placeholder="Cari nama santri / wali..."
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className="app-input px-3.5 py-2 text-xs rounded-2xl border border-slate-200 bg-white w-full sm:w-56 sm:ml-auto"
          />
        </div>

        {/* Filter Status Cepat */}
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            { id: "SEMUA", label: `Semua (${kpi.totalSantri})` },
            { id: "HARI_INI", label: `Bayar Hari Ini (${kpi.paidTodayRows.length})` },
            { id: "LUNAS", label: `Lunas (${kpi.lunasCount})` },
            { id: "BELUM", label: `Belum Lunas (${kpi.belumCount})` },
          ] as const).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setInfaqFilter(f.id)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition ${
                infaqFilter === f.id
                  ? f.id === "HARI_INI"
                    ? "bg-[#0F4C5C] text-white border-[#D4AF37] shadow-sm"
                    : "bg-[#0F5132] text-white border-[#0F5132] shadow-sm"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-[#0F5132]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Ringkasan KPI Klikable */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => {
            setSubTab("infaq");
            setInfaqFilter(infaqFilter === "HARI_INI" ? "SEMUA" : "HARI_INI");
          }}
          className="text-left p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-[#0F5132] to-[#0F4C5C] text-white shadow-sm hover:shadow-md transition"
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#E6C768]">
            Bayar / Update Hari Ini
          </p>
          <p className="text-lg sm:text-2xl font-extrabold mt-0.5">{kpi.paidTodayRows.length} santri</p>
          <p className="text-xs font-bold text-emerald-100">{formatRupiah(kpi.rpHariIni)}</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab("infaq");
            setInfaqFilter("LUNAS");
          }}
          className="text-left p-3.5 sm:p-4 rounded-2xl bg-emerald-50 border border-emerald-200 shadow-sm hover:border-[#0F5132] transition"
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
            Lunas Bulan Ini
          </p>
          <p className="text-lg sm:text-2xl font-extrabold text-[#0F5132] mt-0.5">
            {kpi.lunasCount}/{kpi.totalSantri}
          </p>
          <p className="text-xs font-bold text-emerald-800">{formatRupiah(kpi.rpBulanIni)}</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab("infaq");
            setInfaqFilter("BELUM");
          }}
          className="text-left p-3.5 sm:p-4 rounded-2xl bg-amber-50 border border-amber-200 shadow-sm hover:border-amber-400 transition"
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
            Belum Lunas
          </p>
          <p className="text-lg sm:text-2xl font-extrabold text-amber-900 mt-0.5">
            {kpi.belumCount} santri
          </p>
          <p className="text-xs font-bold text-amber-800">{formatRupiah(kpi.rpBelum)}</p>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("capaian")}
          className="text-left p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200 shadow-sm hover:border-[#0F4C5C] transition"
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F4C5C]">
            Presensi &amp; Setoran
          </p>
          <p className="text-lg sm:text-2xl font-extrabold text-[#0F4C5C] mt-0.5">
            {kpi.avgHadir}% hadir
          </p>
          <p className="text-[11px] font-semibold text-slate-600 truncate">
            Tahsin: {kpi.totalSetoranTahsin}x • Tahfidz: {kpi.totalSuratTahfidz} srt
          </p>
        </button>
      </div>

      {/* Ringkasan Per Kelas (khusus mode Bendahara saat "Semua Kelas") */}
      {mode === "BENDAHARA" && activeKelas === "SEMUA" && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F4C5C]">
            Rekap Kas Infaq per Wali Kelas — {formatBulanIndo(bulan)}
          </p>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-xs text-left border-collapse min-w-[640px]">
              <thead className="bg-slate-50 text-slate-600 font-extrabold border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5">Kelas</th>
                  <th className="px-3 py-2.5">Wali Kelas</th>
                  <th className="px-3 py-2.5 text-center">Santri</th>
                  <th className="px-3 py-2.5 text-center">Bayar Hari Ini</th>
                  <th className="px-3 py-2.5 text-right">Rp Hari Ini</th>
                  <th className="px-3 py-2.5 text-center">Lunas</th>
                  <th className="px-3 py-2.5 text-right">Rp Masuk Bulan Ini</th>
                  <th className="px-3 py-2.5 text-right">Sisa Belum (Rp)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {kpi.perKelas.map((pk) => (
                  <tr key={pk.kelas} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-extrabold text-[#0F5132]">Kelas {pk.kelas}</td>
                    <td className="px-3 py-2 font-semibold text-slate-700">{pk.waliNama}</td>
                    <td className="px-3 py-2 text-center font-bold">{pk.total}</td>
                    <td className="px-3 py-2 text-center">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${pk.hariIni > 0 ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}`}>
                        {pk.hariIni} santri
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right font-bold text-[#0F5132]">{formatRupiah(pk.rpHariIni)}</td>
                    <td className="px-3 py-2 text-center font-bold">{pk.lunas}/{pk.total}</td>
                    <td className="px-3 py-2 text-right font-extrabold text-emerald-800">{formatRupiah(pk.rpLunas)}</td>
                    <td className="px-3 py-2 text-right font-bold text-amber-800">{formatRupiah(pk.rpBelum)}</td>
                  </tr>
                ))}
                <tr className="bg-emerald-50/70 font-extrabold text-[#0F5132] border-t-2 border-emerald-200">
                  <td className="px-3 py-2.5" colSpan={2}>TOTAL KESELURUHAN</td>
                  <td className="px-3 py-2.5 text-center">{kpi.totalSantri}</td>
                  <td className="px-3 py-2.5 text-center">{kpi.paidTodayRows.length} santri</td>
                  <td className="px-3 py-2.5 text-right">{formatRupiah(kpi.rpHariIni)}</td>
                  <td className="px-3 py-2.5 text-center">{kpi.lunasCount}/{kpi.totalSantri}</td>
                  <td className="px-3 py-2.5 text-right">{formatRupiah(kpi.rpBulanIni)}</td>
                  <td className="px-3 py-2.5 text-right text-amber-900">{formatRupiah(kpi.rpBelum)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Switcher 4 Jenis Tabel Sebulan */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {([
          { id: "ringkasan", label: "1. Tabel Lengkap Sebulan" },
          { id: "presensi", label: `2. Presensi (1–${daysInMonth})` },
          { id: "capaian", label: "3. Tahsin & Tahfidz" },
          { id: "infaq", label: "4. Infaq & Bayar Hari Ini" },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3 py-2.5 rounded-2xl text-xs font-bold border transition text-center ${
              subTab === t.id
                ? "bg-[#0F5132] text-white border-[#D4AF37] shadow"
                : "bg-white text-slate-700 border-slate-200 hover:border-[#0F5132]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ==================== TABEL 1: RINGKASAN LENGKAP SEBULAN ==================== */}
      {subTab === "ringkasan" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs sm:text-sm font-extrabold text-[#0F4C5C]">
              Tabel Gabungan {labelKelasJudul} — {formatBulanIndo(bulan)}
            </h4>
            <span className="text-[11px] text-slate-500">Geser ke samping pada HP untuk lihat semua kolom →</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse min-w-[1060px]">
              <thead className="bg-emerald-50/70 text-[#0F5132] font-extrabold border-b border-slate-200">
                <tr>
                  <th className="sticky left-0 z-10 bg-emerald-50 px-2.5 py-2.5 w-10 text-center border-r border-slate-200">No</th>
                  <th className="sticky left-10 z-10 bg-emerald-50 px-3 py-2.5 min-w-[170px] border-r border-slate-200">Nama Santri</th>
                  <th className="px-2 py-2.5 text-center">Kls</th>
                  <th className="px-2 py-2.5 text-center">M</th>
                  <th className="px-2 py-2.5 text-center">I</th>
                  <th className="px-2 py-2.5 text-center">S</th>
                  <th className="px-2 py-2.5 text-center">A</th>
                  <th className="px-2 py-2.5 text-center">%</th>
                  <th className="px-3 py-2.5 min-w-[155px]">Tahsin (Iqra) Bulan Ini</th>
                  <th className="px-3 py-2.5 min-w-[190px]">Tahfidz (Al-Qur&apos;an) Bulan Ini</th>
                  <th className="px-2.5 py-2.5 text-center">Status Infaq</th>
                  <th className="px-2.5 py-2.5">Tgl Bayar</th>
                  <th className="px-2.5 py-2.5">Metode</th>
                  <th className="px-3 py-2.5 text-right">Nominal (Rp)</th>
                  <th className="px-2.5 py-2.5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={15} className="px-4 py-8 text-center text-slate-500">
                      Tidak ada data santri yang cocok dengan filter ini.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((r, idx) => (
                    <tr key={r.santri.id} className={`hover:bg-slate-50/90 ${r.isPaidToday ? "bg-emerald-50/30" : ""}`}>
                      <td className="sticky left-0 z-10 bg-white px-2.5 py-2 text-center font-bold text-slate-500 border-r border-slate-100">{idx + 1}</td>
                      <td className="sticky left-10 z-10 bg-white px-3 py-2 border-r border-slate-100">
                        <p className="font-extrabold text-slate-900 truncate max-w-[180px]">{r.santri.nama}</p>
                        <p className="text-[10px] text-slate-500 truncate">{r.santri.kelas === "A" ? formatSubKelasALabel(r.santri.subKelas) : (r.santri.subKelas || "Reguler")} • {r.santri.namaOrtu}</p>
                      </td>
                      <td className="px-2 py-2 text-center font-bold text-[#0F4C5C]">{r.santri.kelas}</td>
                      <td className="px-2 py-2 text-center font-bold text-emerald-700">{r.cntM}</td>
                      <td className="px-2 py-2 text-center font-bold text-amber-700">{r.cntI}</td>
                      <td className="px-2 py-2 text-center font-bold text-sky-700">{r.cntS}</td>
                      <td className="px-2 py-2 text-center font-bold text-rose-700">{r.cntA}</td>
                      <td className="px-2 py-2 text-center font-extrabold">{r.totalHariTercatat > 0 ? `${r.persenHadir}%` : "—"}</td>
                      <td className="px-3 py-2">
                        {r.tahsinCount > 0 ? (
                          <div>
                            <p className="font-bold text-slate-800 truncate max-w-[175px]">{r.tahsinTerakhirText}</p>
                            <p className="text-[10px] text-slate-500">
                              {r.tahsinCount}x setoran{r.tahsinAvgNilai ? ` • Nilai ${r.tahsinAvgNilai}` : ""}
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {r.tahfidzCount > 0 ? (
                          <div>
                            <p className="font-bold text-slate-800 truncate max-w-[220px]">{r.tahfidzTerakhirText}</p>
                            <p className="text-[10px] text-slate-500">
                              {r.totalSuratTahfidz} surat ({r.tahfidzCount}x){r.tahfidzAvgNilai ? ` • Rata² ${r.tahfidzAvgNilai}` : ""}
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-2.5 py-2 text-center whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${r.infaq.status === "LUNAS" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                          {r.infaq.status}
                        </span>
                        {r.isPaidToday && (
                          <span className="ml-1 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-[#0F4C5C] text-[#E6C768]">
                            HARI INI
                          </span>
                        )}
                      </td>
                      <td className="px-2.5 py-2 whitespace-nowrap text-slate-700 font-semibold">
                        {r.infaq.tanggalBayar ? (
                          <button
                            type="button"
                            onClick={() => openEditModal(r)}
                            className="text-[#0F5132] hover:underline font-bold"
                            title="Klik untuk ubah tanggal bayar"
                          >
                            {formatTanggalIndo(r.infaq.tanggalBayar, true)}
                          </button>
                        ) : r.infaq.isLegacyNoDate ? (
                          <button
                            type="button"
                            onClick={() => openEditModal(r, true)}
                            className="px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-[10px] font-extrabold hover:bg-amber-100"
                            title="Klik untuk melengkapi tanggal bayar"
                          >
                            📅 Isi Tgl
                          </button>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-2.5 py-2 whitespace-nowrap text-slate-600">{r.infaq.metode || "—"}</td>
                      <td className="px-3 py-2 text-right font-extrabold whitespace-nowrap">
                        {r.infaq.status === "LUNAS" ? (
                          <span className="text-[#0F5132]">{formatRupiah(r.infaq.nominal)}</span>
                        ) : (
                          <span className="text-slate-400 font-semibold">{formatRupiah(0)}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-2 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditModal(r)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-[#0F4C5C] font-bold text-[10px] transition"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))
                )}
                {filteredRows.length > 0 && (
                  <tr className="bg-emerald-50/75 font-extrabold text-[#0F5132] border-t-2 border-emerald-200">
                    <td colSpan={3} className="px-3 py-2.5">TOTAL (FILTER AKTIF: {filteredRows.length})</td>
                    <td className="px-2 py-2.5 text-center">{filteredRows.reduce((a, b) => a + b.cntM, 0)}</td>
                    <td className="px-2 py-2.5 text-center text-amber-800">{filteredRows.reduce((a, b) => a + b.cntI, 0)}</td>
                    <td className="px-2 py-2.5 text-center text-sky-800">{filteredRows.reduce((a, b) => a + b.cntS, 0)}</td>
                    <td className="px-2 py-2.5 text-center text-rose-800">{filteredRows.reduce((a, b) => a + b.cntA, 0)}</td>
                    <td className="px-2 py-2.5 text-center">
                      {(() => {
                        const m = filteredRows.reduce((a, b) => a + b.cntM, 0);
                        const tot = filteredRows.reduce((a, b) => a + b.totalHariTercatat, 0);
                        return tot > 0 ? `${Math.round((m / tot) * 100)}%` : "—";
                      })()}
                    </td>
                    <td className="px-3 py-2.5">{filteredRows.reduce((a, b) => a + b.tahsinCount, 0)}x setoran</td>
                    <td className="px-3 py-2.5">{filteredRows.reduce((a, b) => a + b.totalSuratTahfidz, 0)} surat</td>
                    <td className="px-2.5 py-2.5 text-center">
                      {filteredRows.filter((r) => r.infaq.status === "LUNAS").length}/{filteredRows.length} Lunas
                    </td>
                    <td colSpan={2} className="px-2.5 py-2.5 text-[10px]">
                      Hari ini: {filteredRows.filter((r) => r.isPaidToday).length} santri
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      {formatRupiah(filteredRows.filter((r) => r.infaq.status === "LUNAS").reduce((a, b) => a + b.infaq.nominal, 0))}
                    </td>
                    <td />
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== TABEL 2: MATRIKS PRESENSI 1–31 ==================== */}
      {subTab === "presensi" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <h4 className="font-extrabold text-[#0F4C5C]">
              Matriks Presensi {labelKelasJudul} — {formatBulanIndo(bulan)}
            </h4>
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">M = Masuk</span>
              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800">I = Izin</span>
              <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800">S = Sakit</span>
              <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800">A = Alpa</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] text-left border-collapse">
              <thead className="bg-emerald-50/70 text-[#0F5132] font-extrabold border-b border-slate-200">
                <tr>
                  <th className="sticky left-0 z-10 bg-emerald-50 px-2 py-2 text-center w-9 border-r border-slate-200">No</th>
                  <th className="sticky left-9 z-10 bg-emerald-50 px-3 py-2 min-w-[160px] border-r border-slate-200">Nama Santri</th>
                  {daysArray.map((d) => {
                    const iso = `${bulan}-${String(d).padStart(2, "0")}`;
                    const isToday = iso === todayWib;
                    const weekend = isWeekendDay(bulan, d);
                    return (
                      <th
                        key={d}
                        className={`px-1 py-2 text-center min-w-[26px] border-r border-slate-100 ${
                          isToday
                            ? "bg-[#D4AF37] text-slate-950"
                            : weekend
                            ? "bg-slate-100 text-slate-400"
                            : ""
                        }`}
                      >
                        {d}
                      </th>
                    );
                  })}
                  <th className="px-2 py-2 text-center bg-emerald-100/70">M</th>
                  <th className="px-2 py-2 text-center bg-amber-50">I</th>
                  <th className="px-2 py-2 text-center bg-sky-50">S</th>
                  <th className="px-2 py-2 text-center bg-rose-50">A</th>
                  <th className="px-2 py-2 text-center bg-slate-100">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={daysInMonth + 7} className="px-4 py-8 text-center text-slate-500">
                      Tidak ada santri pada filter ini.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((r, idx) => (
                    <tr key={r.santri.id} className="hover:bg-slate-50">
                      <td className="sticky left-0 z-10 bg-white px-2 py-1.5 text-center font-bold text-slate-500 border-r border-slate-100">{idx + 1}</td>
                      <td className="sticky left-9 z-10 bg-white px-3 py-1.5 font-bold text-slate-900 truncate max-w-[170px] border-r border-slate-100">
                        {r.santri.nama}
                        {activeKelas === "SEMUA" && <span className="ml-1 text-[9px] text-slate-400">({r.santri.kelas})</span>}
                      </td>
                      {daysArray.map((d) => {
                        const iso = `${bulan}-${String(d).padStart(2, "0")}`;
                        const isToday = iso === todayWib;
                        const weekend = isWeekendDay(bulan, d);
                        const st = r.dayMap[d];
                        const short = statusShort(st);
                        const badgeClass =
                          short === "M"
                            ? "bg-emerald-600 text-white"
                            : short === "I"
                            ? "bg-amber-500 text-white"
                            : short === "S"
                            ? "bg-sky-600 text-white"
                            : short === "A"
                            ? "bg-rose-600 text-white"
                            : "";
                        return (
                          <td
                            key={d}
                            className={`px-0.5 py-1.5 text-center border-r border-slate-100 ${
                              isToday ? "bg-amber-50/70" : weekend ? "bg-slate-50/80" : ""
                            }`}
                          >
                            {short ? (
                              <span
                                title={`${r.santri.nama} • Tgl ${d}: ${st}`}
                                className={`inline-flex items-center justify-center w-5 h-5 rounded-md text-[9px] font-extrabold ${badgeClass}`}
                              >
                                {short}
                              </span>
                            ) : (
                              <span className="text-slate-300">·</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="px-2 py-1.5 text-center font-extrabold text-emerald-700 bg-emerald-50/40">{r.cntM}</td>
                      <td className="px-2 py-1.5 text-center font-extrabold text-amber-700 bg-amber-50/40">{r.cntI}</td>
                      <td className="px-2 py-1.5 text-center font-extrabold text-sky-700 bg-sky-50/40">{r.cntS}</td>
                      <td className="px-2 py-1.5 text-center font-extrabold text-rose-700 bg-rose-50/40">{r.cntA}</td>
                      <td className="px-2 py-1.5 text-center font-extrabold text-[#0F4C5C] bg-slate-50">
                        {r.totalHariTercatat > 0 ? `${r.persenHadir}%` : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== TABEL 3: TAHSIN & TAHFIDZ SEBULAN ==================== */}
      {subTab === "capaian" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCapaianMode("santri")}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition ${
                  capaianMode === "santri"
                    ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                    : "bg-white text-slate-600 border-slate-200"
                }`}
              >
                Rekap per Santri
              </button>
              <button
                type="button"
                onClick={() => setCapaianMode("log")}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition ${
                  capaianMode === "log"
                    ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                    : "bg-white text-slate-600 border-slate-200"
                }`}
              >
                Log Setoran Harian ({logSetoranBulan.length})
              </button>
            </div>
            {capaianMode === "log" && (
              <RoundedSelect
                size="sm"
                className="w-44"
                value={capaianJenisFilter}
                onChange={setCapaianJenisFilter}
                options={[
                  { value: "SEMUA", label: "Semua Materi" },
                  { value: "TAHSIN", label: "Tahsin (Iqra)" },
                  { value: "TAHFIDZ", label: "Tahfidz (Al-Qur'an)" },
                  { value: "DOA", label: "Doa & Adab" },
                ]}
                searchable={false}
                ariaLabel="Filter jenis capaian"
              />
            )}
          </div>

          {capaianMode === "santri" ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse min-w-[880px]">
                <thead className="bg-emerald-50/70 text-[#0F5132] font-extrabold border-b border-slate-200">
                  <tr>
                    <th className="sticky left-0 z-10 bg-emerald-50 px-2.5 py-2.5 text-center w-10 border-r border-slate-200">No</th>
                    <th className="sticky left-10 z-10 bg-emerald-50 px-3 py-2.5 min-w-[165px] border-r border-slate-200">Nama Santri</th>
                    <th className="px-2 py-2.5 text-center">Kls</th>
                    <th className="px-2 py-2.5 text-center">Jml Tahsin</th>
                    <th className="px-3 py-2.5 min-w-[180px]">Progres Tahsin (Iqra) Terakhir</th>
                    <th className="px-2.5 py-2.5 text-center">Nilai Tahsin</th>
                    <th className="px-2 py-2.5 text-center">Jml Tahfidz</th>
                    <th className="px-3 py-2.5 min-w-[210px]">Progres Tahfidz (Al-Qur&apos;an) Terakhir</th>
                    <th className="px-2.5 py-2.5 text-center">Rata² Tahfidz</th>
                    <th className="px-3 py-2.5 min-w-[140px]">Doa / Adab Terakhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="px-4 py-8 text-center text-slate-500">
                        Tidak ada santri pada filter ini.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((r, idx) => (
                      <tr key={r.santri.id} className="hover:bg-slate-50">
                        <td className="sticky left-0 z-10 bg-white px-2.5 py-2 text-center font-bold text-slate-500 border-r border-slate-100">{idx + 1}</td>
                        <td className="sticky left-10 z-10 bg-white px-3 py-2 font-extrabold text-slate-900 border-r border-slate-100 truncate max-w-[175px]">
                          {r.santri.nama}
                        </td>
                        <td className="px-2 py-2 text-center font-bold text-[#0F4C5C]">{r.santri.kelas}</td>
                        <td className="px-2 py-2 text-center font-bold">{r.tahsinCount > 0 ? `${r.tahsinCount}x` : "—"}</td>
                        <td className="px-3 py-2">
                          {r.tahsinTerakhirText ? (
                            <div>
                              <p className="font-bold text-slate-800">{r.tahsinTerakhirText}</p>
                              <p className="text-[10px] text-slate-400">{formatTanggalIndo(r.tahsinTerakhirTgl, true)}</p>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-2.5 py-2 text-center">
                          {r.tahsinAvgNilai || r.tahsinTerakhirNilai ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-[#D4AF37]/60 text-[#0F5132] font-bold text-[10px] whitespace-nowrap">
                              {r.tahsinAvgNilai || r.tahsinTerakhirNilai}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-2 py-2 text-center font-bold whitespace-nowrap">
                          {r.tahfidzCount > 0 ? `${r.tahfidzCount}x (${r.totalSuratTahfidz} srt)` : "—"}
                        </td>
                        <td className="px-3 py-2">
                          {r.tahfidzTerakhirText ? (
                            <div>
                              <p className="font-bold text-slate-800">{r.tahfidzTerakhirText}</p>
                              <p className="text-[10px] text-slate-400">{formatTanggalIndo(r.tahfidzTerakhirTgl, true)}</p>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-2.5 py-2 text-center">
                          {r.tahfidzAvgNilai || r.tahfidzTerakhirNilai ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#0F5132] font-bold text-[10px] whitespace-nowrap">
                              {r.tahfidzAvgNilai || r.tahfidzTerakhirNilai}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          {r.doaTerakhirText ? (
                            <span className="truncate block max-w-[170px]" title={r.doaTerakhirText}>
                              {r.doaTerakhirText}{r.doaTerakhirNilai ? ` (${r.doaTerakhirNilai})` : ""}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse min-w-[720px]">
                <thead className="bg-emerald-50/70 text-[#0F5132] font-extrabold border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2.5 whitespace-nowrap">Tanggal</th>
                    <th className="px-3 py-2.5">Nama Santri</th>
                    <th className="px-2 py-2.5 text-center">Kls</th>
                    <th className="px-3 py-2.5 whitespace-nowrap">Kategori</th>
                    <th className="px-3 py-2.5 min-w-[240px]">Rincian Setoran</th>
                    <th className="px-3 py-2.5 text-center">Nilai</th>
                    <th className="px-3 py-2.5">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logSetoranBulan.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                        Belum ada log setoran Tahsin / Tahfidz pada bulan {formatBulanIndo(bulan)}.
                      </td>
                    </tr>
                  ) : (
                    logSetoranBulan.map((l) => (
                      <tr key={l.id} className={`hover:bg-slate-50 ${l.tanggal === todayWib ? "bg-emerald-50/35" : ""}`}>
                        <td className="px-3 py-2 whitespace-nowrap font-bold text-slate-700">
                          {formatTanggalIndo(l.tanggal, true)}
                          {l.tanggal === todayWib && (
                            <span className="ml-1 px-1.5 py-0.5 rounded-full text-[9px] bg-[#0F4C5C] text-[#E6C768] font-extrabold">
                              HARI INI
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 font-extrabold text-slate-900">{l.nama}</td>
                        <td className="px-2 py-2 text-center font-bold text-[#0F4C5C]">{l.kelas}</td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              l.kategori.startsWith("Tahfidz")
                                ? "bg-emerald-100 text-emerald-800"
                                : l.kategori.startsWith("Tahsin")
                                ? "bg-sky-100 text-sky-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {l.kategori}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-semibold text-slate-800">{l.detail}</td>
                        <td className="px-3 py-2 text-center whitespace-nowrap">
                          {l.nilai ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-[#D4AF37]/60 text-[#0F5132] font-bold text-[10px]">
                              {l.nilai}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-slate-600 italic">{l.catatan || "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== TABEL 4: INFAQ SEBULAN, BULAN SEBELUMNYA & BAYAR HARI INI ==================== */}
      {subTab === "infaq" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border-2 border-[#0F5132]/30 shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-gradient-to-r from-[#0F5132] to-[#0F4C5C] text-white flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#E6C768]">
                  Rekap Harian • {formatTanggalIndo(todayWib)}
                </p>
                <h4 className="text-sm font-extrabold">
                  Sudah Bayar / Selesai Diupdate Hari Ini ({paidTodayAllMonths.length} pembayaran)
                </h4>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#D4AF37] text-slate-950 text-xs font-extrabold">
                Total Hari Ini: {formatRupiah(paidTodayAllMonths.reduce((s, x) => s + x.nominal, 0))}
              </span>
            </div>

            {paidTodayAllMonths.length === 0 ? (
              <p className="px-4 py-5 text-xs text-slate-500 text-center">
                Belum ada pembayaran infaq yang tercatat pada tanggal <b>{formatTanggalIndo(todayWib)}</b>. Saat Anda menekan <b>✓ Lunas</b>, melunasi <b>Bulan Sebelumnya</b>, atau <b>Detail</b> hari ini, tanggal <b>{formatTanggalIndo(todayWib, true)}</b> dan namanya langsung muncul di sini.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse min-w-[660px]">
                  <thead className="bg-slate-50 text-slate-600 font-extrabold border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2 text-center w-10">No</th>
                      <th className="px-3 py-2">Nama Santri</th>
                      <th className="px-2 py-2 text-center">Kls</th>
                      <th className="px-3 py-2">Untuk Bulan</th>
                      <th className="px-3 py-2">Tgl Bayar</th>
                      <th className="px-3 py-2">Metode</th>
                      <th className="px-3 py-2 text-right">Nominal (Rp)</th>
                      <th className="px-3 py-2">Diupdate Oleh</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paidTodayAllMonths.map((item, i) => (
                      <tr key={item.key} className="hover:bg-emerald-50/30">
                        <td className="px-3 py-2 text-center font-bold text-slate-500">{i + 1}</td>
                        <td className="px-3 py-2 font-extrabold text-slate-900">{item.santri.nama}</td>
                        <td className="px-2 py-2 text-center font-bold text-[#0F4C5C]">{item.santri.kelas}</td>
                        <td className="px-3 py-2">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            item.bulan < currentMonthWib
                              ? "bg-amber-100 text-amber-900 border border-amber-300"
                              : "bg-emerald-50 text-[#0F5132] border border-emerald-200"
                          }`}>
                            {formatBulanIndo(item.bulan)}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-bold text-[#0F5132] whitespace-nowrap">
                          {formatTanggalIndo(item.tanggalBayar, true)}
                        </td>
                        <td className="px-3 py-2">
                          <span className="px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[#0F4C5C] font-bold text-[10px]">
                            {item.metode || "Tunai"}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-extrabold text-[#0F5132]">
                          {formatRupiah(item.nominal)}
                        </td>
                        <td className="px-3 py-2 text-slate-600">{item.updatedBy || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {legacyNoDateRows.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-2.5 text-xs text-amber-950">
              <span>
                Terdapat <b>{legacyNoDateRows.length} santri</b> berstatus <b>LUNAS</b> dari data lama yang belum memiliki tanggal bayar. Klik <b>📅 Isi Tgl</b> pada tiap baris atau lengkapi sekaligus dengan tanggal hari ini ({formatTanggalIndo(todayWib, true)}).
              </span>
              <button
                type="button"
                disabled={syncingLegacy}
                onClick={handleSyncLegacyDates}
                className="px-3.5 py-2 rounded-xl bg-[#0F5132] text-white font-bold text-xs shadow-sm hover:bg-[#0c4228] disabled:opacity-60 shrink-0"
              >
                {syncingLegacy ? "Menyimpan..." : `📅 Catat Tgl Hari Ini (${legacyNoDateRows.length} Santri)`}
              </button>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs sm:text-sm font-extrabold text-[#0F4C5C]">
                  Tabel Rekap Infaq {labelKelasJudul} — {formatBulanIndo(bulan)}
                </h4>
                <p className="text-[11px] text-slate-500">
                  Klik chip bulan sebelumnya yang berwarna oranye untuk langsung melunasi tunggakan bulan tersebut.
                </p>
              </div>
              <span className="text-[11px] font-bold text-[#0F5132]">
                Target: {formatRupiah(kpi.rpTarget)} • Masuk: {formatRupiah(kpi.rpBulanIni)} • Sisa: {formatRupiah(kpi.rpBelum)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-emerald-50/70 text-[#0F5132] font-extrabold border-b border-slate-200">
                  <tr>
                    <th className="sticky left-0 z-10 bg-emerald-50 px-2 py-2.5 text-center w-9 border-r border-slate-200">No</th>
                    <th className="sticky left-9 z-10 bg-emerald-50 px-2.5 py-2.5 min-w-[145px] border-r border-slate-200">Nama Santri</th>
                    <th className="px-2 py-2.5 text-center">Kls</th>
                    <th className="px-2.5 py-2.5 text-center">Status</th>
                    <th className="px-2.5 py-2.5 whitespace-nowrap">Tgl Bayar</th>
                    <th className="px-2.5 py-2.5 whitespace-nowrap">Bulan Sebelumnya</th>
                    <th className="px-2 py-2.5">Metode</th>
                    <th className="px-2.5 py-2.5 text-right whitespace-nowrap">Nominal</th>
                    <th className="px-2.5 py-2.5 whitespace-nowrap">Diupdate Oleh</th>
                    <th className="px-2.5 py-2.5">Catatan</th>
                    <th className="sticky right-0 z-10 bg-emerald-50 px-2.5 py-2.5 text-center border-l border-slate-200">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="px-4 py-8 text-center text-slate-500">
                        Tidak ada santri pada filter ini.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((r, idx) => (
                      <tr key={r.santri.id} className={`hover:bg-slate-50 ${r.isPaidToday ? "bg-emerald-50/35" : ""}`}>
                        <td className="sticky left-0 z-10 bg-white px-2 py-2 text-center font-bold text-slate-500 border-r border-slate-100">{idx + 1}</td>
                        <td className="sticky left-9 z-10 bg-white px-2.5 py-2 border-r border-slate-100 max-w-[170px]">
                          <p className="font-extrabold text-slate-900 truncate">{r.santri.nama}</p>
                          <p className="text-[10px] text-slate-500 truncate">{r.santri.namaOrtu || "—"}</p>
                        </td>
                        <td className="px-2 py-2 text-center font-bold text-[#0F4C5C]">{r.santri.kelas}</td>
                        <td className="px-2.5 py-2 text-center whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${r.infaq.status === "LUNAS" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                            {r.infaq.status === "LUNAS" ? "LUNAS" : "BELUM"}
                          </span>
                          {r.isPaidToday && (
                            <span className="ml-1 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-[#0F4C5C] text-[#E6C768]">
                              HARI INI
                            </span>
                          )}
                        </td>
                        <td className="px-2.5 py-2 whitespace-nowrap font-semibold text-slate-700">
                          {r.infaq.tanggalBayar ? (
                            <button
                              type="button"
                              onClick={() => openEditModal(r)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[#0F5132] font-bold text-[11px] hover:bg-emerald-100"
                              title="Klik untuk ubah tanggal bayar"
                            >
                              📅 {formatTanggalIndo(r.infaq.tanggalBayar, true)}
                            </button>
                          ) : r.infaq.isLegacyNoDate ? (
                            <button
                              type="button"
                              onClick={() => openEditModal(r, true)}
                              className="px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 font-extrabold text-[10px] hover:bg-amber-100"
                              title="Data lama belum ada tanggal bayar — klik untuk isi tanggal"
                            >
                              📅 Isi Tgl
                            </button>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-2.5 py-2 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {prevMonths.map((pm) => {
                              const pRec = resolveInfaqRecordForMonth(r.santri, infaqLogAll, pm, r.defNom);
                              const pLunas = pRec.status === "LUNAS";
                              return (
                                <button
                                  key={pm}
                                  type="button"
                                  onClick={() => openEditModalForMonth(r.santri, pm, r.defNom)}
                                  title={
                                    pLunas
                                      ? `${formatBulanIndo(pm)}: LUNAS${pRec.tanggalBayar ? ` (${formatTanggalIndo(pRec.tanggalBayar, true)})` : ""} — klik untuk edit`
                                      : `${formatBulanIndo(pm)}: BELUM LUNAS — klik untuk lunasi sekarang`
                                  }
                                  className={`px-1.5 py-0.5 rounded-lg text-[10px] font-extrabold border transition ${
                                    pLunas
                                      ? "bg-emerald-50 text-[#0F5132] border-emerald-200 hover:bg-emerald-100"
                                      : "bg-amber-50 text-amber-900 border-amber-300 hover:bg-[#0F5132] hover:text-white hover:border-[#0F5132]"
                                  }`}
                                >
                                  {pLunas ? `✓ ${formatBulanSingkat(pm)}` : formatBulanSingkat(pm)}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="px-2 py-2 text-slate-600 whitespace-nowrap">{r.infaq.metode || "—"}</td>
                        <td className="px-2.5 py-2 text-right font-extrabold whitespace-nowrap">
                          {r.infaq.status === "LUNAS" ? (
                            <span className="text-[#0F5132]">{formatRupiah(r.infaq.nominal)}</span>
                          ) : (
                            <span className="text-amber-700 font-semibold">-{formatRupiah(r.defNom)}</span>
                          )}
                        </td>
                        <td className="px-2.5 py-2 text-slate-600 whitespace-nowrap max-w-[115px] truncate">{r.infaq.updatedBy || "—"}</td>
                        <td className="px-2.5 py-2 text-slate-600 italic truncate max-w-[115px]">{r.infaq.catatan || "—"}</td>
                        <td className="sticky right-0 z-10 bg-white px-2.5 py-2 text-center whitespace-nowrap border-l border-slate-100">
                          <div className="inline-flex items-center gap-1">
                            {r.infaq.status !== "LUNAS" && (
                              <button
                                type="button"
                                onClick={() => handleQuickMarkLunas(r)}
                                className="px-2 py-1 rounded-lg bg-[#0F5132] text-white font-bold text-[10px] hover:bg-[#0c4228]"
                                title={`Tandai LUNAS hari ini (${formatTanggalIndo(todayWib, true)})`}
                              >
                                ✓ Lunas
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditModal(r)}
                              className="px-2 py-1 rounded-lg bg-slate-100 text-[#0F4C5C] font-bold text-[10px] hover:bg-slate-200"
                            >
                              Detail
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                  <tr className="bg-emerald-50/75 font-extrabold text-[#0F5132] border-t-2 border-emerald-200">
                    <td colSpan={3} className="px-3 py-2.5">TOTAL {formatBulanIndo(bulan).toUpperCase()}</td>
                    <td className="px-2.5 py-2.5 text-center whitespace-nowrap">{kpi.lunasCount}/{kpi.totalSantri} Lunas</td>
                    <td colSpan={3} className="px-2.5 py-2.5 text-[11px] whitespace-nowrap">
                      Hari ini: {paidTodayAllMonths.length} ({formatRupiah(paidTodayAllMonths.reduce((s, x) => s + x.nominal, 0))})
                    </td>
                    <td className="px-2.5 py-2.5 text-right whitespace-nowrap">{formatRupiah(kpi.rpBulanIni)}</td>
                    <td colSpan={3} className="px-2.5 py-2.5 text-[11px] text-amber-900 whitespace-nowrap">
                      Sisa Belum: {formatRupiah(kpi.rpBelum)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Detail Pembayaran Infaq */}
      {editTarget && (
        <InfaqDetailModal
          target={editTarget}
          updatedBy={staffUser?.nama || getWali(editTarget.santri.kelas)?.nama || `Wali Kelas ${editTarget.santri.kelas}`}
          onClose={() => setEditTarget(null)}
          onSaved={onRefresh}
        />
      )}

      {/* Modal Print Preview A4 Landscape (Siap Cetak / PDF Laporan ke Bendahara) */}
      {mounted &&
        showPrintModal &&
        createPortal(
          <div className="print-rekap-root fixed inset-0 z-[130] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-soft-fade">
            <div className="print-rekap-shell bg-white w-full max-w-6xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
              {/* Action bar (hidden when printing) */}
              <div className="no-print flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-slate-50 border-b border-slate-200 shrink-0">
                <div>
                  <p className="text-sm font-extrabold text-[#0F4C5C]">
                    Pratinjau Cetak Laporan Bulanan (A4 Landscape)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {labelKelasJudul} • {formatBulanIndo(bulan)} — siap diserahkan ke Bendahara BKM
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2 rounded-xl bg-[#0F5132] text-white text-xs font-bold shadow hover:bg-[#0c4228]"
                  >
                    🖨 Cetak / Simpan PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPrintModal(false)}
                    className="px-3.5 py-2 rounded-xl bg-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-300"
                  >
                    Tutup
                  </button>
                </div>
              </div>

              {/* Area Cetak Resmi A4 Landscape */}
              <div id="print-rekap-area" className="p-5 sm:p-7 text-slate-900 overflow-y-auto space-y-4">
                {/* Kop Surat */}
                <div className="flex items-center gap-3 pb-3 border-b-2 border-slate-900">
                  <LogoMadrasah logoUrl={sim?.logoUrl} size={56} />
                  <div className="flex-1 text-center pr-0 sm:pr-12">
                    <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#0F4C5C]">
                      {sim?.subJudul || "Yayasan Pendidikan & Sosial Asmaul Husna"}
                    </p>
                    <h2 className="text-lg font-extrabold text-[#0F5132] tracking-wide">
                      {(sim?.namaMadrasah || "MADRASAH ASMAUL HUSNA").toUpperCase()}
                    </h2>
                    <p className="text-[10px] text-slate-600">
                      LAPORAN REKAP BULANAN PRESENSI, CAPAIAN TAHSIN/TAHFIDZ &amp; INFAQ — {labelKelasJudul.toUpperCase()} — {formatBulanIndo(bulan).toUpperCase()}
                    </p>
                  </div>
                </div>

                {/* Ringkasan Singkat */}
                <div className="grid grid-cols-4 gap-2 text-[10px]">
                  <div className="border border-slate-300 rounded-lg p-2">
                    <p className="text-slate-500 font-semibold">Bayar / Update Hari Ini ({formatTanggalIndo(todayWib, true)})</p>
                    <p className="font-extrabold text-[#0F5132] text-xs">{kpi.paidTodayRows.length} santri • {formatRupiah(kpi.rpHariIni)}</p>
                  </div>
                  <div className="border border-slate-300 rounded-lg p-2">
                    <p className="text-slate-500 font-semibold">Infaq Lunas Bulan Ini</p>
                    <p className="font-extrabold text-[#0F5132] text-xs">{kpi.lunasCount}/{kpi.totalSantri} • {formatRupiah(kpi.rpBulanIni)}</p>
                  </div>
                  <div className="border border-slate-300 rounded-lg p-2">
                    <p className="text-slate-500 font-semibold">Belum Lunas Bulan Ini</p>
                    <p className="font-extrabold text-amber-800 text-xs">{kpi.belumCount} santri • {formatRupiah(kpi.rpBelum)}</p>
                  </div>
                  <div className="border border-slate-300 rounded-lg p-2">
                    <p className="text-slate-500 font-semibold">Presensi &amp; Setoran</p>
                    <p className="font-extrabold text-[#0F4C5C] text-xs">{kpi.avgHadir}% • Tahsin {kpi.totalSetoranTahsin}x • Tahfidz {kpi.totalSuratTahfidz} srt</p>
                  </div>
                </div>

                {/* Tabel Lengkap Cetak */}
                <table className="w-full text-[9.5px] text-left border-collapse border border-slate-400">
                  <thead className="bg-slate-100 text-slate-900 font-extrabold">
                    <tr>
                      <th className="border border-slate-400 px-1.5 py-1.5 text-center">No</th>
                      <th className="border border-slate-400 px-2 py-1.5">Nama Santri</th>
                      <th className="border border-slate-400 px-1 py-1.5 text-center">Kls</th>
                      <th className="border border-slate-400 px-1 py-1.5 text-center">M</th>
                      <th className="border border-slate-400 px-1 py-1.5 text-center">I</th>
                      <th className="border border-slate-400 px-1 py-1.5 text-center">S</th>
                      <th className="border border-slate-400 px-1 py-1.5 text-center">A</th>
                      <th className="border border-slate-400 px-1 py-1.5 text-center">%</th>
                      <th className="border border-slate-400 px-2 py-1.5">Tahsin (Iqra)</th>
                      <th className="border border-slate-400 px-2 py-1.5">Tahfidz (Al-Qur&apos;an)</th>
                      <th className="border border-slate-400 px-1.5 py-1.5 text-center">Infaq</th>
                      <th className="border border-slate-400 px-1.5 py-1.5">Tgl Bayar</th>
                      <th className="border border-slate-400 px-1.5 py-1.5">Metode</th>
                      <th className="border border-slate-400 px-2 py-1.5 text-right">Nominal (Rp)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rowsAll.map((r, i) => (
                      <tr key={r.santri.id}>
                        <td className="border border-slate-300 px-1.5 py-1 text-center">{i + 1}</td>
                        <td className="border border-slate-300 px-2 py-1 font-bold">{r.santri.nama}</td>
                        <td className="border border-slate-300 px-1 py-1 text-center">{r.santri.kelas}</td>
                        <td className="border border-slate-300 px-1 py-1 text-center">{r.cntM}</td>
                        <td className="border border-slate-300 px-1 py-1 text-center">{r.cntI}</td>
                        <td className="border border-slate-300 px-1 py-1 text-center">{r.cntS}</td>
                        <td className="border border-slate-300 px-1 py-1 text-center">{r.cntA}</td>
                        <td className="border border-slate-300 px-1 py-1 text-center">{r.totalHariTercatat > 0 ? `${r.persenHadir}%` : "-"}</td>
                        <td className="border border-slate-300 px-2 py-1">
                          {r.tahsinTerakhirText ? `${r.tahsinTerakhirText}${r.tahsinAvgNilai ? ` [${r.tahsinAvgNilai}]` : ""} (${r.tahsinCount}x)` : "-"}
                        </td>
                        <td className="border border-slate-300 px-2 py-1">
                          {r.tahfidzTerakhirText ? `${r.tahfidzTerakhirText}${r.tahfidzAvgNilai ? ` [${r.tahfidzAvgNilai}]` : ""} (${r.totalSuratTahfidz} srt)` : "-"}
                        </td>
                        <td className="border border-slate-300 px-1.5 py-1 text-center font-bold">
                          {r.infaq.status}{r.isPaidToday ? " *" : ""}
                        </td>
                        <td className="border border-slate-300 px-1.5 py-1 whitespace-nowrap">
                          {r.infaq.tanggalBayar ? formatTanggalIndo(r.infaq.tanggalBayar, true) : r.infaq.isLegacyNoDate ? "Tercatat" : "-"}
                        </td>
                        <td className="border border-slate-300 px-1.5 py-1">{r.infaq.metode || "-"}</td>
                        <td className="border border-slate-300 px-2 py-1 text-right font-bold">
                          {r.infaq.status === "LUNAS" ? formatRupiah(r.infaq.nominal) : "-"}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-100 font-extrabold">
                      <td colSpan={3} className="border border-slate-400 px-2 py-1.5">TOTAL</td>
                      <td className="border border-slate-400 px-1 py-1.5 text-center">{rowsAll.reduce((a, b) => a + b.cntM, 0)}</td>
                      <td className="border border-slate-400 px-1 py-1.5 text-center">{rowsAll.reduce((a, b) => a + b.cntI, 0)}</td>
                      <td className="border border-slate-400 px-1 py-1.5 text-center">{rowsAll.reduce((a, b) => a + b.cntS, 0)}</td>
                      <td className="border border-slate-400 px-1 py-1.5 text-center">{rowsAll.reduce((a, b) => a + b.cntA, 0)}</td>
                      <td className="border border-slate-400 px-1 py-1.5 text-center">{kpi.avgHadir}%</td>
                      <td className="border border-slate-400 px-2 py-1.5">{kpi.totalSetoranTahsin}x setoran</td>
                      <td className="border border-slate-400 px-2 py-1.5">{kpi.totalSuratTahfidz} surat</td>
                      <td className="border border-slate-400 px-1.5 py-1.5 text-center">{kpi.lunasCount}/{kpi.totalSantri}</td>
                      <td colSpan={2} className="border border-slate-400 px-1.5 py-1.5">Hari ini: {formatRupiah(kpi.rpHariIni)}</td>
                      <td className="border border-slate-400 px-2 py-1.5 text-right">{formatRupiah(kpi.rpBulanIni)}</td>
                    </tr>
                  </tbody>
                </table>

                <p className="text-[9px] text-slate-500">
                  * Tanda bintang menunjukkan pembayaran/update infaq selesai dicatat pada tanggal {formatTanggalIndo(todayWib)}. Sisa belum lunas: {formatRupiah(kpi.rpBelum)}.
                </p>

                {/* Tanda Tangan */}
                <div className="grid grid-cols-2 gap-8 pt-3 text-[10px] text-center">
                  <div>
                    <p className="text-slate-600">Mengetahui,</p>
                    <p className="font-bold">Bendahara BKM / Yayasan Asmaul Husna</p>
                    <div className="h-14" />
                    <p className="font-bold underline underline-offset-4">
                      {staffAll.find((st) => String(st.idTugas || "").toLowerCase().includes("bendahara") || String(st.nama || "").toLowerCase().includes("kiki"))?.nama || "Bendahara BKM"}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-600">Tanggal cetak: {formatTanggalIndo(todayWib)}</p>
                    <p className="font-bold">
                      {activeKelas === "SEMUA" ? "Koordinator / Pengurus" : `Wali Kelas ${activeKelas}`}
                    </p>
                    <div className="h-14" />
                    <p className="font-bold underline underline-offset-4">
                      {activeKelas === "SEMUA"
                        ? staffUser?.nama || "Pengurus Madrasah"
                        : getWali(activeKelas)?.nama || `Wali Kelas ${activeKelas}`}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
