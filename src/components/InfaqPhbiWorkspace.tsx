"use client";
import React, { useEffect, useState } from "react";
import { POSTER_PHBI_PRESET, formatRupiah } from "@/lib/constants";
import { normalizeDriveImageUrl } from "@/lib/drive";
import { useToast } from "@/components/ToastSystem";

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
  const [tab, setTab] = useState<"kelas" | "masjid" | "phbi" | "santri">("kelas");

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

  // Form PHBI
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
    statusAktif: "AKTIF",
    tampilDiBanner: true,
  };
  const [phbiForm, setPhbiForm] = useState(emptyPhbi);
  const [showPhbiForm, setShowPhbiForm] = useState(false);

  // Filter status infaq santri & Alert WA
  const [filterKelas, setFilterKelas] = useState<string>(staffUser?.waliKelas || "SEMUA");
  const [filterStatus, setFilterStatus] = useState<string>("SEMUA");
  const [sendingAlert, setSendingAlert] = useState(false);
  const [waLinksModal, setWaLinksModal] = useState<{ nama: string; noWa: string; url: string }[] | null>(null);

  const filteredSantri = (data?.santri || []).filter((s: any) => {
    if (filterKelas !== "SEMUA" && s.kelas !== filterKelas) return false;
    if (filterStatus !== "SEMUA" && s.statusInfaqBulanIni !== filterStatus) return false;
    return true;
  });

  const belumLunasAll = filteredSantri.filter((s: any) => s.statusInfaqBulanIni !== "LUNAS");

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
      setShowPhbiForm(false);
      onRefresh();
      notify("Acara & Infaq PHBI berhasil disimpan.", "success");
    } else {
      notify(json.error || "Gagal menyimpan acara PHBI.", "error");
    }
  };

  const hapusPhbi = async (item: any) => {
    const ok = await askConfirm({
      title: "Hapus Acara PHBI?",
      message: `Acara "${item.judul}" beserta informasi QRIS-nya akan dihapus dari daftar.`,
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
    notify("Acara PHBI dihapus.", "info");
  };

  const toggleInfaqSantri = async (s: any) => {
    const nextStatus = s.statusInfaqBulanIni === "LUNAS" ? "BELUM" : "LUNAS";
    await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_STATUS_INFAQ_SANTRI",
        payload: { santriId: s.id, statusInfaqBulanIni: nextStatus },
      }),
    });
    onRefresh();
    notify(`${s.nama} ditandai ${nextStatus}.`, nextStatus === "LUNAS" ? "success" : "warning");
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
            Menu 6 • Keuangan &amp; Syiar
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#0F4C5C] mt-1">
            Infaq Kelas, QRIS Masjid &amp; PHBI
          </h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {[
            { id: "kelas", label: "Infaq Kelas Saya" },
            { id: "masjid", label: "QRIS Masjid" },
            { id: "phbi", label: "Acara & Infaq PHBI" },
            { id: "santri", label: `Alert Infaq (${belumLunasAll.length})` },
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

      {/* TAB 3: ACARA & INFAQ PHBI */}
      {tab === "phbi" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#0F4C5C]">Agenda &amp; Infaq PHBI Masjid Asmaul Husna</h3>
              <p className="text-xs text-slate-500">Acara bertanda &quot;Tampil di Banner&quot; otomatis masuk ke poster geser halaman depan.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setPhbiForm(emptyPhbi);
                setShowPhbiForm((v) => !v);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#0F5132] text-white text-xs font-bold shadow hover:bg-[#0c4228] transition whitespace-nowrap"
            >
              {showPhbiForm ? "Tutup Form" : "+ Tambah Acara PHBI"}
            </button>
          </div>

          {showPhbiForm && (
            <form onSubmit={savePhbi} className={`bg-white p-5 ${radius} border-2 border-[#D4AF37]/60 shadow-sm space-y-3.5 animate-modal-pop`}>
              <h4 className="text-sm font-extrabold text-[#0F4C5C]">
                {phbiForm.id ? "Edit Acara PHBI" : "Acara PHBI Baru"}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">Judul Acara *</label>
                  <input required type="text" placeholder="Contoh: Maulid Nabi Muhammad SAW" value={phbiForm.judul} onChange={(e) => setPhbiForm({ ...phbiForm, judul: e.target.value })} className="app-input w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Kategori</label>
                  <select value={phbiForm.kategori} onChange={(e) => setPhbiForm({ ...phbiForm, kategori: e.target.value })} className="app-select w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold">
                    <option value="PHBI">PHBI</option>
                    <option value="Program Masjid">Program Masjid</option>
                    <option value="Santunan">Santunan &amp; Sosial</option>
                    <option value="Kegiatan Santri">Kegiatan Santri</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Tanggal / Waktu</label>
                  <input type="text" placeholder="Contoh: Sabtu, 12 Rabiul Awal" value={phbiForm.tanggal} onChange={(e) => setPhbiForm({ ...phbiForm, tanggal: e.target.value })} className="app-input w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Saran Infaq Acara (Rp)</label>
                  <input type="number" value={phbiForm.nominalSaran} onChange={(e) => setPhbiForm({ ...phbiForm, nominalSaran: Number(e.target.value) })} className="app-input w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Bank / No. Rek Acara</label>
                  <div className="grid grid-cols-2 gap-1.5 mt-1">
                    <input type="text" placeholder="Bank" value={phbiForm.namaBank} onChange={(e) => setPhbiForm({ ...phbiForm, namaBank: e.target.value })} className="app-input px-2.5 py-2.5 rounded-xl border border-slate-200 text-xs" />
                    <input type="text" placeholder="No. Rek" value={phbiForm.noRekening} onChange={(e) => setPhbiForm({ ...phbiForm, noRekening: e.target.value })} className="app-input px-2.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Link QRIS Khusus PHBI</label>
                  <input type="text" placeholder="Kosongkan jika pakai QRIS Masjid" value={phbiForm.qrisUrl} onChange={(e) => setPhbiForm({ ...phbiForm, qrisUrl: e.target.value })} className="app-input w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Pilih Desain Poster Bawaan</label>
                  <select
                    value={POSTER_PHBI_PRESET.some((p) => p.url === phbiForm.posterUrl) ? phbiForm.posterUrl : ""}
                    onChange={(e) => {
                      if (e.target.value) setPhbiForm({ ...phbiForm, posterUrl: e.target.value });
                    }}
                    className="app-select w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold"
                  >
                    <option value="">-- Gunakan Poster Custom URL --</option>
                    {POSTER_PHBI_PRESET.map((p) => (
                      <option key={p.url} value={p.url}>{p.label}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-600">Atau Link Poster Custom (Drive/URL)</label>
                  <input type="text" value={phbiForm.posterUrl} onChange={(e) => setPhbiForm({ ...phbiForm, posterUrl: e.target.value })} className="app-input w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 text-xs" />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="text-xs font-bold text-slate-600">Deskripsi Singkat Acara</label>
                  <textarea rows={2} value={phbiForm.deskripsi} onChange={(e) => setPhbiForm({ ...phbiForm, deskripsi: e.target.value })} className="app-input w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <select value={phbiForm.statusAktif} onChange={(e) => setPhbiForm({ ...phbiForm, statusAktif: e.target.value })} className="app-select px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                  <option value="AKTIF">Status: AKTIF</option>
                  <option value="SELESAI">Status: SELESAI</option>
                </select>
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold cursor-pointer">
                  <input type="checkbox" checked={phbiForm.tampilDiBanner} onChange={(e) => setPhbiForm({ ...phbiForm, tampilDiBanner: e.target.checked })} className="accent-[#0F5132]" />
                  Tampilkan di Poster Geser Dashboard
                </label>
                <button type="submit" className="ml-auto px-5 py-2.5 rounded-xl bg-[#0F5132] text-white text-xs font-bold">
                  Simpan Acara PHBI
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {(data?.phbi || []).map((item: any) => (
              <div key={item.id} className={`bg-white ${radius} border border-slate-200 shadow-sm overflow-hidden flex flex-col`}>
                <div className="aspect-[2.3/1] w-full bg-slate-100 overflow-hidden relative">
                  <img
                    src={normalizeDriveImageUrl(item.posterUrl || "") || "/posters/phbi-maulid-nabi.png"}
                    alt={item.judul}
                    className="w-full h-full object-cover"
                  />
                  <span className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow ${item.statusAktif === "AKTIF" ? "bg-emerald-600 text-white" : "bg-slate-600 text-white"}`}>
                    {item.statusAktif}
                  </span>
                  {(item.tampilDiBanner ?? 1) === 1 && (
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D4AF37] text-slate-950 shadow">
                      Banner
                    </span>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F4C5C]">{item.kategori} • {item.tanggal || "Jadwal menyusul"}</p>
                    <h4 className="text-sm font-extrabold text-slate-900">{item.judul}</h4>
                    <p className="text-xs text-slate-600 line-clamp-2">{item.deskripsi}</p>
                    <p className="text-xs font-bold text-[#0F5132] pt-1">
                      Infaq saran: {formatRupiah(item.nominalSaran)}
                    </p>
                  </div>
                  <div className="flex gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setPhbiForm({ ...item, tampilDiBanner: (item.tampilDiBanner ?? 1) === 1 });
                        setShowPhbiForm(true);
                      }}
                      className="flex-1 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold hover:bg-slate-200"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => hapusPhbi(item)}
                      className="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: STATUS & ALERT WA OTOMATIS INFAQ SANTRI */}
      {tab === "santri" && (
        <div className="space-y-3.5">
          <div className={`bg-white p-4 ${radius} border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3`}>
            <div className="flex flex-wrap items-center gap-2">
              <select value={filterKelas} onChange={(e) => setFilterKelas(e.target.value)} className="app-select px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                <option value="SEMUA">Semua Kelas</option>
                <option value="A">Kelas A</option>
                <option value="B">Kelas B</option>
                <option value="C">Kelas C</option>
              </select>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="app-select px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                <option value="SEMUA">Semua Status</option>
                <option value="BELUM">Belum Lunas</option>
                <option value="LUNAS">Lunas</option>
              </select>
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
                const lunas = s.statusInfaqBulanIni === "LUNAS";
                return (
                  <div key={s.id} className={`bg-white p-4 ${radius} border border-slate-200 shadow-sm flex items-center justify-between gap-3`}>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700">Kls {s.kelas}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${lunas ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                          {lunas ? "LUNAS" : "BELUM LUNAS"}
                        </span>
                      </div>
                      <p className="text-sm font-extrabold text-slate-900 truncate mt-1">{s.nama}</p>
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
                        onClick={() => toggleInfaqSantri(s)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                          lunas
                            ? "bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50"
                            : "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700"
                        }`}
                      >
                        {lunas ? "Tandai Belum" : "✓ Tandai Lunas"}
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

      {/* Fallback Manual WA Links Modal (ketika Token Bot WA belum diisi) */}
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
