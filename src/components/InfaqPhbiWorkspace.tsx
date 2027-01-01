"use client";
import React, { useEffect, useRef, useState } from "react";
import {
  BANNER_STANDARD_HEIGHT,
  BANNER_STANDARD_RATIO,
  BANNER_STANDARD_WIDTH,
  KATEGORI_PHBI_IKLAN,
  POSTER_PHBI_PRESET,
  formatRupiah,
} from "@/lib/constants";
import { normalizeDriveImageUrl } from "@/lib/drive";
import { useToast } from "@/components/ToastSystem";
import RoundedSelect from "@/components/RoundedSelect";
import RekapBulananView from "@/components/RekapBulananView";
import InfaqDetailModal, { InfaqEditTarget } from "@/components/InfaqDetailModal";
import { formatBulanIndo, formatBulanSingkat, formatTanggalIndo, getCurrentMonthWib, getPreviousMonths, getTodayWib, resolveInfaqRecordForMonth, shiftMonth } from "@/lib/constants";

type FitMode = "cover" | "contain";
type CropPos = "top" | "center" | "bottom";

function renderStandardBanner(
  file: File,
  mode: FitMode,
  cropPos: CropPos
): Promise<{ dataUrl: string; origW: number; origH: number; kb: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("File bukan gambar yang valid."));
      img.onload = () => {
        const W = BANNER_STANDARD_WIDTH;
        const H = BANNER_STANDARD_HEIGHT;
        const canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas tidak didukung browser."));

        const origW = img.naturalWidth || img.width;
        const origH = img.naturalHeight || img.height;
        const imgRatio = origW / origH;
        const targetRatio = W / H;

        // Latar elegan hijau tua untuk mode "contain"
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, "#083324");
        grad.addColorStop(0.55, "#0F5132");
        grad.addColorStop(1, "#0F4C5C");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        if (mode === "cover") {
          let sx = 0, sy = 0, sw = origW, sh = origH;
          if (imgRatio > targetRatio) {
            sw = origH * targetRatio;
            sx = (origW - sw) / 2;
          } else {
            sh = origW / targetRatio;
            if (cropPos === "top") sy = 0;
            else if (cropPos === "bottom") sy = origH - sh;
            else sy = (origH - sh) / 2;
          }
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
        } else {
          // Latar lembut blur + gambar utuh tidak terpotong di tengah
          ctx.save();
          try {
            ctx.filter = "blur(18px) brightness(0.55)";
          } catch {}
          let bx = 0, by = 0, bw = origW, bh = origH;
          if (imgRatio > targetRatio) {
            bw = origH * targetRatio;
            bx = (origW - bw) / 2;
          } else {
            bh = origW / targetRatio;
            by = (origH - bh) / 2;
          }
          ctx.drawImage(img, bx, by, bw, bh, -24, -24, W + 48, H + 48);
          ctx.restore();

          const pad = 18;
          const availW = W - pad * 2;
          const availH = H - pad * 2;
          let dw = availW;
          let dh = dw / imgRatio;
          if (dh > availH) {
            dh = availH;
            dw = dh * imgRatio;
          }
          const dx = (W - dw) / 2;
          const dy = (H - dh) / 2;
          ctx.save();
          ctx.shadowColor = "rgba(0,0,0,0.28)";
          ctx.shadowBlur = 18;
          ctx.drawImage(img, dx, dy, dw, dh);
          ctx.restore();
        }

        const dataUrl = canvas.toDataURL("image/jpeg", 0.84);
        const approxBytes = Math.round(((dataUrl.length - 23) * 3) / 4);
        resolve({ dataUrl, origW, origH, kb: Math.max(1, Math.round(approxBytes / 1024)) });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function InfaqPhbiWorkspace({
  data,
  staffUser,
  onRefresh,
}: {
  data: any;
  staffUser: any;
  onRefresh: () => void;
}) {
  const { notify, askConfirm } = useToast();
  const radius = data?.sim?.borderRadius || "rounded-2xl";
  const [tab, setTab] = useState<"kelas" | "masjid" | "phbi" | "santri" | "rekap">("kelas");

  const isMaster = staffUser?.role === "ADMIN" || staffUser?.role === "DEVELOPER" || staffUser?.role === "PENGURUS";

  // Form rekening personal wali kelas
  const freshStaff = (data?.staff || []).find((s: any) => s.id === staffUser?.id) || staffUser;
  const [personal, setPersonal] = useState({
    staffId: freshStaff?.id || 0,
    namaBank: freshStaff?.namaBank || "",
    noRekening: freshStaff?.noRekening || "",
    atasNama: freshStaff?.atasNama || "",
    nominalInfaq: freshStaff?.nominalInfaq || 50000,
    qrisUrl: freshStaff?.qrisUrl || "",
  });

  useEffect(() => {
    const f = (data?.staff || []).find((s: any) => s.id === staffUser?.id) || staffUser;
    if (f) {
      setPersonal({
        staffId: f.id || 0,
        namaBank: f.namaBank || "",
        noRekening: f.noRekening || "",
        atasNama: f.atasNama || "",
        nominalInfaq: f.nominalInfaq || 50000,
        qrisUrl: f.qrisUrl || "",
      });
    }
  }, [data?.staff, staffUser]);

  // Form QRIS Masjid Asmaul Husna
  const sim = data?.sim || {};
  const [masjid, setMasjid] = useState({
    namaMasjid: sim.namaMasjid || "Masjid Asmaul Husna",
    bankMasjid: sim.bankMasjid || "",
    noRekMasjid: sim.noRekMasjid || "",
    atasNamaMasjid: sim.atasNamaMasjid || "DKM Masjid Asmaul Husna",
    qrisMasjidUrl: sim.qrisMasjidUrl || "",
  });

  useEffect(() => {
    if (data?.sim) {
      setMasjid({
        namaMasjid: data.sim.namaMasjid || "Masjid Asmaul Husna",
        bankMasjid: data.sim.bankMasjid || "",
        noRekMasjid: data.sim.noRekMasjid || "",
        atasNamaMasjid: data.sim.atasNamaMasjid || "DKM Masjid Asmaul Husna",
        qrisMasjidUrl: data.sim.qrisMasjidUrl || "",
      });
    }
  }, [data?.sim]);

  // Form PHBI & Iklan Banner
  const emptyPhbi = {
    id: null as number | null,
    judul: "",
    kategori: "PHBI",
    tanggal: "",
    deskripsi: "",
    nominalSaran: 25000,
    namaBank: "",
    noRekening: "",
    atasNama: "Panitia PHBI Masjid Asmaul Husna",
    qrisUrl: "",
    posterUrl: "/posters/phbi-maulid-nabi.png",
    linkTujuan: "",
    urutanBanner: ((data?.phbi || []).length || 0) + 1,
    modeTampil: "cover" as FitMode,
    statusAktif: "AKTIF",
    tampilDiBanner: true,
  };
  const [phbiForm, setPhbiForm] = useState(emptyPhbi);
  const [showPhbiForm, setShowPhbiForm] = useState(false);
  const [filterPhbi, setFilterPhbi] = useState<"SEMUA" | "PHBI" | "IKLAN">("SEMUA");
  const [showInfaqOpsional, setShowInfaqOpsional] = useState(false);
  const [cropPos, setCropPos] = useState<CropPos>("center");
  const [rawUploadFile, setRawUploadFile] = useState<File | null>(null);
  const [resizeInfo, setResizeInfo] = useState<string>("");
  const [processingImg, setProcessingImg] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);

  // Filter status infaq santri & Alert WA
  const [filterKelas, setFilterKelas] = useState<string>(staffUser?.waliKelas || "SEMUA");
  const [filterStatus, setFilterStatus] = useState<string>("SEMUA");
  const [infaqBulan, setInfaqBulan] = useState<string>(getCurrentMonthWib());
  const [sendingAlert, setSendingAlert] = useState(false);
  const [waLinksModal, setWaLinksModal] = useState<{ nama: string; noWa: string; url: string }[] | null>(null);
  const [infaqEditTarget, setInfaqEditTarget] = useState<InfaqEditTarget | null>(null);

  const getClassNominalEarly = (kls: string) => {
    const wali = (data?.staff || []).find((st: any) => st.waliKelas === kls);
    return Number(wali?.nominalInfaq || 50000);
  };
  const filteredSantri = (data?.santri || []).filter((s: any) => {
    if (filterKelas !== "SEMUA" && s.kelas !== filterKelas) return false;
    const rec = resolveInfaqRecordForMonth(s, data?.infaqLog || [], infaqBulan, getClassNominalEarly(s.kelas));
    if (filterStatus !== "SEMUA" && rec.status !== filterStatus) return false;
    return true;
  });
  const belumLunasAll = filteredSantri.filter((s: any) => {
    const rec = resolveInfaqRecordForMonth(s, data?.infaqLog || [], infaqBulan, getClassNominalEarly(s.kelas));
    return rec.status !== "LUNAS";
  });

  const allPhbi: any[] = [...(data?.phbi || [])].sort(
    (a, b) => Number(a.urutanBanner || 1) - Number(b.urutanBanner || 1) || a.id - b.id
  );
  const countIklan = allPhbi.filter((p) => p.kategori === "Iklan / Banner").length;
  const countPhbiOnly = allPhbi.length - countIklan;
  const visiblePhbi = allPhbi.filter((p) => {
    if (filterPhbi === "IKLAN") return p.kategori === "Iklan / Banner";
    if (filterPhbi === "PHBI") return p.kategori !== "Iklan / Banner";
    return true;
  });

  const isIklanMode = phbiForm.kategori === "Iklan / Banner";

  const openAddPhbi = () => {
    setPhbiForm({
      ...emptyPhbi,
      kategori: "PHBI",
      nominalSaran: 25000,
      posterUrl: "/posters/phbi-maulid-nabi.png",
      urutanBanner: allPhbi.length + 1,
    });
    setRawUploadFile(null);
    setResizeInfo("");
    setShowInfaqOpsional(false);
    setShowPhbiForm(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  };

  const openAddIklan = () => {
    setPhbiForm({
      ...emptyPhbi,
      kategori: "Iklan / Banner",
      tanggal: "Tayang Aktif",
      nominalSaran: 0,
      atasNama: "Madrasah & Masjid Asmaul Husna",
      posterUrl: "/posters/iklan-psb-madrasah.png",
      urutanBanner: allPhbi.length + 1,
    });
    setRawUploadFile(null);
    setResizeInfo("");
    setShowInfaqOpsional(false);
    setShowPhbiForm(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  };

  const processSelectedImage = async (file: File, mode: FitMode, pos: CropPos) => {
    setProcessingImg(true);
    try {
      const res = await renderStandardBanner(file, mode, pos);
      setPhbiForm((prev) => ({ ...prev, posterUrl: res.dataUrl, modeTampil: mode }));
      setResizeInfo(`${res.origW}×${res.origH} px → Standar SIM ${BANNER_STANDARD_WIDTH}×${BANNER_STANDARD_HEIGHT} px (~${res.kb} KB)`);
      notify(`Gambar otomatis disesuaikan ke ${BANNER_STANDARD_WIDTH}×${BANNER_STANDARD_HEIGHT} px.`, "success");
    } catch (err: any) {
      notify(err?.message || "Gagal memproses gambar.", "error");
    }
    setProcessingImg(false);
  };

  const handleUploadPoster = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify("Pilih file gambar (JPG, PNG, atau WebP).", "warning");
      return;
    }
    setRawUploadFile(file);
    await processSelectedImage(file, phbiForm.modeTampil || "cover", cropPos);
  };

  const handleChangeFitOrCrop = async (nextMode: FitMode, nextPos: CropPos) => {
    setPhbiForm((prev) => ({ ...prev, modeTampil: nextMode }));
    setCropPos(nextPos);
    if (rawUploadFile) {
      await processSelectedImage(rawUploadFile, nextMode, nextPos);
    }
  };

  const savePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SAVE_INFAQ_PERSONAL", payload: personal }),
    });
    const json = await res.json();
    if (json.ok) {
      onRefresh();
      notify("Rekening & QRIS infaq kelas berhasil disimpan.", "success");
    } else {
      notify(json.error || "Gagal menyimpan.", "error");
    }
  };

  const saveMasjid = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SAVE_INFAQ_MASJID", payload: masjid }),
    });
    const json = await res.json();
    if (json.ok) {
      onRefresh();
      notify("Pengaturan Infaq & QRIS Masjid Asmaul Husna tersimpan.", "success");
    } else {
      notify(json.error || "Gagal menyimpan.", "error");
    }
  };

  const savePhbi = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SAVE_PHBI", payload: phbiForm }),
    });
    const json = await res.json();
    if (json.ok) {
      setPhbiForm(emptyPhbi);
      setRawUploadFile(null);
      setResizeInfo("");
      setShowPhbiForm(false);
      onRefresh();
      notify(
        isIklanMode ? "Iklan / Banner berhasil disimpan." : "Acara & Infaq PHBI berhasil disimpan.",
        "success"
      );
    } else {
      notify(json.error || "Gagal menyimpan.", "error");
    }
  };

  const geserUrutan = async (idx: number, arah: -1 | 1) => {
    const targetIdx = idx + arah;
    if (targetIdx < 0 || targetIdx >= allPhbi.length) return;
    const swapped = [...allPhbi];
    const tmp = swapped[idx];
    swapped[idx] = swapped[targetIdx];
    swapped[targetIdx] = tmp;
    const items = swapped.map((p, i) => ({ id: p.id, urutanBanner: i + 1 }));
    await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REORDER_PHBI", payload: { items } }),
    });
    onRefresh();
    notify("Urutan tampil banner diperbarui.", "info");
  };

  const hapusPhbi = async (item: any) => {
    const ok = await askConfirm({
      title: item.kategori === "Iklan / Banner" ? "Hapus Iklan / Banner?" : "Hapus Acara PHBI?",
      message: `"${item.judul}" akan dihapus dari daftar dan slider dashboard.`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "DELETE_PHBI", payload: { id: item.id } }),
    });
    onRefresh();
    notify("Item berhasil dihapus.", "info");
  };

  const todayWib = getTodayWib();
  const currentMonthWib = getCurrentMonthWib();
  const getClassNominal = (kls: string) => {
    const wali = (data?.staff || []).find((st: any) => st.waliKelas === kls);
    return Number(wali?.nominalInfaq || 50000);
  };

  const toggleInfaqSantri = async (s: any, targetBulan = infaqBulan) => {
    const defNom = getClassNominal(s.kelas);
    const rec = resolveInfaqRecordForMonth(s, data?.infaqLog || [], targetBulan, defNom);
    const nextStatus = rec.status === "LUNAS" ? "BELUM" : "LUNAS";
    await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_STATUS_INFAQ_SANTRI",
        payload: {
          santriId: s.id,
          bulan: targetBulan,
          statusInfaqBulanIni: nextStatus,
          tanggalBayar: nextStatus === "LUNAS" ? todayWib : "",
          nominal: nextStatus === "LUNAS" ? defNom : 0,
          metode: nextStatus === "LUNAS" ? "Tunai" : "",
          catatan: rec.catatan || "",
          updatedBy: staffUser?.nama || "Bendahara / Admin",
        },
      }),
    });
    onRefresh();
    notify(
      nextStatus === "LUNAS"
        ? `${s.nama} tercatat LUNAS hari ini (${formatRupiah(defNom)}).`
        : `${s.nama} ditandai BELUM LUNAS.`,
      nextStatus === "LUNAS" ? "success" : "warning"
    );
  };

  const kirimAlertWa = async (santriIds?: number[]) => {
    setSendingAlert(true);
    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "KIRIM_ALERT_INFAQ_WA",
          payload: {
            santriIds: santriIds || belumLunasAll.map((s: any) => s.id),
            kelas: filterKelas === "SEMUA" ? undefined : filterKelas,
            pengirim: staffUser?.nama || "Admin",
          },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        onRefresh();
        if (json.sentCount > 0) {
          notify(
            `Pengingat WA terkirim ke ${json.sentCount} wali santri${json.skippedNoWa > 0 ? ` (${json.skippedNoWa} belum punya no WA)` : ""}.`,
            "success",
            "Alert WA Infaq"
          );
        } else if (json.waLinks?.length > 0) {
          setWaLinksModal(json.waLinks);
          notify(
            "Token Bot WA belum aktif — gunakan tombol Kirim WA Manual di popup.",
            "warning",
            "Siap Kirim Manual"
          );
        } else {
          notify(
            json.skippedNoWa > 0
              ? `Tidak ada nomor WA terdaftar pada ${json.skippedNoWa} santri belum lunas.`
              : "Semua santri yang dipilih sudah LUNAS.",
            "info"
          );
        }
      } else {
        notify(json.error || "Gagal mengirim alert WA.", "error");
      }
    } catch {
      notify("Gangguan jaringan saat mengirim alert WA.", "error");
    }
    setSendingAlert(false);
  };

  return (
    <div className="space-y-4">
      {/* Header & Navigasi Tab */}
      <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 shadow-sm space-y-3.5`}>
        <div>
          <span className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200">
            Menu 6 • Keuangan, PHBI &amp; Iklan Banner
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#0F4C5C] mt-1">
            Infaq Kelas, QRIS Masjid, PHBI &amp; Iklan
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {[
            { id: "kelas", label: "Infaq Kelas Saya" },
            { id: "masjid", label: "QRIS Masjid" },
            { id: "phbi", label: `PHBI & Iklan (${allPhbi.length})` },
            { id: "santri", label: `Alert Infaq (${belumLunasAll.length})` },
            { id: "rekap", label: "Rekap Bendahara" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition text-center ${
                tab === t.id
                  ? "bg-[#0F5132] text-white border-[#D4AF37] shadow-sm"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0F5132]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: REKENING PRIBADI / WALI KELAS */}
      {tab === "kelas" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form
            onSubmit={savePersonal}
            className={`lg:col-span-7 bg-white p-5 ${radius} border border-slate-200 shadow-sm space-y-3.5`}
          >
            <div>
              <h3 className="text-base font-extrabold text-[#0F4C5C]">Rekening &amp; QRIS Wali Kelas</h3>
              <p className="text-xs text-slate-500">
                Akun: <b>{staffUser?.nama}</b> ({staffUser?.role}{staffUser?.waliKelas ? ` — Wali Kelas ${staffUser.waliKelas}` : ""})
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-600">Nama Bank</label>
                <input type="text" placeholder="BSI / BRI / BCA" value={personal.namaBank} onChange={(e) => setPersonal({ ...personal, namaBank: e.target.value })} className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Nomor Rekening</label>
                <input type="text" placeholder="7123456789" value={personal.noRekening} onChange={(e) => setPersonal({ ...personal, noRekening: e.target.value })} className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Atas Nama</label>
                <input type="text" placeholder="Nama pemilik rekening" value={personal.atasNama} onChange={(e) => setPersonal({ ...personal, atasNama: e.target.value })} className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Nominal Infaq Bulanan (Rp)</label>
                <input type="number" value={personal.nominalInfaq} onChange={(e) => setPersonal({ ...personal, nominalInfaq: Number(e.target.value) })} className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-600">Link Gambar QRIS Kelas (Google Drive / URL)</label>
                <input type="text" placeholder="https://drive.google.com/file/d/.../view" value={personal.qrisUrl} onChange={(e) => setPersonal({ ...personal, qrisUrl: e.target.value })} className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
            </div>
            <button type="submit" className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#0F5132] text-white font-bold text-sm shadow hover:bg-[#0c4228] transition">
              Simpan Pengaturan Infaq Kelas
            </button>
          </form>

          <div className={`lg:col-span-5 bg-white p-5 ${radius} border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center space-y-3`}>
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Pratinjau Kartu Infaq Kelas</p>
            <div className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p className="font-extrabold text-[#0F5132] text-sm">{personal.namaBank || "Nama Bank"}</p>
              <p className="font-mono text-base font-extrabold text-[#0F4C5C]">{personal.noRekening || "—"}</p>
              <p className="text-slate-600">a.n. {personal.atasNama || "—"}</p>
              <p className="pt-1 font-bold text-amber-800">{formatRupiah(personal.nominalInfaq)} / bulan</p>
            </div>
            {personal.qrisUrl ? (
              <img src={normalizeDriveImageUrl(personal.qrisUrl)} alt="QRIS Kelas" className="w-44 h-44 object-contain rounded-2xl border border-slate-200 p-2 bg-white shadow-sm" />
            ) : (
              <div className="w-44 h-44 rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400 p-4">
                QRIS Kelas belum ditambahkan
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: INFAQ & QRIS MASJID ASMAUL HUSNA */}
      {tab === "masjid" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form
            onSubmit={saveMasjid}
            className={`lg:col-span-7 bg-white p-5 ${radius} border border-slate-200 shadow-sm space-y-3.5`}
          >
            <div>
              <h3 className="text-base font-extrabold text-[#0F4C5C]">Infaq &amp; QRIS Masjid Asmaul Husna</h3>
              <p className="text-xs text-slate-500">Akan ditampilkan di Portal Umum &amp; Portal Wali Santri (menu Infaq).</p>
            </div>
            {!isMaster && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-semibold">
                Hanya Admin / Developer / Pengurus yang dapat mengubah rekening &amp; QRIS Masjid.
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-600">Nama Masjid</label>
                <input disabled={!isMaster} type="text" value={masjid.namaMasjid} onChange={(e) => setMasjid({ ...masjid, namaMasjid: e.target.value })} className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm disabled:bg-slate-100" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Bank Masjid</label>
                <input disabled={!isMaster} type="text" placeholder="BSI / BJB Syariah" value={masjid.bankMasjid} onChange={(e) => setMasjid({ ...masjid, bankMasjid: e.target.value })} className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm disabled:bg-slate-100" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">No. Rekening Masjid</label>
                <input disabled={!isMaster} type="text" placeholder="Nomor rekening resmi" value={masjid.noRekMasjid} onChange={(e) => setMasjid({ ...masjid, noRekMasjid: e.target.value })} className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono disabled:bg-slate-100" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-600">Atas Nama</label>
                <input disabled={!isMaster} type="text" value={masjid.atasNamaMasjid} onChange={(e) => setMasjid({ ...masjid, atasNamaMasjid: e.target.value })} className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm disabled:bg-slate-100" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-600">Link Gambar QRIS Masjid (Google Drive / URL)</label>
                <input disabled={!isMaster} type="text" placeholder="https://drive.google.com/file/d/.../view" value={masjid.qrisMasjidUrl} onChange={(e) => setMasjid({ ...masjid, qrisMasjidUrl: e.target.value })} className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm disabled:bg-slate-100" />
              </div>
            </div>
            {isMaster && (
              <button type="submit" className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#0F5132] text-white font-bold text-sm shadow hover:bg-[#0c4228] transition">
                Simpan QRIS Masjid
              </button>
            )}
          </form>

          <div className={`lg:col-span-5 bg-white p-5 ${radius} border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center space-y-3`}>
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Pratinjau QRIS Masjid</p>
            <div className="w-full p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-xs space-y-1">
              <p className="font-extrabold text-[#0F5132] text-sm">{masjid.namaMasjid}</p>
              <p className="font-bold text-slate-700">{masjid.bankMasjid || "Bank belum diatur"}</p>
              <p className="font-mono text-base font-extrabold text-[#0F4C5C]">{masjid.noRekMasjid || "—"}</p>
              <p className="text-slate-600">a.n. {masjid.atasNamaMasjid || "—"}</p>
            </div>
            {masjid.qrisMasjidUrl ? (
              <img src={normalizeDriveImageUrl(masjid.qrisMasjidUrl)} alt="QRIS Masjid" className="w-44 h-44 object-contain rounded-2xl border border-slate-200 p-2 bg-white shadow-sm" />
            ) : (
              <div className="w-44 h-44 rounded-2xl border-2 border-dashed border-emerald-200 flex items-center justify-center text-xs text-slate-400 p-4">
                QRIS Masjid belum dipasang. Tempel link gambar QRIS di samping.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ACARA PHBI & IKLAN BANNER (STANDAR UKURAN SIM) */}
      {tab === "phbi" && (
        <div className="space-y-4">
          {/* Header + Standar Ukuran Banner */}
          <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 shadow-sm space-y-3`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-[#0F4C5C]">Agenda PHBI &amp; Iklan Banner Masjid</h3>
                <p className="text-xs text-slate-500">
                  Kelola acara PHBI sekaligus iklan/pengumuman poster yang bergeser di halaman depan.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={openAddPhbi}
                  className="px-4 py-2.5 rounded-xl bg-[#0F5132] text-white text-xs font-bold shadow hover:bg-[#0c4228] transition whitespace-nowrap"
                >
                  + Tambah Acara PHBI
                </button>
                <button
                  type="button"
                  onClick={openAddIklan}
                  className="px-4 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-xs font-bold shadow hover:bg-[#0b3a46] transition whitespace-nowrap"
                >
                  + Tambah Iklan Banner
                </button>
              </div>
            </div>

            {/* Standar Ukuran SIM */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#0F5132] text-[#E6C768] font-extrabold text-[10px]">
                  STANDAR SIM
                </span>
                <span className="font-bold text-[#0F4C5C]">
                  Ukuran Banner: {BANNER_STANDARD_WIDTH} × {BANNER_STANDARD_HEIGHT} px (Rasio {BANNER_STANDARD_RATIO} Landscape)
                </span>
              </div>
              <span className="text-[11px] text-slate-600">
                Upload gambar ukuran apa pun akan otomatis disesuaikan &amp; dikompresi rapi.
              </span>
            </div>

            {/* Filter Kategori */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {([
                { id: "SEMUA", label: `Semua (${allPhbi.length})` },
                { id: "PHBI", label: `PHBI & Masjid (${countPhbiOnly})` },
                { id: "IKLAN", label: `Iklan / Banner (${countIklan})` },
              ] as const).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterPhbi(f.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                    filterPhbi === f.id
                      ? "bg-[#0F5132] text-white border-[#0F5132]"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:border-[#0F5132]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* FORM TAMBAH / EDIT PHBI ATAU IKLAN */}
          {showPhbiForm && (
            <form
              ref={formRef}
              onSubmit={savePhbi}
              className={`bg-white p-5 ${radius} border-2 border-[#D4AF37]/70 shadow-sm space-y-4 animate-modal-pop`}
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div>
                  <span className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${isIklanMode ? "bg-sky-100 text-[#0F4C5C]" : "bg-emerald-100 text-[#0F5132]"}`}>
                    {isIklanMode ? "Mode Iklan / Banner" : "Mode Acara PHBI"}
                  </span>
                  <h4 className="text-sm sm:text-base font-extrabold text-[#0F4C5C] mt-1">
                    {phbiForm.id
                      ? `Edit ${isIklanMode ? "Iklan / Banner" : "Acara PHBI"}`
                      : `Buat ${isIklanMode ? "Iklan / Banner Baru" : "Acara PHBI Baru"}`}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowPhbiForm(false);
                    setRawUploadFile(null);
                    setResizeInfo("");
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold hover:bg-slate-200"
                >
                  Tutup
                </button>
              </div>

              {/* LIVE PREVIEW BANNER STANDAR 1150x500 (2.3:1) */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-[#0F5132]">
                    Pratinjau Tampilan Banner ({BANNER_STANDARD_WIDTH}×{BANNER_STANDARD_HEIGHT} px)
                  </span>
                  {resizeInfo && (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {resizeInfo}
                    </span>
                  )}
                </div>
                <div className="rounded-2xl overflow-hidden border border-slate-200 bg-[#083324] aspect-[2.3/1] w-full max-w-2xl relative shadow-sm">
                  <img
                    src={normalizeDriveImageUrl(phbiForm.posterUrl || "") || "/posters/phbi-maulid-nabi.png"}
                    alt="Pratinjau Banner"
                    className={`w-full h-full ${phbiForm.modeTampil === "contain" ? "object-contain" : "object-cover"}`}
                  />
                  <div className="absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-slate-950/60 backdrop-blur-sm text-white text-[10px] font-bold border border-white/20">
                    {isIklanMode && Number(phbiForm.nominalSaran || 0) <= 0 ? "Lihat Info Iklan →" : "Lihat Detail & Infaq →"}
                  </div>
                </div>
              </div>

              {/* Upload Gambar Otomatis Standarisasi + Pilih Preset */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[#0F5132]">
                      1. Upload Gambar dari HP / PC (Otomatis {BANNER_STANDARD_WIDTH}×{BANNER_STANDARD_HEIGHT} px)
                    </label>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={processingImg}
                      onChange={handleUploadPoster}
                      className="w-full mt-1 p-2 text-xs border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">2. Atau Pilih Desain Bawaan SIM</label>
                    <RoundedSelect
                      size="sm"
                      className="w-full mt-1"
                      value={POSTER_PHBI_PRESET.some((p) => p.url === phbiForm.posterUrl) ? phbiForm.posterUrl : ""}
                      onChange={(val) => {
                        if (val) {
                          setPhbiForm({ ...phbiForm, posterUrl: val, modeTampil: "cover" });
                          setRawUploadFile(null);
                          setResizeInfo(`Preset standar ${BANNER_STANDARD_WIDTH}×${BANNER_STANDARD_HEIGHT} px`);
                        }
                      }}
                      options={[
                        { value: "", label: "-- Gunakan Gambar Upload / URL Custom --" },
                        ...POSTER_PHBI_PRESET.map((p) => ({ value: p.url, label: p.label })),
                      ]}
                      searchable={false}
                      ariaLabel="Desain poster bawaan SIM"
                    />
                  </div>
                </div>

                {/* Pengaturan Fit & Crop */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-slate-600">Mode Ukuran:</span>
                  <button
                    type="button"
                    onClick={() => handleChangeFitOrCrop("cover", cropPos)}
                    className={`px-3 py-1.5 rounded-xl font-bold border transition ${
                      phbiForm.modeTampil !== "contain"
                        ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                        : "bg-white text-slate-600 border-slate-200"
                    }`}
                  >
                    Penuh (Crop Rapi)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleChangeFitOrCrop("contain", cropPos)}
                    className={`px-3 py-1.5 rounded-xl font-bold border transition ${
                      phbiForm.modeTampil === "contain"
                        ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                        : "bg-white text-slate-600 border-slate-200"
                    }`}
                  >
                    Utuh (Tidak Terpotong)
                  </button>

                  {rawUploadFile && phbiForm.modeTampil !== "contain" && (
                    <div className="flex items-center gap-1.5 sm:ml-auto">
                      <span className="font-bold text-slate-500">Posisi:</span>
                      {(["top", "center", "bottom"] as CropPos[]).map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          onClick={() => handleChangeFitOrCrop("cover", pos)}
                          className={`px-2.5 py-1 rounded-lg font-bold border text-[11px] ${
                            cropPos === pos ? "bg-[#0F5132] text-white border-[#0F5132]" : "bg-white text-slate-600 border-slate-200"
                          }`}
                        >
                          {pos === "top" ? "Atas" : pos === "center" ? "Tengah" : "Bawah"}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600">Atau Tempel Link Gambar Custom (Google Drive / URL)</label>
                  <input
                    type="text"
                    placeholder="https://drive.google.com/file/d/.../view"
                    value={phbiForm.posterUrl.startsWith("data:") ? "" : phbiForm.posterUrl}
                    onChange={(e) => {
                      setPhbiForm({ ...phbiForm, posterUrl: e.target.value });
                      setRawUploadFile(null);
                      setResizeInfo("");
                    }}
                    className="app-input w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  />
                  {phbiForm.posterUrl.startsWith("data:") && (
                    <p className="text-[10px] text-emerald-700 font-semibold mt-1">
                      ✓ Menggunakan gambar hasil upload yang sudah distandarisasi ({BANNER_STANDARD_WIDTH}×{BANNER_STANDARD_HEIGHT} px).
                    </p>
                  )}
                </div>
              </div>

              {/* Detail Utama */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">Judul {isIklanMode ? "Iklan / Banner" : "Acara"} *</label>
                  <input required type="text" placeholder={isIklanMode ? "Contoh: Penerimaan Santri Baru" : "Contoh: Maulid Nabi Muhammad SAW"} value={phbiForm.judul} onChange={(e) => setPhbiForm({ ...phbiForm, judul: e.target.value })} className="app-input w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Kategori</label>
                  <RoundedSelect
                    className="w-full mt-1"
                    value={phbiForm.kategori}
                    onChange={(val) => setPhbiForm({ ...phbiForm, kategori: val })}
                    options={KATEGORI_PHBI_IKLAN.map((k) => ({ value: k, label: k }))}
                    searchable={false}
                    ariaLabel="Kategori acara atau iklan"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">{isIklanMode ? "Periode Tayang" : "Tanggal / Waktu"}</label>
                  <input type="text" placeholder={isIklanMode ? "Contoh: Januari – Maret 2027" : "Contoh: Sabtu, 12 Rabiul Awal"} value={phbiForm.tanggal} onChange={(e) => setPhbiForm({ ...phbiForm, tanggal: e.target.value })} className="app-input w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-600">Link Tujuan Saat Diklik (Opsional)</label>
                  <input type="text" placeholder="Contoh: https://wa.me/628... atau kosongkan" value={phbiForm.linkTujuan} onChange={(e) => setPhbiForm({ ...phbiForm, linkTujuan: e.target.value })} className="app-input w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 text-xs" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Urutan Tampil Banner</label>
                  <input type="number" min={1} value={phbiForm.urutanBanner} onChange={(e) => setPhbiForm({ ...phbiForm, urutanBanner: Number(e.target.value) })} className="app-input w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-bold" />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="text-xs font-bold text-slate-600">Deskripsi Singkat</label>
                  <textarea rows={2} value={phbiForm.deskripsi} onChange={(e) => setPhbiForm({ ...phbiForm, deskripsi: e.target.value })} className="app-input w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
              </div>

              {/* Info Infaq / QRIS (tampil otomatis untuk PHBI, opsional collapsible untuk Iklan) */}
              {isIklanMode && !showInfaqOpsional ? (
                <button
                  type="button"
                  onClick={() => setShowInfaqOpsional(true)}
                  className="text-xs font-bold text-[#0F4C5C] underline"
                >
                  + Tambahkan info Infaq / Rekening / QRIS khusus iklan ini (opsional)
                </button>
              ) : (
                <div className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-600">Saran Infaq (Rp)</label>
                    <input type="number" value={phbiForm.nominalSaran} onChange={(e) => setPhbiForm({ ...phbiForm, nominalSaran: Number(e.target.value) })} className="app-input w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600">Bank / No. Rek</label>
                    <div className="grid grid-cols-2 gap-1.5 mt-1">
                      <input type="text" placeholder="Bank" value={phbiForm.namaBank} onChange={(e) => setPhbiForm({ ...phbiForm, namaBank: e.target.value })} className="app-input px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white" />
                      <input type="text" placeholder="No. Rek" value={phbiForm.noRekening} onChange={(e) => setPhbiForm({ ...phbiForm, noRekening: e.target.value })} className="app-input px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600">Link QRIS Khusus</label>
                    <input type="text" placeholder="Kosongkan jika pakai QRIS Masjid" value={phbiForm.qrisUrl} onChange={(e) => setPhbiForm({ ...phbiForm, qrisUrl: e.target.value })} className="app-input w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white" />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <RoundedSelect
                  size="sm"
                  className="w-40"
                  value={phbiForm.statusAktif}
                  onChange={(val) => setPhbiForm({ ...phbiForm, statusAktif: val })}
                  options={[
                    { value: "AKTIF", label: "Status: AKTIF" },
                    { value: "SELESAI", label: "Status: SELESAI" },
                  ]}
                  searchable={false}
                  ariaLabel="Status tayang"
                />
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold cursor-pointer">
                  <input type="checkbox" checked={phbiForm.tampilDiBanner} onChange={(e) => setPhbiForm({ ...phbiForm, tampilDiBanner: e.target.checked })} className="accent-[#0F5132]" />
                  Tampilkan di Poster Geser Dashboard
                </label>
                <button type="submit" disabled={processingImg} className="ml-auto px-5 py-2.5 rounded-xl bg-[#0F5132] text-white text-xs font-bold shadow hover:bg-[#0c4228]">
                  {isIklanMode ? "Simpan Iklan Banner" : "Simpan Acara PHBI"}
                </button>
              </div>
            </form>
          )}

          {/* Daftar Kartu PHBI & Iklan */}
          {visiblePhbi.length === 0 ? (
            <div className={`bg-white p-8 ${radius} border border-slate-200 text-center text-xs text-slate-500`}>
              Belum ada data pada filter ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {visiblePhbi.map((item: any) => {
                const isIklan = item.kategori === "Iklan / Banner";
                const globalIdx = allPhbi.findIndex((x) => x.id === item.id);
                return (
                  <div key={item.id} className={`bg-white ${radius} border border-slate-200 shadow-sm overflow-hidden flex flex-col`}>
                    <div className="aspect-[2.3/1] w-full bg-[#083324] overflow-hidden relative">
                      <img
                        src={normalizeDriveImageUrl(item.posterUrl || "") || "/posters/phbi-maulid-nabi.png"}
                        alt={item.judul}
                        className={`w-full h-full ${item.modeTampil === "contain" ? "object-contain" : "object-cover"}`}
                      />
                      <span className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow ${isIklan ? "bg-[#0F4C5C] text-white" : item.statusAktif === "AKTIF" ? "bg-emerald-600 text-white" : "bg-slate-600 text-white"}`}>
                        {isIklan ? "IKLAN" : item.statusAktif}
                      </span>
                      {(item.tampilDiBanner ?? 1) === 1 && (
                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D4AF37] text-slate-950 shadow">
                          Slide #{item.urutanBanner || globalIdx + 1}
                        </span>
                      )}
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F4C5C]">{item.kategori} • {item.tanggal || "Aktif"}</p>
                        <h4 className="text-sm font-extrabold text-slate-900">{item.judul}</h4>
                        <p className="text-xs text-slate-600 line-clamp-2">{item.deskripsi}</p>
                        {Number(item.nominalSaran || 0) > 0 && (
                          <p className="text-xs font-bold text-[#0F5132] pt-1">
                            Infaq saran: {formatRupiah(item.nominalSaran)}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          disabled={globalIdx <= 0}
                          onClick={() => geserUrutan(globalIdx, -1)}
                          title="Geser maju"
                          className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold disabled:opacity-35 hover:bg-slate-200"
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          disabled={globalIdx >= allPhbi.length - 1}
                          onClick={() => geserUrutan(globalIdx, 1)}
                          title="Geser mundur"
                          className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold disabled:opacity-35 hover:bg-slate-200"
                        >
                          ▼
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPhbiForm({
                              ...emptyPhbi,
                              ...item,
                              linkTujuan: item.linkTujuan || "",
                              urutanBanner: item.urutanBanner || globalIdx + 1,
                              modeTampil: item.modeTampil === "contain" ? "contain" : "cover",
                              tampilDiBanner: (item.tampilDiBanner ?? 1) === 1,
                            });
                            setRawUploadFile(null);
                            setResizeInfo("");
                            setShowInfaqOpsional(Number(item.nominalSaran || 0) > 0 || !!item.noRekening || !!item.qrisUrl);
                            setShowPhbiForm(true);
                            setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
                          }}
                          className="flex-1 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold hover:bg-slate-200"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => hapusPhbi(item)}
                          className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: STATUS & ALERT WA OTOMATIS INFAQ SANTRI */}
      {tab === "santri" && (
        <div className="space-y-3.5">
          <div className={`bg-white p-3.5 ${radius} border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2`}>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 bg-slate-50 p-1 rounded-2xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setInfaqBulan(shiftMonth(infaqBulan, -1))}
                  className="w-8 h-8 rounded-xl bg-white hover:bg-emerald-50 text-slate-700 font-extrabold text-sm border border-slate-200"
                  title="Bulan sebelumnya"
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
                  className="w-8 h-8 rounded-xl bg-white hover:bg-emerald-50 text-slate-700 font-extrabold text-sm border border-slate-200"
                  title="Bulan berikutnya"
                >
                  ›
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {[...getPreviousMonths(currentMonthWib, 3), currentMonthWib].map((ym) => (
                  <button
                    key={ym}
                    type="button"
                    onClick={() => setInfaqBulan(ym)}
                    className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition ${
                      infaqBulan === ym
                        ? "bg-[#0F5132] text-white border-[#D4AF37] shadow-sm"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0F5132]"
                    }`}
                  >
                    {formatBulanSingkat(ym)}{ym === currentMonthWib ? " (Ini)" : ""}
                  </button>
                ))}
              </div>
            </div>
            <span className="text-[11px] font-bold text-[#0F4C5C]">
              Periode aktif: <b>{formatBulanIndo(infaqBulan)}</b>
            </span>
          </div>
          <div className={`bg-white p-4 ${radius} border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3`}>
            <div className="flex flex-wrap items-center gap-2">
              <RoundedSelect
                size="sm"
                className="w-36"
                value={filterKelas}
                onChange={setFilterKelas}
                options={[
                  { value: "SEMUA", label: "Semua Kelas" },
                  { value: "A", label: "Kelas A" },
                  { value: "B", label: "Kelas B" },
                  { value: "C", label: "Kelas C" },
                ]}
                searchable={false}
                ariaLabel="Filter kelas infaq"
              />
              <RoundedSelect
                size="sm"
                className="w-36"
                value={filterStatus}
                onChange={setFilterStatus}
                options={[
                  { value: "SEMUA", label: "Semua Status" },
                  { value: "BELUM", label: "Belum Lunas" },
                  { value: "LUNAS", label: "Lunas" },
                ]}
                searchable={false}
                ariaLabel="Filter status infaq"
              />
            </div>

            <button
              type="button"
              disabled={sendingAlert || belumLunasAll.length === 0}
              onClick={() => kirimAlertWa()}
              className="px-4 py-2.5 rounded-xl bg-[#0F5132] text-white text-xs font-bold shadow hover:bg-[#0c4228] disabled:bg-slate-300 disabled:text-slate-500 transition whitespace-nowrap"
            >
              {sendingAlert ? "Mengirim Pengingat..." : `Kirim Alert WA Belum Lunas (${belumLunasAll.length})`}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredSantri.length === 0 ? (
              <div className={`md:col-span-2 bg-white p-8 ${radius} border border-slate-200 text-center text-xs text-slate-500`}>
                Tidak ada santri pada filter ini.
              </div>
            ) : (
              filteredSantri.map((s: any) => {
                const defNom = getClassNominal(s.kelas);
                const rec = resolveInfaqRecordForMonth(s, data?.infaqLog || [], infaqBulan, defNom);
                const lunas = rec.status === "LUNAS";
                const paidToday = lunas && rec.tanggalBayar === todayWib;
                return (
                  <div key={s.id} className={`bg-white p-4 ${radius} border ${paidToday ? "border-[#0F5132]" : "border-slate-200"} shadow-sm flex items-center justify-between gap-3`}>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700">Kls {s.kelas}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${lunas ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                          {lunas ? "LUNAS" : "BELUM LUNAS"}
                        </span>
                        {paidToday && (
                          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-[#0F4C5C] text-[#E6C768]">
                            HARI INI
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-extrabold text-slate-900 truncate mt-1">{s.nama}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        Wali: {s.namaOrtu} • WA: {s.noWaOrtu || "Belum ada"}
                      </p>
                      {lunas ? (
                        <p className="text-[10px] font-bold text-[#0F5132] mt-0.5">
                          {rec.tanggalBayar
                            ? `📅 Dibayar: ${formatTanggalIndo(rec.tanggalBayar, true)} • ${rec.metode || "Tunai"} • ${formatRupiah(rec.nominal)}`
                            : `Tercatat Lunas • ${formatRupiah(rec.nominal)} — klik Detail/Tgl untuk isi tanggal`}
                        </p>
                      ) : s.terakhirAlertInfaq ? (
                        <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                          Alert terakhir: {s.terakhirAlertInfaq}
                        </p>
                      ) : null}
                      <div className="flex flex-wrap items-center gap-1 mt-1.5">
                        <span className="text-[9px] font-bold text-slate-400">Bln lalu:</span>
                        {getPreviousMonths(infaqBulan, 3).map((pm) => {
                          const pRec = resolveInfaqRecordForMonth(s, data?.infaqLog || [], pm, defNom);
                          const pLunas = pRec.status === "LUNAS";
                          return (
                            <button
                              key={pm}
                              type="button"
                              onClick={() =>
                                setInfaqEditTarget({
                                  santri: s,
                                  bulan: pm,
                                  defaultNominal: defNom,
                                  status: "LUNAS",
                                  tanggalBayar: pRec.tanggalBayar || todayWib,
                                  nominal: pRec.nominal > 0 ? pRec.nominal : defNom,
                                  metode: pRec.metode || "Tunai",
                                  catatan: pRec.catatan || "",
                                })
                              }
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
                        onClick={() => toggleInfaqSantri(s)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition whitespace-nowrap ${
                          lunas
                            ? "bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50"
                            : "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700"
                        }`}
                      >
                        {lunas ? "Tandai Belum" : "✓ Tandai Lunas"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setInfaqEditTarget({
                            santri: s,
                            bulan: infaqBulan,
                            defaultNominal: defNom,
                            status: rec.status,
                            tanggalBayar: rec.tanggalBayar || todayWib,
                            nominal: rec.nominal > 0 ? rec.nominal : defNom,
                            metode: rec.metode || "Tunai",
                            catatan: rec.catatan || "",
                          })
                        }
                        className="px-3 py-1 rounded-xl bg-slate-100 text-[#0F4C5C] text-[10px] font-bold hover:bg-slate-200"
                      >
                        ✎ Detail / Tgl
                      </button>
                      {!lunas && (
                        <button
                          type="button"
                          disabled={sendingAlert}
                          onClick={() => kirimAlertWa([s.id])}
                          className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-[#0F4C5C] text-white hover:bg-[#0b3a46] transition"
                        >
                          Alert WA
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 5: REKAP BULANAN GABUNGAN (BENDAHARA BKM) */}
      {tab === "rekap" && (
        <RekapBulananView
          mode="BENDAHARA"
          initialSubTab="infaq"
          data={data}
          staffUser={staffUser}
          onRefresh={onRefresh}
        />
      )}

      {infaqEditTarget && (
        <InfaqDetailModal
          target={infaqEditTarget}
          updatedBy={staffUser?.nama || "Bendahara / Admin"}
          onClose={() => setInfaqEditTarget(null)}
          onSaved={onRefresh}
        />
      )}

      {/* Fallback Manual WA Links Modal */}
      {waLinksModal && (
        <div className="fixed inset-0 z-[105] bg-slate-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 animate-soft-fade">
          <div className="bg-white w-full max-w-md rounded-3xl p-5 shadow-2xl border border-slate-200 space-y-3 animate-modal-pop">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0F4C5C]">Kirim Pengingat Infaq via WhatsApp</h3>
              <button type="button" onClick={() => setWaLinksModal(null)} className="w-8 h-8 rounded-xl bg-slate-100 text-xs font-bold">✕</button>
            </div>
            <p className="text-xs text-slate-600">
              Token Bot WA belum diisi di Menu 5. Klik tombol di bawah untuk langsung membuka WhatsApp dengan pesan sopan siap kirim:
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
  );
}
