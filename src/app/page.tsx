"use client";
import React, { useEffect, useState } from "react";
import LogoMadrasah from "@/components/LogoMadrasah";
import RuangKelasWorkspace from "@/components/RuangKelasWorkspace";
import MasterSimWorkspace from "@/components/MasterSimWorkspace";
import InfaqPhbiWorkspace from "@/components/InfaqPhbiWorkspace";
import BotWaWorkspace from "@/components/BotWaWorkspace";
import SopWorkspace from "@/components/SopWorkspace";
import PendaftaranWorkspace from "@/components/PendaftaranWorkspace";
import PosterCarousel from "@/components/PosterCarousel";
import PendaftaranModal from "@/components/PendaftaranModal";
import AktivasiOrtuModal from "@/components/AktivasiOrtuModal";
import { ToastProvider, useToast } from "@/components/ToastSystem";
import { DAFTAR_MENU_INTERNAL, HARI_MINGGUAN, formatRupiah, parseQuranList, getDesainJadwalPreset, normalizeSubKelasA, formatSubKelasALabel, formatBulanIndo, formatTanggalIndo, getCurrentMonthWib, getPreviousMonths, resolveInfaqRecordForMonth } from "@/lib/constants";
import JadwalPosterModal from "@/components/JadwalPosterModal";
import BintangKesolehanShowcase from "@/components/BintangKesolehanShowcase";
import RoundedSelect from "@/components/RoundedSelect";
import { normalizeDriveImageUrl } from "@/lib/drive";

function formatCapaianText(pr: any): string {
  if (!pr || pr.statusHadir !== "Masuk") return "—";
  if (pr.jenisCapaian === "Iqra") {
    const jilid = pr.iqraJilid || "Iqra";
    const hal = pr.iqraHalaman ? ` Hal ${pr.iqraHalaman}` : "";
    const baris = pr.iqraBaris ? ` (${pr.iqraBaris})` : "";
    return `${jilid}${hal}${baris}`;
  }
  if (pr.jenisCapaian === "Hafalan Al-Quran") {
    const qList = parseQuranList(pr);
    if (qList.length > 1) {
      return `${qList.length} surat: ` + qList.map((q) => {
        const ayat = q.quranAyat === "FULL 1 Surat" ? "FULL" : q.quranAyat;
        return `${q.quranSurat}${ayat ? ` (${ayat})` : ""}`;
      }).join(", ");
    }
    if (qList.length === 1) {
      const q = qList[0];
      const juz = q.quranJuz ? `${q.quranJuz} • ` : "";
      const ayat = q.quranAyat ? ` (${q.quranAyat})` : "";
      return `${juz}${q.quranSurat}${ayat}`;
    }
    const juz = pr.quranJuz ? `${pr.quranJuz} • ` : "";
    const surat = pr.quranSurat || "Al-Qur'an";
    const ayat = pr.quranAyat ? ` (${pr.quranAyat})` : "";
    return `${juz}${surat}${ayat}`;
  }
  return [pr.doaAdab, pr.catatanGuru].filter(Boolean).join(" — ") || pr.jenisCapaian || "—";
}

