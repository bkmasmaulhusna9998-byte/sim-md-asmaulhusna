"use client";
import React, { useMemo, useState } from "react";
import {
  DEFAULT_KRITERIA_BINTANG,
  getSantriInitials,
  resolveTop3BintangForKriteria,
} from "@/lib/constants";
import { normalizeDriveImageUrl } from "@/lib/drive";

const RANK_STYLE: Record<number, { ring: string; badge: string; cardBg: string; label: string }> = {
  1: {
    ring: "ring-2 ring-[#D4AF37]",
    badge: "bg-gradient-to-br from-[#F4D675] to-[#C89B26] text-slate-950",
    cardBg: "bg-gradient-to-r from-[#FFFDF5] to-[#FAF5E4] border-[#D4AF37]/70",
    label: "Juara 1",
  },
  2: {
    ring: "ring-2 ring-slate-300",
    badge: "bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900",
    cardBg: "bg-white border-slate-200",
    label: "Juara 2",
  },
  3: {
    ring: "ring-2 ring-amber-600/50",
    badge: "bg-gradient-to-br from-amber-200 to-amber-500 text-amber-950",
    cardBg: "bg-white border-amber-200/80",
    label: "Juara 3",
  },
};

const KELAS_THEME: Record<"A" | "B" | "C", { header: string; pill: string; avatarBg: string; subtitle: string }> = {
  A: {
    header: "from-[#0F5132] to-[#1D6B44]",
    pill: "bg-emerald-50 text-[#0F5132] border-emerald-200",
    avatarBg: "bg-emerald-700 text-emerald-50",
    subtitle: "Kriteria Bintang Kesolehan Wali Kelas A",
  },
  B: {
    header: "from-[#0F4C5C] to-[#0F5132]",
    pill: "bg-sky-50 text-[#0F4C5C] border-sky-200",
    avatarBg: "bg-[#0F4C5C] text-sky-50",
    subtitle: "Top 3 Point Terbaik & Capaian Terbaik Kelas B",
  },
  C: {
    header: "from-[#0B2E1E] to-[#164A32]",
    pill: "bg-amber-50 text-[#7C5E1A] border-[#D4AF37]/60",
    avatarBg: "bg-[#153D2A] text-[#F2DC9B]",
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

  const renderFoto = (fotoUrl: string, nama: string, kelas: "A" | "B" | "C", rank: number) => {
    const src = fotoUrl ? (fotoUrl.startsWith("data:image/") ? fotoUrl : normalizeDriveImageUrl(fotoUrl)) : "";
    const rs = RANK_STYLE[rank] || RANK_STYLE[3];
    const kt = KELAS_THEME[kelas] || KELAS_THEME.A;
    return (
      <div className="relative shrink-0">
        {src ? (
          <img
            src={src}
            alt={nama}
            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover bg-slate-100 ${rs.ring} shadow-sm`}
          />
        ) : (
          <div
            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center font-extrabold text-base sm:text-lg ${kt.avatarBg} ${rs.ring} shadow-sm`}
          >
            {getSantriInitials(nama)}
          </div>
        )}
        <span
          className={`absolute -top-1.5 -left-1.5 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold shadow ${rs.badge}`}
          title={rs.label}
        >
          {rank}
        </span>
      </div>
    );
  };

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
            Apresiasi santri terbaik di Kelas A, Kelas B (Point &amp; Capaian Terbaik), dan Kelas C berdasarkan kriteria masing-masing wali kelas.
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
                          <div className="py-5 px-3 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                            Belum ditentukan oleh Wali Kelas {kls}.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {top3.map((item) => {
                              const rs = RANK_STYLE[item.peringkat] || RANK_STYLE[3];
                              return (
                                <div
                                  key={`${krit.id}-${item.santriId}-${item.peringkat}`}
                                  className={`p-3 rounded-2xl border flex items-center gap-3 transition hover:shadow-sm ${rs.cardBg}`}
                                >
                                  {renderFoto(item.fotoUrl, item.nama, kls, item.peringkat)}

                                  <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${kt.pill}`}>
                                        Kelas {item.kelas}{item.subKelasLabel && item.subKelasLabel !== "Reguler" && item.subKelasLabel !== "Belum Diatur" ? ` • ${item.subKelasLabel}` : ""}
                                      </span>
                                      <span className="text-[11px] text-amber-500 tracking-tight" aria-label={`${item.jumlahBintang} bintang`}>
                                        {"★".repeat(Math.max(1, Math.min(5, item.jumlahBintang)))}
                                      </span>
                                    </div>
                                    <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                                      {item.nama}
                                    </p>
                                    {item.catatan && (
                                      <p className="text-[11px] text-slate-600 truncate">{item.catatan}</p>
                                    )}
                                  </div>

                                  {item.labelNilai && (
                                    <div className="shrink-0 text-right">
                                      <span className="inline-block px-2.5 py-1 rounded-xl bg-[#0F5132] text-[#F3DC92] text-[11px] font-extrabold shadow-sm">
                                        {item.labelNilai}
                                      </span>
                                    </div>
                                  )}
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
