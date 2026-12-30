"use client";
import React, { useState } from "react";
import * as XLSX from "xlsx";
import { DAFTAR_FONT, PILIHAN_BENTUK, TEMA_LATAR_KELAS, DAFTAR_MENU_INTERNAL, SUB_KELAS_A_OPTIONS, normalizeSubKelasA, formatSubKelasALabel, compressSantriPhoto, getSantriInitials } from "@/lib/constants";
import { normalizeDriveImageUrl } from "@/lib/drive";
import { useToast } from "@/components/ToastSystem";
import LogoMadrasah from "@/components/LogoMadrasah";
import RoundedSelect from "@/components/RoundedSelect";
import JadwalKelasSection from "@/components/JadwalKelasSection";
import PembagianKelasAPanel from "@/components/PembagianKelasAPanel";

export default function MasterSimWorkspace({ data, onRefresh }: { data: any; onRefresh: () => void }) {
  const { notify, askConfirm } = useToast();
  const [subMenu, setSubMenu] = useState<"desain" | "santri" | "staff" | "jadwal">("desain");
  const [resetOrtuTarget, setResetOrtuTarget] = useState<any>(null);
  const [resetUsernameOpt, setResetUsernameOpt] = useState(false);
  const [resetTempPass, setResetTempPass] = useState("");
  const [resetResult, setResetResult] = useState<{ username: string; tempPassword: string } | null>(null);
  const sim = data?.sim || {};

  const [desain, setDesain] = useState<any>({
    namaMadrasah: sim.namaMadrasah || "MADRASAH ASMAUL HUSNA",
    subJudul: sim.subJudul || "Yayasan Pendidikan & Sosial Asmaul Husna",
    alamat: sim.alamat || "Kompleks Masjid Asmaul Husna, Subang, Jawa Barat",
    logoUrl: sim.logoUrl || "",
    warnaUtama: sim.warnaUtama || "#0F5132",
    warnaAksen: sim.warnaAksen || "#D4AF37",
    warnaKetiga: sim.warnaKetiga || "#0F4C5C",
    fontFamily: sim.fontFamily || "Plus Jakarta Sans",
    borderRadius: sim.borderRadius || "rounded-2xl",
    latarUmum: sim.latarUmum || "striping-gold-green",
    latarKelasA: sim.latarKelasA || "tema-hijau-lembut",
    latarKelasB: sim.latarKelasB || "tema-biru-emas",
    latarKelasC: sim.latarKelasC || "tema-emerald-klasik",
    linkSimMasjid: sim.linkSimMasjid || "#promosi-masjid",
    teksPromosiMasjid: sim.teksPromosiMasjid || "Mari Dukung Program Pembangunan & Kemakmuran Masjid Asmaul Husna",
  });

  const [targetUploadKelas, setTargetUploadKelas] = useState<"A" | "B" | "C">("A");
  const [filterViewKelas, setFilterViewKelas] = useState<"A" | "B" | "C">("A");
  const [cariSantri, setCariSantri] = useState("");
  const [filterSubKelasAMaster, setFilterSubKelasAMaster] = useState<"SEMUA" | "A Kecil" | "A Besar" | "BELUM">("SEMUA");
  const [showBagiAModal, setShowBagiAModal] = useState(false);

  const jumlahPerKelas = {
    A: (data?.santri || []).filter((s: any) => s.kelas === "A").length,
    B: (data?.santri || []).filter((s: any) => s.kelas === "B").length,
    C: (data?.santri || []).filter((s: any) => s.kelas === "C").length,
  };

  // Saat pilih kelas di menu atas upload, daftar kelas di bawah otomatis ikut terbuka!
  const pilihKelasSinkron = (k: "A" | "B" | "C") => {
    setTargetUploadKelas(k);
    setFilterViewKelas(k);
    setCariSantri("");
  };
  const [sheetLink, setSheetLink] = useState("");
  const [editSantriModal, setEditSantriModal] = useState<any>(null);

  const emptyStaff = {
    id: null as number | null,
    idTugas: "",
    nama: "",
    role: "GURU",
    waliKelas: "",
    username: "",
    password: "",
    hakAksesMenu: ["1", "2"],
    namaBank: "",
    noRekening: "",
    atasNama: "",
    nominalInfaq: 50000,
    qrisUrl: "",
  };
  const [staffForm, setStaffForm] = useState<any>(emptyStaff);

  const toggleMenuAkses = (menuId: string) => {
    const cur: string[] = staffForm.hakAksesMenu || [];
    const next = cur.includes(menuId) ? cur.filter((x) => x !== menuId) : [...cur, menuId];
    setStaffForm({ ...staffForm, hakAksesMenu: next });
  };

  const downloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([
      {
        NIS: `${targetUploadKelas}-001`, Nama_Santri: "Nama Santri",
        Sub_Kelas: targetUploadKelas === "A" ? "A Kecil" : "Reguler",
        Nama_Orangtua: "", No_WA_Ortu: "", Username_Ortu: "", Password_Ortu: "",
      },
    ]);
    ws["!cols"] = [{ wch: 12 }, { wch: 32 }, { wch: 14 }, { wch: 24 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Template_Kelas_${targetUploadKelas}`);
    XLSX.writeFile(wb, `Template_Santri_Kelas_${targetUploadKelas}.xlsx`);
    notify(`Template Excel Kelas ${targetUploadKelas} diunduh (username & password boleh kosong).`, "info");
  };

  const handleExcelFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { raw: false });
      const json: any[] = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "", raw: false });
      const rows = json.map((r) => ({
        nis: String(r.NIS || r.nis || "").trim(),
        nama: String(r.Nama_Santri || r.Nama || r.nama || "").trim(),
        subKelas: targetUploadKelas === "A" ? String(r.Sub_Kelas || r.sub_kelas || "").trim() : String(r.Sub_Kelas || r.sub_kelas || "Reguler").trim(),
        namaOrtu: String(r.Nama_Orangtua || r.Orangtua || "").trim(),
        noWaOrtu: String(r.No_WA_Ortu || r.no_wa_ortu || "").trim(),
        usernameOrtu: String(r.Username_Ortu || r.username_ortu || "").trim(),
        passwordOrtu: String(r.Password_Ortu || r.password_ortu || "").trim(),
      }));
      const res = await fetch("/api/sim", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "IMPORT_SANTRI", payload: { kelas: targetUploadKelas, rows } }),
      });
      const result = await res.json();
      if (result.ok) {
        onRefresh();
        notify(result.message || `${result.inserted || 0} santri diupload ke Kelas ${targetUploadKelas}.`, "success");
      } else {
        notify(result.error || "Gagal mengimpor Excel.", "error");
      }
    } catch {
      notify("Gagal membaca file Excel.", "error");
    }
    e.target.value = "";
  };

  const handleSheetUrl = async () => {
    if (!sheetLink) return;
    try {
      const match = sheetLink.match(/\/d\/([a-zA-Z0-9-_]+)/);
      const url = match ? `https://docs.google.com/spreadsheets/d/${match[1]}/export?format=csv` : sheetLink;
      const res = await fetch(url);
      const csv = await res.text();
      const wb = XLSX.read(csv, { type: "string", raw: false });
      const json: any[] = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "", raw: false });
      const rows = json.map((r) => ({
        nis: String(r.NIS || r.nis || "").trim(),
        nama: String(r.Nama_Santri || r.Nama || r.nama || "").trim(),
        subKelas: targetUploadKelas === "A" ? String(r.Sub_Kelas || "").trim() : String(r.Sub_Kelas || "Reguler").trim(),
        namaOrtu: String(r.Nama_Orangtua || r.Orangtua || "").trim(),
        noWaOrtu: String(r.No_WA_Ortu || "").trim(),
        usernameOrtu: String(r.Username_Ortu || "").trim(),
        passwordOrtu: String(r.Password_Ortu || "").trim(),
      }));
      const impRes = await fetch("/api/sim", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "IMPORT_SANTRI", payload: { kelas: targetUploadKelas, rows } }),
      });
      const result = await impRes.json();
      if (impRes.ok && result.ok) {
        setSheetLink("");
        onRefresh();
        notify(result.message || "Santri diimpor dari Google Sheets.", "success");
      } else {
        notify(result.error || "Gagal mengimpor Google Sheet.", "error");
      }
    } catch {
      notify("Gagal mengimpor Google Sheet. Pastikan izin berbagi dibuka.", "error");
    }
  };

  const handleResetAkunAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetOrtuTarget) return;
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "RESET_AKUN_ORTU",
        payload: { santriId: resetOrtuTarget.id, resetUsername: resetUsernameOpt, customPassword: resetTempPass },
      }),
    });
    const json = await res.json();
    if (json.ok) {
      setResetResult({ username: json.username, tempPassword: json.tempPassword });
      onRefresh();
      notify(json.message || "Akun ortu direset.", "success");
    } else {
      notify(json.error || "Gagal reset akun.", "error");
    }
  };

  const santriFiltered = (data?.santri || []).filter((s: any) => {
    if (s.kelas !== filterViewKelas) return false;
    if (filterViewKelas === "A" && filterSubKelasAMaster !== "SEMUA") {
      const norm = normalizeSubKelasA(s.subKelas);
      if (filterSubKelasAMaster === "BELUM" && norm !== "") return false;
      if (filterSubKelasAMaster !== "BELUM" && norm !== filterSubKelasAMaster) return false;
    }
    if (cariSantri.trim()) {
      const q = cariSantri.toLowerCase();
      return s.nama.toLowerCase().includes(q) || (s.namaOrtu || "").toLowerCase().includes(q) || (s.nis || "").toLowerCase().includes(q);
    }
    return true;
  });

  const countAKecilMaster = (data?.santri || []).filter((s: any) => s.kelas === "A" && normalizeSubKelasA(s.subKelas) === "A Kecil").length;
  const countABesarMaster = (data?.santri || []).filter((s: any) => s.kelas === "A" && normalizeSubKelasA(s.subKelas) === "A Besar").length;
  const countABelumMaster = (data?.santri || []).filter((s: any) => s.kelas === "A" && normalizeSubKelasA(s.subKelas) === "").length;

  const setQuickSubAMaster = async (s: any, target: "A Kecil" | "A Besar" | "") => {
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SET_SUB_KELAS_A", payload: { santriId: s.id, subKelas: target } }),
    });
    const json = await res.json();
    if (json.ok) {
      onRefresh();
      notify(`${s.nama} → ${target || "Belum Diatur"}.`, "success");
    } else {
      notify(json.error || "Gagal mengubah sub-kelas.", "error");
    }
  };

  const hapusSantri = async (s: any) => {
    const ok = await askConfirm({
      title: `Hapus Santri ${s.nama}?`,
      message: "Data santri dan akun login orangtua akan dihapus permanen.",
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    await fetch("/api/sim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "DELETE_SANTRI", payload: { santriId: s.id } }) });
    onRefresh();
    notify(`Santri ${s.nama} dihapus.`, "info");
  };

  const hapusStaff = async (st: any) => {
    const ok = await askConfirm({
      title: `Hapus Akun ${st.nama}?`,
      message: "Akun guru/pengurus ini tidak akan bisa login lagi ke Panel Internal.",
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    await fetch("/api/sim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "DELETE_STAFF", payload: { id: st.id } }) });
    onRefresh();
    notify(`Akun ${st.nama} dihapus.`, "info");
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {[
          { id: "desain", label: "1. Identitas, Logo & Tema" },
          { id: "santri", label: "2. Upload & Kelola Santri" },
          { id: "staff", label: "3. Akun Guru & Hak Akses" },
          { id: "jadwal", label: "4. Mapel & Jadwal Semua Kelas" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubMenu(tab.id as any)}
            className={`p-3.5 rounded-2xl text-center font-bold text-xs sm:text-sm border transition ${
              subMenu === tab.id ? "bg-[#0F5132] text-white border-[#D4AF37] shadow-md" : "bg-white text-slate-800 border-slate-200 hover:border-[#0F5132]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: DESAIN, LOGO & ALAMAT KOP SURAT */}
      {subMenu === "desain" && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await fetch("/api/sim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "SAVE_DESAIN", payload: desain }) });
            onRefresh();
            notify("Identitas, logo & tampilan aplikasi diperbarui.", "success");
          }}
          className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <LogoMadrasah logoUrl={desain.logoUrl} size={52} />
            <div>
              <h2 className="text-base sm:text-xl font-extrabold text-[#0F4C5C]">Identitas, Logo &amp; Tema Kelas</h2>
              <p className="text-xs text-slate-500">Logo bawaan otomatis menggunakan logo resmi Madrasah Asmaul Husna.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-xs font-bold text-slate-600">Nama Madrasah</label>
              <input type="text" value={desain.namaMadrasah} onChange={(e) => setDesain({ ...desain, namaMadrasah: e.target.value })} className="app-input w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm mt-1" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Sub-Judul Yayasan</label>
              <input type="text" value={desain.subJudul} onChange={(e) => setDesain({ ...desain, subJudul: e.target.value })} className="app-input w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm mt-1" />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-slate-600">Alamat Lengkap (Untuk Kop Surat Persetujuan Cetak)</label>
              <input type="text" value={desain.alamat} onChange={(e) => setDesain({ ...desain, alamat: e.target.value })} className="app-input w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm mt-1" />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-slate-600">Ganti Logo via URL/Drive (Kosongkan untuk pakai logo resmi bawaan)</label>
              <input type="text" placeholder="Kosongkan untuk logo resmi Madrasah Asmaul Husna" value={desain.logoUrl} onChange={(e) => setDesain({ ...desain, logoUrl: e.target.value })} className="app-input w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm mt-1" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Jenis Huruf / Font</label>
              <RoundedSelect
                className="w-full mt-1"
                value={desain.fontFamily}
                onChange={(val) => setDesain({ ...desain, fontFamily: val })}
                options={DAFTAR_FONT.map((f) => ({ value: f, label: f }))}
                searchable={false}
                ariaLabel="Jenis huruf atau font"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Bentuk Sudut Kartu</label>
              <RoundedSelect
                className="w-full mt-1"
                value={desain.borderRadius}
                onChange={(val) => setDesain({ ...desain, borderRadius: val })}
                options={PILIHAN_BENTUK.map((b) => ({ value: b.id, label: b.label }))}
                searchable={false}
                ariaLabel="Bentuk sudut kartu"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Tema Latar Kelas A</label>
              <RoundedSelect
                className="w-full mt-1"
                value={desain.latarKelasA}
                onChange={(val) => setDesain({ ...desain, latarKelasA: val })}
                options={TEMA_LATAR_KELAS.map((t) => ({ value: t.id, label: t.label }))}
                searchable={false}
                ariaLabel="Tema latar kelas A"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Tema Latar Kelas B</label>
              <RoundedSelect
                className="w-full mt-1"
                value={desain.latarKelasB}
                onChange={(val) => setDesain({ ...desain, latarKelasB: val })}
                options={TEMA_LATAR_KELAS.map((t) => ({ value: t.id, label: t.label }))}
                searchable={false}
                ariaLabel="Tema latar kelas B"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Tema Latar Kelas C</label>
              <RoundedSelect
                className="w-full mt-1"
                value={desain.latarKelasC}
                onChange={(val) => setDesain({ ...desain, latarKelasC: val })}
                options={TEMA_LATAR_KELAS.map((t) => ({ value: t.id, label: t.label }))}
                searchable={false}
                ariaLabel="Tema latar kelas C"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Teks Promosi Masjid</label>
              <input type="text" value={desain.teksPromosiMasjid} onChange={(e) => setDesain({ ...desain, teksPromosiMasjid: e.target.value })} className="app-input w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm mt-1" />
            </div>
          </div>

          <button type="submit" className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#0F5132] text-white font-bold text-sm shadow hover:bg-[#0c4228] transition">
            Simpan &amp; Terapkan Tampilan
          </button>
        </form>
      )}

      {/* TAB 2: SANTRI — BOX ROUNDED (bukan tabel Excel) */}
      {subMenu === "santri" && (
        <div className="space-y-4">
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-xl font-extrabold text-[#0F4C5C]">Upload Data Santri &amp; Akun Orangtua</h2>
                <p className="text-xs text-slate-500">Klik kelas di bawah — form upload & daftar santri di bawahnya otomatis ikut berubah.</p>
              </div>
              <button type="button" onClick={downloadTemplate} className="px-4 py-2.5 rounded-xl bg-[#D4AF37] text-slate-950 font-bold text-xs w-full sm:w-auto">
                ⬇ Template Excel (Kelas {targetUploadKelas})
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(["A", "B", "C"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => pilihKelasSinkron(k)}
                  className={`p-2.5 sm:p-3 rounded-xl font-bold text-xs sm:text-sm border transition flex items-center justify-center gap-1.5 ${
                    targetUploadKelas === k
                      ? "bg-[#0F4C5C] text-white border-[#D4AF37] shadow"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0F4C5C]"
                  }`}
                >
                  <span>Kelas {k}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    targetUploadKelas === k
                      ? "bg-[#D4AF37] text-slate-950"
                      : jumlahPerKelas[k] > 0
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-200 text-slate-600"
                  }`}>
                    {jumlahPerKelas[k]}
                  </span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                <p className="text-xs font-bold text-[#0F5132]">Import Google Sheets (Kelas {targetUploadKelas})</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input type="text" placeholder="Tempel link Google Sheets..." value={sheetLink} onChange={(e) => setSheetLink(e.target.value)} className="app-input flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white" />
                  <button type="button" onClick={handleSheetUrl} className="px-4 py-2 text-xs font-bold rounded-xl bg-[#0F5132] text-white">Import</button>
                </div>
              </div>
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                <p className="text-xs font-bold text-[#0F4C5C]">Upload Excel (.xlsx / .csv) (Kelas {targetUploadKelas})</p>
                <input type="file" accept=".xlsx,.xls,.csv" onChange={handleExcelFile} className="w-full p-2 text-xs border border-slate-200 rounded-xl bg-white" />
              </div>
            </div>
          </div>

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-[#0F4C5C]">
                  Data Santri Kelas {filterViewKelas}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Otomatis mengikuti pilihan kelas di menu upload atas • <b>{jumlahPerKelas[filterViewKelas]} santri</b> terdaftar
                </p>
              </div>
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200">
                A: {jumlahPerKelas.A} • B: {jumlahPerKelas.B} • C: {jumlahPerKelas.C}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex flex-wrap gap-1.5">
                {(["A", "B", "C"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => pilihKelasSinkron(k)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition inline-flex items-center gap-1.5 ${
                      filterViewKelas === k ? "bg-[#0F5132] text-white border-[#0F5132] shadow-sm" : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0F5132]"
                    }`}
                  >
                    <span>Kelas {k}</span>
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                      filterViewKelas === k ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-700"
                    }`}>
                      {jumlahPerKelas[k]}
                    </span>
                  </button>
                ))}
              </div>
              <input
                type="text"
                placeholder={`Cari santri Kelas ${filterViewKelas}...`}
                value={cariSantri}
                onChange={(e) => setCariSantri(e.target.value)}
                className="app-input px-3.5 py-2 text-xs border border-slate-200 rounded-xl w-full sm:w-64"
              />
            </div>

            {filterViewKelas === "A" && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-emerald-50/60 border border-emerald-200">
                <div className="flex flex-wrap gap-1.5">
                  {([
                    { id: "SEMUA", label: `Semua A (${jumlahPerKelas.A})` },
                    { id: "A Kecil", label: `A Kecil (${countAKecilMaster})` },
                    { id: "A Besar", label: `A Besar (${countABesarMaster})` },
                    { id: "BELUM", label: `Belum Diatur (${countABelumMaster})` },
                  ] as const).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilterSubKelasAMaster(f.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                        filterSubKelasAMaster === f.id
                          ? f.id === "BELUM" ? "bg-amber-600 text-white border-amber-600" : "bg-[#0F5132] text-white border-[#0F5132]"
                          : f.id === "BELUM" ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-white text-slate-600 border-slate-200"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setShowBagiAModal(true)}
                  className="px-3 py-1.5 rounded-xl bg-[#0F4C5C] text-white text-[11px] font-extrabold hover:opacity-90"
                >
                  ⇄ Atur Massal A Kecil / Besar
                </button>
              </div>
            )}

            {santriFiltered.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                {cariSantri.trim()
                  ? `Tidak ditemukan santri "${cariSantri}" di Kelas ${filterViewKelas}.`
                  : `Belum ada santri di Kelas ${filterViewKelas}. Gunakan form Upload di atas untuk menambahkan.`}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {santriFiltered.map((s: any) => {
                  const ortu = (data?.ortu || []).find((o: any) => o.santriId === s.id);
                  const lunas = s.statusInfaqBulanIni === "LUNAS";
                  return (
                    <div key={s.id} className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-sm font-extrabold text-slate-900 truncate">{s.nama}</h4>
                          <p className="text-[11px] text-slate-500">
                            {s.nis} • {s.kelas === "A" ? formatSubKelasALabel(s.subKelas) : s.subKelas} • Wali: {s.namaOrtu}
                          </p>
                          {s.kelas === "A" && (() => {
                            const normA = normalizeSubKelasA(s.subKelas);
                            return (
                              <div className="flex flex-wrap gap-1 mt-1.5">
                                {(["A Kecil", "A Besar"] as const).map((opt) => (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() => setQuickSubAMaster(s, normA === opt ? "" : opt)}
                                    className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold border transition ${
                                      normA === opt
                                        ? opt === "A Kecil"
                                          ? "bg-[#0F5132] text-white border-[#0F5132]"
                                          : "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                                        : "bg-white text-slate-500 border-slate-200 hover:border-slate-400"
                                    }`}
                                  >
                                    {normA === opt ? `✓ ${opt}` : opt}
                                  </button>
                                ))}
                              </div>
                            );
                          })()}
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${lunas ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                          {lunas ? "LUNAS" : "BELUM"}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 font-mono text-[#0F5132]">
                          User: <b>{ortu?.username || "-"}</b>
                        </span>
                        <span className={`px-2 py-0.5 rounded-lg border font-bold text-[10px] ${
                          Number(ortu?.wajibGantiPassword ?? 1) === 1
                            ? "bg-amber-50 border-amber-200 text-amber-800"
                            : "bg-emerald-50 border-emerald-200 text-emerald-800"
                        }`}>
                          {Number(ortu?.wajibGantiPassword ?? 1) === 1 ? "Pass: Default (Wajib Ganti)" : "Pass: Pribadi ✓"}
                        </span>
                        <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-600">
                          WA: {s.noWaOrtu || "—"}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditSantriModal({
                            santriId: s.id, kelas: s.kelas, nama: s.nama, subKelas: s.kelas === "A" ? normalizeSubKelasA(s.subKelas) : s.subKelas, namaOrtu: s.namaOrtu,
                            noWaOrtu: s.noWaOrtu || "", fotoUrl: s.fotoUrl || "", statusInfaqBulanIni: s.statusInfaqBulanIni,
                            username: ortu?.username || "", password: "",
                          })}
                          className="flex-1 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#0F4C5C] hover:border-[#0F4C5C]"
                        >
                          Edit Data &amp; Akun
                        </button>
                        <button
                          type="button"
                          onClick={() => { setResetOrtuTarget(s); setResetUsernameOpt(false); setResetTempPass(""); setResetResult(null); }}
                          className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold hover:bg-amber-100"
                        >
                          🔑 Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => hapusSantri(s)}
                          className="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {editSantriModal && (
            <div className="fixed inset-0 z-[90] bg-slate-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 animate-soft-fade">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch("/api/sim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "UPDATE_SANTRI_ORTU", payload: editSantriModal }) });
                  const json = await res.json();
                  if (json.ok) {
                    setEditSantriModal(null);
                    onRefresh();
                    notify("Data santri & akun wali diperbarui.", "success");
                  } else {
                    notify(json.error || "Gagal menyimpan perubahan.", "error");
                  }
                }}
                className="bg-white w-full max-w-lg rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-3.5 animate-modal-pop"
              >
                <h4 className="font-extrabold text-base text-[#0F4C5C]">Edit: {editSantriModal.nama}</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required type="text" value={editSantriModal.nama} onChange={(e) => setEditSantriModal({ ...editSantriModal, nama: e.target.value })} placeholder="Nama Santri" className="app-input px-3 py-2.5 text-xs border border-slate-200 rounded-xl" />
                  {editSantriModal.kelas === "A" ? (
                    <RoundedSelect
                      size="sm"
                      value={normalizeSubKelasA(editSantriModal.subKelas)}
                      onChange={(val) => setEditSantriModal({ ...editSantriModal, subKelas: val })}
                      options={[...SUB_KELAS_A_OPTIONS]}
                      searchable={false}
                      ariaLabel="Pilih sub kelas A"
                    />
                  ) : (
                    <input type="text" value={editSantriModal.subKelas} onChange={(e) => setEditSantriModal({ ...editSantriModal, subKelas: e.target.value })} placeholder="Sub-Kelas" className="app-input px-3 py-2.5 text-xs border border-slate-200 rounded-xl" />
                  )}
                  <input type="text" value={editSantriModal.namaOrtu} onChange={(e) => setEditSantriModal({ ...editSantriModal, namaOrtu: e.target.value })} placeholder="Nama Orangtua" className="app-input px-3 py-2.5 text-xs border border-slate-200 rounded-xl" />
                  <input type="text" value={editSantriModal.noWaOrtu} onChange={(e) => setEditSantriModal({ ...editSantriModal, noWaOrtu: e.target.value })} placeholder="No. WA Ortu (08xx)" className="app-input px-3 py-2.5 text-xs border border-slate-200 rounded-xl" />
                  <RoundedSelect
                    size="sm"
                    value={editSantriModal.statusInfaqBulanIni}
                    onChange={(val) => setEditSantriModal({ ...editSantriModal, statusInfaqBulanIni: val })}
                    options={[
                      { value: "BELUM", label: "Infaq: BELUM LUNAS" },
                      { value: "LUNAS", label: "Infaq: LUNAS" },
                    ]}
                    searchable={false}
                    ariaLabel="Status infaq santri"
                  />
                  <input type="text" value={editSantriModal.username} onChange={(e) => setEditSantriModal({ ...editSantriModal, username: e.target.value })} placeholder="Username Ortu" className="app-input px-3 py-2.5 text-xs border border-slate-200 rounded-xl font-mono" />
                  <input type="text" value={editSantriModal.password} onChange={(e) => setEditSantriModal({ ...editSantriModal, password: e.target.value })} placeholder="Password baru (kosong = tidak diubah)" className="app-input px-3 py-2.5 text-xs border border-slate-200 rounded-xl font-mono" />
                  <div className="sm:col-span-2 p-2.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                    {editSantriModal.fotoUrl ? (
                      <img
                        src={editSantriModal.fotoUrl.startsWith("data:image/") ? editSantriModal.fotoUrl : normalizeDriveImageUrl(editSantriModal.fotoUrl)}
                        alt="Foto Santri"
                        className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-[#0F5132] text-[#F3DC92] flex items-center justify-center text-xs font-extrabold shrink-0">
                        {getSantriInitials(editSantriModal.nama)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-bold text-slate-700">Foto Santri (Bintang Kesolehan)</p>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          try {
                            const url = await compressSantriPhoto(f);
                            setEditSantriModal((prev: any) => ({ ...prev, fotoUrl: url }));
                            notify("Foto siap disimpan.", "info");
                          } catch (err: any) {
                            notify(err?.message || "Gagal membaca foto.", "error");
                          }
                        }}
                        className="text-[11px] w-full mt-0.5"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button type="button" onClick={() => setEditSantriModal(null)} className="px-4 py-2.5 text-xs font-bold rounded-xl bg-slate-100 text-slate-700">Batal</button>
                  <button type="submit" className="px-5 py-2.5 text-xs font-bold rounded-xl bg-[#0F5132] text-white">Simpan</button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: AKUN GURU & HAK AKSES */}
      {subMenu === "staff" && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!staffForm.nama || !staffForm.username || !staffForm.idTugas) {
                notify("ID Tugas, Nama, dan Username wajib diisi.", "warning");
                return;
              }
              const res = await fetch("/api/sim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "SAVE_STAFF", payload: staffForm }) });
              const json = await res.json();
              if (json.ok) {
                setStaffForm(emptyStaff);
                onRefresh();
                notify("Akun guru/pengurus berhasil disimpan.", "success");
              } else {
                notify(json.error || "Gagal menyimpan akun (cek ID/username kembar).", "error");
              }
            }}
            className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4"
          >
            <h2 className="text-base sm:text-xl font-extrabold text-[#0F4C5C]">
              {staffForm.id ? "Edit Akun Guru / Pengurus" : "Tambah Akun Guru & Pengurus"}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input required type="text" placeholder="ID Tugas (misal: GURU-A)" value={staffForm.idTugas} onChange={(e) => setStaffForm({ ...staffForm, idTugas: e.target.value })} className="app-input px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
              <input required type="text" placeholder="Nama Ustadz / Pengurus" value={staffForm.nama} onChange={(e) => setStaffForm({ ...staffForm, nama: e.target.value })} className="app-input px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
              <RoundedSelect
                value={staffForm.role}
                onChange={(val) => setStaffForm({ ...staffForm, role: val })}
                options={[
                  { value: "GURU", label: "GURU (Wali Kelas)" },
                  { value: "PENGURUS", label: "PENGURUS" },
                  { value: "ADMIN", label: "ADMIN" },
                  { value: "DEVELOPER", label: "DEVELOPER" },
                ]}
                searchable={false}
                ariaLabel="Role akun staff"
              />
              <RoundedSelect
                value={staffForm.waliKelas}
                onChange={(val) => setStaffForm({ ...staffForm, waliKelas: val })}
                options={[
                  { value: "", label: "Bukan Wali Kelas" },
                  { value: "A", label: "Wali Kelas A" },
                  { value: "B", label: "Wali Kelas B" },
                  { value: "C", label: "Wali Kelas C" },
                ]}
                searchable={false}
                ariaLabel="Tugas wali kelas"
              />
              <input required type="text" placeholder="Username Login" value={staffForm.username} onChange={(e) => setStaffForm({ ...staffForm, username: e.target.value })} className="app-input px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
              <input type="text" placeholder={staffForm.id ? "Password baru (kosongkan jika tetap)" : "Password Login"} value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} className="app-input px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-2">
              <p className="text-xs font-extrabold uppercase text-[#0F5132]">Checklist Hak Akses Menu:</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {DAFTAR_MENU_INTERNAL.map((m) => {
                  const checked = (staffForm.hakAksesMenu || []).includes(m.id);
                  return (
                    <label key={m.id} className={`flex items-center gap-2 p-2.5 rounded-xl border text-[11px] font-bold cursor-pointer transition ${checked ? "bg-[#0F5132] text-white border-[#0F5132]" : "bg-white text-slate-700 border-slate-200"}`}>
                      <input type="checkbox" checked={checked} onChange={() => toggleMenuAkses(m.id)} className="accent-[#D4AF37]" />
                      <span className="truncate">{m.short}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="submit" className="px-6 py-3 rounded-2xl bg-[#0F5132] text-white font-bold text-sm shadow">
                Simpan Akun
              </button>
              {staffForm.id && (
                <button type="button" onClick={() => setStaffForm(emptyStaff)} className="px-5 py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold text-sm">
                  Batal Edit
                </button>
              )}
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(data?.staff || []).map((st: any) => (
              <div key={st.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600">{st.idTugas}</span>
                    <h4 className="text-sm font-extrabold text-slate-900 mt-1 truncate">{st.nama}</h4>
                    <p className="text-[11px] text-slate-500">
                      <b>{st.role}</b>{st.waliKelas ? ` • Wali Kelas ${st.waliKelas}` : ""} • User: <span className="font-mono">{st.username}</span>
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setStaffForm({ ...st, password: "", hakAksesMenu: JSON.parse(st.hakAksesMenu || '["1"]') })}
                    className="flex-1 py-2 rounded-xl bg-slate-100 text-[#0F4C5C] text-xs font-bold hover:bg-slate-200"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => hapusStaff(st)}
                    className="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subMenu === "jadwal" && (
        <JadwalKelasSection mode="admin" kelasAwal={filterViewKelas} data={data} onRefresh={onRefresh} />
      )}

      {showBagiAModal && (
        <div className="fixed inset-0 z-[94] bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4 animate-soft-fade">
          <div className="bg-slate-50 w-full max-w-5xl max-h-[92vh] rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-modal-pop">
            <div className="px-5 py-3.5 bg-gradient-to-r from-[#0F5132] to-[#0F4C5C] text-white flex items-center justify-between">
              <h4 className="font-extrabold text-sm sm:text-base">Pembagian Massal Kelas A Kecil &amp; A Besar</h4>
              <button type="button" onClick={() => setShowBagiAModal(false)} className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 font-bold">✕</button>
            </div>
            <div className="p-4 sm:p-5 overflow-y-auto">
              <PembagianKelasAPanel data={data} onRefresh={onRefresh} />
            </div>
          </div>
        </div>
      )}

      {resetOrtuTarget && (
        <div className="fixed inset-0 z-[95] bg-slate-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 animate-soft-fade">
          <form onSubmit={handleResetAkunAdmin} className="bg-white w-full max-w-md rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-3.5 animate-modal-pop">
            <h4 className="font-extrabold text-base text-[#0F4C5C]">Reset Akun Orang Tua</h4>
            <p className="text-xs text-slate-600">Santri: <b>{resetOrtuTarget.nama}</b> ({resetOrtuTarget.nis})</p>
            {resetResult ? (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs space-y-1 text-[#0F5132]">
                <p className="font-extrabold">Berhasil direset! Berikan ke orang tua:</p>
                <p>Username: <b className="font-mono">{resetResult.username}</b></p>
                <p>Password Sementara: <b className="font-mono">{resetResult.tempPassword}</b></p>
                <p className="text-[11px] text-slate-600 pt-1">Saat login berikutnya, orang tua wajib mengganti password pribadi.</p>
              </div>
            ) : (
              <>
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={resetUsernameOpt} onChange={(e) => setResetUsernameOpt(e.target.checked)} />
                  <span>Kembalikan username ke default NIS singkat</span>
                </label>
                <input
                  type="text"
                  placeholder="Password sementara (kosong = 123456)"
                  value={resetTempPass}
                  onChange={(e) => setResetTempPass(e.target.value)}
                  className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl font-mono"
                />
              </>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setResetOrtuTarget(null)} className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-100 text-slate-700">Tutup</button>
              {!resetResult && <button type="submit" className="px-5 py-2 text-xs font-bold rounded-xl bg-[#D4AF37] text-slate-950">Reset Sekarang</button>}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
