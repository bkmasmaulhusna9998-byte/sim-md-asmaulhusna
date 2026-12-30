"use client";
import React, { useMemo, useState } from "react";
import {
  DEFAULT_KRITERIA_BINTANG,
  getSantriInitials,
  resolveTop3BintangForKriteria,
} from "@/lib/constants";
import { normalizeDriveImageUrl } from "@/lib/drive";

const RANK_STYLE: Record<number, { border: string; badge: string; label: string }> = {
  1: {
    border: "border-[#D4AF37] ring-1 ring-[#D4AF37]/60",
    badge: "bg-gradient-to-br from-[#F4D675] to-[#C89B26] text-slate-950",
    label: "Juara 1",
  },
  2: {
    border: "border-slate-300",
    badge: "bg-gradient-to-br from-slate-100 to-slate-300 text-slate-900",
    label: "Juara 2",
  },
  3: {
    border: "border-amber-400/70",
    badge: "bg-gradient-to-br from-amber-200 to-amber-500 text-amber-950",
    label: "Juara 3",
  },
};

const KELAS_THEME: Record<
  "A" | "B" | "C",
  { header: string; pill: string; fallbackGrad: string; subtitle: string }
> = {
  A: {
    header: "from-[#0F5132] to-[#1D6B44]",
    pill: "bg-emerald-50 text-[#0F5132] border-emerald-200",
    fallbackGrad: "from-[#166534] via-[#0F5132] to-[#082B1B]",
    subtitle: "Kriteria Bintang Kesolehan Wali Kelas A",
  },
  B: {
    header: "from-[#0F4C5C] to-[#0F5132]",
    pill: "bg-sky-50 text-[#0F4C5C] border-sky-200",
    fallbackGrad: "from-[#0F4C5C] via-[#0E594A] to-[#092C28]",
    subtitle: "Top 3 Point Terbaik & Capaian Terbaik Kelas B",
  },
  C: {
    header: "from-[#0B2E1E] to-[#164A32]",
    pill: "bg-amber-50 text-[#7C5E1A] border-[#D4AF37]/60",
    fallbackGrad: "from-[#15422B] via-[#0E2F1E] to-[#071A10]",
    subtitle: "Kriteria Bintang Kesolehan Wali Kelas C",
  },
};

