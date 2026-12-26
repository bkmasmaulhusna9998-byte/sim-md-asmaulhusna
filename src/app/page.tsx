"use client";
import React, { useEffect, useState } from "react";
import LogoMadrasah from "@/components/LogoMadrasah";
import RuangKelasWorkspace from "@/components/RuangKelasWorkspace";
import MasterSimWorkspace from "@/components/MasterSimWorkspace";
import { DAFTAR_MENU_INTERNAL } from "@/lib/constants";
import { normalizeDriveImageUrl } from "@/lib/drive";

function formatCapaianText(pr: any): string {
  if (!pr || pr.statusHadir !== "Masuk") return "-";
  if (pr.jenisCapaian === "Iqra") {
    const jilid = pr.iqraJilid || "Iqra";
    const hal = pr.iqraHalaman ? ` Hal ${pr.iqraHalaman}` : "";
    const baris = pr.iqraBaris ? ` (${pr.iqraBaris})` : "";
    return `${jilid}${hal}${baris}`;
  }
  if (pr.jenisCapaian === "Hafalan Al-Quran") {
    const juz = pr.quranJuz ? `${pr.quranJuz} • ` : "";
    const surat = pr.quranSurat || "Al-Qur'an";
    const ayat = pr.quranAyat ? ` (${pr.quranAyat})` : "";
    return `${juz}${surat}${ayat}`;
  }
  return [pr.doaAdab, pr.catatanGuru].filter(Boolean).join(" — ") || pr.jenisCapaian || "-";
}

