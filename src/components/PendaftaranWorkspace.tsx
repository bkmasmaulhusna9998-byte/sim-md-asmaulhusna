"use client";
import React, { useState } from "react";
import { useToast } from "@/components/ToastSystem";
import SuratPersetujuanCetak from "@/components/SuratPersetujuanCetak";
import RoundedSelect from "@/components/RoundedSelect";

export default function PendaftaranWorkspace({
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

  const [filterKelas, setFilterKelas] = useState<string>(staffUser?.waliKelas || "SEMUA");
  const [filterStatus, setFilterStatus] = useState<string>("SEMUA");
  const [printReg, setPrintReg] = useState<any>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);

  const list = (data?.pendaftaran || []).filter((r: any) => {
    if (filterKelas !== "SEMUA" && r.targetKelas !== filterKelas) return false;
    if (filterStatus !== "SEMUA" && r.statusTerima !== filterStatus) return false;
    return true;
  });

  const pendingCount = (data?.pendaftaran || []).filter((r: any) => r.statusTerima === "MENUNGGU").length;

  const terimaSantri = async (reg: any) => {
    const ok = await askConfirm({
      title: `Terima ${reg.namaAnak}?`,
      message: `Ananda akan otomatis dimasukkan ke data santri Kelas ${reg.targetKelas} beserta pembuatan akun Portal Wali Santri (password awal: 123456).`,
      confirmText: "Ya, Terima Santri",
    });
    if (!ok) return;

    setLoadingId(reg.id);
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TERIMA_PENDAFTARAN", payload: { id: reg.id } }),
    });
    const json = await res.json();
    setLoadingId(null);
    if (json.ok) {
      onRefresh();
      notify(`Diterima! NIS: ${json.nis}, Akun Ortu: ${json.username}`, "success", "Santri Baru Aktif");
    } else {
      notify(json.error || "Gagal memproses penerimaan.", "error");
    }
  };

  const tolakPendaftaran = async (reg: any) => {
    const ok = await askConfirm({
      title: "Ubah Status ke Ditunda / Ditolak?",
      message: `Status pendaftaran "${reg.namaAnak}" akan ditandai DITUNDA.`,
      confirmText: "Ubah Status",
      danger: true,
    });
    if (!ok) return;
    await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_STATUS_PENDAFTARAN", payload: { id: reg.id, statusTerima: "DITUNDA" } }),
    });
    onRefresh();
    notify("Status pendaftaran diperbarui.", "info");
  };

  const hapusPendaftaran = async (reg: any) => {
    const ok = await askConfirm({
      title: "Hapus Data Pendaftaran?",
      message: `Data pendaftaran "${reg.namaAnak}" (${reg.kodeDaftar}) akan dihapus permanen.`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "DELETE_PENDAFTARAN", payload: { id: reg.id } }),
    });
    onRefresh();
    notify("Data pendaftaran dihapus.", "info");
  };

  return (
    <div className="space-y-4">
      <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3`}>
        <div>
          <span className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            Menu 10 • {pendingCount} Menunggu Persetujuan
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#0F4C5C] mt-1">
            Pendaftaran Santri Baru
          </h2>
          <p className="text-xs text-slate-500">
            Cek data calon santri, cetak Surat Persetujuan berkop resmi, atau terima langsung ke kelas.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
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
            ariaLabel="Filter kelas pendaftaran"
          />
          <RoundedSelect
            size="sm"
            className="w-36"
            value={filterStatus}
            onChange={setFilterStatus}
            options={[
              { value: "SEMUA", label: "Semua Status" },
              { value: "MENUNGGU", label: "Menunggu" },
              { value: "DITERIMA", label: "Diterima" },
              { value: "DITUNDA", label: "Ditunda" },
            ]}
            searchable={false}
            ariaLabel="Filter status pendaftaran"
          />
        </div>
      </div>

      {list.length === 0 ? (
        <div className={`bg-white p-8 ${radius} border border-slate-200 text-center text-xs text-slate-500`}>
          Belum ada pendaftaran santri baru pada filter ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
          {list.map((reg: any) => {
            const statusClass =
              reg.statusTerima === "DITERIMA"
                ? "bg-emerald-100 text-emerald-800"
                : reg.statusTerima === "DITUNDA"
                ? "bg-rose-100 text-rose-800"
                : "bg-amber-100 text-amber-800";
            return (
              <div key={reg.id} className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 shadow-sm space-y-3`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700">{reg.kodeDaftar}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-[#0F4C5C]/10 text-[#0F4C5C]">Kelas {reg.targetKelas}</span>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${statusClass}`}>{reg.statusTerima}</span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 mt-1">{reg.namaAnak}</h3>
                    <p className="text-[11px] text-slate-500">Daftar: {reg.tanggalDaftar} • Usia {reg.usia || "-"} th • {reg.sekolahKelas || "-"}</p>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs space-y-1 text-slate-700">
                  <p><span className="text-slate-500">Orangtua:</span> <b>{reg.namaOrtu}</b> ({reg.noWaOrtu})</p>
                  <p><span className="text-slate-500">Alamat:</span> {reg.alamat}</p>
                  <p><span className="text-slate-500">Terakhir Ngaji:</span> <b>{reg.terakhirNgaji || "-"}</b></p>
                  <p><span className="text-slate-500">Hafalan:</span> <b>{reg.hafalanSaatIni || "-"}</b></p>
                  <p className="text-emerald-700 font-semibold">✓ Orangtua telah membaca &amp; menyetujui peraturan madrasah</p>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPrintReg(reg)}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 text-[#0F4C5C] text-xs font-bold hover:bg-slate-200 transition"
                  >
                    🖨 Surat Persetujuan
                  </button>
                  {reg.statusTerima !== "DITERIMA" && (
                    <>
                      <button
                        type="button"
                        disabled={loadingId === reg.id}
                        onClick={() => terimaSantri(reg)}
                        className="px-3.5 py-2 rounded-xl bg-[#0F5132] text-white text-xs font-bold shadow-sm hover:bg-[#0c4228] transition"
                      >
                        {loadingId === reg.id ? "Memproses..." : "✓ Terima Jadi Santri"}
                      </button>
                      <button
                        type="button"
                        onClick={() => tolakPendaftaran(reg)}
                        className="px-3 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold hover:bg-amber-100"
                      >
                        Tunda
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => hapusPendaftaran(reg)}
                    className="ml-auto px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {printReg && (
        <SuratPersetujuanCetak
          registration={printReg}
          sim={data?.sim}
          waliNama={(data?.staff || []).find((s: any) => s.waliKelas === printReg.targetKelas)?.nama}
          sopList={data?.sop}
          onClose={() => setPrintReg(null)}
        />
      )}
    </div>
  );
}
