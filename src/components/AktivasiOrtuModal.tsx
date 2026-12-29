"use client";
import React, { useState } from "react";
import { useToast } from "@/components/ToastSystem";

export default function AktivasiOrtuModal({
  onClose,
  onActivatedLogin,
}: {
  onClose: () => void;
  onActivatedLogin?: (kelas: "A" | "B" | "C", username: string, password: string) => void;
}) {
  const { notify } = useToast();
  const [kelas, setKelas] = useState<"A" | "B" | "C">("B");
  const [namaAnak, setNamaAnak] = useState("");
  const [verifikasi, setVerifikasi] = useState("");
  const [noWaOrtu, setNoWaOrtu] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${label} berhasil disalin!`, "success");
    } catch {
      notify(`Silakan salin manual: ${text}`, "info");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "AKTIVASI_ORTU_WA",
          payload: { kelas, namaAnak, verifikasi, noWaOrtu },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setResult(json);
        notify(
          json.waSent
            ? "Aktivasi berhasil! ID & Password juga telah dikirim ke WhatsApp Anda."
            : "Aktivasi berhasil! Catat Username & Password di bawah.",
          "success",
          "Aktivasi Akun Berhasil"
        );
      } else {
        notify(json.error || "Aktivasi gagal. Periksa kembali data santri.", "error");
      }
    } catch {
      notify("Koneksi gagal saat melakukan aktivasi.", "error");
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[80] bg-slate-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4 animate-soft-fade">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-modal-pop">
        <div className="px-5 py-4 bg-gradient-to-r from-[#0F4C5C] to-[#0F5132] text-white flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#E6C768]">Daftarkan WhatsApp</p>
            <h2 className="text-base sm:text-lg font-extrabold">Aktivasi Akun Wali Santri</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center font-bold"
          >
            ✕
          </button>
        </div>

        {result ? (
          <div className="p-5 sm:p-6 space-y-4">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#0F5132] flex items-center justify-center text-2xl mx-auto font-extrabold">
                ✓
              </div>
              <h3 className="text-base font-extrabold text-[#0F5132]">Akun Siap Digunakan!</h3>
              <p className="text-xs text-slate-600">
                Ananda <b>{result.santriNama}</b> • Kelas {result.kelas} • WA: {result.noWaOrtu}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Username / ID Utama</p>
                  <p className="text-base font-mono font-extrabold text-[#0F4C5C]">{result.username}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(result.username, "Username")}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:border-[#0F5132]"
                >
                  Salin
                </button>
              </div>
              {result.isDefaultPassword && result.password ? (
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500">Password Awal (Default)</p>
                    <p className="text-base font-mono font-extrabold text-[#0F5132]">{result.password}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(result.password, "Password")}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:border-[#0F5132]"
                  >
                    Salin
                  </button>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Akun ini sudah menggunakan <b>password pribadi</b>. Demi keamanan, password tidak ditampilkan. Hubungi wali kelas jika lupa password.
                </div>
              )}
              {result.isDefaultPassword && (
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 p-2.5 rounded-xl">
                  Setelah masuk, silakan langsung <b>ganti password &amp; username sendiri</b> di tab <b>Atur Akun</b>.
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              {onActivatedLogin && (
                <button
                  type="button"
                  onClick={() => {
                    onActivatedLogin(result.kelas, result.username, result.password || "");
                    onClose();
                  }}
                  className="flex-1 py-3 rounded-2xl bg-[#0F5132] text-white font-bold text-sm hover:bg-[#0c4228]"
                >
                  Masuk Sekarang →
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold text-sm"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-3.5">
            <p className="text-xs text-slate-600 leading-relaxed">
              Daftarkan nomor WhatsApp aktif Anda untuk mendapatkan ID &amp; Password Portal Wali Santri sekaligus menerima pengingat penting dari madrasah.
            </p>

            <div>
              <label className="text-xs font-bold text-slate-700">Pilih Kelas Ananda</label>
              <div className="grid grid-cols-3 gap-2 mt-1">
                {(["A", "B", "C"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKelas(k)}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                      kelas === k
                        ? "bg-[#0F4C5C] text-white border-[#D4AF37] shadow-sm"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    Kelas {k}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">Nama Lengkap Santri *</label>
              <input
                type="text"
                required
                placeholder="Sesuai data madrasah"
                value={namaAnak}
                onChange={(e) => setNamaAnak(e.target.value)}
                className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">NIS / Nama Orangtua (Verifikasi)</label>
              <input
                type="text"
                placeholder="Contoh: B-001 atau nama wali"
                value={verifikasi}
                onChange={(e) => setVerifikasi(e.target.value)}
                className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">Nomor WhatsApp Aktif *</label>
              <input
                type="tel"
                required
                placeholder="Contoh: 081234567890"
                value={noWaOrtu}
                onChange={(e) => setNoWaOrtu(e.target.value)}
                className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-2xl bg-[#0F5132] text-white font-bold text-sm shadow hover:bg-[#0c4228] disabled:opacity-60 transition"
            >
              {loading ? "Memverifikasi..." : "Aktivasi Akun & Dapatkan ID"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