export default function HomePage() {
  const [data, setData] = useState<any>(null);
  const [mode, setMode] = useState<"UMUM" | "INTERNAL">("UMUM");
  const [tabUmum, setTabUmum] = useState<"dashboard" | "ortu" | "infaq" | "aduan">("dashboard");
  const [menuInternal, setMenuInternal] = useState<string>("1");

  const [staffUser, setStaffUser] = useState<any>(null);
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");

  const [ortuKelas, setOrtuKelas] = useState<"A" | "B" | "C">("A");
  const [ortuUser, setOrtuUser] = useState("");
  const [ortuPass, setOrtuPass] = useState("");
  const [loggedOrtu, setLoggedOrtu] = useState<any>(null);

  const [aduanNama, setAduanNama] = useState("");
  const [aduanKategori, setAduanKategori] = useState("Saran");
  const [aduanPesan, setAduanPesan] = useState("");

  const [waTargets, setWaTargets] = useState<string[]>(["ORTU_GURU"]);
  const [waJudul, setWaJudul] = useState("");
  const [waIsi, setWaIsi] = useState("");
  const [waCfgForm, setWaCfgForm] = useState<any>({});
  const [infaqForm, setInfaqForm] = useState<any>({});

  const loadData = async () => {
    const res = await fetch("/api/sim");
    const json = await res.json();
    if (json.ok) {
      setData(json);
      setWaCfgForm(json.waConfig || {});
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (staffUser) {
      const fresh = (data?.staff || []).find((s: any) => s.id === staffUser.id) || staffUser;
      setInfaqForm({
        staffId: fresh.id, namaBank: fresh.namaBank || "", noRekening: fresh.noRekening || "",
        atasNama: fresh.atasNama || "", nominalInfaq: fresh.nominalInfaq || 50000, qrisUrl: fresh.qrisUrl || "",
      });
    }
  }, [staffUser, data]);

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center font-bold text-sm sm:text-base text-[#0F5132] p-4 text-center">
        Memuat SIM Madrasah Asmaul Husna...
      </div>
    );
  }

  const sim = data.sim || {};
  const radius = sim.borderRadius || "rounded-2xl";
  const fontStyle = { fontFamily: `'${sim.fontFamily || "Plus Jakarta Sans"}', sans-serif` };

  const allowedMenus: string[] = staffUser
    ? staffUser.role === "DEVELOPER"
      ? ["1", "2", "3", "4", "5", "6", "7", "8"]
      : JSON.parse(staffUser.hakAksesMenu || '["1"]')
    : [];

  const getWaliKelasByKelas = (kls: string) => (data.staff || []).find((s: any) => s.waliKelas === kls);
  const santriOrtu = loggedOrtu ? (data.santri || []).find((s: any) => s.id === loggedOrtu.santriId) : null;
  const capaianOrtu = loggedOrtu ? (data.presensi || []).filter((p: any) => p.santriId === loggedOrtu.santriId) : [];

  return (
    <div style={fontStyle} className="min-h-screen flex flex-col overflow-x-hidden">
      {/* HEADER RESPONSIF HP / TABLET / PC */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <LogoMadrasah logoUrl={sim.logoUrl} size={44} />
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-extrabold text-[#0F5132] tracking-tight truncate">
                {sim.namaMadrasah}
              </h1>
              <p className="text-[11px] sm:text-xs font-semibold text-[#0F4C5C] truncate">{sim.subJudul}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => setMode("UMUM")}
              className={`px-3 sm:px-4 py-2 text-xs font-bold rounded-xl transition text-center ${
                mode === "UMUM" ? "bg-[#0F5132] text-white shadow" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Portal Umum
            </button>
            <button
              onClick={() => setMode("INTERNAL")}
              className={`px-3 sm:px-4 py-2 text-xs font-bold rounded-xl border transition text-center truncate ${
                mode === "INTERNAL" ? "bg-[#0F4C5C] text-white border-[#D4AF37] shadow" : "bg-amber-50 text-[#0F4C5C] border-[#D4AF37]"
              }`}
            >
              {staffUser ? `Internal (${staffUser.nama.split(" ")[0]})` : "Login Internal"}
            </button>
          </div>
        </div>
      </header>

      {/* PORTAL UMUM */}
      {mode === "UMUM" && (
        <main className="max-w-7xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-5 flex-1">
          {/* BANNER PROMOSI */}
          <div className={`striping-madrasah p-4 sm:p-5 ${radius} text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-3.5`}>
            <div className="space-y-1 max-w-2xl">
              <span className="inline-block text-[10px] sm:text-[11px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#D4AF37] text-slate-900">
                Program Yayasan & Kemakmuran Masjid
              </span>
              <h2 className="text-base sm:text-xl font-extrabold leading-snug">{sim.teksPromosiMasjid}</h2>
              <p className="text-xs text-emerald-100">
                Salurkan infaq & wakaf terbaik Anda untuk operasional pendidikan santri dan pembangunan Masjid Asmaul Husna.
              </p>
            </div>
            <a
              href={sim.linkSimMasjid || "#"}
              onClick={(e) => {
                if (!sim.linkSimMasjid || sim.linkSimMasjid === "#promosi-masjid") {
                  e.preventDefault();
                  setTabUmum("infaq");
                }
              }}
              className="px-4 py-2.5 sm:py-3 rounded-xl bg-[#D4AF37] text-slate-950 font-extrabold text-xs shadow text-center whitespace-nowrap"
            >
              Infaq Program Masjid →
            </a>
          </div>

          {/* TAB NAVIGASI PORTAL UMUM */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {[
              { id: "dashboard", label: "Dashboard Harian" },
              { id: "ortu", label: "Login Orangtua" },
              { id: "infaq", label: "Infaq Kelas" },
              { id: "aduan", label: "Aduan & Saran" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTabUmum(t.id as any)}
                className={`p-3 text-xs sm:text-sm font-bold border transition text-center ${radius} ${
                  tabUmum === t.id ? "bg-[#0F5132] text-white border-[#D4AF37] shadow" : "bg-white text-slate-800 border-slate-200 hover:border-[#0F5132]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tabUmum === "dashboard" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: "Total Santri", val: (data.santri || []).length, color: "text-[#0F5132]" },
                  { label: "Kelas A", val: (data.santri || []).filter((s: any) => s.kelas === "A").length, color: "text-[#0F4C5C]" },
                  { label: "Kelas B", val: (data.santri || []).filter((s: any) => s.kelas === "B").length, color: "text-amber-700" },
                  { label: "Kelas C", val: (data.santri || []).filter((s: any) => s.kelas === "C").length, color: "text-emerald-700" },
                ].map((stat, i) => (
                  <div key={i} className={`bg-white p-3.5 sm:p-4 ${radius} border border-slate-200 shadow-sm`}>
                    <p className="text-[11px] sm:text-xs font-semibold text-slate-500">{stat.label}</p>
                    <p className={`text-xl sm:text-2xl font-extrabold mt-0.5 ${stat.color}`}>{stat.val}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 space-y-2`}>
                  <span className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {data.kbm?.statusKbm}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-[#0F4C5C]">Info KBM ({data.kbm?.jamBelajar})</h3>
                  <p className="text-xs sm:text-sm text-slate-600">{data.kbm?.catatanHariIni}</p>
                </div>

                <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 space-y-2`}>
                  <h3 className="text-sm sm:text-base font-bold text-[#0F5132]">Papan Pengumuman Resmi</h3>
                  {(data.pengumuman || []).slice(0, 3).map((p: any) => (
                    <div key={p.id} className="p-2.5 rounded-xl bg-slate-50 border text-xs space-y-1">
                      <div className="flex justify-between font-bold text-[#0F4C5C] gap-2">
                        <span className="truncate">{p.judul}</span>
                        <span className="shrink-0">{p.tanggal}</span>
                      </div>
                      <p className="text-slate-700">{p.isiPesan}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 space-y-3`}>
                <h3 className="text-sm sm:text-base font-bold text-[#0F4C5C]">Laporan Kehadiran & Capaian Harian</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border whitespace-nowrap">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className="p-2.5 border">Tanggal</th>
                        <th className="p-2.5 border">Nama Santri</th>
                        <th className="p-2.5 border">Kelas</th>
                        <th className="p-2.5 border">Hadir</th>
                        <th className="p-2.5 border">Capaian</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data.presensi || []).slice(0, 20).map((pr: any) => {
                        const s = (data.santri || []).find((x: any) => x.id === pr.santriId);
                        const detailCapaian = formatCapaianText(pr);
                        return (
                          <tr key={pr.id}>
                            <td className="p-2.5 border">{pr.tanggal}</td>
                            <td className="p-2.5 border font-bold">{s?.nama || "-"}</td>
                            <td className="p-2.5 border">Kelas {pr.kelas}</td>
                            <td className="p-2.5 border font-bold text-emerald-700">{pr.statusHadir}</td>
                            <td className="p-2.5 border">{detailCapaian}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tabUmum === "ortu" && (
            <div className={`bg-white p-4 sm:p-6 ${radius} border border-slate-200 max-w-xl mx-auto space-y-4`}>
              {!loggedOrtu ? (
                <>
                  <h2 className="text-base sm:text-lg font-bold text-[#0F5132]">Portal Wali Santri</h2>
                  <div className="grid grid-cols-3 gap-2">
                    {(["A", "B", "C"] as const).map((k) => (
                      <button
                        key={k}
                        onClick={() => setOrtuKelas(k)}
                        className={`py-2.5 rounded-xl text-xs font-bold border ${
                          ortuKelas === k ? "bg-[#0F4C5C] text-white border-[#D4AF37]" : "bg-slate-50 text-slate-700"
                        }`}
                      >
                        Kelas {k}
                      </button>
                    ))}
                  </div>
                  <input type="text" placeholder="Username Orangtua" value={ortuUser} onChange={(e) => setOrtuUser(e.target.value)} className="w-full p-3 border rounded-xl text-sm" />
                  <input type="password" placeholder="Password Orangtua" value={ortuPass} onChange={(e) => setOrtuPass(e.target.value)} className="w-full p-3 border rounded-xl text-sm" />
                  <button
                    onClick={async () => {
                      const res = await fetch("/api/sim", {
                        method: "POST", headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "LOGIN_ORTU", payload: { kelas: ortuKelas, username: ortuUser, password: ortuPass } }),
                      });
                      const json = await res.json();
                      if (json.ok) setLoggedOrtu(json.ortu);
                      else alert(json.error);
                    }}
                    className="w-full py-3 rounded-xl bg-[#0F5132] text-white font-bold text-sm"
                  >
                    Masuk Portal Wali Santri
                  </button>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="flex justify-between items-center border-b pb-3 gap-2">
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-[#0F5132]">{santriOrtu?.nama}</h3>
                      <p className="text-xs text-slate-500">Kelas {santriOrtu?.kelas} ({santriOrtu?.subKelas}){santriOrtu?.kelas === "B" ? ` • Total Poin: ${santriOrtu?.totalPoin || 0} pts` : ""}</p>
                    </div>
                    <button onClick={() => setLoggedOrtu(null)} className="px-3 py-1.5 text-xs font-bold rounded-lg bg-slate-200">Keluar</button>
                  </div>
                  <div className={`p-3.5 rounded-xl border ${santriOrtu?.statusInfaqBulanIni === "LUNAS" ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-amber-50 border-amber-300 text-amber-950"}`}>
                    <p className="text-xs font-bold">
                      {santriOrtu?.statusInfaqBulanIni === "LUNAS"
                        ? "Jazakumullahu Khairan, Infaq Syahriah bulan ini sudah tercatat LUNAS."
                        : "Pengingat Lembut: Infaq Syahriah bulan ini belum tercatat. Bapak/Ibu dapat menunaikannya melalui menu Infaq Kelas."}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-[#0F4C5C]">Riwayat Capaian Ananda:</h4>
                    {capaianOrtu.map((c: any) => (
                      <div key={c.id} className="p-3 rounded-xl border bg-slate-50 text-xs flex flex-col sm:flex-row sm:justify-between gap-1">
                        <span><b>{c.tanggal}</b>{c.statusHadir === "Masuk" ? ` • ${formatCapaianText(c)}` : ""}{santriOrtu?.kelas === "B" && c.statusHadir === "Masuk" ? ` • Poin: ${c.poinHarian > 0 ? `+${c.poinHarian}` : (c.poinHarian || 0)}` : ""}</span>
                        <span className="font-bold text-[#0F5132]">{c.statusHadir}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tabUmum === "infaq" && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(["A", "B", "C"] as const).map((k) => {
                const wali = getWaliKelasByKelas(k);
                return (
                  <div key={k} className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 shadow-sm space-y-3`}>
                    <span className="inline-block text-xs font-bold px-3 py-1 rounded-full bg-[#0F5132] text-white">Infaq Kelas {k}</span>
                    <h3 className="text-sm sm:text-base font-bold text-[#0F4C5C]">Wali Kelas: {wali?.nama || `Wali Kelas ${k}`}</h3>
                    <div className="p-3 rounded-xl bg-slate-50 border text-xs space-y-1">
                      <p>Bank: <b>{wali?.namaBank || "Belum diatur"}</b></p>
                      <p>No. Rekening: <b className="text-sm text-[#0F5132]">{wali?.noRekening || "-"}</b></p>
                      <p>Atas Nama: <b>{wali?.atasNama || "-"}</b></p>
                      <p>Nominal Bulanan: <b>Rp {(wali?.nominalInfaq || 50000).toLocaleString("id-ID")}</b></p>
                    </div>
                    {wali?.qrisUrl && (
                      <img src={normalizeDriveImageUrl(wali.qrisUrl)} alt={`QRIS Kelas ${k}`} className="w-40 h-40 object-contain mx-auto border rounded-xl p-1" />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tabUmum === "aduan" && (
            <div className={`bg-white p-4 sm:p-6 ${radius} border border-slate-200 max-w-2xl mx-auto space-y-4`}>
              <h2 className="text-base sm:text-lg font-bold text-[#0F5132]">Kotak Aduan, Kritik & Saran</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input type="text" placeholder="Nama (Kosongkan jika Anonim)" value={aduanNama} onChange={(e) => setAduanNama(e.target.value)} className="p-3 border rounded-xl text-sm" />
                <select value={aduanKategori} onChange={(e) => setAduanKategori(e.target.value)} className="p-3 border rounded-xl text-sm">
                  <option value="Saran">Saran</option>
                  <option value="Kritik">Kritik</option>
                  <option value="Aduan">Aduan</option>
                </select>
              </div>
              <textarea rows={4} placeholder="Tuliskan aduan, kritik, atau saran membangun..." value={aduanPesan} onChange={(e) => setAduanPesan(e.target.value)} className="w-full p-3 border rounded-xl text-sm" />
              <button
                onClick={async () => {
                  if (!aduanPesan.trim()) return;
                  await fetch("/api/sim", {
                    method: "POST", headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "KIRIM_ADUAN", payload: { namaPengirim: aduanNama, kategori: aduanKategori, pesan: aduanPesan } }),
                  });
                  setAduanNama(""); setAduanPesan(""); loadData();
                  alert("Terima kasih! Masukan Anda telah masuk ke Menu 8 Pengurus Madrasah.");
                }}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#0F5132] text-white font-bold text-sm"
              >
                Kirim Aduan / Saran
              </button>
            </div>
          )}
        </main>
      )}

      {/* PANEL INTERNAL */}
      {mode === "INTERNAL" && (
        <main className="max-w-7xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-6 flex-1">
          {!staffUser ? (
            <div className={`bg-white p-5 sm:p-6 ${radius} border border-slate-200 max-w-md mx-auto space-y-4 shadow-sm`}>
              <h2 className="text-lg sm:text-xl font-bold text-[#0F4C5C] text-center">Login Internal Guru & Pengurus</h2>
              <input type="text" placeholder="Username" value={loginUser} onChange={(e) => setLoginUser(e.target.value)} className="w-full p-3 border rounded-xl text-sm" />
              <input type="password" placeholder="Password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} className="w-full p-3 border rounded-xl text-sm" />
              <button
                onClick={async () => {
                  const res = await fetch("/api/sim", {
                    method: "POST", headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "LOGIN_STAFF", payload: { username: loginUser, password: loginPass } }),
                  });
                  const json = await res.json();
                  if (json.ok) {
                    setStaffUser(json.user);
                    const menus = json.user.role === "DEVELOPER" ? ["1", "2", "3", "4", "5", "6", "7", "8"] : JSON.parse(json.user.hakAksesMenu || '["1"]');
                    setMenuInternal(menus[0] || "1");
                  } else alert(json.error);
                }}
                className="w-full py-3 rounded-xl bg-[#0F5132] text-white font-bold text-sm"
              >
                Masuk Panel Internal
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
              {/* SIDEBAR / MENU NAVIGASI RESPONSIF */}
              <aside className="lg:col-span-3 space-y-3">
                <div className={`bg-white p-3.5 sm:p-4 ${radius} border border-slate-200 flex lg:flex-col items-center lg:items-start justify-between gap-2`}>
                  <div>
                    <p className="text-[11px] font-bold text-[#0F5132] uppercase">{staffUser.role}</p>
                    <p className="font-extrabold text-sm text-slate-900">{staffUser.nama}</p>
                    {staffUser.waliKelas && <p className="text-xs text-slate-500">Wali Kelas {staffUser.waliKelas}</p>}
                  </div>
                  <button onClick={() => setStaffUser(null)} className="px-3 py-1.5 lg:w-full text-xs font-bold rounded-lg bg-rose-50 text-rose-700 border border-rose-200">
                    Logout
                  </button>
                </div>

                {/* Grid 2 kolom di HP/Tablet, vertikal di PC */}
                <nav className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1.5">
                  {DAFTAR_MENU_INTERNAL.filter((m) => allowedMenus.includes(m.id)).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setMenuInternal(m.id)}
                      className={`w-full text-center lg:text-left px-3 py-2.5 sm:px-4 sm:py-3 text-[11px] sm:text-xs font-bold border transition ${radius} ${
                        menuInternal === m.id ? "bg-[#0F5132] text-white border-[#D4AF37] shadow" : "bg-white text-slate-700 border-slate-200 hover:border-[#0F5132]"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </nav>
              </aside>

              {/* KONTEN UTAMA */}
              <section className="lg:col-span-9 min-w-0">
                {menuInternal === "1" && (
                  <div className={`bg-white p-4 sm:p-6 ${radius} border border-slate-200 space-y-4`}>
                    <h2 className="text-lg sm:text-xl font-bold text-[#0F4C5C]">1. Ikhtisar SIM Madrasah</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                        <p className="text-xs text-slate-600">Total Santri</p>
                        <p className="text-2xl font-extrabold text-[#0F5132]">{(data.santri || []).length} Santri</p>
                      </div>
                      <div className="p-4 rounded-xl bg-sky-50 border border-sky-200">
                        <p className="text-xs text-slate-600">Guru & Pengurus</p>
                        <p className="text-2xl font-extrabold text-[#0F4C5C]">{(data.staff || []).length} Akun</p>
                      </div>
                      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                        <p className="text-xs text-slate-600">Aduan / Saran</p>
                        <p className="text-2xl font-extrabold text-amber-700">{(data.aduan || []).length} Pesan</p>
                      </div>
                    </div>
                  </div>
                )}

                {menuInternal === "2" && <RuangKelasWorkspace key="kelas-A" kelas="A" data={data} onRefresh={loadData} />}
                {menuInternal === "3" && <RuangKelasWorkspace key="kelas-B" kelas="B" data={data} onRefresh={loadData} />}
                {menuInternal === "4" && <RuangKelasWorkspace key="kelas-C" kelas="C" data={data} onRefresh={loadData} />}

                {menuInternal === "5" && (
                  <div className="space-y-4">
                    {staffUser.role !== "ADMIN" && staffUser.role !== "DEVELOPER" ? (
                      <div className="bg-white p-6 rounded-2xl border text-center text-sm font-bold text-rose-700">
                        Pengaturan Bot WhatsApp hanya dapat diakses oleh Master (Admin / Developer).
                      </div>
                    ) : (
                      <>
                        <div className={`bg-white p-4 sm:p-6 ${radius} border border-slate-200 space-y-4`}>
                          <h2 className="text-base sm:text-xl font-bold text-[#0F4C5C]">5. Pengumuman Bot Grup WA</h2>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {[
                              { id: "ORTU_GURU", label: "1. Grup Ortu & Guru" },
                              { id: "GURU", label: "2. Grup Guru" },
                              { id: "SANTRI_ROHIS", label: "3. Grup Santri/Rohis" },
                            ].map((g) => {
                              const checked = waTargets.includes(g.id);
                              return (
                                <label key={g.id} className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer flex items-center gap-2 ${checked ? "bg-[#0F5132] text-white border-[#0F5132]" : "bg-slate-50 text-slate-700"}`}>
                                  <input type="checkbox" checked={checked} onChange={() => setWaTargets(checked ? waTargets.filter((x) => x !== g.id) : [...waTargets, g.id])} />
                                  <span>{g.label}</span>
                                </label>
                              );
                            })}
                          </div>
                          <input type="text" placeholder="Judul Pengumuman Resmi..." value={waJudul} onChange={(e) => setWaJudul(e.target.value)} className="w-full p-3 border rounded-xl text-sm" />
                          <textarea rows={4} placeholder="Isi pengumuman resmi..." value={waIsi} onChange={(e) => setWaIsi(e.target.value)} className="w-full p-3 border rounded-xl text-sm" />
                          <button
                            onClick={async () => {
                              if (!waJudul || !waIsi) return;
                              const res = await fetch("/api/sim", {
                                method: "POST", headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ action: "KIRIM_PENGUMUMAN_WA", payload: { pengirim: staffUser.nama, targets: waTargets, judul: waJudul, isiPesan: waIsi } }),
                              });
                              const json = await res.json();
                              setWaJudul(""); setWaIsi(""); loadData();
                              alert(`Status: ${json.statusKirim}`);
                            }}
                            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#0F5132] text-white font-bold text-sm"
                          >
                            Kirim ke Grup WA Pilihan
                          </button>
                        </div>

                        <div className={`bg-white p-4 sm:p-6 ${radius} border border-slate-200 space-y-3`}>
                          <h3 className="font-bold text-sm sm:text-base text-[#0F4C5C]">Konfigurasi Gateway Bot WA</h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <input type="text" placeholder="Token API Gateway WA" value={waCfgForm.apiToken || ""} onChange={(e) => setWaCfgForm({ ...waCfgForm, apiToken: e.target.value })} className="p-2.5 border rounded-xl" />
                            <input type="text" placeholder="Nomor WA Admin Master (628...)" value={waCfgForm.nomorAdminWa || ""} onChange={(e) => setWaCfgForm({ ...waCfgForm, nomorAdminWa: e.target.value })} className="p-2.5 border rounded-xl" />
                            <input type="text" placeholder="ID Grup Ortu & Guru" value={waCfgForm.idGrupOrtuGuru || ""} onChange={(e) => setWaCfgForm({ ...waCfgForm, idGrupOrtuGuru: e.target.value })} className="p-2.5 border rounded-xl" />
                            <input type="text" placeholder="ID Grup Guru" value={waCfgForm.idGrupGuru || ""} onChange={(e) => setWaCfgForm({ ...waCfgForm, idGrupGuru: e.target.value })} className="p-2.5 border rounded-xl" />
                            <input type="text" placeholder="ID Grup Santri / Rohis" value={waCfgForm.idGrupSantriRohis || ""} onChange={(e) => setWaCfgForm({ ...waCfgForm, idGrupSantriRohis: e.target.value })} className="p-2.5 border rounded-xl sm:col-span-2" />
                          </div>
                          <button
                            onClick={async () => {
                              await fetch("/api/sim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "SAVE_WA_CONFIG", payload: waCfgForm }) });
                              loadData();
                              alert("Konfigurasi Bot WA berhasil disimpan!");
                            }}
                            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#0F4C5C] text-white font-bold text-xs"
                          >
                            Simpan Pengaturan Bot WA
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {menuInternal === "6" && (
                  <div className={`bg-white p-4 sm:p-6 ${radius} border border-slate-200 max-w-xl space-y-4`}>
                    <div>
                      <span className="inline-block text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        Akun: {staffUser.nama} ({staffUser.role}{staffUser.waliKelas ? ` — Kls ${staffUser.waliKelas}` : ""})
                      </span>
                      <h2 className="text-base sm:text-xl font-bold text-[#0F4C5C] mt-1">6. Pengaturan Rekening & QRIS Infaq</h2>
                    </div>
                    <div className="space-y-3">
                      <input type="text" placeholder="Nama Bank (BSI / BRI)" value={infaqForm.namaBank || ""} onChange={(e) => setInfaqForm({ ...infaqForm, namaBank: e.target.value })} className="w-full p-3 border rounded-xl text-sm" />
                      <input type="text" placeholder="Nomor Rekening" value={infaqForm.noRekening || ""} onChange={(e) => setInfaqForm({ ...infaqForm, noRekening: e.target.value })} className="w-full p-3 border rounded-xl text-sm" />
                      <input type="text" placeholder="Atas Nama Rekening" value={infaqForm.atasNama || ""} onChange={(e) => setInfaqForm({ ...infaqForm, atasNama: e.target.value })} className="w-full p-3 border rounded-xl text-sm" />
                      <input type="number" placeholder="Nominal Infaq per Bulan (Rp)" value={infaqForm.nominalInfaq || 50000} onChange={(e) => setInfaqForm({ ...infaqForm, nominalInfaq: e.target.value })} className="w-full p-3 border rounded-xl text-sm" />
                      <input type="text" placeholder="Link Gambar QRIS (Drive / URL)" value={infaqForm.qrisUrl || ""} onChange={(e) => setInfaqForm({ ...infaqForm, qrisUrl: e.target.value })} className="w-full p-3 border rounded-xl text-sm" />
                    </div>
                    <button
                      onClick={async () => {
                        await fetch("/api/sim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "SAVE_INFAQ_PERSONAL", payload: infaqForm }) });
                        loadData();
                        alert("Pengaturan Rekening & QRIS berhasil disimpan!");
                      }}
                      className="w-full py-3 rounded-xl bg-[#0F5132] text-white font-bold text-sm"
                    >
                      Simpan Pengaturan Infaq Saya
                    </button>
                  </div>
                )}

                {menuInternal === "7" && <MasterSimWorkspace data={data} onRefresh={loadData} />}

                {menuInternal === "8" && (
                  <div className={`bg-white p-4 sm:p-6 ${radius} border border-slate-200 space-y-4`}>
                    <h2 className="text-base sm:text-xl font-bold text-[#0F4C5C]">8. Kotak Masuk Aduan, Kritik & Saran</h2>
                    <div className="space-y-3">
                      {(data.aduan || []).length === 0 ? (
                        <p className="text-sm text-slate-500">Belum ada aduan atau saran masuk.</p>
                      ) : (
                        (data.aduan || []).map((a: any) => (
                          <div key={a.id} className="p-3.5 sm:p-4 rounded-xl border bg-slate-50 space-y-2">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-[#0F5132]">[{a.kategori}] {a.namaPengirim} • {a.tanggal}</span>
                              <select
                                value={a.status}
                                onChange={async (e) => {
                                  await fetch("/api/sim", {
                                    method: "POST", headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ action: "UPDATE_ADUAN", payload: { id: a.id, status: e.target.value, catatanPengurus: a.catatanPengurus } }),
                                  });
                                  loadData();
                                }}
                                className="px-2.5 py-1.5 rounded border bg-white font-bold w-full sm:w-auto"
                              >
                                <option value="Belum Dibaca">Belum Dibaca</option>
                                <option value="Ditindaklanjuti">Ditindaklanjuti</option>
                                <option value="Selesai">Selesai</option>
                              </select>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-800">{a.pesan}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      )}
    </div>
  );
}
