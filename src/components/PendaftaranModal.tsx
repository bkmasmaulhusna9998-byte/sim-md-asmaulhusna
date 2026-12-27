"use client";
import React, { useRef, useState } from "react";
import { useToast } from "@/components/ToastSystem";
import SuratPersetujuanCetak from "@/components/SuratPersetujuanCetak";

export default function PendaftaranModal({
  sim,
  sopList,
  staffList,
  onClose,
  onSuccess,
}: {
  sim: any;
  sopList: any[];
  staffList: any[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { notify } = useToast();
  const scrollBoxRef = useRef<HTMLDivElement | null>(null);

  const [form, setForm] = useState({
    namaOrtu: "",
    alamat: "",
    noWaOrtu: "",
    namaAnak: "",
    usia: "",
    sekolahKelas: "",
    targetKelas: "A",
    terakhirNgaji: "",
    hafalanSaatIni: "",
  });

  const [hasScrolledBottom, setHasScrolledBottom] = useState(false);
  const [checkedSetuju, setCheckedSetuju] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resultReg, setResultReg] = useState<any>(null);
  const [waliNama, setWaliNama] = useState<string>("");
  const [showPrint, setShowPrint] = useState(false);

  const publishedSop = (sopList || []).filter((s: any) => s.statusPublish === "PUBLISHED");

  const checkScroll = () => {
    const el = scrollBoxRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 18) {
      setHasScrolledBottom(true);
    }
  };

  const scrollToEnd = () => {
    const el = scrollBoxRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    setTimeout(() => setHasScrolledBottom(true), 450);
  };

  const formLengkap =
    form.namaOrtu.trim() &&
    form.alamat.trim() &&
    form.noWaOrtu.trim().length >= 9 &&
    form.namaAnak.trim() &&
    form.targetKelas;

  const canSubmit = !!formLengkap && hasScrolledBottom && checkedSetuju && !submitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasScrolledBottom) {
      notify("Silakan gulir peraturan sampai bawah terlebih dahulu.", "warning");
      return;
    }
    if (!checkedSetuju) {
      notify("Centang pernyataan sudah membaca & menyetujui peraturan.", "warning");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "DAFTAR_SANTRI_BARU",
          payload: { ...form, setujuPeraturan: true },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setResultReg(json.registration);
        setWaliNama(json.namaWali || "");
        notify(`Pendaftaran berhasil! Kode: ${json.registration.kodeDaftar}`, "success", "Alhamdulillah");
        onSuccess();
      } else {
        notify(json.error || "Gagal menyimpan pendaftaran.", "error");
      }
    } catch {
      notify("Terjadi kendala jaringan saat menyimpan pendaftaran.", "error");
    }
    setSubmitting(false);
  };

  if (showPrint && resultReg) {
    return (
      <SuratPersetujuanCetak
        registration={resultReg}
        sim={sim}
        waliNama={waliNama}
        sopList={sopList}
        onClose={() => {
          setShowPrint(false);
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-[80] bg-slate-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4 overflow-y-auto animate-soft-fade">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col animate-modal-pop">
        {/* Header Modal */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#0F5132] to-[#0F4C5C] text-white flex items-center justify-between shrink-0">
          <div>
            <span className="inline-block text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#D4AF37] text-slate-950 mb-1">
              Formulir Santri Baru
            </span>
            <h2 className="text-base sm:text-lg font-extrabold leading-tight">
              Pendaftaran &amp; Persetujuan Orangtua
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center font-bold transition"
          >
            ✕
          </button>
        </div>

        {/* Success View */}
        {resultReg ? (
          <div className="p-6 text-center space-y-4 overflow-y-auto">
            <div className="w-16 h-16 rounded-3xl bg-emerald-50 border border-emerald-200 text-[#0F5132] flex items-center justify-center text-3xl mx-auto font-extrabold">
              ✓
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-extrabold text-[#0F5132]">Pendaftaran Berhasil!</h3>
              <p className="text-xs sm:text-sm text-slate-600">
                Data ananda <b>{resultReg.namaAnak}</b> telah masuk ke <b>Kelas {resultReg.targetKelas}</b> dan diteruskan ke <b>{waliNama || `Wali Kelas ${resultReg.targetKelas}`}</b>.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 inline-block min-w-[240px]">
              <p className="text-[11px] font-semibold text-slate-500">Kode Pendaftaran</p>
              <p className="text-xl font-mono font-extrabold text-[#0F4C5C] tracking-wider mt-0.5">
                {resultReg.kodeDaftar}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
              <button
                type="button"
                onClick={() => setShowPrint(true)}
                className="px-5 py-3 rounded-2xl bg-[#0F5132] text-white font-bold text-sm shadow hover:bg-[#0c4228] transition"
              >
                🖨 Cetak Surat Persetujuan (Kop Resmi)
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold text-sm hover:bg-slate-200 transition"
              >
                Selesai
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5 overflow-y-auto">
            {/* Bagian 1: Data Orangtua */}
            <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-4 space-y-3">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F4C5C]">
                1. Data Diri Orangtua / Wali
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700">Nama Orangtua / Wali *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Bapak Hendra"
                    value={form.namaOrtu}
                    onChange={(e) => setForm({ ...form, namaOrtu: e.target.value })}
                    className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Nomor WhatsApp Aktif *</label>
                  <input
                    type="tel"
                    required
                    placeholder="Contoh: 081234567890"
                    value={form.noWaOrtu}
                    onChange={(e) => setForm({ ...form, noWaOrtu: e.target.value })}
                    className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700">Alamat Lengkap *</label>
                  <input
                    type="text"
                    required
                    placeholder="RT/RW, Blok/Jalan, Desa/Kelurahan..."
                    value={form.alamat}
                    onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                    className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Bagian 2: Data Anak */}
            <div className="bg-emerald-50/40 border border-emerald-200/80 rounded-2xl p-4 space-y-3">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F5132]">
                2. Data Calon Santri
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700">Nama Lengkap Anak *</label>
                  <input
                    type="text"
                    required
                    placeholder="Nama sesuai akta"
                    value={form.namaAnak}
                    onChange={(e) => setForm({ ...form, namaAnak: e.target.value })}
                    className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Usia (Tahun)</label>
                  <input
                    type="number"
                    min={3}
                    max={20}
                    placeholder="Contoh: 7"
                    value={form.usia}
                    onChange={(e) => setForm({ ...form, usia: e.target.value })}
                    className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Sekolah &amp; Kelas Berapa</label>
                  <input
                    type="text"
                    placeholder="Contoh: TK B / SD Kelas 2"
                    value={form.sekolahKelas}
                    onChange={(e) => setForm({ ...form, sekolahKelas: e.target.value })}
                    className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Pilihan Kelas Madrasah *</label>
                  <select
                    value={form.targetKelas}
                    onChange={(e) => setForm({ ...form, targetKelas: e.target.value })}
                    className="app-select w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-[#0F5132]"
                  >
                    {["A", "B", "C"].map((k) => {
                      const wali = (staffList || []).find((s: any) => s.waliKelas === k);
                      return (
                        <option key={k} value={k}>
                          Kelas {k}{wali ? ` — ${wali.nama}` : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Terakhir Ngaji (Iqra / Al-Qur&apos;an)</label>
                  <input
                    type="text"
                    placeholder="Contoh: Iqra 2 Hal 10 / Belum"
                    value={form.terakhirNgaji}
                    onChange={(e) => setForm({ ...form, terakhirNgaji: e.target.value })}
                    className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Hafalan Sudah Sampai Mana</label>
                  <input
                    type="text"
                    placeholder="Contoh: An-Nas s/d Al-Ikhlas"
                    value={form.hafalanSaatIni}
                    onChange={(e) => setForm({ ...form, hafalanSaatIni: e.target.value })}
                    className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Bagian 3: Peraturan (WAJIB SCROLL SAMPAI BAWAH) */}
            <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
                  3. Peraturan &amp; SOP Madrasah (Wajib Dibaca)
                </p>
                {!hasScrolledBottom && (
                  <button
                    type="button"
                    onClick={scrollToEnd}
                    className="text-[11px] font-bold text-[#0F5132] underline"
                  >
                    Gulir ke bawah ↓
                  </button>
                )}
              </div>

              <div
                ref={scrollBoxRef}
                onScroll={checkScroll}
                className="h-44 sm:h-48 overflow-y-auto rounded-xl bg-white border border-amber-200/80 p-3.5 space-y-3 text-xs leading-relaxed text-slate-700"
              >
                {publishedSop.length > 0 ? (
                  publishedSop.map((sop: any, i: number) => (
                    <div key={sop.id} className="space-y-1">
                      <p className="font-extrabold text-[#0F4C5C]">
                        {i + 1}. {sop.judul}
                      </p>
                      <p className="whitespace-pre-line text-slate-600">{sop.isi}</p>
                    </div>
                  ))
                ) : (
                  <p>
                    1. Santri hadir tepat waktu dengan pakaian rapi dan sopan.<br />
                    2. Menjaga adab, kebersihan, serta keamanan di lingkungan masjid dan madrasah.<br />
                    3. Orangtua/wali berkomunikasi dengan wali kelas terkait izin, capaian, dan infaq bulanan.
                  </p>
                )}
                <div className="pt-2 border-t border-dashed border-amber-300 text-center text-[11px] font-bold text-[#0F5132]">
                  — Akhir Peraturan &amp; SOP Madrasah Asmaul Husna —
                </div>
              </div>

              <label
                className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs font-bold transition ${
                  hasScrolledBottom
                    ? checkedSetuju
                      ? "bg-emerald-50 border-[#0F5132] text-[#0F5132] cursor-pointer"
                      : "bg-white border-amber-300 text-slate-800 cursor-pointer"
                    : "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed"
                }`}
              >
                <input
                  type="checkbox"
                  disabled={!hasScrolledBottom}
                  checked={checkedSetuju}
                  onChange={(e) => setCheckedSetuju(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#0F5132]"
                />
                <span>
                  {hasScrolledBottom
                    ? "Saya sudah membaca seluruh peraturan & SOP di atas, memahami, dan menyetujui untuk mendaftarkan ananda."
                    : "Gulir kotak peraturan di atas hingga paling bawah untuk mengaktifkan kotak persetujuan ini."}
                </span>
              </label>
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold text-sm hover:bg-slate-200 transition"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={!canSubmit}
                className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#0F5132] text-white font-bold text-sm shadow hover:bg-[#0c4228] disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none disabled:cursor-not-allowed transition"
              >
                {submitting ? "Menyimpan..." : "Setuju & Simpan Pendaftaran"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
