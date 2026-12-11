"use client";
import React, { useState } from "react";
import * as XLSX from "xlsx";
import {
  DAFTAR_FONT,
  PILIHAN_BENTUK,
  TEMA_LATAR_KELAS,
  DAFTAR_MENU_INTERNAL,
} from "@/lib/constants";

export default function MasterSimWorkspace({
  data,
  onRefresh,
}: {
  data: any;
  onRefresh: () => void;
}) {
  const [subMenu, setSubMenu] = useState<"desain" | "santri" | "staff">("desain");

  const sim = data?.sim || {};
  const [desain, setDesain] = useState<any>({
    namaMadrasah: sim.namaMadrasah || "MADRASAH ASMAUL HUSNA",
    subJudul: sim.subJudul || "Yayasan Pendidikan & Sosial Asmaul Husna",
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
    teksPromosiMasjid:
      sim.teksPromosiMasjid ||
      "Mari Dukung Program Pembangunan & Kemakmuran Masjid Asmaul Husna",
  });

  const [targetUploadKelas, setTargetUploadKelas] = useState<"A" | "B" | "C">("A");
  const [filterViewKelas, setFilterViewKelas] = useState<"A" | "B" | "C">("A");
  const [sheetLink, setSheetLink] = useState("");
  const [editSantriModal, setEditSantriModal] = useState<any>(null);

  const [staffForm, setStaffForm] = useState<any>({
    id: null,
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
  });

  const toggleMenuAkses = (menuId: string) => {
    const cur: string[] = staffForm.hakAksesMenu || [];
    const next = cur.includes(menuId) ? cur.filter((x) => x !== menuId) : [...cur, menuId];
    setStaffForm({ ...staffForm, hakAksesMenu: next });
  };

  const downloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([
      {
        NIS: `${targetUploadKelas}-001`,
        Nama_Santri: "Contoh Nama Santri",
        Sub_Kelas: targetUploadKelas === "A" ? "A Kecil" : "Reguler",
        Nama_Orangtua: "Nama Wali Santri",
        No_WA_Ortu: "08123456789",
        Username_Ortu: "santri01",
        Password_Ortu: "123456",
      },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Template_Kelas_${targetUploadKelas}`);
    XLSX.writeFile(wb, `Template_Santri_Kelas_${targetUploadKelas}.xlsx`);
  };

  const handleExcelFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf);
    const json: any[] = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
    const rows = json.map((r) => ({
      nis: r.NIS || "",
      nama: r.Nama_Santri || r.Nama || "",
      subKelas: r.Sub_Kelas || (targetUploadKelas === "A" ? "A Kecil" : "Reguler"),
      namaOrtu: r.Nama_Orangtua || r.Orangtua || "",
      noWaOrtu: r.No_WA_Ortu || "",
      usernameOrtu: r.Username_Ortu || "",
      passwordOrtu: String(r.Password_Ortu || "123456"),
    }));

    await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "IMPORT_SANTRI",
        payload: { kelas: targetUploadKelas, rows },
      }),
    });
    onRefresh();
    alert(`Berhasil upload ${rows.length} santri ke Kelas ${targetUploadKelas}!`);
  };

  const handleSheetUrl = async () => {
    if (!sheetLink) return;
    try {
      const match = sheetLink.match(/\/d\/([a-zA-Z0-9-_]+)/);
      const url = match
        ? `https://docs.google.com/spreadsheets/d/${match[1]}/export?format=csv`
        : sheetLink;
      const res = await fetch(url);
      const csv = await res.text();
      const wb = XLSX.read(csv, { type: "string" });
      const json: any[] = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
      const rows = json.map((r) => ({
        nis: r.NIS || "",
        nama: r.Nama_Santri || r.Nama || "",
        subKelas: r.Sub_Kelas || (targetUploadKelas === "A" ? "A Kecil" : "Reguler"),
        namaOrtu: r.Nama_Orangtua || r.Orangtua || "",
        usernameOrtu: r.Username_Ortu || "",
        passwordOrtu: String(r.Password_Ortu || "123456"),
      }));

      await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "IMPORT_SANTRI",
          payload: { kelas: targetUploadKelas, rows },
        }),
      });
      onRefresh();
      alert(`Berhasil impor ${rows.length} santri dari Google Sheets ke Kelas ${targetUploadKelas}!`);
    } catch {
      alert("Gagal mengimpor Google Sheet. Pastikan izin berbagi link diatur ke 'Siapa saja memiliki link'.");
    }
  };

  const santriFiltered = (data?.santri || []).filter((s: any) => s.kelas === filterViewKelas);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          { id: "desain", label: "1. Desain Aplikasi, Font, Logo & Tema Kelas" },
          { id: "santri", label: "2. Upload & Kelola Data Santri (A/B/C)" },
          { id: "staff", label: "3. Akun Guru, Pengurus & Hak Akses" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSubMenu(tab.id as any)}
            className={`p-4 rounded-2xl text-left font-bold text-sm border transition ${
              subMenu === tab.id
                ? "bg-[#0F5132] text-white border-[#D4AF37] shadow-md"
                : "bg-white text-slate-800 border-slate-200 hover:border-[#0F5132]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subMenu === "desain" && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
          <h2 className="text-xl font-bold text-[#0F4C5C]">
            Sub-Menu 1 — Desain Aplikasi, Logo Google Drive & Tema Latar per Kelas
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-600">Nama Madrasah</label>
              <input
                type="text"
                value={desain.namaMadrasah}
                onChange={(e) => setDesain({ ...desain, namaMadrasah: e.target.value })}
                className="w-full p-2.5 border rounded-xl text-sm mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Sub-Judul Yayasan</label>
              <input
                type="text"
                value={desain.subJudul}
                onChange={(e) => setDesain({ ...desain, subJudul: e.target.value })}
                className="w-full p-2.5 border rounded-xl text-sm mt-1"
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-xs font-bold text-slate-600">
                Link Logo Madrasah dari Google Drive (Otomatis Dikonversi)
              </label>
              <input
                type="text"
                placeholder="https://drive.google.com/file/d/1VXl6JB6YSox0y_3vB6bCtAujjW-jzoZy/view?usp=drive_link"
                value={desain.logoUrl}
                onChange={(e) => setDesain({ ...desain, logoUrl: e.target.value })}
                className="w-full p-2.5 border rounded-xl text-sm mt-1"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600">Warna Utama (Hijau Logo)</label>
              <input
                type="color"
                value={desain.warnaUtama}
                onChange={(e) => setDesain({ ...desain, warnaUtama: e.target.value })}
                className="w-full h-11 p-1 border rounded-xl mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Warna Aksen (Gold Logo)</label>
              <input
                type="color"
                value={desain.warnaAksen}
                onChange={(e) => setDesain({ ...desain, warnaAksen: e.target.value })}
                className="w-full h-11 p-1 border rounded-xl mt-1"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600">Jenis Huruf / Font (Diperbanyak)</label>
              <select
                value={desain.fontFamily}
                onChange={(e) => setDesain({ ...desain, fontFamily: e.target.value })}
                className="w-full p-2.5 border rounded-xl text-sm mt-1"
              >
                {DAFTAR_FONT.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600">Bentuk Komponen & Kartu</label>
              <select
                value={desain.borderRadius}
                onChange={(e) => setDesain({ ...desain, borderRadius: e.target.value })}
                className="w-full p-2.5 border rounded-xl text-sm mt-1"
              >
                {PILIHAN_BENTUK.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600">Tema Latar Khusus Kelas A</label>
              <select
                value={desain.latarKelasA}
                onChange={(e) => setDesain({ ...desain, latarKelasA: e.target.value })}
                className="w-full p-2.5 border rounded-xl text-sm mt-1"
              >
                {TEMA_LATAR_KELAS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600">Tema Latar Khusus Kelas B</label>
              <select
                value={desain.latarKelasB}
                onChange={(e) => setDesain({ ...desain, latarKelasB: e.target.value })}
                className="w-full p-2.5 border rounded-xl text-sm mt-1"
              >
                {TEMA_LATAR_KELAS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600">Tema Latar Khusus Kelas C</label>
              <select
                value={desain.latarKelasC}
                onChange={(e) => setDesain({ ...desain, latarKelasC: e.target.value })}
                className="w-full p-2.5 border rounded-xl text-sm mt-1"
              >
                {TEMA_LATAR_KELAS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600">
                Link Promosi SIM Masjid Asmaul Husna
              </label>
              <input
                type="text"
                value={desain.linkSimMasjid}
                onChange={(e) => setDesain({ ...desain, linkSimMasjid: e.target.value })}
                className="w-full p-2.5 border rounded-xl text-sm mt-1"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              await fetch("/api/sim", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "SAVE_DESAIN", payload: desain }),
              });
              onRefresh();
              alert("Desain aplikasi, logo, font, dan tema kelas berhasil diterapkan!");
            }}
            className="px-6 py-3 rounded-xl bg-[#0F5132] text-white font-bold text-sm hover:bg-[#0c4228]"
          >
            Simpan & Terapkan Tampilan
          </button>
        </div>
      )}

      {subMenu === "santri" && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#0F4C5C]">
                Sub-Menu 2 — Upload Data Santri & Kelola Akun Orangtua
              </h2>
              <p className="text-xs text-slate-500">
                Pilih kotak target kelas terlebih dahulu sebelum upload Excel atau Google Sheets.
              </p>
            </div>
            <button
              type="button"
              onClick={downloadTemplate}
              className="px-4 py-2.5 rounded-xl bg-[#D4AF37] text-slate-900 font-bold text-xs shadow-sm"
            >
              ⬇ Download Template Excel (Kelas {targetUploadKelas})
            </button>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase text-slate-600">
              Langkah 1: Pilih Kotak Tujuan Upload Data Santri
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(["A", "B", "C"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTargetUploadKelas(k)}
                  className={`p-3 rounded-xl font-bold text-sm border transition ${
                    targetUploadKelas === k
                      ? "bg-[#0F4C5C] text-white border-[#D4AF37] shadow"
                      : "bg-slate-50 text-slate-700 border-slate-200"
                  }`}
                >
                  Upload ke Kelas {k}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border bg-slate-50 space-y-2">
              <p className="text-xs font-bold text-[#0F5132]">
                Jalur A: Import via Link Google Sheets (Kelas {targetUploadKelas})
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Tempel link Google Sheets..."
                  value={sheetLink}
                  onChange={(e) => setSheetLink(e.target.value)}
                  className="flex-1 p-2 text-xs border rounded-lg bg-white"
                />
                <button
                  type="button"
                  onClick={handleSheetUrl}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0F5132] text-white"
                >
                  Import Sheets
                </button>
              </div>
            </div>

            <div className="p-4 rounded-xl border bg-slate-50 space-y-2">
              <p className="text-xs font-bold text-[#0F4C5C]">
                Jalur B: Upload File Excel (.xlsx / .csv) (Kelas {targetUploadKelas})
              </p>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleExcelFile}
                className="w-full p-2 text-xs border rounded-lg bg-white"
              />
            </div>
          </div>

          <div className="border-t pt-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-800">
                Daftar Santri & Akun Orangtua (Otomatis Terhubung ke Presensi):
              </span>
              <div className="flex gap-2">
                {(["A", "B", "C"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFilterViewKelas(k)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border ${
                      filterViewKelas === k
                        ? "bg-[#0F5132] text-white border-[#0F5132]"
                        : "bg-white text-slate-700 border-slate-300"
                    }`}
                  >
                    Data Santri Kelas {k}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="p-2.5 border">Nama Santri</th>
                    <th className="p-2.5 border">Rombel</th>
                    <th className="p-2.5 border">Orangtua</th>
                    <th className="p-2.5 border">Username Ortu</th>
                    <th className="p-2.5 border">Password Ortu</th>
                    <th className="p-2.5 border">Status Infaq</th>
                    <th className="p-2.5 border">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {santriFiltered.map((s: any) => {
                    const ortu = (data?.ortu || []).find((o: any) => o.santriId === s.id);
                    return (
                      <tr key={s.id} className="border-b">
                        <td className="p-2.5 border font-bold">{s.nama}</td>
                        <td className="p-2.5 border">{s.subKelas}</td>
                        <td className="p-2.5 border">{s.namaOrtu}</td>
                        <td className="p-2.5 border font-mono">{ortu?.username}</td>
                        <td className="p-2.5 border font-mono">{ortu?.password}</td>
                        <td className="p-2.5 border">
                          <span
                            className={`px-2 py-0.5 rounded font-bold ${
                              s.statusInfaqBulanIni === "LUNAS"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {s.statusInfaqBulanIni}
                          </span>
                        </td>
                        <td className="p-2.5 border space-x-2">
                          <button
                            type="button"
                            onClick={() =>
                              setEditSantriModal({
                                santriId: s.id,
                                nama: s.nama,
                                subKelas: s.subKelas,
                                namaOrtu: s.namaOrtu,
                                statusInfaqBulanIni: s.statusInfaqBulanIni,
                                username: ortu?.username || "",
                                password: ortu?.password || "123456",
                              })
                            }
                            className="px-2.5 py-1 rounded bg-sky-600 text-white font-bold"
                          >
                            Ubah Akun
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!confirm(`Hapus santri ${s.nama} dan akun orangtuanya?`)) return;
                              await fetch("/api/sim", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  action: "DELETE_SANTRI",
                                  payload: { santriId: s.id },
                                }),
                              });
                              onRefresh();
                            }}
                            className="px-2.5 py-1 rounded bg-rose-600 text-white font-bold"
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {editSantriModal && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-3">
                <h4 className="font-bold text-sm text-slate-900">
                  Edit Data Santri & Akun Orangtua: {editSantriModal.nama}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={editSantriModal.nama}
                    onChange={(e) => setEditSantriModal({ ...editSantriModal, nama: e.target.value })}
                    placeholder="Nama Santri"
                    className="p-2 text-xs border rounded bg-white"
                  />
                  <input
                    type="text"
                    value={editSantriModal.username}
                    onChange={(e) =>
                      setEditSantriModal({ ...editSantriModal, username: e.target.value })
                    }
                    placeholder="Username Ortu"
                    className="p-2 text-xs border rounded bg-white"
                  />
                  <input
                    type="text"
                    value={editSantriModal.password}
                    onChange={(e) =>
                      setEditSantriModal({ ...editSantriModal, password: e.target.value })
                    }
                    placeholder="Password Ortu"
                    className="p-2 text-xs border rounded bg-white"
                  />
                  <select
                    value={editSantriModal.statusInfaqBulanIni}
                    onChange={(e) =>
                      setEditSantriModal({
                        ...editSantriModal,
                        statusInfaqBulanIni: e.target.value,
                      })
                    }
                    className="p-2 text-xs border rounded bg-white"
                  >
                    <option value="BELUM">Infaq: BELUM LUNAS</option>
                    <option value="LUNAS">Infaq: LUNAS</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/sim", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "UPDATE_SANTRI_ORTU",
                          payload: editSantriModal,
                        }),
                      });
                      setEditSantriModal(null);
                      onRefresh();
                    }}
                    className="px-4 py-1.5 text-xs font-bold rounded bg-[#0F5132] text-white"
                  >
                    Simpan Perubahan
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditSantriModal(null)}
                    className="px-4 py-1.5 text-xs font-bold rounded bg-slate-300 text-slate-800"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {subMenu === "staff" && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <h2 className="text-xl font-bold text-[#0F4C5C]">
            Sub-Menu 3 — Pengaturan Akun Guru, Pengurus, Rekening/QRIS & Hak Akses Halaman
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="ID Tugas (misal: GURU-A / PENGURUS-1)"
              value={staffForm.idTugas}
              onChange={(e) => setStaffForm({ ...staffForm, idTugas: e.target.value })}
              className="p-2.5 text-sm border rounded-xl"
            />
            <input
              type="text"
              placeholder="Nama Ustadz / Ustadzah / Pengurus"
              value={staffForm.nama}
              onChange={(e) => setStaffForm({ ...staffForm, nama: e.target.value })}
              className="p-2.5 text-sm border rounded-xl"
            />
            <select
              value={staffForm.role}
              onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
              className="p-2.5 text-sm border rounded-xl"
            >
              <option value="GURU">GURU (Wali Kelas)</option>
              <option value="PENGURUS">PENGURUS</option>
              <option value="ADMIN">ADMIN</option>
              <option value="DEVELOPER">DEVELOPER</option>
            </select>

            <select
              value={staffForm.waliKelas}
              onChange={(e) => setStaffForm({ ...staffForm, waliKelas: e.target.value })}
              className="p-2.5 text-sm border rounded-xl"
            >
              <option value="">-- Bukan Wali Kelas --</option>
              <option value="A">Wali Kelas A</option>
              <option value="B">Wali Kelas B</option>
              <option value="C">Wali Kelas C</option>
            </select>
            <input
              type="text"
              placeholder="Username Login"
              value={staffForm.username}
              onChange={(e) => setStaffForm({ ...staffForm, username: e.target.value })}
              className="p-2.5 text-sm border rounded-xl"
            />
            <input
              type="text"
              placeholder="Password Login"
              value={staffForm.password}
              onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
              className="p-2.5 text-sm border rounded-xl"
            />
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border space-y-3">
            <p className="text-xs font-bold uppercase text-[#0F5132]">
              Pengaturan Rekening & QRIS Infaq Milik Akun Ini
            </p>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
              <input
                type="text"
                placeholder="Nama Bank (BSI/BRI)"
                value={staffForm.namaBank}
                onChange={(e) => setStaffForm({ ...staffForm, namaBank: e.target.value })}
                className="p-2 text-xs border rounded-lg bg-white"
              />
              <input
                type="text"
                placeholder="Nomor Rekening"
                value={staffForm.noRekening}
                onChange={(e) => setStaffForm({ ...staffForm, noRekening: e.target.value })}
                className="p-2 text-xs border rounded-lg bg-white"
              />
              <input
                type="text"
                placeholder="Atas Nama Rekening"
                value={staffForm.atasNama}
                onChange={(e) => setStaffForm({ ...staffForm, atasNama: e.target.value })}
                className="p-2 text-xs border rounded-lg bg-white"
              />
              <input
                type="number"
                placeholder="Nominal Infaq (Rp)"
                value={staffForm.nominalInfaq}
                onChange={(e) => setStaffForm({ ...staffForm, nominalInfaq: e.target.value })}
                className="p-2 text-xs border rounded-lg bg-white"
              />
              <input
                type="text"
                placeholder="Link Gambar QRIS (Drive/URL)"
                value={staffForm.qrisUrl}
                onChange={(e) => setStaffForm({ ...staffForm, qrisUrl: e.target.value })}
                className="p-2 text-xs border rounded-lg bg-white"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
            <p className="text-xs font-bold uppercase text-[#0F5132]">
              Tandai Halaman Mana Saja yang Boleh Dilihat Setelah Akun Ini Login:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
              {DAFTAR_MENU_INTERNAL.map((m) => {
                const checked = (staffForm.hakAksesMenu || []).includes(m.id);
                return (
                  <label
                    key={m.id}
                    className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs font-bold cursor-pointer ${
                      checked
                        ? "bg-[#0F5132] text-white border-[#0F5132]"
                        : "bg-white text-slate-700 border-slate-200"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMenuAkses(m.id)}
                    />
                    <span>{m.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              if (!staffForm.nama || !staffForm.username) {
                alert("Nama dan username wajib diisi.");
                return;
              }
              await fetch("/api/sim", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "SAVE_STAFF", payload: staffForm }),
              });
              setStaffForm({
                id: null,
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
              });
              onRefresh();
              alert("Akun guru/pengurus & hak akses halaman berhasil disimpan!");
            }}
            className="px-6 py-3 rounded-xl bg-[#0F5132] text-white font-bold text-sm"
          >
            Simpan Akun Guru / Pengurus
          </button>

          <div className="overflow-x-auto border-t pt-4">
            <table className="w-full text-xs text-left border">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-2 border">ID Tugas</th>
                  <th className="p-2 border">Nama</th>
                  <th className="p-2 border">Tugas / Wali Kelas</th>
                  <th className="p-2 border">Username</th>
                  <th className="p-2 border">Hak Akses Menu</th>
                  <th className="p-2 border">Rekening</th>
                  <th className="p-2 border">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {(data?.staff || []).map((st: any) => (
                  <tr key={st.id}>
                    <td className="p-2 border font-mono">{st.idTugas}</td>
                    <td className="p-2 border font-bold">{st.nama}</td>
                    <td className="p-2 border">
                      {st.role} {st.waliKelas ? `(Kelas ${st.waliKelas})` : ""}
                    </td>
                    <td className="p-2 border">{st.username}</td>
                    <td className="p-2 border">{st.hakAksesMenu}</td>
                    <td className="p-2 border">
                      {st.namaBank} {st.noRekening}
                    </td>
                    <td className="p-2 border space-x-2">
                      <button
                        type="button"
                        onClick={() =>
                          setStaffForm({
                            ...st,
                            password: "",
                            hakAksesMenu: JSON.parse(st.hakAksesMenu || '["1"]'),
                          })
                        }
                        className="px-2 py-1 rounded bg-sky-600 text-white font-bold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!confirm(`Hapus akun ${st.nama}?`)) return;
                          await fetch("/api/sim", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "DELETE_STAFF", payload: { id: st.id } }),
                          });
                          onRefresh();
                        }}
                        className="px-2 py-1 rounded bg-rose-600 text-white font-bold"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
