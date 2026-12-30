"use client";
import React, { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { formatSubKelasALabel, normalizeSubKelasA } from "@/lib/constants";
import { useToast } from "@/components/ToastSystem";

export default function PembagianKelasAPanel({
  data,
  staffUser,
  onRefresh,
}: {
  data: any;
  staffUser?: any;
  onRefresh: () => void;
}) {
  const { notify } = useToast();
  const [cari, setCari] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const actorStaffId = Number(staffUser?.id || 0);

  const allKelasA = useMemo(() => {
    return (data?.santri || [])
      .filter((s: any) => String(s.kelas || "").toUpperCase() === "A")
      .sort((a: any, b: any) => String(a.nis || "").localeCompare(String(b.nis || ""), "id", { numeric: true }) || String(a.nama || "").localeCompare(String(b.nama || ""), "id"));
  }, [data?.santri]);

  const filterMatch = (s: any) => {
    const q = cari.trim().toLowerCase();
    if (!q) return true;
    return (
      String(s.nama || "").toLowerCase().includes(q) ||
      String(s.nis || "").toLowerCase().includes(q) ||
      String(s.namaOrtu || "").toLowerCase().includes(q)
    );
  };

  const listKecilAll = useMemo(() => allKelasA.filter((s: any) => normalizeSubKelasA(s.subKelas) === "A Kecil"), [allKelasA]);
  const listBesarAll = useMemo(() => allKelasA.filter((s: any) => normalizeSubKelasA(s.subKelas) === "A Besar"), [allKelasA]);
  const listBelumAll = useMemo(() => allKelasA.filter((s: any) => normalizeSubKelasA(s.subKelas) === ""), [allKelasA]);

  const listKecil = listKecilAll.filter(filterMatch);
  const listBesar = listBesarAll.filter(filterMatch);
  const listBelum = listBelumAll.filter(filterMatch);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectGroup = (items: any[]) => {
    const ids = items.map((x) => Number(x.id));
    const allChecked = ids.length > 0 && ids.every((id) => selectedIds.includes(id));
    if (allChecked) {
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
    }
  };

  const setSingleSubKelas = async (s: any, target: "A Kecil" | "A Besar" | "") => {
    setBusyId(Number(s.id));
    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SET_SUB_KELAS_A",
          payload: {
            santriId: s.id,
            subKelas: target,
            actorStaffId,
          },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setSelectedIds((prev) => prev.filter((id) => id !== Number(s.id)));
        onRefresh();
        notify(
          target
            ? `${s.nama} dimasukkan ke ${target}.`
            : `${s.nama} dikembalikan ke Belum Diatur.`,
          "success"
        );
      } else {
        notify(json.error || "Gagal memindahkan santri.", "error");
      }
    } catch {
      notify("Koneksi gagal saat menyimpan pembagian kelas.", "error");
    }
    setBusyId(null);
  };

  const setBulkSubKelas = async (target: "A Kecil" | "A Besar" | "", idsOverride?: number[]) => {
    const ids = idsOverride ?? selectedIds;
    if (ids.length === 0) return;
    setBulkBusy(true);
    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "BULK_SET_SUB_KELAS_A",
          payload: {
            santriIds: ids,
            subKelas: target,
            actorStaffId,
          },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setSelectedIds([]);
        onRefresh();
        notify(
          json.message ||
            `${json.updated || ids.length} santri dipindahkan ke ${target || "Belum Diatur"}.`,
          "success"
        );
      } else {
        notify(json.error || "Gagal memindahkan santri secara massal.", "error");
      }
    } catch {
      notify("Koneksi gagal saat menyimpan pembagian massal.", "error");
    }
    setBulkBusy(false);
  };

  const exportPembagianExcel = () => {
    const ordered = [...listKecilAll, ...listBesarAll, ...listBelumAll];
    const rows = ordered.map((s: any, idx: number) => ({
      No: idx + 1,
      NIS: s.nis || "",
      Nama_Santri: s.nama || "",
      Sub_Kelas: formatSubKelasALabel(s.subKelas),
      Nama_Orangtua: s.namaOrtu || "",
      No_WA_Ortu: s.noWaOrtu || "",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws["!cols"] = [{ wch: 5 }, { wch: 11 }, { wch: 36 }, { wch: 15 }, { wch: 24 }, { wch: 18 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Pembagian_Kelas_A");
    XLSX.writeFile(wb, "Pembagian_Santri_Kelas_A_Kecil_Besar.xlsx");
    notify(`File Excel pembagian (${rows.length} santri) berhasil diunduh.`, "success");
  };

  const renderCheckAllBtn = (items: any[]) => {
    if (items.length === 0) return null;
    const allChecked = items.every((x) => selectedIds.includes(Number(x.id)));
    return (
      <button
        type="button"
        onClick={() => toggleSelectGroup(items)}
        className="px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white border border-slate-200 text-[10px] font-bold text-slate-700"
      >
        {allChecked ? "Batal Semua" : "Pilih Semua"}
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header & Ringkasan */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200">
              Khusus Kelas A
            </span>
            <h3 className="font-extrabold text-base sm:text-lg text-[#0F4C5C] mt-1">
              Atur Pembagian Santri: A Kecil &amp; A Besar
            </h3>
            <p className="text-xs text-slate-500">
              Pilih satu-satu dengan tombol cepat atau centang beberapa nama santri sekaligus untuk dipindahkan. Perubahan langsung terhubung ke Presensi, Jadwal, Rekap Bulanan &amp; Portal Orang Tua.
            </p>
          </div>
          <button
            type="button"
            disabled={allKelasA.length === 0}
            onClick={exportPembagianExcel}
            className="px-3.5 py-2 rounded-xl bg-emerald-50 text-[#0F5132] border border-emerald-200 text-xs font-bold hover:bg-emerald-100 disabled:opacity-50 shrink-0 self-start sm:self-center"
          >
            ⬇ Export Excel Pembagian
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-center sm:text-left">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">A Kecil</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#0F5132]">{listKecilAll.length}</p>
            <p className="text-[10px] text-emerald-700/80">santri</p>
          </div>
          <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200 text-center sm:text-left">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F4C5C]">A Besar</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#0F4C5C]">{listBesarAll.length}</p>
            <p className="text-[10px] text-[#0F4C5C]/80">santri</p>
          </div>
          <div className={`p-3 rounded-2xl border text-center sm:text-left ${
            listBelumAll.length > 0 ? "bg-amber-50 border-amber-300" : "bg-slate-50 border-slate-200"
          }`}>
            <p className={`text-[10px] font-bold uppercase tracking-wider ${listBelumAll.length > 0 ? "text-amber-800" : "text-slate-500"}`}>
              Belum Diatur
            </p>
            <p className={`text-xl sm:text-2xl font-extrabold ${listBelumAll.length > 0 ? "text-amber-900" : "text-slate-500"}`}>
              {listBelumAll.length}
            </p>
            <p className="text-[10px] text-slate-500">
              {listBelumAll.length > 0 ? "perlu dibagi" : "semua terbagi ✓"}
            </p>
          </div>
        </div>

        <input
          type="text"
          placeholder="Cari nama santri, NIS, atau nama orang tua di seluruh Kelas A..."
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          className="app-input w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50"
        />
      </div>

      {/* Bar Aksi Massal saat ada santri yang dicentang */}
      {selectedIds.length > 0 && (
        <div className="sticky top-16 z-30 bg-[#0F3D2E] text-white p-3.5 rounded-2xl shadow-lg border border-[#D4AF37]/70 flex flex-wrap items-center justify-between gap-2.5">
          <div className="text-xs font-extrabold">
            {selectedIds.length} santri dipilih — pindahkan ke:
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => setBulkSubKelas("A Kecil")}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-400 text-[#0F2F1E] text-xs font-extrabold hover:brightness-95 disabled:opacity-60"
            >
              {bulkBusy ? "..." : "→ A Kecil"}
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => setBulkSubKelas("A Besar")}
              className="px-3.5 py-1.5 rounded-xl bg-sky-300 text-[#0B2D39] text-xs font-extrabold hover:brightness-95 disabled:opacity-60"
            >
              {bulkBusy ? "..." : "→ A Besar"}
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => setBulkSubKelas("")}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold disabled:opacity-60"
            >
              ↺ Belum Diatur
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-3 py-1.5 rounded-xl bg-rose-500/25 hover:bg-rose-500/40 text-rose-100 text-xs font-bold"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {allKelasA.length === 0 ? (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
          Belum ada data santri di Kelas A. Tambahkan atau impor file Excel lewat tab <b>Data Santri</b> terlebih dahulu.
        </div>
      ) : (
        <>
          {/* Panel Belum Diatur */}
          {listBelumAll.length > 0 && (
            <div className="bg-amber-50/70 border border-amber-300 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-extrabold text-sm text-amber-950">
                    Santri Belum Diatur Sub-Kelas ({listBelum.length})
                  </h4>
                  <p className="text-[11px] text-amber-800">
                    Klik <b>A Kecil</b> atau <b>A Besar</b> di samping masing-masing nama, atau centang beberapa nama lalu pindahkan sekaligus.
                  </p>
                </div>
                {renderCheckAllBtn(listBelum)}
              </div>

              {listBelum.length === 0 ? (
                <p className="text-xs text-amber-800/80 py-2">Tidak ada santri belum diatur yang cocok dengan pencarian.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {listBelum.map((s: any) => {
                    const checked = selectedIds.includes(Number(s.id));
                    const isBusy = busyId === Number(s.id);
                    return (
                      <div
                        key={s.id}
                        className={`p-3 rounded-xl bg-white border flex items-center justify-between gap-2 transition ${
                          checked ? "border-[#0F5132] ring-2 ring-[#0F5132]/15" : "border-amber-200"
                        }`}
                      >
                        <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelect(Number(s.id))}
                            className="w-4 h-4 accent-[#0F5132] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 truncate">{s.nama}</p>
                            <p className="text-[10px] text-slate-500 font-mono truncate">
                              {s.nis}{s.namaOrtu ? ` • ${s.namaOrtu}` : ""}
                            </p>
                          </div>
                        </label>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy || bulkBusy}
                            onClick={() => setSingleSubKelas(s, "A Kecil")}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[10px] font-extrabold hover:bg-emerald-700 disabled:opacity-50"
                          >
                            A Kecil
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || bulkBusy}
                            onClick={() => setSingleSubKelas(s, "A Besar")}
                            className="px-2.5 py-1.5 rounded-lg bg-[#0F4C5C] text-white text-[10px] font-extrabold hover:opacity-90 disabled:opacity-50"
                          >
                            A Besar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Dua Kolom: A Kecil vs A Besar */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Kolom A Kecil */}
            <div className="bg-white border-2 border-emerald-200 rounded-2xl overflow-hidden shadow-sm flex flex-col">
              <div className="px-4 py-3 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between gap-2">
                <div>
                  <h4 className="font-extrabold text-sm text-[#0F5132]">
                    Santri Kelas A Kecil ({listKecil.length})
                  </h4>
                  <p className="text-[10px] text-emerald-700">Kelompok usia / tingkat dasar Kelas A</p>
                </div>
                {renderCheckAllBtn(listKecil)}
              </div>
              <div className="p-3 space-y-2 max-h-[520px] overflow-y-auto">
                {listKecil.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">Belum ada santri di A Kecil.</p>
                ) : (
                  listKecil.map((s: any, idx: number) => {
                    const checked = selectedIds.includes(Number(s.id));
                    const isBusy = busyId === Number(s.id);
                    return (
                      <div
                        key={s.id}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition ${
                          checked ? "bg-emerald-50/70 border-[#0F5132]" : "bg-slate-50/70 border-slate-200"
                        }`}
                      >
                        <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelect(Number(s.id))}
                            className="w-4 h-4 accent-[#0F5132] shrink-0"
                          />
                          <span className="text-[10px] font-bold text-slate-400 w-5 shrink-0">{idx + 1}.</span>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 truncate">{s.nama}</p>
                            <p className="text-[10px] text-slate-500 font-mono truncate">{s.nis}</p>
                          </div>
                        </label>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy || bulkBusy}
                            onClick={() => setSingleSubKelas(s, "A Besar")}
                            className="px-2.5 py-1 rounded-lg bg-[#0F4C5C] text-white text-[10px] font-bold hover:opacity-90 disabled:opacity-50"
                            title="Pindahkan ke A Besar"
                          >
                            A Besar →
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || bulkBusy}
                            onClick={() => setSingleSubKelas(s, "")}
                            className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-amber-800 hover:border-amber-300 text-[11px] font-bold disabled:opacity-50"
                            title="Kembalikan ke Belum Diatur"
                          >
                            ↺
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Kolom A Besar */}
            <div className="bg-white border-2 border-sky-200 rounded-2xl overflow-hidden shadow-sm flex flex-col">
              <div className="px-4 py-3 bg-sky-50 border-b border-sky-200 flex items-center justify-between gap-2">
                <div>
                  <h4 className="font-extrabold text-sm text-[#0F4C5C]">
                    Santri Kelas A Besar ({listBesar.length})
                  </h4>
                  <p className="text-[10px] text-[#0F4C5C]/80">Kelompok lanjutan / usia lebih besar Kelas A</p>
                </div>
                {renderCheckAllBtn(listBesar)}
              </div>
              <div className="p-3 space-y-2 max-h-[520px] overflow-y-auto">
                {listBesar.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">Belum ada santri di A Besar.</p>
                ) : (
                  listBesar.map((s: any, idx: number) => {
                    const checked = selectedIds.includes(Number(s.id));
                    const isBusy = busyId === Number(s.id);
                    return (
                      <div
                        key={s.id}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition ${
                          checked ? "bg-sky-50/70 border-[#0F4C5C]" : "bg-slate-50/70 border-slate-200"
                        }`}
                      >
                        <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelect(Number(s.id))}
                            className="w-4 h-4 accent-[#0F4C5C] shrink-0"
                          />
                          <span className="text-[10px] font-bold text-slate-400 w-5 shrink-0">{idx + 1}.</span>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 truncate">{s.nama}</p>
                            <p className="text-[10px] text-slate-500 font-mono truncate">{s.nis}</p>
                          </div>
                        </label>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy || bulkBusy}
                            onClick={() => setSingleSubKelas(s, "A Kecil")}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700 disabled:opacity-50"
                            title="Pindahkan ke A Kecil"
                          >
                            ← A Kecil
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || bulkBusy}
                            onClick={() => setSingleSubKelas(s, "")}
                            className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-amber-800 hover:border-amber-300 text-[11px] font-bold disabled:opacity-50"
                            title="Kembalikan ke Belum Diatur"
                          >
                            ↺
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
