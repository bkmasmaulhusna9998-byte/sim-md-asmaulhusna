"use client";
import React, { useEffect, useState } from "react";
import LogoMadrasah from "@/components/LogoMadrasah";
import RuangKelasWorkspace from "@/components/RuangKelasWorkspace";
import MasterSimWorkspace from "@/components/MasterSimWorkspace";
import { DAFTAR_MENU_INTERNAL } from "@/lib/constants";
import { normalizeDriveImageUrl } from "@/lib/drive";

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
        staffId: fresh.id,
        namaBank: fresh.namaBank || "",
        noRekening: fresh.noRekening || "",
        atasNama: fresh.atasNama || "",
        nominalInfaq: fresh.nominalInfaq || 50000,
        qrisUrl: fresh.qrisUrl || "",
      });
    }
  }, [staffUser, data]);

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center font-bold text-[#0F5132]">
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

  const getWaliKelasByKelas = (kls: string) =>
    (data.staff || []).find((s: any) => s.waliKelas === kls);

  const santriOrtu = loggedOrtu
    ? (data.santri || []).find((s: any) => s.id === loggedOrtu.santriId)
    : null;
  const capaianOrtu = loggedOrtu
    ? (data.presensi || []).filter((p: any) => p.santriId === loggedOrtu.santriId)
    : [];

  return (
    <div style={fontStyle} className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <LogoMadrasah logoUrl={sim.logoUrl} size={52} />
            <div>
              <h1 className="text-lg md:text-xl font-extrabold text-[#0F5132] tracking-tight">
                {sim.namaMadrasah}
              </h1>
              <p className="text-xs font-semibold text-[#0F4C5C]">{sim.subJudul}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setMode("UMUM")}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
                mode === "UMUM"
                  ? "bg-[#0F5132] text-white shadow"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Portal Umum & Orangtua
            </button>
            <button
              onClick={() => setMode("INTERNAL")}
              className={`px-4 py-2 text-xs font-bold rounded-xl border transition ${
                mode === "INTERNAL"
                  ? "bg-[#0F4C5C] text-white border-[#D4AF37] shadow"
                  : "bg-amber-50 text-[#0F4C5C] border-[#D4AF37]"
              }`}
            >
              {staffUser ? `Panel Internal (${staffUser.nama})` : "Login Internal"}
            </button>
          </div>
        </div>
      </header>

      {mode === "UMUM" && (
        <main className="max-w-7xl w-full mx-auto px-4 py-6 space-y-6 flex-1">
          <div className={`striping-madrasah p-5 ${radius} text-white shadow-md flex flex-wrap items-center justify-between gap-4`}>
            <div className="space-y-1 max-w-2xl">
              <span className="text-[11px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#D4AF37] text-slate-900">
                Program Yayasan & Kemakmuran Masjid
              </span>
              <h2 className="text-lg md:text-xl font-extrabold">{sim.teksPromosiMasjid}</h2>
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
              className="px-5 py-3 rounded-xl bg-[#D4AF37] text-slate-950 font-extrabold text-xs shadow hover:brightness-105"
            >
              Klik Infaq Program Masjid Asmaul Husna →
            </a>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
            {[
              { id: "dashboard", label: "Dashboard Update Harian" },
              { id: "ortu", label: "Login Orangtua (Kelas A/B/C)" },
              { id: "infaq", label: "Pembayaran Infaq Kelas" },
              { id: "aduan", label: "Aduan, Kritik & Saran" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTabUmum(t.id as any)}
                className={`p-3.5 text-xs md:text-sm font-bold border transition ${radius} ${
                  tabUmum === t.id
                    ? "bg-[#0F5132] text-white border-[#D4AF37] shadow"
                    : "bg-white text-slate-800 border-slate-200 hover:border-[#0F5132]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tabUmum === "dashboard" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "Total Santri Aktif", val: (data.santri || []).length, color: "text-[#0F5132]" },
                  {
                    label: "Santri Kelas A",
                    val: (data.santri || []).filter((s: any) => s.kelas === "A").length,
                    color: "text-[#0F4C5C]",
                  },
                  {
                    label: "Santri Kelas B",
                    val: (data.santri || []).filter((s: any) => s.kelas === "B").length,
                    color: "text-amber-700",
                  },
                  {
                    label: "Santri Kelas C",
                    val: (data.santri || []).filter((s: any) => s.kelas === "C").length,
                    color: "text-emerald-700",
                  },
                ].map((stat, i) => (
                  <div key={i} className={`bg-white p-4 ${radius} border border-slate-200 shadow-sm`}>
                    <p className="text-xs font-semibold text-slate-500">{stat.label}</p>
                    <p className={`text-2xl font-extrabold mt-1 ${stat.color}`}>{stat.val}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className={`bg-white p-5 ${radius} border border-slate-200 space-y-2`}>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                    {data.kbm?.statusKbm}
                  </span>
                  <h3 className="text-base font-bold text-[#0F4C5C]">
                    Informasi Kegiatan Belajar Mengajar ({data.kbm?.jamBelajar})
                  </h3>
                  <p className="text-sm text-slate-600">{data.kbm?.catatanHariIni}</p>
                </div>

                <div className={`bg-white p-5 ${radius} border border-slate-200 space-y-2`}>
                  <h3 className="text-base font-bold text-[#0F5132]">
                    Papan Pengumuman Resmi Madrasah
                  </h3>
                  {(data.pengumuman || []).slice(0, 3).map((p: any) => (
                    <div key={p.id} className="p-2.5 rounded-xl bg-slate-50 border text-xs space-y-1">
                      <div className="flex justify-between font-bold text-[#0F4C5C]">
                        <span>{p.judul}</span>
                        <span>{p.tanggal}</span>
                      </div>
                      <p className="text-slate-700">{p.isiPesan}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`bg-white p-5 ${radius} border border-slate-200 space-y-3`}>
                <h3 className="text-base font-bold text-[#0F4C5C]">
                  Laporan Kehadiran & Capaian Harian Santri (Iqra, Al-Qur'an & Doa-Doa)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className="p-2.5 border">Tanggal</th>
                        <th className="p-2.5 border">Nama Santri</th>
                        <th className="p-2.5 border">Kelas</th>
                        <th className="p-2.5 border">Kehadiran</th>
                        <th className="p-2.5 border">Capaian Iqra / Qur'an / Doa</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data.presensi || []).slice(0, 20).map((pr: any) => {
                        const s = (data.santri || []).find((x: any) => x.id === pr.santriId);
                        const detailCapaian =
                          pr.jenisCapaian === "Iqra"
                            ? `${pr.iqraJilid} Hal ${pr.iqraHalaman} (${pr.iqraBaris})`
                            : pr.jenisCapaian === "Hafalan Al-Quran"
                            ? `${pr.quranJuz} • ${pr.quranSurat} (${pr.quranAyat})`
                            : pr.doaAdab || pr.jenisCapaian;
                        return (
                          <tr key={pr.id}>
                            <td className="p-2.5 border">{pr.tanggal}</td>
                            <td className="p-2.5 border font-bold">{s?.nama || "-"}</td>
                            <td className="p-2.5 border">Kelas {pr.kelas}</td>
                            <td className="p-2.5 border font-bold text-emerald-700">
                              {pr.statusHadir}
                            </td>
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
            <div className={`bg-white p-6 ${radius} border border-slate-200 max-w-2xl mx-auto space-y-4`}>
              {!loggedOrtu ? (
                <>
                  <h2 className="text-lg font-bold text-[#0F5132]">
                    Portal Wali Santri — Pantau Progres Ananda
                  </h2>
                  <div className="grid grid-cols-3 gap-2">
                    {(["A", "B", "C"] as const).map((k) => (
                      <button
                        key={k}
                        onClick={() => setOrtuKelas(k)}
                        className={`py-2.5 rounded-xl text-xs font-bold border ${
                          ortuKelas === k
                            ? "bg-[#0F4C5C] text-white border-[#D4AF37]"
                            : "bg-slate-50 text-slate-700"
                        }`}
                      >
                        Kelas {k}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Username Orangtua"
                    value={ortuUser}
                    onChange={(e) => setOrtuUser(e.target.value)}
                    className="w-full p-3 border rounded-xl text-sm"
                  />
                  <input
                    type="password"
                    placeholder="Password Orangtua"
                    value={ortuPass}
                    onChange={(e) => setOrtuPass(e.target.value)}
                    className="w-full p-3 border rounded-xl text-sm"
                  />
                  <button
                    onClick={async () => {
                      const res = await fetch("/api/sim", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "LOGIN_ORTU",
                          payload: { kelas: ortuKelas, username: ortuUser, password: ortuPass },
                        }),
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
                  <div className="flex justify-between items-center border-b pb-3">
                    <div>
                      <h3 className="text-lg font-bold text-[#0F5132]">{santriOrtu?.nama}</h3>
                      <p className="text-xs text-slate-500">
                        Kelas {santriOrtu?.kelas} ({santriOrtu?.subKelas}) • Wali: {santriOrtu?.namaOrtu}
                      </p>
                    </div>
                    <button
                      onClick={() => setLoggedOrtu(null)}
                      className="px-3 py-1.5 text-xs font-bold rounded-lg bg-slate-200"
                    >
                      Keluar
                    </button>
                  </div>

                  <div
                    className={`p-4 rounded-xl border ${
                      santriOrtu?.statusInfaqBulanIni === "LUNAS"
                        ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                        : "bg-amber-50 border-amber-300 text-amber-950"
                    }`}
                  >
                    <p className="text-xs font-bold">
                      {santriOrtu?.statusInfaqBulanIni === "LUNAS"
                        ? "Jazakumullahu Khairan, Infaq Syahriah bulan ini sudah tercatat LUNAS."
                        : "Pengingat Lembut: Infaq Syahriah bulan ini belum tercatat. Bapak/Ibu dapat menunaikannya melalui menu Pembayaran Infaq Kelas."}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-[#0F4C5C]">Riwayat Kehadiran & Capaian Ananda:</h4>
                    {capaianOrtu.map((c: any) => (
                      <div key={c.id} className="p-3 rounded-xl border bg-slate-50 text-xs flex justify-between">
                        <span>
                          <b>{c.tanggal}</b> • {c.jenisCapaian}: {c.iqraJilid} {c.iqraHalaman}{" "}
                          {c.iqraBaris} {c.quranSurat} {c.quranAyat} {c.doaAdab}
                        </span>
                        <span className="font-bold text-[#0F5132]">{c.statusHadir}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tabUmum === "infaq" && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {(["A", "B", "C"] as const).map((k) => {
                const wali = getWaliKelasByKelas(k);
                return (
                  <div key={k} className={`bg-white p-5 ${radius} border border-slate-200 shadow-sm space-y-3`}>
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#0F5132] text-white">
                      Infaq Kelas {k}
                    </span>
                    <h3 className="text-base font-bold text-[#0F4C5C]">
                      Wali Kelas: {wali?.nama || `Wali Kelas ${k}`}
                    </h3>
                    <div className="p-3 rounded-xl bg-slate-50 border text-xs space-y-1">
                      <p>
                        Bank: <b>{wali?.namaBank || "Belum diatur"}</b>
                      </p>
                      <p>
                        No. Rekening: <b className="text-sm text-[#0F5132]">{wali?.noRekening || "-"}</b>
                      </p>
                      <p>
                        Atas Nama: <b>{wali?.atasNama || "-"}</b>
                      </p>
                      <p>
                        Nominal Bulanan: <b>Rp {(wali?.nominalInfaq || 50000).toLocaleString("id-ID")}</b>
                      </p>
                    </div>
                    {wali?.qrisUrl && (
                      <img
                        src={normalizeDriveImageUrl(wali.qrisUrl)}
                        alt={`QRIS Kelas ${k}`}
                        className="w-44 h-44 object-contain mx-auto border rounded-xl p-1"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tabUmum === "aduan" && (
            <div className={`bg-white p-6 ${radius} border border-slate-200 max-w-2xl mx-auto space-y-4`}>
              <h2 className="text-lg font-bold text-[#0F5132]">
                Kotak Aduan, Kritik & Saran (Terhubung ke Pengurus)
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Nama Pengirim (Kosongkan jika Anonim)"
                  value={aduanNama}
                  onChange={(e) => setAduanNama(e.target.value)}
                  className="p-3 border rounded-xl text-sm"
                />
                <select
                  value={aduanKategori}
                  onChange={(e) => setAduanKategori(e.target.value)}
                  className="p-3 border rounded-xl text-sm"
                >
                  <option value="Saran">Saran</option>
                  <option value="Kritik">Kritik</option>
                  <option value="Aduan">Aduan</option>
                </select>
              </div>
              <textarea
                rows={4}
                placeholder="Tuliskan aduan, kritik, atau saran membangun untuk Madrasah..."
                value={aduanPesan}
                onChange={(e) => setAduanPesan(e.target.value)}
                className="w-full p-3 border rounded-xl text-sm"
              />
              <button
                onClick={async () => {
                  if (!aduanPesan.trim()) return;
                  await fetch("/api/sim", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      action: "KIRIM_ADUAN",
                      payload: {
                        namaPengirim: aduanNama,
                        kategori: aduanKategori,
                        pesan: aduanPesan,
                      },
                    }),
                  });
                  setAduanNama("");
                  setAduanPesan("");
                  loadData();
                  alert("Terima kasih! Masukan Anda telah masuk ke Menu 8 Pengurus Madrasah.");
                }}
                className="px-6 py-3 rounded-xl bg-[#0F5132] text-white font-bold text-sm"
              >
                Kirim Aduan / Saran
              </button>
            </div>
          )}
        </main>
      )}

      {mode === "INTERNAL" && (
        <main className="max-w-7xl w-full mx-auto px-4 py-6 flex-1">
          {!staffUser ? (
            <div className={`bg-white p-6 ${radius} border border-slate-200 max-w-md mx-auto space-y-4 shadow-sm`}>
              <h2 className="text-xl font-bold text-[#0F4C5C] text-center">
                Login Internal Guru, Pengurus & Admin
              </h2>
              <input
                type="text"
                placeholder="Username"
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                className="w-full p-3 border rounded-xl text-sm"
              />
              <input
                type="password"
                placeholder="Password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                className="w-full p-3 border rounded-xl text-sm"
              />
              <button
                onClick={async () => {
                  const res = await fetch("/api/sim", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      action: "LOGIN_STAFF",
                      payload: { username: loginUser, password: loginPass },
                    }),
                  });
                  const json = await res.json();
                  if (json.ok) {
                    setStaffUser(json.user);
                    const menus =
                      json.user.role === "DEVELOPER"
                        ? ["1", "2", "3", "4", "5", "6", "7", "8"]
                        : JSON.parse(json.user.hakAksesMenu || '["1"]');
                    setMenuInternal(menus[0] || "1");
                  } else {
                    alert(json.error);
                  }
                }}
                className="w-full py-3 rounded-xl bg-[#0F5132] text-white font-bold text-sm"
              >
                Masuk Panel Internal
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <aside className="lg:col-span-3 space-y-2">
                <div className={`bg-white p-4 ${radius} border border-slate-200 space-y-1`}>
                  <p className="text-xs font-bold text-[#0F5132] uppercase">{staffUser.role}</p>
                  <p className="font-extrabold text-sm text-slate-900">{staffUser.nama}</p>
                  {staffUser.waliKelas && (
                    <p className="text-xs text-slate-500">Wali Kelas {staffUser.waliKelas}</p>
                  )}
                  <button
                    onClick={() => setStaffUser(null)}
                    className="mt-2 w-full py-1.5 text-xs font-bold rounded-lg bg-rose-50 text-rose-700 border border-rose-200"
                  >
                    Logout Akun
                  </button>
                </div>

                <nav className="space-y-1.5">
                  {DAFTAR_MENU_INTERNAL.filter((m) => allowedMenus.includes(m.id)).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setMenuInternal(m.id)}
                      className={`w-full text-left px-4 py-3 text-xs font-bold border transition ${radius} ${
                        menuInternal === m.id
                          ? "bg-[#0F5132] text-white border-[#D4AF37] shadow"
                          : "bg-white text-slate-700 border-slate-200 hover:border-[#0F5132]"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </nav>
              </aside>

              <section className="lg:col-span-9">
                {menuInternal === "1" && (
                  <div className={`bg-white p-6 ${radius} border border-slate-200 space-y-4`}>
                    <h2 className="text-xl font-bold text-[#0F4C5C]">1. Ikhtisar SIM Madrasah</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                        <p className="text-xs text-slate-600">Total Santri Terdaftar</p>
                        <p className="text-2xl font-extrabold text-[#0F5132]">
                          {(data.santri || []).length} Santri
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-sky-50 border border-sky-200">
                        <p className="text-xs text-slate-600">Total Guru & Pengurus</p>
                        <p className="text-2xl font-extrabold text-[#0F4C5C]">
                          {(data.staff || []).length} Akun
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                        <p className="text-xs text-slate-600">Aduan / Saran Masuk</p>
                        <p className="text-2xl font-extrabold text-amber-700">
                          {(data.aduan || []).length} Pesan
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {menuInternal === "2" && (
                  <RuangKelasWorkspace kelas="A" data={data} onRefresh={loadData} />
                )}

                {menuInternal === "3" && (
                  <RuangKelasWorkspace kelas="B" data={data} onRefresh={loadData} />
                )}

                {menuInternal === "4" && (
                  <RuangKelasWorkspace kelas="C" data={data} onRefresh={loadData} />
                )}

                {menuInternal === "5" && (
                  <div className="space-y-5">
                    {staffUser.role !== "ADMIN" && staffUser.role !== "DEVELOPER" ? (
                      <div className="bg-white p-6 rounded-2xl border text-center text-sm font-bold text-rose-700">
                        Pengaturan Chat & Bot WhatsApp hanya dapat diakses oleh Master (Admin / Developer).
                      </div>
                    ) : (
                      <>
                        <div className={`bg-white p-6 ${radius} border border-slate-200 space-y-4`}>
                          <h2 className="text-xl font-bold text-[#0F4C5C]">
                            5. Pengumuman Bot Grup WhatsApp (Multi-Grup & 2 Arah)
                          </h2>
                          <p className="text-xs text-slate-500">
                            Pilih grup tujuan pengumuman resmi (bisa dicentang lebih dari satu grup):
                          </p>

                          <div className="flex flex-wrap gap-3">
                            {[
                              { id: "ORTU_GURU", label: "1. Grup Orangtua & Guru" },
                              { id: "GURU", label: "2. Grup Guru" },
                              { id: "SANTRI_ROHIS", label: "3. Grup Santri / Rohis" },
                            ].map((g) => {
                              const checked = waTargets.includes(g.id);
                              return (
                                <label
                                  key={g.id}
                                  className={`px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer flex items-center gap-2 ${
                                    checked
                                      ? "bg-[#0F5132] text-white border-[#0F5132]"
                                      : "bg-slate-50 text-slate-700"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      setWaTargets(
                                        checked
                                          ? waTargets.filter((x) => x !== g.id)
                                          : [...waTargets, g.id]
                                      )
                                    }
                                  />
                                  <span>{g.label}</span>
                                </label>
                              );
                            })}
                          </div>

                          <input
                            type="text"
                            placeholder="Judul Pengumuman Resmi..."
                            value={waJudul}
                            onChange={(e) => setWaJudul(e.target.value)}
                            className="w-full p-3 border rounded-xl text-sm"
                          />
                          <textarea
                            rows={4}
                            placeholder="Ketik isi pengumuman resmi untuk dikirim langsung ke grup WhatsApp yang dipilih..."
                            value={waIsi}
                            onChange={(e) => setWaIsi(e.target.value)}
                            className="w-full p-3 border rounded-xl text-sm"
                          />
                          <button
                            onClick={async () => {
                              if (!waJudul || !waIsi) return;
                              const res = await fetch("/api/sim", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  action: "KIRIM_PENGUMUMAN_WA",
                                  payload: {
                                    pengirim: staffUser.nama,
                                    targets: waTargets,
                                    judul: waJudul,
                                    isiPesan: waIsi,
                                  },
                                }),
                              });
                              const json = await res.json();
                              setWaJudul("");
                              setWaIsi("");
                              loadData();
                              alert(`Status Pengumuman: ${json.statusKirim}`);
                            }}
                            className="px-6 py-3 rounded-xl bg-[#0F5132] text-white font-bold text-sm"
                          >
                            Kirim ke Grup WhatsApp Pilihan
                          </button>
                        </div>

                        <div className={`bg-white p-6 ${radius} border border-slate-200 space-y-3`}>
                          <h3 className="font-bold text-base text-[#0F4C5C]">
                            Konfigurasi Gateway Bot WhatsApp & ID Grup (Khusus Master)
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                            <input
                              type="text"
                              placeholder="Token API Gateway WA (Fonnte/Wablas)"
                              value={waCfgForm.apiToken || ""}
                              onChange={(e) =>
                                setWaCfgForm({ ...waCfgForm, apiToken: e.target.value })
                              }
                              className="p-2.5 border rounded-xl"
                            />
                            <input
                              type="text"
                              placeholder="Nomor WA Admin Master (628...)"
                              value={waCfgForm.nomorAdminWa || ""}
                              onChange={(e) =>
                                setWaCfgForm({ ...waCfgForm, nomorAdminWa: e.target.value })
                              }
                              className="p-2.5 border rounded-xl"
                            />
                            <input
                              type="text"
                              placeholder="ID Grup Orangtua & Guru (...@g.us)"
                              value={waCfgForm.idGrupOrtuGuru || ""}
                              onChange={(e) =>
                                setWaCfgForm({ ...waCfgForm, idGrupOrtuGuru: e.target.value })
                              }
                              className="p-2.5 border rounded-xl"
                            />
                            <input
                              type="text"
                              placeholder="ID Grup Guru (...@g.us)"
                              value={waCfgForm.idGrupGuru || ""}
                              onChange={(e) =>
                                setWaCfgForm({ ...waCfgForm, idGrupGuru: e.target.value })
                              }
                              className="p-2.5 border rounded-xl"
                            />
                            <input
                              type="text"
                              placeholder="ID Grup Santri / Rohis (...@g.us)"
                              value={waCfgForm.idGrupSantriRohis || ""}
                              onChange={(e) =>
                                setWaCfgForm({ ...waCfgForm, idGrupSantriRohis: e.target.value })
                              }
                              className="p-2.5 border rounded-xl md:col-span-2"
                            />
                          </div>
                          <button
                            onClick={async () => {
                              await fetch("/api/sim", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  action: "SAVE_WA_CONFIG",
                                  payload: waCfgForm,
                                }),
                              });
                              loadData();
                              alert("Konfigurasi Bot WA & ID 3 Grup berhasil disimpan!");
                            }}
                            className="px-5 py-2.5 rounded-xl bg-[#0F4C5C] text-white font-bold text-xs"
                          >
                            Simpan Pengaturan Bot WA
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {menuInternal === "6" && (
                  <div className={`bg-white p-6 ${radius} border border-slate-200 max-w-xl space-y-4`}>
                    <div>
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        Akun Aktif: {staffUser.nama} ({staffUser.role}
                        {staffUser.waliKelas ? ` — Kelas ${staffUser.waliKelas}` : ""})
                      </span>
                      <h2 className="text-xl font-bold text-[#0F4C5C] mt-1">
                        6. Pengaturan Rekening & QRIS Infaq Pribadi/Kelas Anda
                      </h2>
                    </div>

                    <div className="space-y-3">
                      <input
                        type="text"
                        placeholder="Nama Bank (misal: BSI / BRI)"
                        value={infaqForm.namaBank || ""}
                        onChange={(e) => setInfaqForm({ ...infaqForm, namaBank: e.target.value })}
                        className="w-full p-3 border rounded-xl text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Nomor Rekening"
                        value={infaqForm.noRekening || ""}
                        onChange={(e) => setInfaqForm({ ...infaqForm, noRekening: e.target.value })}
                        className="w-full p-3 border rounded-xl text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Atas Nama Rekening"
                        value={infaqForm.atasNama || ""}
                        onChange={(e) => setInfaqForm({ ...infaqForm, atasNama: e.target.value })}
                        className="w-full p-3 border rounded-xl text-sm"
                      />
                      <input
                        type="number"
                        placeholder="Nominal Infaq per Bulan (Rp)"
                        value={infaqForm.nominalInfaq || 50000}
                        onChange={(e) =>
                          setInfaqForm({ ...infaqForm, nominalInfaq: e.target.value })
                        }
                        className="w-full p-3 border rounded-xl text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Link Gambar QRIS (Google Drive / URL)"
                        value={infaqForm.qrisUrl || ""}
                        onChange={(e) => setInfaqForm({ ...infaqForm, qrisUrl: e.target.value })}
                        className="w-full p-3 border rounded-xl text-sm"
                      />
                    </div>

                    <button
                      onClick={async () => {
                        await fetch("/api/sim", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            action: "SAVE_INFAQ_PERSONAL",
                            payload: infaqForm,
                          }),
                        });
                        loadData();
                        alert("Pengaturan Rekening & QRIS akun Anda berhasil disimpan!");
                      }}
                      className="w-full py-3 rounded-xl bg-[#0F5132] text-white font-bold text-sm"
                    >
                      Simpan Pengaturan Infaq Saya
                    </button>
                  </div>
                )}

                {menuInternal === "7" && (
                  <MasterSimWorkspace data={data} onRefresh={loadData} />
                )}

                {menuInternal === "8" && (
                  <div className={`bg-white p-6 ${radius} border border-slate-200 space-y-4`}>
                    <h2 className="text-xl font-bold text-[#0F4C5C]">
                      8. Kotak Masuk Aduan, Kritik & Saran Masyarakat / Wali Santri
                    </h2>
                    <div className="space-y-3">
                      {(data.aduan || []).length === 0 ? (
                        <p className="text-sm text-slate-500">Belum ada aduan atau saran masuk.</p>
                      ) : (
                        (data.aduan || []).map((a: any) => (
                          <div key={a.id} className="p-4 rounded-xl border bg-slate-50 space-y-2">
                            <div className="flex flex-wrap justify-between gap-2 text-xs">
                              <span className="font-bold text-[#0F5132]">
                                [{a.kategori}] {a.namaPengirim} • {a.tanggal}
                              </span>
                              <select
                                value={a.status}
                                onChange={async (e) => {
                                  await fetch("/api/sim", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({
                                      action: "UPDATE_ADUAN",
                                      payload: {
                                        id: a.id,
                                        status: e.target.value,
                                        catatanPengurus: a.catatanPengurus,
                                      },
                                    }),
                                  });
                                  loadData();
                                }}
                                className="px-2.5 py-1 rounded border bg-white font-bold"
                              >
                                <option value="Belum Dibaca">Belum Dibaca</option>
                                <option value="Ditindaklanjuti">Ditindaklanjuti</option>
                                <option value="Selesai">Selesai</option>
                              </select>
                            </div>
                            <p className="text-sm text-slate-800">{a.pesan}</p>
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
