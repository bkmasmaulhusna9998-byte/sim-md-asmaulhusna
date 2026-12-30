"use client";
import React, { useMemo, useState } from "react";
import {
  IKON_BINTANG_OPTIONS,
  compressSantriPhoto,
  formatSubKelasALabel,
  getSantriInitials,
  resolveTop3BintangForKriteria,
} from "@/lib/constants";
import { normalizeDriveImageUrl } from "@/lib/drive";
import { useToast } from "@/components/ToastSystem";
import RoundedSelect from "@/components/RoundedSelect";

export default function BintangKesolehanManager({
  kelas,
  data,
  staffUser,
  onRefresh,
}: {
  kelas: "A" | "B" | "C";
  data: any;
  staffUser?: any;
  onRefresh: () => void;
}) {
  const { notify, askConfirm } = useToast();
  const isKelasB = kelas === "B";
  const actorStaffId = Number(staffUser?.id || 0);

  const santriKelas = useMemo(() => {
    return (data?.santri || [])
      .filter((s: any) => String(s.kelas || "").toUpperCase() === kelas)
      .sort((a: any, b: any) => String(a.nama || "").localeCompare(String(b.nama || ""), "id"));
  }, [data?.santri, kelas]);

  const kriteriaKelas = useMemo(() => {
    return (data?.kriteriaBintang || [])
      .filter((k: any) => String(k.kelas || "").toUpperCase() === kelas)
      .sort((a: any, b: any) => Number(a.urutan || 1) - Number(b.urutan || 1) || Number(a.id) - Number(b.id));
  }, [data?.kriteriaBintang, kelas]);

  // Modal Tambah / Edit Kriteria
  const [kritModal, setKritModal] = useState<any>(null);
  const [savingKrit, setSavingKrit] = useState(false);

  // Modal Pilih Top 3 Santri per Kriteria
  const [pickModal, setPickModal] = useState<{
    kriteria: any;
    slots: { peringkat: number; santriId: string; jumlahBintang: number; labelNilai: string; catatan: string }[];
  } | null>(null);
  const [savingPick, setSavingPick] = useState(false);

  // Modal Upload / Ganti Foto Santri Cepat
  const [fotoModalOpen, setFotoModalOpen] = useState(false);
  const [cariFoto, setCariFoto] = useState("");
  const [uploadingFotoId, setUploadingFotoId] = useState<number | null>(null);

  // Khusus Kelas B: Bonus Poin Cepat (Tambahan Bintang Kesolehan di Sistem Point)
  const [bonusSantriId, setBonusSantriId] = useState<string>("");
  const [bonusPoin, setBonusPoin] = useState<number>(5);
  const [savingBonus, setSavingBonus] = useState(false);

  const santriOptions = useMemo(() => {
    return [
      { value: "", label: "— Kosong / Belum Dipilih —" },
      ...santriKelas.map((s: any) => ({
        value: String(s.id),
        label: isKelasB
          ? `${s.nama} (${Number(s.totalPoin || 0)} pts)`
          : kelas === "A"
          ? `${s.nama} (${formatSubKelasALabel(s.subKelas)})`
          : `${s.nama} (${s.nis})`,
      })),
    ];
  }, [santriKelas, kelas, isKelasB]);

  const openPickModal = (krit: any) => {
    const existing = (data?.perolehanBintang || [])
      .filter((p: any) => Number(p.kriteriaId) === Number(krit.id))
      .sort((a: any, b: any) => Number(a.peringkat || 1) - Number(b.peringkat || 1));

    const slots = [1, 2, 3].map((rank) => {
      const found = existing.find((e: any) => Number(e.peringkat) === rank);
      return {
        peringkat: rank,
        santriId: found ? String(found.santriId) : "",
        jumlahBintang: found ? Number(found.jumlahBintang || (rank === 1 ? 5 : rank === 2 ? 4 : 3)) : (rank === 1 ? 5 : rank === 2 ? 4 : 3),
        labelNilai: found?.labelNilai || "",
        catatan: found?.catatan || "",
      };
    });
    setPickModal({ kriteria: krit, slots });
  };

  const handleSaveKriteria = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kritModal) return;
    setSavingKrit(true);
    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SAVE_KRITERIA_BINTANG",
          payload: { ...kritModal, kelas, actorStaffId },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setKritModal(null);
        onRefresh();
        notify("Kriteria Bintang Kesolehan disimpan!", "success");
      } else {
        notify(json.error || "Gagal menyimpan kriteria.", "error");
      }
    } catch {
      notify("Koneksi gagal saat menyimpan kriteria.", "error");
    }
    setSavingKrit(false);
  };

  const handleDeleteKriteria = async (krit: any) => {
    const ok = await askConfirm({
      title: `Hapus Kriteria "${krit.namaKriteria}"?`,
      message: "Daftar 3 santri teratas pada kriteria ini juga akan ikut dihapus dari papan Dashboard.",
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "DELETE_KRITERIA_BINTANG", payload: { id: krit.id, actorStaffId } }),
    });
    const json = await res.json();
    if (json.ok) {
      onRefresh();
      notify("Kriteria dihapus.", "info");
    } else {
      notify(json.error || "Gagal menghapus kriteria.", "error");
    }
  };

  const handleSavePick = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickModal) return;
    setSavingPick(true);
    try {
      const entries = pickModal.slots
        .filter((sl) => Boolean(sl.santriId))
        .map((sl) => ({
          peringkat: sl.peringkat,
          santriId: Number(sl.santriId),
          jumlahBintang: sl.jumlahBintang,
          labelNilai: sl.labelNilai,
          catatan: sl.catatan,
        }));
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SAVE_PEROLEHAN_BINTANG",
          payload: {
            kriteriaId: pickModal.kriteria.id,
            entries,
            updatedBy: staffUser?.nama || `Wali Kelas ${kelas}`,
            actorStaffId,
          },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setPickModal(null);
        onRefresh();
        notify(json.message || "Perolehan Bintang Kesolehan disimpan!", "success");
      } else {
        notify(json.error || "Gagal menyimpan perolehan bintang.", "error");
      }
    } catch {
      notify("Koneksi gagal.", "error");
    }
    setSavingPick(false);
  };

  const handleResetToAuto = async (krit: any) => {
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "SAVE_PEROLEHAN_BINTANG",
        payload: { kriteriaId: krit.id, entries: [], updatedBy: staffUser?.nama || `Wali Kelas ${kelas}`, actorStaffId },
      }),
    });
    const json = await res.json();
    if (json.ok) {
      onRefresh();
      notify(`"${krit.namaKriteria}" kembali mengikuti hitungan otomatis Kelas B.`, "info");
    } else {
      notify(json.error || "Gagal mengatur ulang.", "error");
    }
  };

  const handleUploadFotoSantri = async (santriId: number, file: File) => {
    setUploadingFotoId(santriId);
    try {
      const dataUrl = await compressSantriPhoto(file);
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_FOTO_SANTRI",
          payload: { santriId, fotoUrl: dataUrl, actorStaffId },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        onRefresh();
        notify("Foto santri berhasil disimpan & langsung tampil di Papan Bintang!", "success");
      } else {
        notify(json.error || "Gagal menyimpan foto.", "error");
      }
    } catch (err: any) {
      notify(err?.message || "Gagal membaca file foto.", "error");
    }
    setUploadingFotoId(null);
  };

  const handleClearFotoSantri = async (santriId: number) => {
    setUploadingFotoId(santriId);
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_FOTO_SANTRI", payload: { santriId, fotoUrl: "", actorStaffId } }),
    });
    const json = await res.json();
    setUploadingFotoId(null);
    if (json.ok) {
      onRefresh();
      notify("Foto santri dihapus.", "info");
    }
  };

  const handleBonusPoinB = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bonusSantriId) {
      notify("Pilih santri Kelas B terlebih dahulu.", "warning");
      return;
    }
    setSavingBonus(true);
    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADD_BONUS_POIN_B",
          payload: { santriId: Number(bonusSantriId), poin: Number(bonusPoin), actorStaffId },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        onRefresh();
        notify(json.message || "Poin tambahan berhasil dicatat!", "success");
      } else {
        notify(json.error || "Gagal menambah poin.", "error");
      }
    } catch {
      notify("Koneksi gagal.", "error");
    }
    setSavingBonus(false);
  };

  return (
    <div className="space-y-4">
      {/* Header Panel */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-amber-50 text-[#8C6D1A] border border-[#D4AF37]/60">
              ⭐ Papan Kehormatan Dashboard Umum
            </span>
            <h3 className="font-extrabold text-base sm:text-lg text-[#0F4C5C] mt-1">
              Atur Bintang Kesolehan Kelas {kelas} (3 Teratas)
            </h3>
            <p className="text-xs text-slate-500">
              {isKelasB
                ? "Khusus Kelas B: Dashboard Umum otomatis menampilkan Top 3 Point Terbaik & Top 3 Capaian Terbaik lengkap dengan foto, nama, dan kelas. Anda bisa menambahkan poin bonus di bawah atau menyesuaikan kategori."
                : `Buat kriteria penilaian khusus Kelas ${kelas}, tentukan 3 santri terbaik di tiap kriteria, dan unggah foto santri agar tampil rapi di Dashboard Umum.`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setFotoModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-amber-50 text-amber-900 border border-amber-300 text-xs font-extrabold hover:bg-amber-100"
            >
              📷 Kelola Foto Santri ({santriKelas.filter((s: any) => Boolean(s.fotoUrl)).length}/{santriKelas.length})
            </button>
            <button
              type="button"
              onClick={() =>
                setKritModal({
                  id: null,
                  namaKriteria: "",
                  deskripsi: "",
                  tipeSumber: "MANUAL",
                  ikon: "⭐",
                  urutan: kriteriaKelas.length + 1,
                  aktif: 1,
                })
              }
              className="px-4 py-2 rounded-xl bg-[#0F5132] text-white text-xs font-bold shadow-sm hover:bg-[#0c4228]"
            >
              + Tambah Kriteria
            </button>
          </div>
        </div>
      </div>

      {/* KHUSUS KELAS B: Panel Tambahan Poin Bintang Kesolehan */}
      {isKelasB && (
        <form
          onSubmit={handleBonusPoinB}
          className="bg-gradient-to-r from-[#0F4C5C] to-[#0F5132] text-white p-4 sm:p-5 rounded-2xl shadow-sm space-y-3"
        >
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#E6C768]">
              Khusus Kelas B • Tambahan Point Bintang Kesolehan
            </p>
            <h4 className="font-extrabold text-sm sm:text-base mt-0.5">
              Tambah / Sesuaikan Point Santri Langsung ke Klasemen
            </h4>
            <p className="text-[11px] text-emerald-100">
              Poin yang ditambahkan langsung masuk ke Total Point santri dan otomatis memperbarui urutan <b>Top 3 Point Terbaik</b> di Dashboard Umum.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
            <div className="sm:col-span-5 text-slate-900">
              <RoundedSelect
                size="sm"
                value={bonusSantriId}
                onChange={setBonusSantriId}
                options={santriOptions}
                placeholder="Pilih santri Kelas B..."
                ariaLabel="Pilih santri untuk bonus poin"
              />
            </div>
            <div className="sm:col-span-4 flex flex-wrap items-center gap-1.5">
              {[5, 10, 15, -5].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setBonusPoin(val)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                    bonusPoin === val
                      ? "bg-[#D4AF37] text-slate-950 border-[#D4AF37]"
                      : "bg-white/15 text-white border-white/25 hover:bg-white/25"
                  }`}
                >
                  {val > 0 ? `+${val}` : val}
                </button>
              ))}
              <input
                type="number"
                value={bonusPoin}
                onChange={(e) => setBonusPoin(Number(e.target.value || 0))}
                className="w-16 px-2.5 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-extrabold text-center"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={savingBonus || !bonusSantriId}
                className="w-full py-2 px-4 rounded-xl bg-[#D4AF37] text-slate-950 text-xs font-extrabold shadow hover:brightness-95 disabled:opacity-50"
              >
                {savingBonus ? "Menyimpan..." : "Simpan Point"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Daftar Kriteria & Pratinjau Top 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {kriteriaKelas.length === 0 ? (
          <div className="lg:col-span-2 bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
            Belum ada kriteria Bintang Kesolehan di Kelas {kelas}. Klik <b>+ Tambah Kriteria</b> di atas.
          </div>
        ) : (
          kriteriaKelas.map((krit: any) => {
            const top3 = resolveTop3BintangForKriteria(
              krit,
              data?.santri || [],
              data?.presensi || [],
              data?.perolehanBintang || []
            );
            const hasManualOverride = (data?.perolehanBintang || []).some(
              (p: any) => Number(p.kriteriaId) === Number(krit.id)
            );
            const isAutoType = krit.tipeSumber === "AUTO_POIN_B" || krit.tipeSumber === "AUTO_CAPAIAN_B";

            return (
              <div key={krit.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
                <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-base">{krit.ikon || "⭐"}</span>
                      <h4 className="font-extrabold text-sm text-[#0F4C5C] truncate">{krit.namaKriteria}</h4>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold ${
                        Number(krit.aktif ?? 1) === 1 ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                      }`}>
                        {Number(krit.aktif ?? 1) === 1 ? "Tampil di Web" : "Disembunyikan"}
                      </span>
                    </div>
                    {krit.deskripsi && <p className="text-[11px] text-slate-500 mt-0.5">{krit.deskripsi}</p>}
                    {isAutoType && (
                      <p className="text-[10px] font-bold text-[#0F5132] mt-1">
                        Sumber: {hasManualOverride ? "Pilihan Manual Wali Kelas" : krit.tipeSumber === "AUTO_POIN_B" ? "Otomatis dari Klasemen Point Kelas B" : "Otomatis dari Capaian & Nilai Terbaik Kelas B"}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setKritModal({ ...krit, aktif: Number(krit.aktif ?? 1) })}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-[#0F4C5C] text-[10px] font-bold hover:bg-slate-200"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteKriteria(krit)}
                      className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-[10px] font-bold hover:bg-rose-100"
                    >
                      Hapus
                    </button>
                  </div>
                </div>

                {/* Pratinjau 3 Batang Vertikal Full Foto (sama persis dengan Dashboard Umum) */}
                {top3.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    Belum ada santri terpilih pada kriteria ini.
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {top3.map((item) => {
                      const fotoSrc = item.fotoUrl
                        ? item.fotoUrl.startsWith("data:image/")
                          ? item.fotoUrl
                          : normalizeDriveImageUrl(item.fotoUrl)
                        : "";
                      return (
                        <div
                          key={`${krit.id}-${item.santriId}-${item.peringkat}`}
                          className={`relative h-[220px] sm:h-[250px] rounded-2xl overflow-hidden border-2 shadow-sm ${
                            item.peringkat === 1
                              ? "border-[#D4AF37]"
                              : item.peringkat === 2
                              ? "border-slate-300"
                              : "border-amber-400/70"
                          }`}
                        >
                          {fotoSrc ? (
                            <img src={fotoSrc} alt={item.nama} className="absolute inset-0 w-full h-full object-cover object-top" />
                          ) : (
                            <div className="absolute inset-0 bg-gradient-to-b from-[#0F5132] to-[#082B1B] flex items-center justify-center pb-12">
                              <div className="w-12 h-12 rounded-full bg-white/15 border border-[#D4AF37]/70 flex items-center justify-center text-base font-extrabold text-[#F3DC92]">
                                {getSantriInitials(item.nama)}
                              </div>
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/50 via-transparent to-slate-950/95 pointer-events-none" />

                          <div className="relative z-10 p-2 flex items-start justify-between gap-1">
                            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold shadow shrink-0 ${
                              item.peringkat === 1
                                ? "bg-[#D4AF37] text-slate-950"
                                : item.peringkat === 2
                                ? "bg-slate-200 text-slate-900"
                                : "bg-amber-300 text-amber-950"
                            }`}>
                              {item.peringkat}
                            </span>
                            <label
                              className="cursor-pointer px-2 py-0.5 rounded-lg bg-slate-950/65 hover:bg-[#0F5132] border border-white/25 text-white text-[10px] font-bold backdrop-blur-sm"
                              title="Upload / Ganti Foto Santri"
                            >
                              {uploadingFotoId === item.santriId ? "..." : "📷 Foto"}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) void handleUploadFotoSantri(item.santriId, f);
                                  e.target.value = "";
                                }}
                              />
                            </label>
                          </div>

                          <div className="absolute inset-x-0 bottom-0 z-10 p-2 space-y-0.5 text-white">
                            {item.labelNilai && (
                              <span className="inline-block px-1.5 py-0.5 rounded-md bg-[#0F5132]/90 border border-[#D4AF37]/60 text-[#F3DC92] text-[9px] font-extrabold">
                                {item.labelNilai}
                              </span>
                            )}
                            <p className="text-[10.5px] font-extrabold leading-tight line-clamp-2 drop-shadow-sm">
                              {item.nama}
                            </p>
                            <p className="text-[9px] text-slate-200/90 truncate">
                              Kls {item.kelas}{item.subKelasLabel && item.subKelasLabel !== "Reguler" && item.subKelasLabel !== "Belum Diatur" ? ` • ${item.subKelasLabel}` : ""}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openPickModal(krit)}
                    className="flex-1 py-2 px-3 rounded-xl bg-[#0F5132] text-white text-xs font-bold hover:bg-[#0c4228]"
                  >
                    {isAutoType ? "Atur Manual 3 Teratas" : "⭐ Tentukan 3 Teratas"}
                  </button>
                  {isAutoType && hasManualOverride && (
                    <button
                      type="button"
                      onClick={() => handleResetToAuto(krit)}
                      className="py-2 px-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold hover:bg-amber-100"
                    >
                      ↺ Mode Otomatis
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal Tambah / Edit Kriteria */}
      {kritModal && (
        <div className="fixed inset-0 z-[92] bg-slate-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 animate-soft-fade">
          <form
            onSubmit={handleSaveKriteria}
            className="bg-white w-full max-w-md rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-3.5 animate-modal-pop"
          >
            <h4 className="font-extrabold text-base text-[#0F4C5C]">
              {kritModal.id ? "Edit Kriteria Bintang Kesolehan" : `Tambah Kriteria Kelas ${kelas}`}
            </h4>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Nama Kriteria / Kategori *</label>
              <input
                required
                type="text"
                placeholder="Contoh: Bintang Adab & Doa Terbaik"
                value={kritModal.namaKriteria}
                onChange={(e) => setKritModal({ ...kritModal, namaKriteria: e.target.value })}
                className="app-input w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Deskripsi Singkat Kriteria</label>
              <textarea
                rows={2}
                placeholder="Jelaskan dasar penilaian untuk wali santri..."
                value={kritModal.deskripsi}
                onChange={(e) => setKritModal({ ...kritModal, deskripsi: e.target.value })}
                className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600">Ikon</label>
                <RoundedSelect
                  size="sm"
                  value={kritModal.ikon || "⭐"}
                  onChange={(val) => setKritModal({ ...kritModal, ikon: val })}
                  options={IKON_BINTANG_OPTIONS}
                  searchable={false}
                  ariaLabel="Ikon bintang"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600">Urutan</label>
                <input
                  type="number"
                  min={1}
                  value={kritModal.urutan || 1}
                  onChange={(e) => setKritModal({ ...kritModal, urutan: Number(e.target.value || 1) })}
                  className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              {isKelasB && (
                <div className="col-span-2">
                  <label className="text-[11px] font-bold text-slate-600">Sumber Data (Khusus Kelas B)</label>
                  <RoundedSelect
                    size="sm"
                    value={kritModal.tipeSumber || "MANUAL"}
                    onChange={(val) => setKritModal({ ...kritModal, tipeSumber: val })}
                    options={[
                      { value: "AUTO_POIN_B", label: "Otomatis: Top 3 Point Tertinggi Kelas B" },
                      { value: "AUTO_CAPAIAN_B", label: "Otomatis: Top 3 Capaian & Nilai Terbaik Kelas B" },
                      { value: "MANUAL", label: "Manual: Dipilih langsung oleh Wali Kelas" },
                    ]}
                    searchable={false}
                    ariaLabel="Sumber data bintang kelas B"
                  />
                </div>
              )}
              <div className="col-span-2">
                <label className="text-[11px] font-bold text-slate-600">Status Tampil di Dashboard Umum</label>
                <RoundedSelect
                  size="sm"
                  value={String(kritModal.aktif ?? 1)}
                  onChange={(val) => setKritModal({ ...kritModal, aktif: val === "1" ? 1 : 0 })}
                  options={[
                    { value: "1", label: "Aktif (Tampil di Dashboard Umum)" },
                    { value: "0", label: "Nonaktif (Disembunyikan sementara)" },
                  ]}
                  searchable={false}
                  ariaLabel="Status tampil kriteria"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setKritModal(null)} className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-100 text-slate-700">
                Batal
              </button>
              <button type="submit" disabled={savingKrit} className="px-5 py-2 text-xs font-bold rounded-xl bg-[#0F5132] text-white disabled:opacity-60">
                {savingKrit ? "Menyimpan..." : "Simpan Kriteria"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Tentukan 3 Teratas */}
      {pickModal && (
        <div className="fixed inset-0 z-[92] bg-slate-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4 animate-soft-fade">
          <form
            onSubmit={handleSavePick}
            className="bg-white w-full max-w-2xl max-h-[92vh] rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-modal-pop"
          >
            <div className="px-5 py-4 bg-gradient-to-r from-[#0F5132] to-[#0F4C5C] text-white flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#E6C768]">Kelas {kelas} • Top 3 Bintang Kesolehan</p>
                <h4 className="font-extrabold text-sm sm:text-base">{pickModal.kriteria.ikon || "⭐"} {pickModal.kriteria.namaKriteria}</h4>
              </div>
              <button type="button" onClick={() => setPickModal(null)} className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 font-bold">✕</button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5">
              {pickModal.slots.map((sl, idx) => (
                <div key={sl.peringkat} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                      sl.peringkat === 1 ? "bg-[#D4AF37] text-slate-950" : sl.peringkat === 2 ? "bg-slate-300 text-slate-900" : "bg-amber-200 text-amber-950"
                    }`}>
                      Peringkat #{sl.peringkat}
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => {
                            const next = [...pickModal.slots];
                            next[idx] = { ...next[idx], jumlahBintang: b };
                            setPickModal({ ...pickModal, slots: next });
                          }}
                          className={`text-base ${b <= sl.jumlahBintang ? "text-amber-500" : "text-slate-300"}`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600">Pilih Santri Kelas {kelas}</label>
                      <RoundedSelect
                        size="sm"
                        value={sl.santriId}
                        onChange={(val) => {
                          const next = [...pickModal.slots];
                          next[idx] = { ...next[idx], santriId: val };
                          setPickModal({ ...pickModal, slots: next });
                        }}
                        options={santriOptions}
                        ariaLabel={`Santri peringkat ${sl.peringkat}`}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-600">Badge Nilai / Poin / Capaian</label>
                      <input
                        type="text"
                        placeholder={isKelasB ? "Mis: 85 pts atau 95 (A)" : "Mis: Iqra 4 Hal 20 / 5 Bintang"}
                        value={sl.labelNilai}
                        onChange={(e) => {
                          const next = [...pickModal.slots];
                          next[idx] = { ...next[idx], labelNilai: e.target.value };
                          setPickModal({ ...pickModal, slots: next });
                        }}
                        className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-bold text-slate-600">Catatan / Alasan Terpilih (Opsional)</label>
                      <input
                        type="text"
                        placeholder="Mis: Selalu tertib saat sholat & hafal 10 doa harian"
                        value={sl.catatan}
                        onChange={(e) => {
                          const next = [...pickModal.slots];
                          next[idx] = { ...next[idx], catatan: e.target.value };
                          setPickModal({ ...pickModal, slots: next });
                        }}
                        className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button type="button" onClick={() => setPickModal(null)} className="px-4 py-2 text-xs font-bold rounded-xl bg-white border border-slate-200 text-slate-700">
                Batal
              </button>
              <button type="submit" disabled={savingPick} className="px-5 py-2 text-xs font-bold rounded-xl bg-[#0F5132] text-white disabled:opacity-60">
                {savingPick ? "Menyimpan..." : "Simpan 3 Teratas"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Kelola Foto Santri Kelas */}
      {fotoModalOpen && (
        <div className="fixed inset-0 z-[94] bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4 animate-soft-fade">
          <div className="bg-white w-full max-w-3xl max-h-[90vh] rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-modal-pop">
            <div className="px-5 py-4 bg-gradient-to-r from-[#0F5132] to-[#0F4C5C] text-white flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#E6C768]">Foto Profil Santri</p>
                <h4 className="font-extrabold text-sm sm:text-base">Upload Foto Santri Kelas {kelas} (Otomatis Kompres Ringan)</h4>
              </div>
              <button type="button" onClick={() => setFotoModalOpen(false)} className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 font-bold">✕</button>
            </div>
            <div className="p-4 border-b border-slate-100">
              <input
                type="text"
                placeholder="Cari nama santri..."
                value={cariFoto}
                onChange={(e) => setCariFoto(e.target.value)}
                className="app-input w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50"
              />
            </div>
            <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {santriKelas
                .filter((s: any) => !cariFoto.trim() || String(s.nama || "").toLowerCase().includes(cariFoto.toLowerCase()))
                .map((s: any) => {
                  const fotoSrc = s.fotoUrl
                    ? s.fotoUrl.startsWith("data:image/")
                      ? s.fotoUrl
                      : normalizeDriveImageUrl(s.fotoUrl)
                    : "";
                  return (
                    <div key={s.id} className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {fotoSrc ? (
                          <img src={fotoSrc} alt={s.nama} className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shrink-0" />
                        ) : (
                          <div className="w-12 h-12 rounded-2xl bg-[#0F5132] text-[#F3DC92] flex items-center justify-center text-sm font-extrabold shrink-0">
                            {getSantriInitials(s.nama)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 truncate">{s.nama}</p>
                          <p className="text-[10px] text-slate-500">{s.nis} • {kelas === "A" ? formatSubKelasALabel(s.subKelas) : s.subKelas}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <label className="cursor-pointer px-2.5 py-1.5 rounded-xl bg-[#0F5132] text-white text-[10px] font-bold hover:bg-[#0c4228]">
                          {uploadingFotoId === s.id ? "..." : fotoSrc ? "Ganti" : "Upload"}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handleUploadFotoSantri(s.id, f);
                              e.target.value = "";
                            }}
                          />
                        </label>
                        {fotoSrc && (
                          <button
                            type="button"
                            onClick={() => handleClearFotoSantri(s.id)}
                            className="px-2 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-[10px] font-bold"
                            title="Hapus foto"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