export default function BintangKesolehanShowcase({
  data,
  radius = "rounded-2xl",
}: {
  data: any;
  radius?: string;
}) {
  const [filterKelas, setFilterKelas] = useState<"SEMUA" | "A" | "B" | "C">("SEMUA");

  const kriteriaAll = useMemo(() => {
    const fromDb = (data?.kriteriaBintang || []).filter((k: any) => Number(k.aktif ?? 1) === 1);
    if (fromDb.length > 0) return fromDb;
    return DEFAULT_KRITERIA_BINTANG.map((k, idx) => ({ id: -(idx + 1), ...k, aktif: 1 }));
  }, [data?.kriteriaBintang]);

  const kelasList: ("A" | "B" | "C")[] =
    filterKelas === "SEMUA" ? ["A", "B", "C"] : [filterKelas];

  return (
    <section className={`bg-white p-4 sm:p-6 ${radius} border border-slate-200 shadow-sm space-y-5`}>
      {/* Header Papan Bintang Kesolehan */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full bg-amber-50 text-[#8C6D1A] border border-[#D4AF37]/60">
            ⭐ Papan Kehormatan Santri
          </span>
          <h3 className="text-base sm:text-xl font-extrabold text-[#0F5132] mt-1.5">
            Perolehan Bintang Kesolehan (3 Teratas Tiap Kelas)
          </h3>
          <p className="text-xs text-slate-500">
            Apresiasi 3 santri terbaik di Kelas A, Kelas B (Point &amp; Capaian Terbaik), dan Kelas C dalam tampilan 3 batang foto vertikal penuh.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 shrink-0">
          {([
            { id: "SEMUA", label: "Semua Kelas" },
            { id: "A", label: "Kelas A" },
            { id: "B", label: "Kelas B" },
            { id: "C", label: "Kelas C" },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilterKelas(t.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-extrabold border transition ${
                filterKelas === t.id
                  ? "bg-[#0F5132] text-white border-[#D4AF37] shadow-sm"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-[#0F5132]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Daftar per Kelas */}
      <div className="space-y-5">
        {kelasList.map((kls) => {
          const kt = KELAS_THEME[kls];
          const kritKelas = kriteriaAll.filter((k: any) => String(k.kelas || "").toUpperCase() === kls);

          return (
            <div key={kls} className="rounded-2xl border border-slate-200/90 overflow-hidden bg-slate-50/50">
              {/* Banner Kelas */}
              <div className={`px-4 py-3 bg-gradient-to-r ${kt.header} text-white flex flex-wrap items-center justify-between gap-2`}>
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-xl bg-white/15 border border-[#D4AF37]/70 flex items-center justify-center font-extrabold text-sm text-[#F3DC92]">
                    {kls}
                  </span>
                  <div>
                    <h4 className="font-extrabold text-sm sm:text-base leading-tight">
                      Bintang Kesolehan Kelas {kls}
                    </h4>
                    <p className="text-[11px] text-emerald-100/90">{kt.subtitle}</p>
                  </div>
                </div>
                <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-white/15 border border-white/20">
                  {kritKelas.length} Kategori • Top 3
                </span>
              </div>

              {/* Grid Kategori dalam Kelas */}
              <div className={`p-3.5 sm:p-4 grid grid-cols-1 ${kritKelas.length > 1 ? "lg:grid-cols-2" : ""} gap-3.5`}>
                {kritKelas.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-5">
                    Belum ada kategori Bintang Kesolehan aktif untuk Kelas {kls}.
                  </p>
                ) : (
                  kritKelas.map((krit: any) => {
                    const top3 = resolveTop3BintangForKriteria(
                      krit,
                      data?.santri || [],
                      data?.presensi || [],
                      data?.perolehanBintang || []
                    );

                    return (
                      <div key={krit.id} className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-sm space-y-3">
                        <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-100">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-base">{krit.ikon || "⭐"}</span>
                              <h5 className="font-extrabold text-xs sm:text-sm text-[#0F4C5C] truncate">
                                {krit.namaKriteria}
                              </h5>
                            </div>
                            {krit.deskripsi && (
                              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{krit.deskripsi}</p>
                            )}
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ${kt.pill}`}>
                            Kelas {kls}
                          </span>
                        </div>

                        {top3.length === 0 ? (
                          <div className="py-10 px-3 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                            Belum ditentukan oleh Wali Kelas {kls}.
                          </div>
                        ) : (
                          /* 3 BATANG VERTIKAL FULL FOTO — SEUKURAN AREA KATEGORI */
                          <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                            {top3.map((item) => {
                              const rs = RANK_STYLE[item.peringkat] || RANK_STYLE[3];
                              const fotoSrc = item.fotoUrl
                                ? item.fotoUrl.startsWith("data:image/")
                                  ? item.fotoUrl
                                  : normalizeDriveImageUrl(item.fotoUrl)
                                : "";
                              const kelasBadge =
                                item.subKelasLabel &&
                                item.subKelasLabel !== "Reguler" &&
                                item.subKelasLabel !== "Belum Diatur"
                                  ? `Kls ${item.kelas} • ${item.subKelasLabel}`
                                  : `Kelas ${item.kelas}`;

                              return (
                                <div
                                  key={`${krit.id}-${item.santriId}-${item.peringkat}`}
                                  className={`group relative h-[245px] sm:h-[295px] rounded-2xl overflow-hidden border-2 shadow-sm transition hover:shadow-md ${rs.border}`}
                                >
                                  {/* Foto Full Sebatang Vertikal */}
                                  {fotoSrc ? (
                                    <img
                                      src={fotoSrc}
                                      alt={item.nama}
                                      className="absolute inset-0 w-full h-full object-cover object-top transition duration-300 group-hover:scale-[1.03]"
                                    />
                                  ) : (
                                    <div
                                      className={`absolute inset-0 bg-gradient-to-b ${kt.fallbackGrad} flex flex-col items-center justify-center pb-14`}
                                    >
                                      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white/15 border border-[#D4AF37]/70 flex items-center justify-center text-xl sm:text-2xl font-extrabold text-[#F3DC92] shadow">
                                        {getSantriInitials(item.nama)}
                                      </div>
                                    </div>
                                  )}

                                  {/* Vignette Halus Atas & Gradasi Gelap Bawah agar Teks Selalu Terbaca */}
                                  <div className="absolute inset-0 bg-gradient-to-b from-slate-950/50 via-transparent via-40% to-slate-950/95 pointer-events-none" />

                                  {/* Baris Atas: Nomor Juara & Badge Poin / Nilai */}
                                  <div className="relative z-10 p-2 sm:p-2.5 flex items-start justify-between gap-1">
                                    <span
                                      className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[11px] sm:text-xs font-extrabold shadow-md shrink-0 ${rs.badge}`}
                                      title={rs.label}
                                    >
                                      {item.peringkat}
                                    </span>
                                    {item.labelNilai && (
                                      <span className="px-1.5 sm:px-2 py-0.5 rounded-lg bg-[#0F5132]/90 border border-[#D4AF37]/70 text-[#F3DC92] text-[9px] sm:text-[10px] font-extrabold shadow backdrop-blur-sm truncate max-w-[72%]">
                                        {item.labelNilai}
                                      </span>
                                    )}
                                  </div>

                                  {/* Bagian Bawah: Bintang, Nama Lengkap, Kelas & Catatan */}
                                  <div className="absolute inset-x-0 bottom-0 z-10 p-2 sm:p-3 space-y-1 text-white">
                                    <div className="flex flex-wrap items-center gap-1">
                                      <span
                                        className="text-[10px] sm:text-[11px] text-[#F4D675] leading-none drop-shadow"
                                        aria-label={`${item.jumlahBintang} bintang`}
                                      >
                                        {"★".repeat(Math.max(1, Math.min(5, item.jumlahBintang)))}
                                      </span>
                                      <span className="px-1.5 py-0.5 rounded-md bg-white/15 backdrop-blur-sm border border-white/20 text-[8.5px] sm:text-[9.5px] font-bold text-emerald-50 truncate max-w-full">
                                        {kelasBadge}
                                      </span>
                                    </div>
                                    <p className="text-[10.5px] sm:text-xs font-extrabold leading-snug line-clamp-2 drop-shadow-sm">
                                      {item.nama}
                                    </p>
                                    {item.catatan && (
                                      <p className="text-[9px] sm:text-[10px] text-slate-200/90 leading-tight truncate">
                                        {item.catatan}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
