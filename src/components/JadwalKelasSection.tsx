"use client";
import React, { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_MAPEL_LIST,
  DESAIN_JADWAL_PRESETS,
  HARI_MINGGUAN,
  getDefaultTemaKelas,
  getDesainJadwalPreset,
} from "@/lib/constants";
import { useToast } from "@/components/ToastSystem";
import RoundedSelect from "@/components/RoundedSelect";
import JadwalPosterModal, { JadwalPosterCard, type JadwalSlotRow } from "@/components/JadwalPosterModal";

export default function JadwalKelasSection({
  mode,
  kelasAwal,
  data,
  staffUser,
  onRefresh,
}: {
  mode: "wali" | "admin";
  kelasAwal: "A" | "B" | "C";
  data: any;
  staffUser?: any;
  onRefresh: () => void;
}) {
  const { notify, askConfirm } = useToast();
  const [innerTab, setInnerTab] = useState<"jadwal" | "mapel">("jadwal");
  const [selectedKelas, setSelectedKelas] = useState<"A" | "B" | "C">(kelasAwal);
  const [subKelasA, setSubKelasA] = useState<string>("A Kecil");
  const [showPosterModal, setShowPosterModal] = useState(false);

  const actorStaffId = Number(staffUser?.id || 0);
  const staffRole = String(staffUser?.role || "").toUpperCase();
  const isGlobalStaff =
    mode === "admin" ||
    !staffUser ||
    ["DEVELOPER", "ADMIN", "KEPALA", "KEPALA MADRASAH", "BENDAHARA", "PENGURUS", "SUPER_ADMIN"].includes(staffRole) ||
    !staffUser?.waliKelas;
  const canEditSelected = isGlobalStaff || String(staffUser?.waliKelas || "").toUpperCase() === selectedKelas;

  const desainMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const d of data?.desainJadwal || []) map.set(String(d.kelas).toUpperCase(), d);
    return map;
  }, [data?.desainJadwal]);

  const savedDesain = desainMap.get(selectedKelas);
  const [temaDraft, setTemaDraft] = useState<string>(savedDesain?.temaId || getDefaultTemaKelas(selectedKelas));
  const [judulDraft, setJudulDraft] = useState<string>(savedDesain?.judulPoster || `Jadwal Pelajaran Kelas ${selectedKelas}`);
  const [subJudulDraft, setSubJudulDraft] = useState<string>(savedDesain?.subJudulPoster || "");
  const [footerDraft, setFooterDraft] = useState<string>(savedDesain?.catatanFooter || "");
  const [savingTheme, setSavingTheme] = useState(false);

  useEffect(() => {
    const d = desainMap.get(selectedKelas);
    setTemaDraft(d?.temaId || getDefaultTemaKelas(selectedKelas));
    setJudulDraft(d?.judulPoster || `Jadwal Pelajaran Kelas ${selectedKelas}`);
    setSubJudulDraft(d?.subJudulPoster || "");
    setFooterDraft(d?.catatanFooter || "");
  }, [selectedKelas, desainMap]);

  const activeSub = selectedKelas === "A" ? subKelasA : "UMUM";

  const slotsKelas = useMemo<JadwalSlotRow[]>(() => {
    return (data?.jadwal || [])
      .filter((j: any) => String(j.kelas).toUpperCase() === selectedKelas && (selectedKelas !== "A" || (j.subKelas || "A Kecil") === subKelasA))
      .sort((a: any, b: any) => {
        const ha = HARI_MINGGUAN.indexOf(a.hari);
        const hb = HARI_MINGGUAN.indexOf(b.hari);
        if (ha !== hb) return ha - hb;
        const ja = String(a.jamMulai || "15:30").localeCompare(String(b.jamMulai || "15:30"));
        if (ja !== 0) return ja;
        return Number(a.urutan || 1) - Number(b.urutan || 1);
      });
  }, [data?.jadwal, selectedKelas, subKelasA]);

  const mapelList = useMemo<any[]>(() => {
    const fromDb = data?.masterMapel || [];
    if (fromDb.length > 0) return fromDb;
    return DEFAULT_MAPEL_LIST.map((m, i) => ({ id: -(i + 1), ...m, aktif: 1 }));
  }, [data?.masterMapel]);

  const mapelAktifOptions = useMemo(() => {
    return mapelList
      .filter((m: any) => Number(m.aktif ?? 1) === 1 && (m.kelasTarget === "SEMUA" || !m.kelasTarget || m.kelasTarget === selectedKelas))
      .map((m: any) => ({ value: m.nama, label: m.singkatan ? `${m.nama} (${m.singkatan})` : m.nama }));
  }, [mapelList, selectedKelas]);

  const [slotModal, setSlotModal] = useState<any>(null);
  const [savingSlot, setSavingSlot] = useState(false);
  const [mapelModal, setMapelModal] = useState<any>(null);
  const [savingMapel, setSavingMapel] = useState(false);

  const preset = getDesainJadwalPreset(temaDraft, selectedKelas);

  const handleSaveTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTheme(true);
    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SAVE_DESAIN_JADWAL",
          payload: {
            actorStaffId,
            kelas: selectedKelas,
            temaId: temaDraft,
            judulPoster: judulDraft,
            subJudulPoster: subJudulDraft,
            catatanFooter: footerDraft,
          },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        onRefresh();
        notify(`Desain poster Kelas ${selectedKelas} disimpan!`, "success");
      } else {
        notify(json.error || "Gagal menyimpan desain poster.", "error");
      }
    } catch {
      notify("Koneksi gagal saat menyimpan tema.", "error");
    }
    setSavingTheme(false);
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotModal) return;
    setSavingSlot(true);
    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SAVE_JADWAL_SLOT",
          payload: { ...slotModal, actorStaffId, kelas: selectedKelas, subKelas: activeSub },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setSlotModal(null);
        onRefresh();
        notify("Slot jadwal pelajaran berhasil disimpan!", "success");
      } else {
        notify(json.error || "Gagal menyimpan jadwal.", "error");
      }
    } catch {
      notify("Koneksi gagal saat menyimpan jadwal.", "error");
    }
    setSavingSlot(false);
  };

  const handleDeleteSlot = async (slot: any) => {
    const ok = await askConfirm({
      title: `Hapus "${slot.materi}"?`,
      message: `Slot hari ${slot.hari} (${slot.jamMulai || "15:30"}–${slot.jamSelesai || "16:30"}) akan dihapus dari jadwal Kelas ${selectedKelas}.`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "DELETE_JADWAL_SLOT", payload: { id: slot.id, actorStaffId } }),
    });
    const json = await res.json();
    if (json.ok) {
      onRefresh();
      notify("Slot jadwal dihapus.", "info");
    } else {
      notify(json.error || "Gagal menghapus slot.", "error");
    }
  };

  const handleSaveMapel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapelModal) return;
    setSavingMapel(true);
    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SAVE_MAPEL",
          payload: { ...mapelModal, id: mapelModal.id > 0 ? mapelModal.id : undefined },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setMapelModal(null);
        onRefresh();
        notify("Daftar mata pelajaran manual diperbarui!", "success");
      } else {
        notify(json.error || "Gagal menyimpan mata pelajaran.", "error");
      }
    } catch {
      notify("Koneksi gagal.", "error");
    }
    setSavingMapel(false);
  };

  const handleDeleteMapel = async (m: any) => {
    if (Number(m.id) <= 0) {
      notify("Simpan/tambah mapel dulu agar tersinkron ke database.", "info");
      return;
    }
    const ok = await askConfirm({
      title: `Hapus Mata Pelajaran "${m.nama}"?`,
      message: "Jadwal yang sudah tersimpan tetap aman karena nama pelajaran disimpan di masing-masing slot.",
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "DELETE_MAPEL", payload: { id: m.id } }),
    });
    const json = await res.json();
    if (json.ok) {
      onRefresh();
      notify(`"${m.nama}" dihapus dari daftar.`, "info");
    } else {
      notify(json.error || "Gagal menghapus.", "error");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setInnerTab("jadwal")}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition ${
              innerTab === "jadwal" ? "bg-[#0F5132] text-white border-[#D4AF37]" : "bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            📅 Jadwal &amp; Desain Poster Unik
          </button>
          <button
            type="button"
            onClick={() => setInnerTab("mapel")}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition ${
              innerTab === "mapel" ? "bg-[#0F4C5C] text-white border-[#D4AF37]" : "bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            📚 Master Mata Pelajaran Manual ({mapelList.length})
          </button>
        </div>
        {innerTab === "jadwal" && (
          <button
            type="button"
            onClick={() => setShowPosterModal(true)}
            className="px-4 py-2 rounded-xl bg-[#D4AF37] text-slate-950 text-xs font-extrabold shadow-sm hover:brightness-95"
          >
            ⬇ Preview &amp; Download PNG / PDF
          </button>
        )}
      </div>

      {innerTab === "jadwal" && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(["A", "B", "C"] as const).map((k) => {
                const th = getDesainJadwalPreset(desainMap.get(k)?.temaId, k);
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSelectedKelas(k)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition flex items-center gap-1.5 ${
                      selectedKelas === k
                        ? "bg-[#0F5132] text-white border-[#D4AF37] shadow-sm"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0F5132]"
                    }`}
                  >
                    <span>Kelas {k}</span>
                    <span className="w-2.5 h-2.5 rounded-full border border-white/60" style={{ background: th.headerBg }} />
                  </button>
                );
              })}

              {selectedKelas === "A" && (
                <div className="flex gap-1 pl-2 border-l border-slate-200">
                  {["A Kecil", "A Besar"].map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setSubKelasA(sub)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold border ${
                        subKelasA === sub ? "bg-[#0F4C5C] text-white border-[#0F4C5C]" : "bg-white text-slate-600 border-slate-200"
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {canEditSelected && (
              <button
                type="button"
                onClick={() =>
                  setSlotModal({
                    id: null,
                    hari: "Senin",
                    jamMulai: "15:30",
                    jamSelesai: "16:30",
                    materi: mapelAktifOptions[0]?.value || "",
                    pengajar: "",
                    keteranganCustom: "",
                    urutan: 1,
                  })
                }
                className="px-4 py-2 rounded-xl bg-[#0F5132] text-white text-xs font-bold shadow-sm hover:bg-[#0c4228]"
              >
                + Tambah Pelajaran Kelas {selectedKelas}
              </button>
            )}
          </div>

          {!canEditSelected && (
            <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-sky-900 font-semibold">
              Mode lihat &amp; unduh saja: Sebagai Wali Kelas <b>{staffUser?.waliKelas}</b>, Anda hanya dapat mengubah jadwal &amp; tema milik <b>Kelas {staffUser?.waliKelas}</b>.
            </div>
          )}

          <form onSubmit={handleSaveTheme} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-extrabold text-sm text-[#0F4C5C]">Desain Poster Jadwal Kelas {selectedKelas}</h4>
                <p className="text-[11px] text-slate-500">Setiap kelas punya desain sendiri agar mudah dibedakan saat diunduh &amp; dibagikan ke WA orang tua.</p>
              </div>
              {canEditSelected && (
                <button
                  type="submit"
                  disabled={savingTheme}
                  className="px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-bold hover:bg-[#0b3a46] disabled:opacity-60"
                >
                  {savingTheme ? "Menyimpan..." : "Simpan Desain Kelas"}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {DESAIN_JADWAL_PRESETS.map((t) => {
                const picked = temaDraft === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={!canEditSelected}
                    onClick={() => setTemaDraft(t.id)}
                    style={{
                      backgroundImage: `linear-gradient(145deg, ${t.bgStart} 0%, ${t.bgEnd} 100%)`,
                      color: t.ink,
                      borderColor: picked ? "#0F5132" : t.cardBorder,
                    }}
                    className={`text-left p-3 rounded-2xl border-2 transition disabled:opacity-80 ${
                      picked ? "ring-2 ring-[#D4AF37] shadow-md" : "hover:shadow-sm"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold">{t.nama}</span>
                      <span
                        style={{ background: t.headerBg, color: t.headerText }}
                        className="px-2 py-0.5 rounded-full text-[9px] font-extrabold shrink-0"
                      >
                        {picked ? "✓ Aktif" : t.layout}
                      </span>
                    </div>
                    <p style={{ color: t.muted }} className="text-[10px] mt-1">{t.rekomendasi} — {t.deskripsi}</p>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <input
                type="text"
                disabled={!canEditSelected}
                placeholder="Judul Header Poster"
                value={judulDraft}
                onChange={(e) => setJudulDraft(e.target.value)}
                className="app-input px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50"
              />
              <input
                type="text"
                disabled={!canEditSelected}
                placeholder="Subjudul Poster (mis. Program Iqra & Adab)"
                value={subJudulDraft}
                onChange={(e) => setSubJudulDraft(e.target.value)}
                className="app-input px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50"
              />
              <input
                type="text"
                disabled={!canEditSelected}
                placeholder="Catatan Footer Poster"
                value={footerDraft}
                onChange={(e) => setFooterDraft(e.target.value)}
                className="app-input px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50"
              />
            </div>
          </form>

          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h4 className="font-extrabold text-sm text-[#0F4C5C]">
              Slot Jadwal Kelas {selectedKelas}{selectedKelas === "A" ? ` (${subKelasA})` : ""} — {slotsKelas.length} Pelajaran
            </h4>
            {slotsKelas.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                Belum ada slot jadwal untuk kelas ini. Klik <b>+ Tambah Pelajaran</b> di atas.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {slotsKelas.map((s: any) => (
                  <div key={s.id} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full bg-[#0F5132] text-white text-[10px] font-extrabold">{s.hari}</span>
                        <span className="px-2 py-0.5 rounded-lg bg-amber-50 border border-[#D4AF37]/50 text-[#0F4C5C] text-[10px] font-bold">
                          {s.jamMulai || "15:30"}–{s.jamSelesai || "16:30"}
                        </span>
                      </div>
                      <p className="text-sm font-extrabold text-slate-900 truncate">{s.materi}</p>
                      {(s.pengajar || s.keteranganCustom) && (
                        <p className="text-[11px] text-slate-500 truncate">
                          {[s.pengajar, s.keteranganCustom].filter(Boolean).join(" • ")}
                        </p>
                      )}
                    </div>
                    {canEditSelected && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setSlotModal({
                              id: s.id,
                              hari: s.hari,
                              jamMulai: s.jamMulai || "15:30",
                              jamSelesai: s.jamSelesai || "16:30",
                              materi: s.materi,
                              pengajar: s.pengajar || "",
                              keteranganCustom: s.keteranganCustom || "",
                              urutan: s.urutan || 1,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px] font-bold text-[#0F4C5C]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSlot(s)}
                          className="px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-[11px] font-bold hover:bg-rose-100"
                        >
                          Hapus
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-slate-600 uppercase tracking-wider">Pratinjau Langsung Desain Poster</p>
              <button
                type="button"
                onClick={() => setShowPosterModal(true)}
                className="text-xs font-bold text-[#0F5132] hover:underline"
              >
                Buka Layar Penuh &amp; Unduh →
              </button>
            </div>
            <JadwalPosterCard
              madrasahName={data?.sim?.namaMadrasah || "MADRASAH ASMAUL HUSNA"}
              kelas={selectedKelas}
              subKelasLabel={selectedKelas === "A" ? subKelasA : undefined}
              judulPoster={judulDraft}
              subJudulPoster={subJudulDraft}
              catatanFooter={footerDraft}
              preset={preset}
              slots={slotsKelas}
            />
          </div>
        </div>
      )}

      {innerTab === "mapel" && (
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="font-extrabold text-sm sm:text-base text-[#0F4C5C]">Kelola Nama Mata Pelajaran (Manual)</h4>
              <p className="text-xs text-slate-500">Tambah, ubah nama, nonaktifkan, atau hapus mata pelajaran sesuka hati agar langsung muncul di pilihan jadwal semua kelas.</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setMapelModal({ id: 0, nama: "", singkatan: "", kelasTarget: "SEMUA", aktif: 1, urutan: mapelList.length + 1 })
              }
              className="px-4 py-2 rounded-xl bg-[#0F5132] text-white text-xs font-bold shrink-0"
            >
              + Tambah Mata Pelajaran
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {mapelList.map((m: any) => (
              <div key={m.id} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {m.singkatan && (
                      <span className="px-1.5 py-0.5 rounded-md bg-white border border-slate-200 font-mono text-[10px] font-bold text-[#0F4C5C]">
                        {m.singkatan}
                      </span>
                    )}
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold ${Number(m.aktif ?? 1) === 1 ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>
                      {Number(m.aktif ?? 1) === 1 ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-extrabold text-slate-900 mt-1 truncate">{m.nama}</p>
                  <p className="text-[10px] text-slate-500">Target: {m.kelasTarget === "SEMUA" ? "Semua Kelas" : `Kelas ${m.kelasTarget}`} • Urut #{m.urutan || 1}</p>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMapelModal({ ...m, aktif: Number(m.aktif ?? 1) })}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[10px] font-bold text-[#0F4C5C]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteMapel(m)}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-[10px] font-bold"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {slotModal && (
        <div className="fixed inset-0 z-[90] bg-slate-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 animate-soft-fade">
          <form onSubmit={handleSaveSlot} className="bg-white w-full max-w-md rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-3.5 animate-modal-pop">
            <h4 className="font-extrabold text-base text-[#0F4C5C]">
              {slotModal.id ? "Edit Slot Jadwal" : `Tambah Pelajaran Kelas ${selectedKelas}`}
            </h4>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600">Hari</label>
                <RoundedSelect
                  size="sm"
                  value={slotModal.hari}
                  onChange={(val) => setSlotModal({ ...slotModal, hari: val })}
                  options={HARI_MINGGUAN.map((h) => ({ value: h, label: h }))}
                  searchable={false}
                  ariaLabel="Hari pelajaran"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600">Urutan</label>
                <input
                  type="number"
                  min={1}
                  value={slotModal.urutan}
                  onChange={(e) => setSlotModal({ ...slotModal, urutan: Number(e.target.value || 1) })}
                  className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600">Jam Mulai</label>
                <input
                  type="time"
                  value={slotModal.jamMulai}
                  onChange={(e) => setSlotModal({ ...slotModal, jamMulai: e.target.value })}
                  className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600">Jam Selesai</label>
                <input
                  type="time"
                  value={slotModal.jamSelesai}
                  onChange={(e) => setSlotModal({ ...slotModal, jamSelesai: e.target.value })}
                  className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600">Pilih Cepat dari Master Mapel</label>
              <RoundedSelect
                size="sm"
                value={mapelAktifOptions.some((o) => o.value === slotModal.materi) ? slotModal.materi : ""}
                onChange={(val) => {
                  if (val) setSlotModal({ ...slotModal, materi: val });
                }}
                options={[{ value: "", label: "— Atau ketik manual di bawah —" }, ...mapelAktifOptions]}
                ariaLabel="Pilih master mapel"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600">Nama Mata Pelajaran (bisa ketik bebas) *</label>
              <input
                required
                type="text"
                placeholder="Contoh: Iqra Jilid 2 / Tilawati / Libur"
                value={slotModal.materi}
                onChange={(e) => setSlotModal({ ...slotModal, materi: e.target.value })}
                className="app-input w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600">Guru / Ustadz(ah)</label>
                <input
                  type="text"
                  placeholder="Opsional"
                  value={slotModal.pengajar}
                  onChange={(e) => setSlotModal({ ...slotModal, pengajar: e.target.value })}
                  className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600">Catatan</label>
                <input
                  type="text"
                  placeholder="Mis. bawa Juz Amma"
                  value={slotModal.keteranganCustom}
                  onChange={(e) => setSlotModal({ ...slotModal, keteranganCustom: e.target.value })}
                  className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setSlotModal(null)} className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-100 text-slate-700">
                Batal
              </button>
              <button type="submit" disabled={savingSlot} className="px-5 py-2 text-xs font-bold rounded-xl bg-[#0F5132] text-white disabled:opacity-60">
                {savingSlot ? "Menyimpan..." : "Simpan Slot"}
              </button>
            </div>
          </form>
        </div>
      )}

      {mapelModal && (
        <div className="fixed inset-0 z-[90] bg-slate-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 animate-soft-fade">
          <form onSubmit={handleSaveMapel} className="bg-white w-full max-w-md rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-3.5 animate-modal-pop">
            <h4 className="font-extrabold text-base text-[#0F4C5C]">
              {mapelModal.id > 0 ? "Edit Mata Pelajaran" : "Tambah Mata Pelajaran Baru"}
            </h4>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Nama Mata Pelajaran *</label>
              <input
                required
                type="text"
                placeholder="Contoh: Praktek Wudhu & Sholat"
                value={mapelModal.nama}
                onChange={(e) => setMapelModal({ ...mapelModal, nama: e.target.value })}
                className="app-input w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600">Singkatan</label>
                <input
                  type="text"
                  placeholder="Mis. FQH"
                  value={mapelModal.singkatan}
                  onChange={(e) => setMapelModal({ ...mapelModal, singkatan: e.target.value })}
                  className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600">Urutan</label>
                <input
                  type="number"
                  min={1}
                  value={mapelModal.urutan}
                  onChange={(e) => setMapelModal({ ...mapelModal, urutan: Number(e.target.value || 1) })}
                  className="app-input w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600">Berlaku Untuk</label>
                <RoundedSelect
                  size="sm"
                  value={mapelModal.kelasTarget}
                  onChange={(val) => setMapelModal({ ...mapelModal, kelasTarget: val })}
                  options={[
                    { value: "SEMUA", label: "Semua Kelas" },
                    { value: "A", label: "Khusus Kelas A" },
                    { value: "B", label: "Khusus Kelas B" },
                    { value: "C", label: "Khusus Kelas C" },
                  ]}
                  searchable={false}
                  ariaLabel="Target kelas mapel"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600">Status</label>
                <RoundedSelect
                  size="sm"
                  value={String(mapelModal.aktif ?? 1)}
                  onChange={(val) => setMapelModal({ ...mapelModal, aktif: val === "1" ? 1 : 0 })}
                  options={[
                    { value: "1", label: "Aktif" },
                    { value: "0", label: "Nonaktif" },
                  ]}
                  searchable={false}
                  ariaLabel="Status mapel"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setMapelModal(null)} className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-100 text-slate-700">
                Batal
              </button>
              <button type="submit" disabled={savingMapel} className="px-5 py-2 text-xs font-bold rounded-xl bg-[#0F5132] text-white disabled:opacity-60">
                {savingMapel ? "Menyimpan..." : "Simpan Mapel"}
              </button>
            </div>
          </form>
        </div>
      )}

      {showPosterModal && (
        <JadwalPosterModal
          onClose={() => setShowPosterModal(false)}
          madrasahName={data?.sim?.namaMadrasah || "MADRASAH ASMAUL HUSNA"}
          logoUrl={data?.sim?.logoUrl || ""}
          kelas={selectedKelas}
          subKelasLabel={selectedKelas === "A" ? subKelasA : undefined}
          judulPoster={judulDraft}
          subJudulPoster={subJudulDraft}
          catatanFooter={footerDraft}
          temaId={temaDraft}
          slots={slotsKelas}
        />
      )}
    </div>
  );
}
