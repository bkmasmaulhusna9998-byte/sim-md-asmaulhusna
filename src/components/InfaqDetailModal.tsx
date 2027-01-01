"use client";
import React, { useState } from "react";
import RoundedSelect from "@/components/RoundedSelect";
import {
  METODE_INFAQ,
  formatBulanIndo,
  formatRupiah,
  formatTanggalIndo,
  getCurrentMonthWib,
  getTodayWib,
} from "@/lib/constants";
import { useToast } from "@/components/ToastSystem";

export interface InfaqEditTarget {
  santri: any;
  bulan: string;
  defaultNominal: number;
  status: "LUNAS" | "BELUM";
  tanggalBayar: string;
  nominal: number;
  metode: string;
  catatan: string;
}

export default function InfaqDetailModal({
  target,
  updatedBy,
  onClose,
  onSaved,
}: {
  target: InfaqEditTarget;
  updatedBy: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { notify } = useToast();
  const todayWib = getTodayWib();
  const isPrevMonth = target.bulan < getCurrentMonthWib();
  const [status, setStatus] = useState<"LUNAS" | "BELUM">(target.status);
  const [tanggalBayar, setTanggalBayar] = useState<string>(
    target.tanggalBayar || todayWib
  );
  const [nominal, setNominal] = useState<string>(
    String(target.nominal > 0 ? target.nominal : target.defaultNominal || 50000)
  );
  const [metode, setMetode] = useState<string>(target.metode || "Tunai");
  const [catatan, setCatatan] = useState<string>(target.catatan || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_STATUS_INFAQ_SANTRI",
          payload: {
            santriId: target.santri.id,
            bulan: target.bulan,
            statusInfaqBulanIni: status,
            tanggalBayar: status === "LUNAS" ? tanggalBayar || getTodayWib() : "",
            nominal: status === "LUNAS" ? Number(nominal || 0) : 0,
            metode: status === "LUNAS" ? metode : "",
            catatan: catatan.trim(),
            updatedBy,
          },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        notify(
          status === "LUNAS"
            ? `${target.santri.nama} tercatat LUNAS (${formatRupiah(nominal)}) tgl ${tanggalBayar}.`
            : `Status infaq ${target.santri.nama} diubah ke BELUM LUNAS.`,
          status === "LUNAS" ? "success" : "warning",
          "Data Infaq Tersimpan"
        );
        onSaved();
        onClose();
      } else {
        notify(json.error || "Gagal menyimpan data infaq.", "error");
      }
    } catch {
      notify("Koneksi gagal saat menyimpan data infaq.", "error");
    }
    setSaving(false);
  };

  return (
    <div className="no-print fixed inset-0 z-[120] bg-slate-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-2.5 sm:p-4 animate-soft-fade">
      <form
        onSubmit={handleSave}
        className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-modal-pop"
      >
        <div className="px-5 py-4 bg-gradient-to-r from-[#0F5132] to-[#0F4C5C] text-white flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#E6C768]">
              {isPrevMonth ? "Pelunasan Bulan Sebelumnya" : "Catat Pembayaran"} • {formatBulanIndo(target.bulan)}
            </p>
            <h3 className="text-base font-extrabold truncate">{target.santri.nama}</h3>
            <p className="text-[11px] text-emerald-100">
              Kelas {target.santri.kelas} • Wali: {target.santri.namaOrtu}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center font-bold shrink-0"
          >
            ✕
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          <div>
            <label className="text-xs font-bold text-slate-700">Status Pembayaran ({formatBulanIndo(target.bulan)})</label>
            <div className="grid grid-cols-2 gap-2 mt-1.5">
              <button
                type="button"
                onClick={() => setStatus("LUNAS")}
                className={`py-2.5 rounded-2xl text-xs font-extrabold border transition ${
                  status === "LUNAS"
                    ? "bg-[#0F5132] text-white border-[#0F5132] shadow-sm"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:border-[#0F5132]"
                }`}
              >
                ✓ LUNAS
              </button>
              <button
                type="button"
                onClick={() => setStatus("BELUM")}
                className={`py-2.5 rounded-2xl text-xs font-extrabold border transition ${
                  status === "BELUM"
                    ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:border-amber-400"
                }`}
              >
                BELUM LUNAS
              </button>
            </div>
          </div>

          {status === "LUNAS" && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <label className="text-xs font-bold text-slate-700">Tanggal Bayar</label>
                    {tanggalBayar !== todayWib && (
                      <button
                        type="button"
                        onClick={() => setTanggalBayar(todayWib)}
                        className="text-[10px] font-extrabold text-[#0F5132] underline"
                      >
                        Hari Ini
                      </button>
                    )}
                  </div>
                  <input
                    type="date"
                    required
                    value={tanggalBayar}
                    onChange={(e) => setTanggalBayar(e.target.value)}
                    className="app-input w-full mt-1 px-3 py-2 rounded-2xl border border-slate-200 text-xs font-bold text-[#0F5132] bg-white"
                  />
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Tampil: <b>{formatTanggalIndo(tanggalBayar, true)}</b>
                  </p>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Nominal (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    required
                    value={nominal}
                    onChange={(e) => setNominal(e.target.value)}
                    className="app-input w-full mt-1 px-3 py-2 rounded-2xl border border-slate-200 text-xs font-bold bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Metode Pembayaran</label>
                <RoundedSelect
                  size="sm"
                  className="w-full mt-1"
                  value={metode}
                  onChange={setMetode}
                  options={METODE_INFAQ}
                  searchable={false}
                  ariaLabel="Metode pembayaran infaq"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-700">Catatan (Opsional)</label>
            <input
              type="text"
              placeholder="Contoh: Titip kakak / bukti TF via WA / keringanan..."
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              className="app-input w-full mt-1 px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs bg-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-2xl bg-[#0F5132] text-white text-xs font-bold shadow hover:bg-[#0c4228] disabled:opacity-60 transition"
            >
              {saving ? "Menyimpan..." : "Simpan Data Infaq"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