function SimAppContent() {
  const { notify, askConfirm } = useToast();
  const [data, setData] = useState<any>(null);
  const [mode, setMode] = useState<"UMUM" | "INTERNAL">("UMUM");
  const [tabUmum, setTabUmum] = useState<"dashboard" | "ortu" | "infaq" | "sop" | "aduan">("dashboard");
  const [tabOrtu, setTabOrtu] = useState<"belajar" | "capaian" | "kehadiran" | "infaq" | "saran" | "akun">("belajar");
  const [showPosterOrtu, setShowPosterOrtu] = useState(false);
  const [akunCurPass, setAkunCurPass] = useState("");
  const [akunNewUser, setAkunNewUser] = useState("");
  const [akunNewPass, setAkunNewPass] = useState("");
  const [akunConfirmPass, setAkunConfirmPass] = useState("");
  const [akunShowPw, setAkunShowPw] = useState(false);
  const [savingAkunOrtu, setSavingAkunOrtu] = useState(false);
  const [menuInternal, setMenuInternal] = useState<string>("1");

  const [staffUser, setStaffUser] = useState<any>(null);
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loggingInStaff, setLoggingInStaff] = useState(false);

  const [ortuKelas, setOrtuKelas] = useState<"A" | "B" | "C">("B");
  const [ortuUser, setOrtuUser] = useState("");
  const [ortuPass, setOrtuPass] = useState("");
  const [loggingInOrtu, setLoggingInOrtu] = useState(false);
  const [loggedOrtu, setLoggedOrtu] = useState<any>(null);

  const [showDaftarModal, setShowDaftarModal] = useState(false);
  const [showAktivasiModal, setShowAktivasiModal] = useState(false);
  const [selectedPhbiModal, setSelectedPhbiModal] = useState<any>(null);
  const [openSopId, setOpenSopId] = useState<number | null>(null);

  const [aduanNama, setAduanNama] = useState("");
  const [aduanKategori, setAduanKategori] = useState("Saran");
  const [aduanPesan, setAduanPesan] = useState("");

  const loadData = async () => {
    try {
      const res = await fetch("/api/sim");
      const json = await res.json();
      if (json.ok) {
        setData(json);
      }
    } catch {
      notify("Gagal memuat data dari server.", "error");
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <img src="/logo-madrasah.png" alt="Logo Madrasah Asmaul Husna" className="w-20 h-20 rounded-full object-contain animate-pulse" />
        <p className="font-extrabold text-sm sm:text-base text-[#0F5132]">
          Memuat SIM Madrasah Asmaul Husna...
        </p>
      </div>
    );
  }

  const sim = data.sim || {};
  const radius = sim.borderRadius || "rounded-2xl";
  const fontStyle = { fontFamily: `'${sim.fontFamily || "Plus Jakarta Sans"}', sans-serif` };

  const allowedMenus: string[] = staffUser
    ? staffUser.role === "DEVELOPER"
      ? ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]
      : (() => {
          try {
            return JSON.parse(staffUser.hakAksesMenu || '["1"]');
          } catch {
            return ["1"];
          }
        })()
    : [];

  const getWaliKelasByKelas = (kls: string) => (data.staff || []).find((s: any) => s.waliKelas === kls);
  const publishedSop = (data.sop || []).filter((s: any) => s.statusPublish === "PUBLISHED");
  const activePhbi = (data.phbi || []).filter((p: any) => p.statusAktif === "AKTIF");
  const pendingRegCount = (data.pendaftaran || []).filter((r: any) => r.statusTerima === "MENUNGGU").length;
  const belumLunasCount = (data.santri || []).filter((s: any) => s.statusInfaqBulanIni !== "LUNAS").length;

  // Data Wali Santri yang sedang login
  const santriOrtu = loggedOrtu ? (data.santri || []).find((s: any) => s.id === loggedOrtu.santriId) : null;
  const capaianOrtu = loggedOrtu ? (data.presensi || []).filter((p: any) => p.santriId === loggedOrtu.santriId) : [];
  const hadirOrtu = capaianOrtu.filter((c: any) => c.statusHadir === "Masuk").length;
  const izinOrtu = capaianOrtu.filter((c: any) => c.statusHadir === "Izin").length;
  const sakitOrtu = capaianOrtu.filter((c: any) => c.statusHadir === "Sakit").length;
  const alpaOrtu = capaianOrtu.filter((c: any) => c.statusHadir === "Tanpa Keterangan").length;
  const dokKelasOrtu = santriOrtu ? (data.dok || []).filter((d: any) => d.kelas === santriOrtu.kelas) : [];
  const targetSubOrtu = santriOrtu ? (santriOrtu.kelas === "A" ? (normalizeSubKelasA(santriOrtu.subKelas) || "A Kecil") : "UMUM") : "UMUM";
  const jadwalSlotsOrtu = santriOrtu
    ? (data.jadwal || []).filter(
        (j: any) =>
          String(j.kelas).toUpperCase() === String(santriOrtu.kelas).toUpperCase() &&
          (santriOrtu.kelas !== "A" || (j.subKelas || "A Kecil") === targetSubOrtu)
      )
    : [];
  const desainJadwalOrtu = santriOrtu
    ? (data.desainJadwal || []).find((d: any) => String(d.kelas).toUpperCase() === String(santriOrtu.kelas).toUpperCase())
    : null;
  const presetJadwalOrtu = santriOrtu ? getDesainJadwalPreset(desainJadwalOrtu?.temaId, santriOrtu.kelas) : null;
  const jadwalOrtu = santriOrtu
    ? HARI_MINGGUAN.map((hari) => {
        const items = jadwalSlotsOrtu
          .filter((j: any) => j.hari === hari)
          .sort((a: any, b: any) => String(a.jamMulai || "").localeCompare(String(b.jamMulai || "")) || Number(a.urutan || 1) - Number(b.urutan || 1));
        return { hari, items };
      }).filter((g) => g.items.length > 0)
    : [];

  const pilihTabUmum = (target: "dashboard" | "ortu" | "infaq" | "sop" | "aduan") => {
    setTabUmum(target);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // #1: Kunci tombol navigasi header saat sudah login
  const handleSwitchMode = async (target: "UMUM" | "INTERNAL") => {
    if (target === mode) return;
    if (mode === "INTERNAL" && staffUser && target === "UMUM") {
      const ok = await askConfirm({
        title: "Keluar dari Panel Internal?",
        message: "Anda masih login di Panel Internal. Untuk keamanan, silakan keluar (logout) terlebih dahulu sebelum berpindah ke Portal Umum.",
        confirmText: "Keluar & Pindah",
        cancelText: "Tetap di Internal",
      });
      if (!ok) return;
      setStaffUser(null);
      setLoginUser("");
      setLoginPass("");
      setMode("UMUM");
      notify("Anda telah keluar dari Panel Internal.", "info");
      return;
    }
    if (mode === "UMUM" && loggedOrtu && target === "INTERNAL") {
      const ok = await askConfirm({
        title: "Keluar dari Portal Wali Santri?",
        message: "Anda masih login sebagai Wali Santri. Silakan keluar terlebih dahulu sebelum membuka Login Internal.",
        confirmText: "Keluar & Buka Login",
        cancelText: "Tetap di Portal Ortu",
      });
      if (!ok) return;
      setLoggedOrtu(null);
      setOrtuUser("");
      setOrtuPass("");
      setMode("INTERNAL");
      notify("Anda telah keluar dari Portal Wali Santri.", "info");
      return;
    }
    setMode(target);
  };

  // #14: Submit Login Internal dengan Enter
  const handleLoginStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginUser.trim() || !loginPass) {
      notify("Masukkan username dan password terlebih dahulu.", "warning");
      return;
    }
    setLoggingInStaff(true);
    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "LOGIN_STAFF", payload: { username: loginUser.trim(), password: loginPass } }),
      });
      const json = await res.json();
      if (json.ok) {
        setStaffUser(json.user);
        let menus: string[] = ["1"];
        if (json.user.role === "DEVELOPER") {
          menus = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
        } else {
          try {
            menus = JSON.parse(json.user.hakAksesMenu || '["1"]');
          } catch {
            menus = ["1"];
          }
        }
        setMenuInternal(menus[0] || "1");
        setLoginPass("");
        notify(`Selamat datang, ${json.user.nama}!`, "success", "Login Berhasil");
      } else {
        notify(json.error || "Username atau password salah.", "error");
      }
    } catch {
      notify("Koneksi gagal saat login.", "error");
    }
    setLoggingInStaff(false);
  };

  // #14: Submit Login Orangtua dengan Enter
  const handleLoginOrtu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ortuUser.trim() || !ortuPass) {
      notify("Masukkan username dan password wali santri.", "warning");
      return;
    }
    setLoggingInOrtu(true);
    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "LOGIN_ORTU", payload: { kelas: ortuKelas, username: ortuUser.trim(), password: ortuPass } }),
      });
      const json = await res.json();
      if (json.ok) {
        setLoggedOrtu(json.ortu);
        setAkunNewUser(json.ortu?.username || "");
        setAkunCurPass("");
        setAkunNewPass("");
        setAkunConfirmPass("");
        if (json.wajibGantiPassword) {
          setTabOrtu("akun");
          notify("Selamat datang! Mohon ganti password default Anda terlebih dahulu di menu Atur Akun.", "warning", "Ganti Password Awal");
        } else {
          setTabOrtu("belajar");
          notify("Selamat datang di Portal Wali Santri!", "success");
        }
        setOrtuPass("");
      } else {
        notify(json.error || "Login gagal. Periksa kelas, username, dan password.", "error");
      }
    } catch {
      notify("Koneksi gagal saat login.", "error");
    }
    setLoggingInOrtu(false);
  };

  const handleUpdateAkunOrtu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loggedOrtu || !santriOrtu) return;
    if (akunNewPass && akunNewPass !== akunConfirmPass) {
      notify("Konfirmasi password baru tidak sama.", "warning");
      return;
    }
    setSavingAkunOrtu(true);
    try {
      const res = await fetch("/api/sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_AKUN_ORTU_MANDIRI",
          payload: {
            santriId: santriOrtu.id,
            currentPassword: akunCurPass,
            newUsername: akunNewUser.trim().toLowerCase() !== String(loggedOrtu.username || "").toLowerCase() ? akunNewUser.trim() : "",
            newPassword: akunNewPass,
          },
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setLoggedOrtu(json.ortu);
        setAkunNewUser(json.ortu?.username || "");
        setAkunCurPass("");
        setAkunNewPass("");
        setAkunConfirmPass("");
        loadData();
        notify(json.message || "Akun berhasil diperbarui!", "success", "Akun Tersimpan");
      } else {
        notify(json.error || "Gagal memperbarui akun.", "error");
      }
    } catch {
      notify("Koneksi gagal saat memperbarui akun.", "error");
    }
    setSavingAkunOrtu(false);
  };

  const handleKirimAduan = async (e: React.FormEvent, defaultNama?: string) => {
    e.preventDefault();
    if (!aduanPesan.trim()) {
      notify("Tuliskan isi pesan saran atau kritik terlebih dahulu.", "warning");
      return;
    }
    await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "KIRIM_ADUAN",
        payload: { namaPengirim: aduanNama.trim() || defaultNama || "", kategori: aduanKategori, pesan: aduanPesan.trim() },
      }),
    });
    setAduanNama("");
    setAduanPesan("");
    loadData();
    notify("Jazakumullahu Khairan, masukan Anda telah diterima pengurus.", "success", "Terkirim");
  };

  const handleLogoutStaff = async () => {
    const ok = await askConfirm({
      title: "Keluar dari Panel Internal?",
      message: "Sesi internal Anda akan diakhiri.",
      confirmText: "Keluar",
    });
    if (!ok) return;
    setStaffUser(null);
    setLoginUser("");
    setLoginPass("");
    notify("Anda berhasil logout.", "info");
  };

  const handleLogoutOrtu = async () => {
    const ok = await askConfirm({
      title: "Keluar dari Portal Wali Santri?",
      message: "Anda akan kembali ke halaman utama Portal Umum.",
      confirmText: "Keluar",
    });
    if (!ok) return;
    setLoggedOrtu(null);
    setOrtuUser("");
    setOrtuPass("");
    setTabUmum("dashboard");
    notify("Anda telah keluar dari Portal Wali Santri.", "info");
  };

  return (
    <div style={fontStyle} className="min-h-screen flex flex-col overflow-x-hidden">
      {/* HEADER PROPORSIONAL & TERKUNCI SAAT LOGIN */}
      <header className="no-print bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <LogoMadrasah logoUrl={sim.logoUrl} size={46} />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-lg lg:text-xl font-extrabold text-[#0F5132] tracking-tight truncate">
                {sim.namaMadrasah}
              </h1>
              <p className="text-[10px] sm:text-xs font-semibold text-[#0F4C5C] truncate">
                {sim.subJudul}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleSwitchMode("UMUM")}
              className={`px-3 sm:px-4 py-2 text-[11px] sm:text-xs font-bold rounded-xl transition flex items-center gap-1.5 ${
                mode === "UMUM"
                  ? "bg-[#0F5132] text-white shadow-sm"
                  : staffUser
                  ? "bg-slate-100 text-slate-400 border border-slate-200 hover:bg-slate-200"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
              title={staffUser ? "Keluar dari Panel Internal untuk pindah" : "Portal Umum"}
            >
              {staffUser && mode === "INTERNAL" && <span className="text-[10px]">🔒</span>}
              <span className="hidden sm:inline">Portal </span>Umum
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode("INTERNAL")}
              className={`px-3 sm:px-4 py-2 text-[11px] sm:text-xs font-bold rounded-xl border transition flex items-center gap-1.5 truncate max-w-[140px] sm:max-w-[220px] ${
                mode === "INTERNAL"
                  ? "bg-[#0F4C5C] text-white border-[#D4AF37] shadow-sm"
                  : loggedOrtu
                  ? "bg-slate-100 text-slate-400 border-slate-200"
                  : "bg-amber-50 text-[#0F4C5C] border-[#D4AF37]/80 hover:bg-amber-100"
              }`}
              title={loggedOrtu ? "Keluar dari Portal Wali Santri untuk membuka Login Internal" : "Login Internal"}
            >
              {loggedOrtu && mode === "UMUM" && <span className="text-[10px]">🔒</span>}
              <span className="truncate">
                {staffUser ? `Internal (${staffUser.nama.split(" ")[0]})` : "Login Internal"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* ==================== PORTAL UMUM ==================== */}
      {mode === "UMUM" && (
        <main className="max-w-7xl w-full mx-auto px-3 sm:px-5 py-4 sm:py-6 space-y-5 flex-1">
          {/* JIKA WALI SANTRI SUDAH LOGIN -> HANYA 5 SUB-MENU KHUSUS ORTU (#9) */}
          {loggedOrtu && santriOrtu ? (
            <div className="space-y-4">
              {/* Kartu Identitas Ananda */}
              <div className={`bg-gradient-to-r from-[#0F5132] to-[#0F4C5C] text-white p-4 sm:p-5 ${radius} shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
                <div className="flex items-center gap-3">
                  {santriOrtu.fotoUrl ? (
                    <img
                      src={santriOrtu.fotoUrl.startsWith("data:image/") ? santriOrtu.fotoUrl : normalizeDriveImageUrl(santriOrtu.fotoUrl)}
                      alt={santriOrtu.nama}
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-[#D4AF37] shrink-0 bg-white/10"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-white/15 border border-[#D4AF37]/60 flex items-center justify-center text-lg font-extrabold shrink-0">
                      {santriOrtu.kelas}
                    </div>
                  )}
                  <div>
                    <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-[#E6C768]">
                      Portal Wali Santri • Kelas {santriOrtu.kelas} ({santriOrtu.kelas === "A" ? formatSubKelasALabel(santriOrtu.subKelas) : (santriOrtu.subKelas || "Reguler")})
                    </p>
                    <h2 className="text-lg sm:text-xl font-extrabold">{santriOrtu.nama}</h2>
                    <p className="text-xs text-emerald-100">
                      Wali: {santriOrtu.namaOrtu}
                      {santriOrtu.kelas === "B" && ` • Total Poin: ${santriOrtu.totalPoin || 0} pts`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogoutOrtu}
                  className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-rose-600/80 border border-white/25 text-white text-xs font-bold transition self-start sm:self-center"
                >
                  Keluar
                </button>
              </div>

              {Number(loggedOrtu.wajibGantiPassword ?? 1) === 1 && tabOrtu !== "akun" && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
                  <span>
                    <b>Perhatian Keamanan:</b> Password akun Anda masih <b>default</b>. Segera buat password pribadi &amp; username singkat agar lebih aman dan mudah diingat.
                  </span>
                  <button
                    type="button"
                    onClick={() => { setAkunNewUser(loggedOrtu.username || ""); setTabOrtu("akun"); }}
                    className="px-3.5 py-1.5 rounded-xl bg-[#0F5132] text-white font-bold shrink-0"
                  >
                    Atur Akun Sekarang →
                  </button>
                </div>
              )}

              {/* 6 Sub-Menu Eksklusif Wali Santri */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {[
                  { id: "belajar", label: "Proses Belajar" },
                  { id: "capaian", label: "Capaian" },
                  { id: "kehadiran", label: "Kehadiran" },
                  { id: "infaq", label: "Infaq" },
                  { id: "saran", label: "Saran & Kritik" },
                  { id: "akun", label: Number(loggedOrtu.wajibGantiPassword ?? 1) === 1 ? "⚠ Atur Akun" : "⚙ Atur Akun" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTabOrtu(m.id as any)}
                    className={`px-3.5 py-3 text-xs sm:text-sm font-bold border rounded-2xl transition text-center ${
                      tabOrtu === m.id
                        ? "bg-[#0F5132] text-white border-[#D4AF37] shadow-sm"
                        : "bg-white text-slate-700 border-slate-200 hover:border-[#0F5132]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* SUB-MENU 1: PROSES BELAJAR ANANDA */}
              {tabOrtu === "belajar" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 shadow-sm space-y-3`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm sm:text-base font-extrabold text-[#0F4C5C]">Jadwal Belajar Ananda (Kelas {santriOrtu.kelas})</h3>
                        <button
                          type="button"
                          onClick={() => setShowPosterOrtu(true)}
                          className="px-3 py-1.5 rounded-xl bg-[#D4AF37] text-slate-950 text-[11px] font-extrabold shadow-sm hover:brightness-95"
                        >
                          ⬇ Download Poster
                        </button>
                      </div>
                      {jadwalOrtu.length === 0 ? (
                        <p className="text-xs text-slate-500 py-4 text-center">Jadwal pelajaran belum ditambahkan oleh wali kelas.</p>
                      ) : (
                        <div className="space-y-2">
                          {jadwalOrtu.map((g) => (
                            <div
                              key={g.hari}
                              style={presetJadwalOrtu ? { borderColor: presetJadwalOrtu.cardBorder } : undefined}
                              className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5"
                            >
                              <div className="flex items-center justify-between">
                                <span
                                  style={presetJadwalOrtu ? { background: presetJadwalOrtu.dayBadgeBg, color: presetJadwalOrtu.dayBadgeText } : undefined}
                                  className="px-2.5 py-0.5 rounded-full font-extrabold text-[10px] uppercase bg-[#0F5132] text-white"
                                >
                                  {g.hari}
                                </span>
                                <span className="text-[10px] font-bold text-slate-400">{g.items.length} mapel</span>
                              </div>
                              {g.items.map((it: any, idx: number) => (
                                <div key={it.id || idx} className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-100">
                                  <span className="font-bold text-slate-800 truncate">{it.materi}</span>
                                  <span className="text-[10px] font-bold text-[#0F4C5C] whitespace-nowrap">
                                    {it.jamMulai || "15:30"}–{it.jamSelesai || "16:30"}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 shadow-sm space-y-3`}>
                      <h3 className="text-sm sm:text-base font-extrabold text-[#0F4C5C]">Ringkasan Belajar Terbaru</h3>
                      <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-1">
                        <p className="font-bold text-[#0F5132]">Status KBM: {data.kbm?.statusKbm}</p>
                        <p className="text-slate-600">{data.kbm?.jamBelajar} — {data.kbm?.catatanHariIni}</p>
                      </div>
                      {capaianOrtu.length > 0 ? (
                        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-bold text-[#0F4C5C]">Catatan Terakhir ({capaianOrtu[0].tanggal})</p>
                            {capaianOrtu[0].nilai && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-[#D4AF37]/60 text-[#0F5132] font-extrabold text-[10px]">
                                Nilai: {capaianOrtu[0].nilai}
                              </span>
                            )}
                          </div>
                          {capaianOrtu[0].jenisCapaian === "Hafalan Al-Quran" && parseQuranList(capaianOrtu[0]).length > 1 ? (
                            <div className="space-y-1.5">
                              {parseQuranList(capaianOrtu[0]).map((q, qi) => (
                                <div key={qi} className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2">
                                  <span className="font-semibold text-slate-800 truncate">
                                    {qi + 1}. {q.quranJuz} • {q.quranSurat}{q.quranAyat ? ` (${q.quranAyat})` : ""}
                                  </span>
                                  {q.nilai && (
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#0F5132] font-bold text-[10px] shrink-0">
                                      {q.nilai}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-slate-800 font-semibold">{formatCapaianText(capaianOrtu[0])}</p>
                          )}
                          {capaianOrtu[0].catatanGuru && (
                            <p className="text-slate-600 italic">&ldquo;{capaianOrtu[0].catatanGuru}&rdquo;</p>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">Belum ada catatan belajar yang tercatat.</p>
                      )}
                      {santriOrtu.kelas === "B" && (
                        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs flex items-center justify-between">
                          <span className="font-bold text-amber-900">Total Point Akhlak &amp; Disiplin</span>
                          <span className="text-base font-extrabold text-[#0F5132]">{santriOrtu.totalPoin || 0} pts</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {dokKelasOrtu.length > 0 && (
                    <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 shadow-sm space-y-3`}>
                      <h3 className="text-sm sm:text-base font-extrabold text-[#0F4C5C]">Dokumentasi &amp; Kegiatan Kelas {santriOrtu.kelas}</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {dokKelasOrtu.slice(0, 6).map((d: any) => (
                          <div key={d.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                            {d.fotoUrl && (
                              <img src={normalizeDriveImageUrl(d.fotoUrl)} alt={d.judul} className="w-full h-36 object-cover rounded-xl" />
                            )}
                            <p className="text-[10px] font-bold text-slate-400">{d.tanggal}</p>
                            <p className="text-xs sm:text-sm font-extrabold text-[#0F4C5C]">{d.judul}</p>
                            {d.deskripsi && <p className="text-xs text-slate-600">{d.deskripsi}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* SUB-MENU 2: CAPAIAN */}
              {tabOrtu === "capaian" && (
                <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 shadow-sm space-y-3.5`}>
                  <h3 className="text-base font-extrabold text-[#0F4C5C]">Riwayat Capaian Iqra / Al-Qur&apos;an / Doa Ananda</h3>
                  {capaianOrtu.filter((c: any) => c.statusHadir === "Masuk").length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">Belum ada riwayat capaian tercatat.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {capaianOrtu
                        .filter((c: any) => c.statusHadir === "Masuk")
                        .map((c: any) => {
                          const qItems = c.jenisCapaian === "Hafalan Al-Quran" ? parseQuranList(c) : [];
                          return (
                            <div key={c.id} className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[11px] font-bold text-slate-500">{c.tanggal}</span>
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200">
                                    {c.jenisCapaian || "Capaian"}
                                  </span>
                                  {qItems.length > 1 && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-[#0F4C5C] border border-sky-200">
                                      {qItems.length} surat
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                  {c.nilai && (
                                    <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-[#D4AF37]/70 text-[#0F5132] text-[11px] font-extrabold">
                                      {qItems.length > 1 ? `Rata-rata: ${c.nilai}` : `Nilai: ${c.nilai}`}
                                    </span>
                                  )}
                                  {santriOrtu.kelas === "B" && (
                                    <span className="px-2.5 py-0.5 rounded-full bg-[#0F5132] text-[#E6C768] text-[11px] font-extrabold">
                                      {c.poinHarian > 0 ? `+${c.poinHarian}` : (c.poinHarian || 0)} pts
                                    </span>
                                  )}
                                </div>
                              </div>
                              {qItems.length > 1 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                  {qItems.map((q, qi) => (
                                    <div key={qi} className="px-3 py-2 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2 text-xs">
                                      <span className="font-bold text-slate-800 truncate">
                                        {qi + 1}. {q.quranJuz} • {q.quranSurat}{q.quranAyat ? ` (${q.quranAyat})` : ""}
                                      </span>
                                      {q.nilai && (
                                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#0F5132] font-bold text-[10px] shrink-0">
                                          {q.nilai}
                                        </span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-sm font-extrabold text-slate-900">{formatCapaianText(c)}</p>
                              )}
                              {c.catatanGuru && <p className="text-xs text-slate-600 italic">&ldquo;{c.catatanGuru}&rdquo;</p>}
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}

              {/* SUB-MENU 3: KEHADIRAN */}
              {tabOrtu === "kehadiran" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: "Masuk", val: hadirOrtu, cls: "bg-emerald-50 border-emerald-200 text-emerald-800" },
                      { label: "Izin", val: izinOrtu, cls: "bg-amber-50 border-amber-200 text-amber-800" },
                      { label: "Sakit", val: sakitOrtu, cls: "bg-sky-50 border-sky-200 text-sky-800" },
                      { label: "Alpa", val: alpaOrtu, cls: "bg-rose-50 border-rose-200 text-rose-800" },
                    ].map((st) => (
                      <div key={st.label} className={`p-4 rounded-2xl border shadow-sm ${st.cls}`}>
                        <p className="text-xs font-bold opacity-80">{st.label}</p>
                        <p className="text-2xl font-extrabold mt-0.5">{st.val}x</p>
                      </div>
                    ))}
                  </div>
                  <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 shadow-sm space-y-2.5`}>
                    <h3 className="text-sm sm:text-base font-extrabold text-[#0F4C5C]">Riwayat Presensi Harian</h3>
                    {capaianOrtu.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4 text-center">Belum ada catatan kehadiran.</p>
                    ) : (
                      capaianOrtu.map((c: any) => (
                        <div key={c.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800">{c.tanggal}</span>
                          <span className={`px-3 py-1 rounded-full font-extrabold ${
                            c.statusHadir === "Masuk" ? "bg-emerald-100 text-emerald-800"
                            : c.statusHadir === "Izin" ? "bg-amber-100 text-amber-800"
                            : c.statusHadir === "Sakit" ? "bg-sky-100 text-sky-800"
                            : "bg-rose-100 text-rose-800"
                          }`}>
                            {c.statusHadir}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* SUB-MENU 4: INFAQ (Syahriah + QRIS Kelas + QRIS Masjid + PHBI) */}
              {tabOrtu === "infaq" && (
                <div className="space-y-4">
                  {(() => {
                    const currYm = getCurrentMonthWib();
                    const waliKelasOrtu = getWaliKelasByKelas(santriOrtu.kelas);
                    const defNom = Number(waliKelasOrtu?.nominalInfaq || 50000);
                    const recNow = resolveInfaqRecordForMonth(santriOrtu, data.infaqLog || [], currYm, defNom);
                    const isLunasNow = recNow.status === "LUNAS";
                    const prevList = getPreviousMonths(currYm, 3);
                    return (
                      <div className="space-y-3">
                        <div className={`p-4 sm:p-5 ${radius} border shadow-sm ${
                          isLunasNow
                            ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                            : "bg-amber-50 border-amber-300 text-amber-950"
                        }`}>
                          <p className="text-xs font-extrabold uppercase tracking-wider mb-1">
                            Status Infaq Syahriah • {formatBulanIndo(currYm)}
                          </p>
                          <p className="text-sm sm:text-base font-extrabold">
                            {isLunasNow
                              ? `Alhamdulillah, infaq ${formatBulanIndo(currYm)} sudah tercatat LUNAS${recNow.tanggalBayar ? ` (Tgl Bayar: ${formatTanggalIndo(recNow.tanggalBayar)})` : ""}.`
                              : `Pengingat Lembut: Infaq ${formatBulanIndo(currYm)} belum tercatat. Bapak/Ibu dapat menyalurkan melalui rekening/QRIS di bawah.`}
                          </p>
                          {isLunasNow && (
                            <p className="text-xs text-emerald-800 mt-1">
                              Nominal: <b>{formatRupiah(recNow.nominal)}</b>{recNow.metode ? ` • Metode: ${recNow.metode}` : ""}
                            </p>
                          )}
                        </div>

                        <div className={`bg-white p-4 ${radius} border border-slate-200 shadow-sm space-y-2.5`}>
                          <p className="text-xs font-extrabold text-[#0F4C5C]">Riwayat Infaq 3 Bulan Sebelumnya</p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {prevList.map((pm) => {
                              const pRec = resolveInfaqRecordForMonth(santriOrtu, data.infaqLog || [], pm, defNom);
                              const pLunas = pRec.status === "LUNAS";
                              return (
                                <div
                                  key={pm}
                                  className={`p-3 rounded-2xl border text-xs flex items-center justify-between gap-2 ${
                                    pLunas ? "bg-emerald-50/70 border-emerald-200" : "bg-amber-50/70 border-amber-200"
                                  }`}
                                >
                                  <div>
                                    <p className="font-extrabold text-slate-900">{formatBulanIndo(pm)}</p>
                                    <p className="text-[10px] text-slate-600">
                                      {pLunas
                                        ? pRec.tanggalBayar
                                          ? `Dibayar: ${formatTanggalIndo(pRec.tanggalBayar, true)}`
                                          : "Tercatat Lunas"
                                        : "Belum tercatat lunas"}
                                    </p>
                                  </div>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                                    pLunas ? "bg-emerald-600 text-white" : "bg-amber-200 text-amber-950"
                                  }`}>
                                    {pLunas ? "LUNAS" : "BELUM"}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Infaq Kelas Ananda */}
                    {(() => {
                      const wali = getWaliKelasByKelas(santriOrtu.kelas);
                      return (
                        <div className={`bg-white p-5 ${radius} border border-slate-200 shadow-sm space-y-3`}>
                          <span className="inline-block text-[11px] font-bold px-3 py-1 rounded-full bg-[#0F5132] text-white">
                            Infaq Kelas {santriOrtu.kelas}
                          </span>
                          <p className="text-sm font-extrabold text-[#0F4C5C]">Wali: {wali?.nama || `Wali Kelas ${santriOrtu.kelas}`}</p>
                          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                            <p>Bank: <b>{wali?.namaBank || "Belum diatur"}</b></p>
                            <p>No. Rekening: <b className="font-mono text-sm text-[#0F5132]">{wali?.noRekening || "—"}</b></p>
                            <p>Atas Nama: <b>{wali?.atasNama || "—"}</b></p>
                            <p>Nominal Bulanan: <b>{formatRupiah(wali?.nominalInfaq || 50000)}</b></p>
                          </div>
                          {wali?.qrisUrl && (
                            <img src={normalizeDriveImageUrl(wali.qrisUrl)} alt="QRIS Kelas" className="w-44 h-44 object-contain mx-auto border rounded-2xl p-2 bg-white" />
                          )}
                        </div>
                      );
                    })()}

                    {/* Infaq Masjid Asmaul Husna */}
                    <div className={`bg-white p-5 ${radius} border border-slate-200 shadow-sm space-y-3`}>
                      <span className="inline-block text-[11px] font-bold px-3 py-1 rounded-full bg-[#D4AF37] text-slate-950">
                        Infaq Kemakmuran Masjid
                      </span>
                      <p className="text-sm font-extrabold text-[#0F4C5C]">{sim.namaMasjid || "Masjid Asmaul Husna"}</p>
                      <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-xs space-y-1">
                        <p>Bank: <b>{sim.bankMasjid || "Belum diatur"}</b></p>
                        <p>No. Rekening: <b className="font-mono text-sm text-[#0F5132]">{sim.noRekMasjid || "—"}</b></p>
                        <p>Atas Nama: <b>{sim.atasNamaMasjid || "DKM Masjid Asmaul Husna"}</b></p>
                      </div>
                      {sim.qrisMasjidUrl && (
                        <img src={normalizeDriveImageUrl(sim.qrisMasjidUrl)} alt="QRIS Masjid" className="w-44 h-44 object-contain mx-auto border rounded-2xl p-2 bg-white" />
                      )}
                    </div>
                  </div>

                  {/* Acara & Infaq PHBI Aktif */}
                  {activePhbi.length > 0 && (
                    <div className={`bg-white p-5 ${radius} border border-slate-200 shadow-sm space-y-3`}>
                      <h3 className="text-sm sm:text-base font-extrabold text-[#0F4C5C]">Program &amp; Infaq Acara PHBI</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {activePhbi.map((p: any) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedPhbiModal(p)}
                            className="text-left rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 hover:border-[#0F5132] transition shadow-sm"
                          >
                            <img src={normalizeDriveImageUrl(p.posterUrl || "") || "/posters/phbi-maulid-nabi.png"} alt={p.judul} className="w-full aspect-[2.3/1] object-cover" />
                            <div className="p-3 space-y-1">
                              <p className="text-xs font-extrabold text-[#0F4C5C] truncate">{p.judul}</p>
                              <p className="text-[11px] text-slate-600">Infaq saran: <b>{formatRupiah(p.nominalSaran)}</b></p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* SUB-MENU 5: SARAN & KRITIK */}
              {tabOrtu === "saran" && (
                <form
                  onSubmit={(e) => handleKirimAduan(e, `Wali ${santriOrtu.nama}`)}
                  className={`bg-white p-5 sm:p-6 ${radius} border border-slate-200 shadow-sm max-w-2xl mx-auto space-y-3.5`}
                >
                  <h3 className="text-base sm:text-lg font-extrabold text-[#0F5132]">Saran, Kritik &amp; Aduan Wali Santri</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input type="text" placeholder={`Kosongkan untuk: Wali ${santriOrtu.nama}`} value={aduanNama} onChange={(e) => setAduanNama(e.target.value)} className="app-input px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm" />
                    <RoundedSelect
                      value={aduanKategori}
                      onChange={setAduanKategori}
                      options={[
                        { value: "Saran", label: "Saran" },
                        { value: "Kritik", label: "Kritik" },
                        { value: "Aduan", label: "Aduan" },
                      ]}
                      searchable={false}
                      ariaLabel="Kategori saran atau aduan"
                    />
                  </div>
                  <textarea required rows={4} placeholder="Tuliskan saran, kritik, atau masukan membangun..." value={aduanPesan} onChange={(e) => setAduanPesan(e.target.value)} className="app-input w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm" />
                  <button type="submit" className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#0F5132] text-white font-bold text-sm shadow">
                    Kirim Saran &amp; Kritik
                  </button>
                </form>
              )}

              {tabOrtu === "akun" && (
                <form
                  onSubmit={handleUpdateAkunOrtu}
                  className={`bg-white p-5 sm:p-6 ${radius} border border-slate-200 shadow-sm max-w-xl mx-auto space-y-4`}
                >
                  <div className="space-y-1">
                    <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#8C6D1A]">Keamanan Akun Orang Tua</p>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#0F5132]">Atur Username &amp; Password Sendiri</h3>
                    <p className="text-xs text-slate-600">
                      Jika nama ananda panjang, Anda bebas membuat <b>username singkat sendiri</b>. Perubahan ini <b>tidak mengubah NIS atau nama asli santri</b> di data madrasah.
                    </p>
                  </div>

                  {Number(loggedOrtu.wajibGantiPassword ?? 1) === 1 && (
                    <div className="p-3 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-950 font-semibold">
                      Akun Anda saat ini masih memakai <b>password default</b>. Mohon buat password pribadi baru (minimal 8 karakter).
                    </div>
                  )}

                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span>Username aktif saat ini: <b className="font-mono text-[#0F4C5C]">{loggedOrtu.username}</b></span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      Number(loggedOrtu.wajibGantiPassword ?? 1) === 1 ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"
                    }`}>
                      {Number(loggedOrtu.wajibGantiPassword ?? 1) === 1 ? "Password Default" : "Password Pribadi ✓"}
                    </span>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700">Ganti Username Login (Opsional, 4–24 karakter tanpa spasi)</label>
                    <input
                      type="text"
                      minLength={4}
                      maxLength={24}
                      autoCapitalize="none"
                      placeholder="Contoh: bundagibran atau aden_sgc"
                      value={akunNewUser}
                      onChange={(e) => setAkunNewUser(e.target.value.toLowerCase().replace(/\s+/g, ""))}
                      className="app-input w-full mt-1 px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700">Password Saat Ini *</label>
                    <div className="relative flex items-center mt-1">
                      <input
                        required
                        type={akunShowPw ? "text" : "password"}
                        placeholder="Masukkan password yang dipakai untuk login tadi"
                        value={akunCurPass}
                        onChange={(e) => setAkunCurPass(e.target.value)}
                        className="app-input w-full px-3.5 py-2.5 pr-11 border border-slate-200 rounded-xl text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setAkunShowPw((v) => !v)}
                        className="absolute right-2.5 text-sm text-slate-500 px-1.5 py-1"
                        title="Lihat/sembunyikan password"
                      >
                        {akunShowPw ? "🙈" : "👁"}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700">
                        Password Baru {Number(loggedOrtu.wajibGantiPassword ?? 1) === 1 ? "*" : "(Opsional)"}
                      </label>
                      <input
                        type={akunShowPw ? "text" : "password"}
                        required={Number(loggedOrtu.wajibGantiPassword ?? 1) === 1}
                        minLength={8}
                        placeholder="Minimal 8 karakter"
                        value={akunNewPass}
                        onChange={(e) => setAkunNewPass(e.target.value)}
                        className="app-input w-full mt-1 px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700">
                        Ulangi Password Baru {Number(loggedOrtu.wajibGantiPassword ?? 1) === 1 ? "*" : "(Opsional)"}
                      </label>
                      <input
                        type={akunShowPw ? "text" : "password"}
                        required={Number(loggedOrtu.wajibGantiPassword ?? 1) === 1}
                        minLength={8}
                        placeholder="Ketik ulang password"
                        value={akunConfirmPass}
                        onChange={(e) => setAkunConfirmPass(e.target.value)}
                        className="app-input w-full mt-1 px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    Hindari password mudah ditebak seperti <code>123456</code>, <code>12345678</code>, NIS, atau sama dengan username Anda.
                  </p>

                  <button
                    type="submit"
                    disabled={savingAkunOrtu}
                    className="w-full py-3 rounded-2xl bg-[#0F5132] text-white font-bold text-sm shadow hover:bg-[#0c4228] disabled:opacity-60"
                  >
                    {savingAkunOrtu ? "Menyimpan..." : "Simpan Username & Password Pribadi"}
                  </button>
                </form>
              )}
            </div>
          ) : (
            /* TAMPILAN PORTAL UMUM PUBLIK (SEBELUM LOGIN ORTU) */
            <>
              {/* Tab Navigasi Portal Umum — Klik langsung pindah halaman sesuai menu */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {[
                  { id: "dashboard", label: "Dashboard" },
                  { id: "ortu", label: "Masuk Ortu" },
                  { id: "infaq", label: "Infaq & PHBI" },
                  { id: "sop", label: "SOP & Peraturan" },
                  { id: "aduan", label: "Aduan & Saran" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => pilihTabUmum(t.id as any)}
                    className={`p-3 text-xs sm:text-sm font-bold border rounded-2xl transition text-center shadow-sm ${
                      tabUmum === t.id
                        ? "bg-[#0F5132] text-white border-[#D4AF37] shadow"
                        : "bg-white/95 text-slate-700 border-slate-200 hover:border-[#0F5132]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* TAB: DASHBOARD (Poster kompak setengah ukuran + 3 aksi cepat berdampingan di PC) */}
              {tabUmum === "dashboard" && (
                <div key="tab-dashboard" className="space-y-4 animate-soft-fade">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
                    {/* Poster setengah ukuran (~50% lebar & ~50% tinggi di PC, utuh 2.3:1 tanpa terpotong) */}
                    <div className="lg:col-span-6 w-full max-w-xl mx-auto lg:max-w-none flex items-center">
                      <PosterCarousel
                        phbiList={data.phbi || []}
                        onSelectPhbi={(item) => setSelectedPhbiModal(item)}
                      />
                    </div>

                    {/* 3 Tombol Aksi Utama — sejajar rapi di samping poster pada PC */}
                    <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5">
                      <button
                        type="button"
                        onClick={() => pilihTabUmum("ortu")}
                        className="text-left px-4 py-3 rounded-2xl bg-white/95 border border-slate-200 shadow-sm hover:border-[#0F5132] hover:shadow-md transition flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F5132]">Sudah Punya Akun</p>
                          <p className="text-sm font-extrabold text-slate-900 leading-tight">Masuk Wali Santri</p>
                          <p className="text-[11px] text-slate-500 truncate">Pantau belajar, capaian &amp; infaq</p>
                        </div>
                        <span className="w-9 h-9 rounded-xl bg-[#0F5132] text-white flex items-center justify-center font-bold shrink-0 text-sm">→</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowAktivasiModal(true)}
                        className="text-left px-4 py-3 rounded-2xl bg-white/95 border border-slate-200 shadow-sm hover:border-[#0F4C5C] hover:shadow-md transition flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F4C5C]">Daftarkan WhatsApp</p>
                          <p className="text-sm font-extrabold text-slate-900 leading-tight">Aktivasi Akun</p>
                          <p className="text-[11px] text-slate-500 truncate">Dapatkan ID &amp; password utama</p>
                        </div>
                        <span className="w-9 h-9 rounded-xl bg-[#0F4C5C] text-white flex items-center justify-center font-bold shrink-0 text-xs">WA</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowDaftarModal(true)}
                        className="text-left px-4 py-3 rounded-2xl bg-gradient-to-br from-[#FAF6EC] to-[#F1E8D4] border border-[#D4AF37]/60 shadow-sm hover:shadow-md transition flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#8C6D1A]">Santri Baru</p>
                          <p className="text-sm font-extrabold text-[#0F5132] leading-tight">Daftar Madrasah</p>
                          <p className="text-[11px] text-slate-600 truncate">Formulir &amp; surat persetujuan cetak</p>
                        </div>
                        <span className="w-9 h-9 rounded-xl bg-[#D4AF37] text-slate-950 flex items-center justify-center font-extrabold shrink-0 text-base">+</span>
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      { label: "Total Santri", val: (data.santri || []).length, color: "text-[#0F5132]" },
                      { label: "Kelas A", val: (data.santri || []).filter((s: any) => s.kelas === "A").length, color: "text-[#0F4C5C]" },
                      { label: "Kelas B", val: (data.santri || []).filter((s: any) => s.kelas === "B").length, color: "text-amber-700" },
                      { label: "Kelas C", val: (data.santri || []).filter((s: any) => s.kelas === "C").length, color: "text-emerald-700" },
                    ].map((stat, i) => (
                      <div key={i} className={`bg-white p-4 ${radius} border border-slate-200 shadow-sm`}>
                        <p className="text-[11px] sm:text-xs font-semibold text-slate-500">{stat.label}</p>
                        <p className={`text-2xl font-extrabold mt-0.5 ${stat.color}`}>{stat.val}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 shadow-sm space-y-2`}>
                      <span className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {data.kbm?.statusKbm}
                      </span>
                      <h3 className="text-sm sm:text-base font-extrabold text-[#0F4C5C]">Info KBM ({data.kbm?.jamBelajar})</h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{data.kbm?.catatanHariIni}</p>
                    </div>

                    <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 shadow-sm space-y-2.5`}>
                      <h3 className="text-sm sm:text-base font-extrabold text-[#0F5132]">Papan Pengumuman Resmi</h3>
                      {(data.pengumuman || []).filter((p: any) => p.sumber !== "ALERT_INFAQ" && p.sumber !== "PENDAFTARAN_BARU").slice(0, 3).map((p: any) => (
                        <div key={p.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                          <div className="flex justify-between font-bold text-[#0F4C5C] gap-2">
                            <span className="truncate">{p.judul}</span>
                            <span className="shrink-0 text-slate-400">{p.tanggal}</span>
                          </div>
                          <p className="text-slate-600 leading-snug">{p.isiPesan}</p>
                        </div>
                      ))}
                      {(data.pengumuman || []).filter((p: any) => p.sumber !== "ALERT_INFAQ" && p.sumber !== "PENDAFTARAN_BARU").length === 0 && (
                        <p className="text-xs text-slate-500">Belum ada pengumuman terbaru.</p>
                      )}
                    </div>
                  </div>

                  {/* Perolehan Bintang Kesolehan — 3 Teratas Tiap Kelas (dengan Foto, Nama & Kelas) */}
                  <BintangKesolehanShowcase data={data} radius={radius} />
                </div>
              )}

              {/* TAB: LOGIN ORANGTUA (Enter didukung!) */}
              {tabUmum === "ortu" && (
                <form
                  key="tab-ortu"
                  onSubmit={handleLoginOrtu}
                  className={`bg-white p-5 sm:p-6 ${radius} border border-slate-200 shadow-sm max-w-md mx-auto space-y-4 animate-soft-fade`}
                >
                  <div className="text-center space-y-1">
                    <LogoMadrasah logoUrl={sim.logoUrl} size={56} className="mx-auto" />
                    <h2 className="text-lg font-extrabold text-[#0F5132]">Masuk Portal Wali Santri</h2>
                    <p className="text-xs text-slate-500">Pantau proses belajar, capaian, kehadiran &amp; infaq ananda.</p>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(["A", "B", "C"] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setOrtuKelas(k)}
                        className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                          ortuKelas === k ? "bg-[#0F4C5C] text-white border-[#D4AF37] shadow-sm" : "bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        Kelas {k}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                    Awal masuk pakai username singkat dari NIS (mis. <b>a001</b>, <b>c001</b>) &amp; password awal <b>123456</b>. Setelah login, Anda bisa langsung <b>atur username &amp; password sendiri</b>.
                  </p>
                  <input required type="text" autoCapitalize="none" placeholder="Username Orangtua (mis. a001 atau username kustom)" value={ortuUser} onChange={(e) => setOrtuUser(e.target.value)} className="app-input w-full px-4 py-3 border border-slate-200 rounded-xl text-sm" />
                  <input required type="password" placeholder="Password Orangtua" value={ortuPass} onChange={(e) => setOrtuPass(e.target.value)} className="app-input w-full px-4 py-3 border border-slate-200 rounded-xl text-sm" />
                  <button
                    type="submit"
                    disabled={loggingInOrtu}
                    className="w-full py-3 rounded-2xl bg-[#0F5132] text-white font-bold text-sm shadow hover:bg-[#0c4228] transition"
                  >
                    {loggingInOrtu ? "Memeriksa..." : "Masuk Portal Wali Santri"}
                  </button>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <button type="button" onClick={() => setShowAktivasiModal(true)} className="font-bold text-[#0F4C5C] hover:underline">
                      Aktivasi Akun (Daftar WA)
                    </button>
                    <button type="button" onClick={() => setShowDaftarModal(true)} className="font-bold text-[#0F5132] hover:underline">
                      Daftar Santri Baru →
                    </button>
                  </div>
                </form>
              )}

              {/* TAB: INFAQ & PHBI */}
              {tabUmum === "infaq" && (
                <div key="tab-infaq" className="space-y-5 animate-soft-fade">
                  {/* QRIS Masjid */}
                  <div className={`bg-gradient-to-br from-[#0F5132] to-[#0F4C5C] text-white p-5 sm:p-6 ${radius} shadow-md grid grid-cols-1 md:grid-cols-12 gap-5 items-center`}>
                    <div className="md:col-span-8 space-y-2">
                      <span className="inline-block text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-[#D4AF37] text-slate-950">
                        Infaq Kemakmuran Masjid
                      </span>
                      <h2 className="text-xl sm:text-2xl font-extrabold">{sim.namaMasjid || "Masjid Asmaul Husna"}</h2>
                      <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">{sim.teksPromosiMasjid}</p>
                      <div className="pt-1 flex flex-wrap gap-2 text-xs">
                        <span className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/20">
                          Bank: <b>{sim.bankMasjid || "Belum diatur"}</b>
                        </span>
                        <span className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 font-mono">
                          Rek: <b>{sim.noRekMasjid || "—"}</b>
                        </span>
                        <span className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/20">
                          a.n. <b>{sim.atasNamaMasjid || "DKM Masjid Asmaul Husna"}</b>
                        </span>
                      </div>
                    </div>
                    <div className="md:col-span-4 flex justify-center">
                      {sim.qrisMasjidUrl ? (
                        <div className="bg-white p-3 rounded-2xl shadow-lg">
                          <img src={normalizeDriveImageUrl(sim.qrisMasjidUrl)} alt="QRIS Masjid" className="w-40 h-40 object-contain" />
                          <p className="text-[10px] font-bold text-slate-700 text-center mt-1">Scan QRIS Masjid</p>
                        </div>
                      ) : (
                        <div className="w-44 h-44 rounded-2xl border-2 border-dashed border-white/30 flex items-center justify-center text-center text-xs text-emerald-100 p-4">
                          QRIS Masjid dapat ditambahkan di Menu 6
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Acara PHBI & Iklan Banner */}
                  <div className="space-y-3">
                    <h3 className="text-base font-extrabold text-[#0F4C5C]">Program PHBI &amp; Iklan Masjid Asmaul Husna</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {activePhbi.map((p: any) => {
                        const isPureAd =
                          p.kategori === "Iklan / Banner" &&
                          Number(p.nominalSaran || 0) <= 0 &&
                          !p.noRekening &&
                          !p.qrisUrl;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedPhbiModal(p)}
                            className={`text-left bg-white ${radius} border border-slate-200 shadow-sm overflow-hidden hover:border-[#0F5132] hover:shadow-md transition flex flex-col`}
                          >
                            <div className="w-full aspect-[2.3/1] bg-[#083324] overflow-hidden">
                              <img
                                src={normalizeDriveImageUrl(p.posterUrl || "") || "/posters/phbi-maulid-nabi.png"}
                                alt={p.judul}
                                className={`w-full h-full ${p.modeTampil === "contain" ? "object-contain" : "object-cover"}`}
                              />
                            </div>
                            <div className="p-4 space-y-1.5 flex-1">
                              <span className={`text-[10px] font-bold uppercase tracking-wider ${isPureAd ? "text-[#0F4C5C]" : "text-[#0F5132]"}`}>
                                {p.kategori} • {p.tanggal || "Aktif"}
                              </span>
                              <h4 className="text-sm font-extrabold text-slate-900">{p.judul}</h4>
                              <p className="text-xs text-slate-600 line-clamp-2">{p.deskripsi}</p>
                              <p className="text-xs font-extrabold text-[#0F4C5C] pt-1">
                                {isPureAd ? "Lihat Info Iklan →" : "Lihat QRIS & Detail →"}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Infaq Kelas A, B, C */}
                  <div className="space-y-3">
                    <h3 className="text-base font-extrabold text-[#0F4C5C]">Infaq Syahriah Kelas</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {(["A", "B", "C"] as const).map((k) => {
                        const wali = getWaliKelasByKelas(k);
                        return (
                          <div key={k} className={`bg-white p-5 ${radius} border border-slate-200 shadow-sm space-y-3`}>
                            <span className="inline-block text-xs font-bold px-3 py-1 rounded-full bg-[#0F5132] text-white">Infaq Kelas {k}</span>
                            <h4 className="text-sm font-extrabold text-[#0F4C5C]">Wali: {wali?.nama || `Wali Kelas ${k}`}</h4>
                            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                              <p>Bank: <b>{wali?.namaBank || "Belum diatur"}</b></p>
                              <p>No. Rek: <b className="font-mono text-sm text-[#0F5132]">{wali?.noRekening || "—"}</b></p>
                              <p>Atas Nama: <b>{wali?.atasNama || "—"}</b></p>
                              <p>Nominal: <b>{formatRupiah(wali?.nominalInfaq || 50000)}</b> / bulan</p>
                            </div>
                            {wali?.qrisUrl && (
                              <img src={normalizeDriveImageUrl(wali.qrisUrl)} alt={`QRIS Kelas ${k}`} className="w-40 h-40 object-contain mx-auto border rounded-2xl p-2 bg-white" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: SOP & PERATURAN */}
              {tabUmum === "sop" && (
                <div key="tab-sop" className="space-y-3 max-w-4xl mx-auto animate-soft-fade">
                  <div className={`bg-white p-5 ${radius} border border-slate-200 shadow-sm`}>
                    <h2 className="text-lg font-extrabold text-[#0F4C5C]">SOP &amp; Peraturan Madrasah Asmaul Husna</h2>
                    <p className="text-xs text-slate-500 mt-0.5">Panduan resmi yang berlaku bagi santri dan orangtua/wali.</p>
                  </div>
                  {publishedSop.length === 0 ? (
                    <div className={`bg-white p-8 ${radius} border border-slate-200 text-center text-xs text-slate-500`}>
                      Belum ada dokumen SOP yang dipublish.
                    </div>
                  ) : (
                    publishedSop.map((sop: any, i: number) => {
                      const isOpen = openSopId === sop.id || (openSopId === null && i === 0);
                      return (
                        <div key={sop.id} className={`bg-white ${radius} border border-slate-200 shadow-sm overflow-hidden`}>
                          <button
                            type="button"
                            onClick={() => setOpenSopId(isOpen ? -1 : sop.id)}
                            className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 hover:bg-slate-50 transition"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-8 h-8 rounded-xl bg-emerald-50 text-[#0F5132] font-extrabold text-xs flex items-center justify-center shrink-0">
                                {i + 1}
                              </span>
                              <div className="min-w-0">
                                <h3 className="text-sm font-extrabold text-[#0F4C5C] truncate">{sop.judul}</h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase">{sop.kategori}</p>
                              </div>
                            </div>
                            <span className="text-slate-400 font-bold text-sm">{isOpen ? "▲" : "▼"}</span>
                          </button>
                          {isOpen && (
                            <div className="px-5 pb-5 pt-2 border-t border-slate-100 space-y-3">
                              <div className="text-xs sm:text-sm text-slate-600 whitespace-pre-line leading-relaxed">
                                {sop.isi}
                              </div>
                              {sop.filePdfUrl && (
                                <a
                                  href={sop.filePdfUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 text-[#0F5132] border border-emerald-200 text-xs font-bold hover:bg-emerald-100 transition"
                                >
                                  📄 Lihat / Unduh PDF Resmi →
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* TAB: ADUAN & SARAN */}
              {tabUmum === "aduan" && (
                <form
                  key="tab-aduan"
                  onSubmit={(e) => handleKirimAduan(e)}
                  className={`bg-white p-5 sm:p-6 ${radius} border border-slate-200 shadow-sm max-w-2xl mx-auto space-y-4 animate-soft-fade`}
                >
                  <h2 className="text-lg font-extrabold text-[#0F5132]">Kotak Aduan, Kritik &amp; Saran</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input type="text" placeholder="Nama (Kosongkan jika Anonim)" value={aduanNama} onChange={(e) => setAduanNama(e.target.value)} className="app-input px-3.5 py-3 border border-slate-200 rounded-xl text-sm" />
                    <RoundedSelect
                      value={aduanKategori}
                      onChange={setAduanKategori}
                      buttonClassName="px-3.5 py-3 text-sm"
                      options={[
                        { value: "Saran", label: "Saran" },
                        { value: "Kritik", label: "Kritik" },
                        { value: "Aduan", label: "Aduan" },
                      ]}
                      searchable={false}
                      ariaLabel="Kategori aduan atau saran"
                    />
                  </div>
                  <textarea required rows={4} placeholder="Tuliskan aduan, kritik, atau saran membangun..." value={aduanPesan} onChange={(e) => setAduanPesan(e.target.value)} className="app-input w-full px-3.5 py-3 border border-slate-200 rounded-xl text-sm" />
                  <button type="submit" className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#0F5132] text-white font-bold text-sm shadow">
                    Kirim Aduan / Saran
                  </button>
                </form>
              )}
            </>
          )}
        </main>
      )}

      {/* ==================== PANEL INTERNAL ==================== */}
      {mode === "INTERNAL" && (
        <main className="max-w-7xl w-full mx-auto px-3 sm:px-5 py-4 sm:py-6 flex-1">
          {!staffUser ? (
            <form
              onSubmit={handleLoginStaff}
              className={`bg-white p-6 ${radius} border border-slate-200 max-w-md mx-auto space-y-4 shadow-md mt-4`}
            >
              <div className="text-center space-y-1.5">
                <LogoMadrasah logoUrl={sim.logoUrl} size={64} className="mx-auto" />
                <h2 className="text-lg sm:text-xl font-extrabold text-[#0F4C5C]">Login Internal Guru &amp; Pengurus</h2>
                <p className="text-xs text-slate-500">Tekan Enter atau klik tombol di bawah untuk masuk.</p>
              </div>
              <input required type="text" placeholder="Username" value={loginUser} onChange={(e) => setLoginUser(e.target.value)} className="app-input w-full px-4 py-3 border border-slate-200 rounded-xl text-sm" />
              <input required type="password" placeholder="Password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} className="app-input w-full px-4 py-3 border border-slate-200 rounded-xl text-sm" />
              <button
                type="submit"
                disabled={loggingInStaff}
                className="w-full py-3 rounded-2xl bg-[#0F5132] text-white font-bold text-sm shadow hover:bg-[#0c4228] transition"
              >
                {loggingInStaff ? "Memeriksa..." : "Masuk Panel Internal"}
              </button>
            </form>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
              {/* Sidebar Responsif */}
              <aside className="no-print lg:col-span-3 space-y-3">
                <div className={`bg-white p-4 ${radius} border border-slate-200 shadow-sm flex lg:flex-col items-center lg:items-start justify-between gap-2`}>
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold text-[#0F5132] uppercase tracking-wider">{staffUser.role}</p>
                    <p className="font-extrabold text-sm text-slate-900 truncate">{staffUser.nama}</p>
                    {staffUser.waliKelas && <p className="text-xs text-slate-500">Wali Kelas {staffUser.waliKelas}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={handleLogoutStaff}
                    className="px-3.5 py-2 lg:w-full text-xs font-bold rounded-xl bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition shrink-0"
                  >
                    Logout
                  </button>
                </div>

                <nav className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-1 gap-1.5">
                  {DAFTAR_MENU_INTERNAL.filter((m) => allowedMenus.includes(m.id)).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMenuInternal(m.id)}
                      className={`w-full text-center lg:text-left px-3 py-2.5 sm:px-4 sm:py-2.5 text-[11px] sm:text-xs font-bold border rounded-xl transition flex items-center justify-center lg:justify-between gap-1.5 ${
                        menuInternal === m.id
                          ? "bg-[#0F5132] text-white border-[#D4AF37] shadow-sm"
                          : "bg-white text-slate-700 border-slate-200 hover:border-[#0F5132]"
                      }`}
                    >
                      <span className="truncate">{m.label}</span>
                      {m.id === "10" && pendingRegCount > 0 && (
                        <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${menuInternal === "10" ? "bg-[#D4AF37] text-slate-950" : "bg-amber-500 text-white"}`}>
                          {pendingRegCount}
                        </span>
                      )}
                    </button>
                  ))}
                </nav>
              </aside>

              {/* Konten Utama Internal */}
              <section className="lg:col-span-9 min-w-0">
                {menuInternal === "1" && (
                  <div className="space-y-4">
                    <div className={`bg-white p-5 ${radius} border border-slate-200 shadow-sm space-y-4`}>
                      <h2 className="text-lg sm:text-xl font-extrabold text-[#0F4C5C]">Ikhtisar SIM Madrasah</h2>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                          <p className="text-xs font-semibold text-slate-600">Total Santri</p>
                          <p className="text-2xl font-extrabold text-[#0F5132]">{(data.santri || []).length}</p>
                        </div>
                        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200">
                          <p className="text-xs font-semibold text-slate-600">Infaq Belum Lunas</p>
                          <p className="text-2xl font-extrabold text-amber-800">{belumLunasCount}</p>
                        </div>
                        <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200">
                          <p className="text-xs font-semibold text-slate-600">Pendaftar Baru</p>
                          <p className="text-2xl font-extrabold text-[#0F4C5C]">{pendingRegCount}</p>
                        </div>
                        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                          <p className="text-xs font-semibold text-slate-600">Guru &amp; Pengurus</p>
                          <p className="text-2xl font-extrabold text-slate-800">{(data.staff || []).length}</p>
                        </div>
                        <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200">
                          <p className="text-xs font-semibold text-slate-600">SOP Published</p>
                          <p className="text-2xl font-extrabold text-[#0F5132]">{publishedSop.length}</p>
                        </div>
                        <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200">
                          <p className="text-xs font-semibold text-slate-600">Aduan &amp; Saran</p>
                          <p className="text-2xl font-extrabold text-amber-800">{(data.aduan || []).length}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {menuInternal === "2" && <RuangKelasWorkspace key="kelas-A" kelas="A" data={data} staffUser={staffUser} onRefresh={loadData} />}
                {menuInternal === "3" && <RuangKelasWorkspace key="kelas-B" kelas="B" data={data} staffUser={staffUser} onRefresh={loadData} />}
                {menuInternal === "4" && <RuangKelasWorkspace key="kelas-C" kelas="C" data={data} staffUser={staffUser} onRefresh={loadData} />}
                {menuInternal === "5" && <BotWaWorkspace data={data} staffUser={staffUser} onRefresh={loadData} />}
                {menuInternal === "6" && <InfaqPhbiWorkspace data={data} staffUser={staffUser} onRefresh={loadData} />}
                {menuInternal === "7" && <MasterSimWorkspace data={data} onRefresh={loadData} />}

                {menuInternal === "8" && (
                  <div className={`bg-white p-4 sm:p-6 ${radius} border border-slate-200 shadow-sm space-y-4`}>
                    <h2 className="text-lg font-extrabold text-[#0F4C5C]">Kotak Masuk Aduan, Kritik &amp; Saran</h2>
                    {(data.aduan || []).length === 0 ? (
                      <p className="text-sm text-slate-500 py-6 text-center">Belum ada aduan atau saran masuk.</p>
                    ) : (
                      <div className="space-y-3">
                        {(data.aduan || []).map((a: any) => (
                          <div key={a.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                              <span className="font-extrabold text-[#0F5132]">
                                [{a.kategori}] {a.namaPengirim} • <span className="text-slate-400 font-semibold">{a.tanggal}</span>
                              </span>
                              <RoundedSelect
                                size="sm"
                                className="w-full sm:w-44"
                                value={a.status}
                                onChange={async (val) => {
                                  await fetch("/api/sim", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ action: "UPDATE_ADUAN", payload: { id: a.id, status: val, catatanPengurus: a.catatanPengurus } }),
                                  });
                                  loadData();
                                  notify("Status aduan diperbarui.", "success");
                                }}
                                options={[
                                  { value: "Belum Dibaca", label: "Belum Dibaca" },
                                  { value: "Ditindaklanjuti", label: "Ditindaklanjuti" },
                                  { value: "Selesai", label: "Selesai" },
                                ]}
                                searchable={false}
                                ariaLabel="Status aduan"
                              />
                            </div>
                            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{a.pesan}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {menuInternal === "9" && <SopWorkspace data={data} onRefresh={loadData} />}
                {menuInternal === "10" && <PendaftaranWorkspace data={data} staffUser={staffUser} onRefresh={loadData} />}
              </section>
            </div>
          )}
        </main>
      )}

      {/* ==================== MODALS ==================== */}
      {showDaftarModal && (
        <PendaftaranModal
          sim={sim}
          sopList={data.sop || []}
          staffList={data.staff || []}
          onClose={() => setShowDaftarModal(false)}
          onSuccess={() => loadData()}
        />
      )}

      {showPosterOrtu && santriOrtu && (
        <JadwalPosterModal
          onClose={() => setShowPosterOrtu(false)}
          madrasahName={sim.namaMadrasah || "MADRASAH ASMAUL HUSNA"}
          logoUrl={sim.logoUrl || ""}
          kelas={santriOrtu.kelas}
          subKelasLabel={santriOrtu.kelas === "A" ? (santriOrtu.subKelas || "A Kecil") : undefined}
          judulPoster={desainJadwalOrtu?.judulPoster || `Jadwal Pelajaran Kelas ${santriOrtu.kelas}`}
          subJudulPoster={desainJadwalOrtu?.subJudulPoster || ""}
          catatanFooter={desainJadwalOrtu?.catatanFooter || ""}
          temaId={desainJadwalOrtu?.temaId}
          slots={jadwalSlotsOrtu}
        />
      )}

      {showAktivasiModal && (
        <AktivasiOrtuModal
          onClose={() => setShowAktivasiModal(false)}
          onActivatedLogin={(kls, uname, pass) => {
            setTabUmum("ortu");
            setOrtuKelas(kls);
            setOrtuUser(uname);
            setOrtuPass(pass);
            notify("Kredensial terisi otomatis — klik Masuk!", "info");
          }}
        />
      )}

      {selectedPhbiModal && (
        <div className="no-print fixed inset-0 z-[85] bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 animate-soft-fade">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] overflow-y-auto animate-modal-pop">
            <div className="relative bg-[#083324]">
              <img
                src={normalizeDriveImageUrl(selectedPhbiModal.posterUrl || "") || "/posters/phbi-maulid-nabi.png"}
                alt={selectedPhbiModal.judul}
                className={`w-full aspect-[2.3/1] ${selectedPhbiModal.modeTampil === "contain" ? "object-contain" : "object-cover"}`}
              />
              <button
                type="button"
                onClick={() => setSelectedPhbiModal(null)}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-slate-950/55 text-white font-bold backdrop-blur-sm hover:bg-slate-950/80"
              >
                ✕
              </button>
            </div>
            <div className="p-5 sm:p-6 space-y-4">
              <div>
                <span className="inline-block text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200">
                  {selectedPhbiModal.kategori || "PHBI"} • {selectedPhbiModal.tanggal || "Masjid Asmaul Husna"}
                </span>
                <h3 className="text-lg font-extrabold text-[#0F4C5C] mt-1.5">{selectedPhbiModal.judul}</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">{selectedPhbiModal.deskripsi}</p>
              </div>

              {!(
                selectedPhbiModal.kategori === "Iklan / Banner" &&
                Number(selectedPhbiModal.nominalSaran || 0) <= 0 &&
                !selectedPhbiModal.noRekening &&
                !selectedPhbiModal.qrisUrl
              ) && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-center">
                  <p className="text-xs font-extrabold text-[#0F5132]">
                    Infaq Acara / PHBI (Saran: {formatRupiah(selectedPhbiModal.nominalSaran)})
                  </p>
                  <p className="text-xs text-slate-700">
                    {selectedPhbiModal.namaBank || sim.bankMasjid || "Bank Resmi"} •{" "}
                    <b className="font-mono text-[#0F4C5C]">{selectedPhbiModal.noRekening || sim.noRekMasjid || "—"}</b>
                    <br />a.n. {selectedPhbiModal.atasNama || sim.atasNamaMasjid || "Masjid Asmaul Husna"}
                  </p>
                  {(selectedPhbiModal.qrisUrl || sim.qrisMasjidUrl) ? (
                    <img
                      src={normalizeDriveImageUrl(selectedPhbiModal.qrisUrl || sim.qrisMasjidUrl)}
                      alt="QRIS PHBI"
                      className="w-44 h-44 object-contain mx-auto rounded-2xl border border-slate-200 p-2 bg-white mt-2"
                    />
                  ) : (
                    <p className="text-[11px] text-slate-400 pt-1">
                      QRIS dapat ditambahkan di Menu 6 (Infaq &amp; PHBI).
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                {selectedPhbiModal.linkTujuan && (
                  <a
                    href={selectedPhbiModal.linkTujuan}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-3 rounded-2xl bg-[#0F4C5C] text-white font-bold text-sm text-center hover:bg-[#0b3a46] transition"
                  >
                    Buka Tautan →
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedPhbiModal(null)}
                  className={`${selectedPhbiModal.linkTujuan ? "px-6 bg-slate-100 text-slate-700" : "w-full bg-[#0F5132] text-white"} py-3 rounded-2xl font-bold text-sm transition`}
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <ToastProvider>
      <SimAppContent />
    </ToastProvider>
  );
}
