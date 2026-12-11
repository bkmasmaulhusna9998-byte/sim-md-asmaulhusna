"use client";
import React, { useState } from "react";
import * as XLSX from "xlsx";
import {
  HARI_MINGGUAN,
  MATERI_JADWAL,
  SURAT_JUZ_30_DAN_UMUM,
  DOA_HARIAN_KELAS_A,
} from "@/lib/constants";
import { normalizeDriveImageUrl } from "@/lib/drive";

export default function RuangKelasWorkspace({
  kelas,
  data,
  onRefresh,
}: {
  kelas: "A" | "B" | "C";
  data: any;
  onRefresh: () => void;
}) {
  const [subMenu, setSubMenu] = useState<string>("presensi");
  const [tanggal, setTanggal] = useState<string>(new Date().toISOString().slice(0, 10));
  const [filterSubA, setFilterSubA] = useState<string>("SEMUA");
  const [savingId, setSavingId] = useState<number | null>(null);
  const [formState, setFormState] = useState<Record<number, any>>({});
  const [subKelasJadwal, setSubKelasJadwal] = useState<string>(kelas === "A" ? "A Kecil" : "UMUM");
  const [sheetUrl, setSheetUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [dokJudul, setDokJudul] = useState("");
  const [dokDesk, setDokDesk] = useState("");
  const [dokUrl, setDokUrl] = useState("");

  const radius = data?.sim?.borderRadius || "rounded-2xl";
  const latarClass =
    kelas === "A"
      ? data?.sim?.latarKelasA
      : kelas === "B"
      ? data?.sim?.latarKelasB
      : data?.sim?.latarKelasC;

  const santriKelas = (data?.santri || []).filter((s: any) => {
    if (s.kelas !== kelas) return false;
    if (kelas === "A" && filterSubA !== "SEMUA") {
      return (s.subKelas || "A Kecil") === filterSubA;
    }
    return true;
  });

  const hariNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const hariIni = hariNames[new Date(tanggal).getDay()] || "Senin";

  const getJadwalSantri = (subKelas?: string) => {
    const targetSub = kelas === "A" ? subKelas || "A Kecil" : "UMUM";
    const found = (data?.jadwal || []).find(
      (j: any) => j.kelas === kelas && j.subKelas === targetSub && j.hari === hariIni
    );
    if (found) return found.materi;
    return kelas === "C" ? "Hafalan Al-Quran" : "Iqra";
  };

  const updateRow = (santriId: number, patch: any) => {
    setFormState((prev) => ({
      ...prev,
      [santriId]: { ...(prev[santriId] || {}), ...patch },
    }));
  };

  const toggleBarisIqra = (santriId: number, baris: string) => {
    const cur = formState[santriId]?.iqraBaris || [];
    if (cur === "FULL") {
      updateRow(santriId, { iqraBaris: [baris] });
      return;
    }
    const arr: string[] = Array.isArray(cur) ? cur : [];
    const next = arr.includes(baris) ? arr.filter((b) => b !== baris) : [...arr, baris];
    updateRow(santriId, { iqraBaris: next });
  };

  const simpanPresensiSantri = async (s: any) => {
    setSavingId(s.id);
    const st = formState[s.id] || {};
    const jadwalMateri = getJadwalSantri(s.subKelas);

    await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "SAVE_PRESENSI_HARIAN",
        payload: {
          tanggal,
          santriId: s.id,
          kelas,
          statusHadir: st.statusHadir || "Masuk",
          jenisCapaian: jadwalMateri,
          iqraJilid: st.iqraJilid || "Iqra 1",
          iqraHalaman: st.iqraHalaman || "1",
          iqraBaris:
            st.iqraBaris === "FULL"
              ? "FULL 1 Halaman"
              : Array.isArray(st.iqraBaris)
              ? `Baris ${st.iqraBaris.join(",")}`
              : "",
          quranJuz: st.quranJuz || "Juz 30",
          quranSurat: st.quranSurat || "An-Naba",
          quranAyat: st.quranFull ? "FULL 1 Surat" : st.quranAyat || "1-5",
          doaAdab: st.doaAdab || "",
          catatanGuru: st.catatanGuru || "",
          poinInput: kelas === "B" ? st.poinInput || {} : null,
        },
      }),
    });

    setSavingId(null);
    onRefresh();
    alert(`Presensi & capaian ${s.nama} berhasil disimpan!`);
  };

  const downloadTemplateExcel = () => {
    const ws = XLSX.utils.json_to_sheet([
      {
        NIS: `${kelas}-001`,
        Nama_Santri: "Ahmad Fauzan",
        Sub_Kelas: kelas === "A" ? "A Kecil" : "Reguler",
        Nama_Orangtua: "Bapak Hendra",
        No_WA_Ortu: "081234567890",
        Username_Ortu: "fauzan01",
        Password_Ortu: "123456",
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
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const json: any[] = XLSX.utils.sheet_to_json(sheet);

    const rows = json.map((r) => ({
      nis: r.NIS || r.nis || "",
      nama: r.Nama_Santri || r.Nama || r.nama || "",
      subKelas: r.Sub_Kelas || r.sub_kelas || (kelas === "A" ? "A Kecil" : "Reguler"),
      namaOrtu: r.Nama_Orangtua || r.Orangtua || r.nama_ortu || "",
      noWaOrtu: r.No_WA_Ortu || "",
      usernameOrtu: r.Username_Ortu || "",
      passwordOrtu: String(r.Password_Ortu || "123456"),
    }));

    await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "IMPORT_SANTRI",
        payload: { kelas, rows },
      }),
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
      const csvUrl = match
        ? `https://docs.google.com/spreadsheets/d/${match[1]}/export?format=csv`
        : sheetUrl;
      const res = await fetch(csvUrl);
      const text = await res.text();
      const wb = XLSX.read(text, { type: "string" });
      const json: any[] = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);

      const rows = json.map((r) => ({
        nis: r.NIS || r.nis || "",
        nama: r.Nama_Santri || r.Nama || r.nama || "",
        subKelas: r.Sub_Kelas || (kelas === "A" ? "A Kecil" : "Reguler"),
        namaOrtu: r.Nama_Orangtua || r.Orangtua || "",
        usernameOrtu: r.Username_Ortu || "",
        passwordOrtu: String(r.Password_Ortu || "123456"),
      }));

      await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "IMPORT_SANTRI",
          payload: { kelas, rows },
        }),
      });
      onRefresh();
      alert(`Berhasil mengimpor ${rows.length} santri dari Google Sheets ke Kelas ${kelas}!`);
    } catch {
      alert("Gagal membaca Google Sheets. Pastikan akses link sudah diatur ke 'Siapa saja yang memiliki link dapat melihat'.");
    }
    setImporting(false);
  };

  const urutPoinB = [...santriKelas].sort((a, b) => (b.totalPoin || 0) - (a.totalPoin || 0));
  const top3Poin = urutPoinB.slice(0, 3);
  const top3Hadir = [...santriKelas]
    .sort((a, b) => (b.totalHadir || 0) - (a.totalHadir || 0))
    .slice(0, 3);
  const bottomThree = [...santriKelas]
    .sort((a, b) => (a.totalPoin || 0) - (b.totalPoin || 0))
    .slice(0, 3);

  const subMenus = [
    { id: "presensi", label: "1. Presensi & Capaian Harian" },
    ...(kelas === "B" ? [{ id: "klasemen", label: "2. Klasemen & Statistik Point" }] : []),
    { id: "jadwal", label: `${kelas === "B" ? "3" : "2"}. Atur Jadwal (Senin-Minggu)` },
    { id: "santri", label: `${kelas === "B" ? "4" : "3"}. Data Santri (Excel & Sheets)` },
    { id: "dokumentasi", label: `${kelas === "B" ? "5" : "4"}. Dokumentasi & Pengumuman` },
  ];

  return (
    <div className={`p-5 ${radius} ${latarClass} border border-slate-200 shadow-sm space-y-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#0F5132] text-white">
            Ruang Wali Kelas {kelas}
          </span>
          <h2 className="text-2xl font-bold text-[#0F4C5C] mt-1">
            Manajemen Kelas {kelas} {kelas === "B" ? "— Sistem Point & Prestasi" : ""}
          </h2>
        </div>

        <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200">
          <span className="text-xs font-semibold text-slate-500">Tanggal KBM ({hariIni}):</span>
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="text-sm font-bold text-[#0F5132] outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {subMenus.map((m) => (
          <button
            key={m.id}
            onClick={() => setSubMenu(m.id)}
            className={`px-4 py-3 text-left font-bold text-sm transition border ${radius} ${
              subMenu === m.id
                ? "bg-[#0F5132] text-white border-[#D4AF37] shadow-md"
                : "bg-white text-slate-700 border-slate-200 hover:border-[#0F5132]"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {subMenu === "presensi" && (
        <div className="space-y-4">
          {kelas === "A" && (
            <div className="flex gap-2">
              {["SEMUA", "A Kecil", "A Besar"].map((sub) => (
                <button
                  key={sub}
                  onClick={() => setFilterSubA(sub)}
                  className={`px-4 py-1.5 text-xs font-bold rounded-full border ${
                    filterSubA === sub
                      ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                      : "bg-white text-slate-600"
                  }`}
                >
                  {sub === "SEMUA" ? "Semua Kelas A" : `Kelas ${sub}`}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-3">
            {santriKelas.length === 0 ? (
              <div className="bg-white p-6 rounded-xl text-center text-slate-500 border">
                Belum ada santri di Kelas {kelas}. Silakan tambahkan di sub-menu <b>Data Santri</b>.
              </div>
            ) : (
              santriKelas.map((s: any, idx: number) => {
                const st = formState[s.id] || { statusHadir: "Masuk", poinInput: {} };
                const materiHariIni = getJadwalSantri(s.subKelas);
                const pIn = st.poinInput || {};

                const previewPoinB =
                  (st.statusHadir === "Masuk" ? 3 : 0) +
                  (pIn.menulis ? 10 : 0) +
                  (pIn.sholatRapih ? 5 : 0) +
                  (pIn.sholatBercanda ? -10 : 0) +
                  (pIn.bercandaBelajar ? -5 : 0);

                return (
                  <div
                    key={s.id}
                    className={`bg-white p-4 ${radius} border border-slate-200 shadow-sm space-y-3`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-bold text-[#0F5132] bg-emerald-50 px-2 py-0.5 rounded">
                          #{idx + 1} • {s.subKelas || `Kelas ${kelas}`}
                        </span>
                        <h3 className="text-lg font-bold text-slate-900">{s.nama}</h3>
                        <p className="text-xs text-slate-500">
                          Jadwal Hari Ini ({hariIni}): <b className="text-[#0F4C5C]">{materiHariIni}</b>
                          {kelas === "B" && (
                            <span className="ml-3 font-bold text-amber-700">
                              • Total Poin Akumulasi: {s.totalPoin || 0} pts
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: "Masuk", color: "bg-emerald-600 text-white" },
                          { label: "Izin", color: "bg-amber-500 text-white" },
                          { label: "Sakit", color: "bg-sky-600 text-white" },
                          { label: "Tanpa Keterangan", color: "bg-rose-600 text-white" },
                        ].map((opt) => {
                          const active = (st.statusHadir || "Masuk") === opt.label;
                          return (
                            <button
                              key={opt.label}
                              type="button"
                              onClick={() => updateRow(s.id, { statusHadir: opt.label })}
                              className={`px-3 py-2 text-xs font-bold rounded-lg border transition ${
                                active
                                  ? `${opt.color} border-transparent shadow`
                                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {kelas === "B" && (
                      <div className="bg-amber-50/70 border border-amber-200 p-3 rounded-xl space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-amber-900 uppercase">
                            Kolom Point Harian Kelas B (Kehadiran Masuk Otomatis +3)
                          </span>
                          <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#0F5132] text-[#D4AF37]">
                            Poin Hari Ini: {previewPoinB > 0 ? `+${previewPoinB}` : previewPoinB}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {[
                            { key: "menulis", label: "Menulis Rapih (+10)", pos: true },
                            { key: "sholatRapih", label: "Sholat Rapih (+5)", pos: true },
                            { key: "sholatBercanda", label: "Sholat Bercanda (-10)", pos: false },
                            { key: "bercandaBelajar", label: "Bercanda/Ganggu Belajar (-5)", pos: false },
                          ].map((item) => {
                            const checked = !!pIn[item.key];
                            return (
                              <button
                                key={item.key}
                                type="button"
                                onClick={() =>
                                  updateRow(s.id, {
                                    poinInput: { ...pIn, [item.key]: !checked },
                                  })
                                }
                                className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition ${
                                  checked
                                    ? item.pos
                                      ? "bg-emerald-700 text-white border-emerald-700"
                                      : "bg-rose-700 text-white border-rose-700"
                                    : "bg-white text-slate-700 border-slate-300"
                                }`}
                              >
                                {checked ? "✓ " : "+ "}
                                {item.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2.5">
                      {materiHariIni === "Libur" ? (
                        <p className="text-xs font-semibold text-slate-500">
                          Jadwal hari ini diatur <b>Libur</b>. Tidak ada input capaian belajar.
                        </p>
                      ) : materiHariIni === "Iqra" ? (
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={st.iqraJilid || "Iqra 1"}
                              onChange={(e) => updateRow(s.id, { iqraJilid: e.target.value })}
                              className="px-3 py-1.5 text-xs font-bold rounded-lg border bg-white"
                            >
                              {["Iqra 1", "Iqra 2", "Iqra 3", "Iqra 4", "Iqra 5", "Iqra 6"].map((iq) => (
                                <option key={iq} value={iq}>
                                  {iq}
                                </option>
                              ))}
                            </select>

                            <select
                              value={st.iqraHalaman || "1"}
                              onChange={(e) => updateRow(s.id, { iqraHalaman: e.target.value })}
                              className="px-3 py-1.5 text-xs font-bold rounded-lg border bg-white"
                            >
                              {Array.from({ length: 32 }, (_, i) => String(i + 1)).map((hal) => (
                                <option key={hal} value={hal}>
                                  Halaman {hal}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              onClick={() =>
                                updateRow(s.id, {
                                  iqraBaris: st.iqraBaris === "FULL" ? [] : "FULL",
                                })
                              }
                              className={`px-3 py-1.5 text-xs font-bold rounded-lg border ${
                                st.iqraBaris === "FULL"
                                  ? "bg-[#D4AF37] text-slate-900 border-[#D4AF37]"
                                  : "bg-white text-slate-700 border-slate-300"
                              }`}
                            >
                              ★ FULL 1 Halaman
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-500 mr-1">
                              Pilih Baris (1-8):
                            </span>
                            {["1", "2", "3", "4", "5", "6", "7", "8"].map((b) => {
                              const isSelected =
                                st.iqraBaris === "FULL" ||
                                (Array.isArray(st.iqraBaris) && st.iqraBaris.includes(b));
                              return (
                                <button
                                  key={b}
                                  type="button"
                                  onClick={() => toggleBarisIqra(s.id, b)}
                                  className={`w-7 h-7 text-xs font-bold rounded border ${
                                    isSelected
                                      ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                                      : "bg-white text-slate-700 border-slate-300"
                                  }`}
                                >
                                  {b}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : materiHariIni === "Hafalan Al-Quran" ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={st.quranJuz || "Juz 30"}
                            onChange={(e) => updateRow(s.id, { quranJuz: e.target.value })}
                            className="px-3 py-1.5 text-xs font-bold rounded-lg border bg-white"
                          >
                            {Array.from({ length: 30 }, (_, i) => `Juz ${i + 1}`).map((j) => (
                              <option key={j} value={j}>
                                {j}
                              </option>
                            ))}
                          </select>

                          <select
                            value={st.quranSurat || "An-Naba"}
                            onChange={(e) => updateRow(s.id, { quranSurat: e.target.value })}
                            className="px-3 py-1.5 text-xs font-bold rounded-lg border bg-white"
                          >
                            {SURAT_JUZ_30_DAN_UMUM.map((sr) => (
                              <option key={sr} value={sr}>
                                Surat {sr}
                              </option>
                            ))}
                          </select>

                          <input
                            type="text"
                            disabled={!!st.quranFull}
                            placeholder="Ayat (misal: 1-10)"
                            value={st.quranFull ? "FULL 1 SURAT" : st.quranAyat || ""}
                            onChange={(e) => updateRow(s.id, { quranAyat: e.target.value })}
                            className="px-3 py-1.5 text-xs rounded-lg border bg-white w-36"
                          />

                          <button
                            type="button"
                            onClick={() => updateRow(s.id, { quranFull: !st.quranFull })}
                            className={`px-3 py-1.5 text-xs font-bold rounded-lg border ${
                              st.quranFull
                                ? "bg-[#D4AF37] text-slate-900 border-[#D4AF37]"
                                : "bg-white text-slate-700 border-slate-300"
                            }`}
                          >
                            ★ FULL 1 Surat
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={st.doaAdab || DOA_HARIAN_KELAS_A[0]}
                            onChange={(e) => updateRow(s.id, { doaAdab: e.target.value })}
                            className="px-3 py-1.5 text-xs font-bold rounded-lg border bg-white"
                          >
                            {DOA_HARIAN_KELAS_A.map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            placeholder="Keterangan hafalan doa / adab..."
                            value={st.catatanGuru || ""}
                            onChange={(e) => updateRow(s.id, { catatanGuru: e.target.value })}
                            className="px-3 py-1.5 text-xs rounded-lg border bg-white flex-1 min-w-[200px]"
                          />
                        </div>
                      )}

                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={savingId === s.id}
                          onClick={() => simpanPresensiSantri(s)}
                          className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0F5132] text-white hover:bg-[#0c4228]"
                        >
                          {savingId === s.id ? "Menyimpan..." : "Simpan Presensi & Capaian"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {subMenu === "klasemen" && kelas === "B" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className={`bg-white p-4 ${radius} border-2 border-[#D4AF37]`}>
              <h3 className="font-bold text-sm text-[#0F5132] mb-2">
                🏆 Top 3 Point Terbesar
              </h3>
              {top3Poin.map((s: any, i: number) => (
                <div key={s.id} className="flex justify-between py-1.5 border-b last:border-0 text-sm">
                  <span>
                    <b>#{i + 1}</b> {s.nama}
                  </span>
                  <span className="font-bold text-emerald-700">{s.totalPoin || 0} pts</span>
                </div>
              ))}
            </div>

            <div className={`bg-white p-4 ${radius} border border-sky-200`}>
              <h3 className="font-bold text-sm text-[#0F4C5C] mb-2">
                ⭐ 1–3 Paling Sering Hadir
              </h3>
              {top3Hadir.map((s: any, i: number) => (
                <div key={s.id} className="flex justify-between py-1.5 border-b last:border-0 text-sm">
                  <span>
                    <b>#{i + 1}</b> {s.nama}
                  </span>
                  <span className="font-bold text-sky-700">
                    {s.totalHadir || 0}x Hadir ({s.totalPoin || 0} pts)
                  </span>
                </div>
              ))}
            </div>

            <div className={`bg-white p-4 ${radius} border border-rose-200`}>
              <h3 className="font-bold text-sm text-rose-700 mb-2">
                ⚠️ Bottom Three (Perlu Pendampingan)
              </h3>
              {bottomThree.map((s: any, i: number) => (
                <div key={s.id} className="flex justify-between py-1.5 border-b last:border-0 text-sm">
                  <span>
                    <b>#{i + 1}</b> {s.nama}
                  </span>
                  <span className="font-bold text-rose-600">{s.totalPoin || 0} pts</span>
                </div>
              ))}
            </div>
          </div>

          <div className={`bg-white p-4 ${radius} border border-slate-200`}>
            <h3 className="font-bold text-base text-[#0F4C5C] mb-3">
              Klasemen Point Keseluruhan Kelas B
            </h3>
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b bg-slate-50 text-slate-600">
                  <th className="p-2">Peringkat</th>
                  <th className="p-2">Nama Santri</th>
                  <th className="p-2">Total Hadir</th>
                  <th className="p-2">Total Point</th>
                </tr>
              </thead>
              <tbody>
                {urutPoinB.map((s: any, idx: number) => (
                  <tr key={s.id} className="border-b">
                    <td className="p-2 font-bold">#{idx + 1}</td>
                    <td className="p-2 font-semibold">{s.nama}</td>
                    <td className="p-2">{s.totalHadir || 0} hari</td>
                    <td className="p-2 font-extrabold text-[#0F5132]">{s.totalPoin || 0} pts</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subMenu === "jadwal" && (
        <div className={`bg-white p-5 ${radius} border border-slate-200 space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-base text-[#0F4C5C]">
              Pengaturan Jadwal Mingguan Kelas {kelas} (Senin – Minggu)
            </h3>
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
                    Jadwal {sub}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {HARI_MINGGUAN.map((hari) => {
              const current = (data?.jadwal || []).find(
                (j: any) =>
                  j.kelas === kelas &&
                  j.subKelas === (kelas === "A" ? subKelasJadwal : "UMUM") &&
                  j.hari === hari
              );
              return (
                <div key={hari} className="flex items-center justify-between p-3 rounded-xl border bg-slate-50">
                  <span className="font-bold text-sm text-slate-800">{hari}</span>
                  <select
                    value={current?.materi || (kelas === "C" ? "Hafalan Al-Quran" : "Iqra")}
                    onChange={async (e) => {
                      await fetch("/api/sim", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "SAVE_JADWAL",
                          payload: {
                            kelas,
                            subKelas: kelas === "A" ? subKelasJadwal : "UMUM",
                            hari,
                            materi: e.target.value,
                          },
                        }),
                      });
                      onRefresh();
                    }}
                    className="px-3 py-1.5 text-xs font-bold rounded-lg border bg-white text-[#0F5132]"
                  >
                    {MATERI_JADWAL.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subMenu === "santri" && (
        <div className={`bg-white p-5 ${radius} border border-slate-200 space-y-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-base text-[#0F4C5C]">
              Impor & Data Santri Kelas {kelas}
            </h3>
            <button
              type="button"
              onClick={downloadTemplateExcel}
              className="px-4 py-2 text-xs font-bold rounded-lg bg-[#D4AF37] text-slate-900"
            >
              ⬇ Download Template Excel Kelas {kelas}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border bg-slate-50 space-y-2">
              <p className="text-xs font-bold text-slate-700">1. Upload File Excel (.xlsx / .csv)</p>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                disabled={importing}
                onChange={handleUploadExcel}
                className="text-xs w-full bg-white p-2 rounded border"
              />
            </div>

            <div className="p-4 rounded-xl border bg-slate-50 space-y-2">
              <p className="text-xs font-bold text-slate-700">2. Impor via Link Google Sheets</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  className="text-xs flex-1 p-2 rounded border bg-white"
                />
                <button
                  type="button"
                  disabled={importing}
                  onClick={handleImportSheet}
                  className="px-3 py-2 text-xs font-bold rounded bg-[#0F4C5C] text-white"
                >
                  Impor
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-2 border">NIS</th>
                  <th className="p-2 border">Nama Santri</th>
                  <th className="p-2 border">Rombel</th>
                  <th className="p-2 border">Orangtua</th>
                  <th className="p-2 border">Username Ortu</th>
                </tr>
              </thead>
              <tbody>
                {santriKelas.map((s: any) => {
                  const akun = (data?.ortu || []).find((o: any) => o.santriId === s.id);
                  return (
                    <tr key={s.id}>
                      <td className="p-2 border">{s.nis}</td>
                      <td className="p-2 border font-bold">{s.nama}</td>
                      <td className="p-2 border">{s.subKelas}</td>
                      <td className="p-2 border">{s.namaOrtu}</td>
                      <td className="p-2 border font-mono text-[#0F5132]">{akun?.username || "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subMenu === "dokumentasi" && (
        <div className={`bg-white p-5 ${radius} border border-slate-200 space-y-4`}>
          <h3 className="font-bold text-base text-[#0F4C5C]">
            Dokumentasi Kegiatan & Pengumuman Kelas {kelas}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Judul Kegiatan..."
              value={dokJudul}
              onChange={(e) => setDokJudul(e.target.value)}
              className="p-2.5 text-sm border rounded-xl"
            />
            <input
              type="text"
              placeholder="Link Foto / Google Drive (Opsional)..."
              value={dokUrl}
              onChange={(e) => setDokUrl(e.target.value)}
              className="p-2.5 text-sm border rounded-xl"
            />
            <button
              type="button"
              onClick={async () => {
                if (!dokJudul) return;
                await fetch("/api/sim", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "SAVE_DOKUMENTASI",
                    payload: {
                      tanggal,
                      kelas,
                      judul: dokJudul,
                      deskripsi: dokDesk,
                      fotoUrl: normalizeDriveImageUrl(dokUrl),
                    },
                  }),
                });
                setDokJudul("");
                setDokDesk("");
                setDokUrl("");
                onRefresh();
              }}
              className="px-4 py-2.5 text-sm font-bold rounded-xl bg-[#0F5132] text-white"
            >
              Publikasikan ke Kelas {kelas}
            </button>
          </div>
          <textarea
            placeholder="Deskripsi kegiatan atau pengumuman khusus wali santri..."
            value={dokDesk}
            onChange={(e) => setDokDesk(e.target.value)}
            className="w-full p-2.5 text-sm border rounded-xl"
            rows={2}
          />
        </div>
      )}
    </div>
  );
}
