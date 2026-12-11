'use client';

import { useState } from 'react';
import SimShellLayout, { TemaSim } from './SimShellLayout';
import {
  kirimPengaduanAction,
  loginOrangtuaAction,
  loginPembayaranInfaqAction,
} from '@/app/actions';

type Props = {
  tema: TemaSim;
  hariIni: string;
  totalSantri: number;
  totalInventaris: number;
  pengumumanList: { id: number; tanggal: string; judul: string; isi: string }[];
  kehadiranHariIni: { id: number; kelas: string; namaSantri: string; presensi: string; capaianHariIni: string | null; totalPointAkhir: number | null }[];
  pengumumanKelasList: { id: number; kelas: string; tanggal: string; isiPengumuman: string }[];
};

export default function PublicDashboardClient({
  tema,
  hariIni,
  totalSantri,
  totalInventaris,
  pengumumanList,
  kehadiranHariIni,
  pengumumanKelasList,
}: Props) {
  const [activeMenu, setActiveMenu] = useState('update');

  const [selectedKelas, setSelectedKelas] = useState<'A' | 'B' | 'C' | null>(null);
  const [loginResult, setLoginResult] = useState<any>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loadingLogin, setLoadingLogin] = useState(false);

  const [pengaduanMsg, setPengaduanMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [infaqData, setInfaqData] = useState<any>(null);
  const [infaqError, setInfaqError] = useState<string | null>(null);

  const menus = [
    { id: 'update', label: '1. Dashboard Update Hari Ini' },
    { id: 'orangtua', label: '2. Login Orangtua (Kelas A/B/C)' },
    { id: 'pengaduan', label: '3. Pengaduan, Masukan & Kritik' },
    { id: 'infaq', label: '4. Pembayaran Infaq' },
  ];

  async function handleLoginOrangtua(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoadingLogin(true);
    setLoginError(null);
    const res = await loginOrangtuaAction(new FormData(e.currentTarget));
    setLoadingLogin(false);
    if (res.error) setLoginError(res.error);
    else setLoginResult(res);
  }

  async function handlePengaduan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPengaduanMsg(null);
    const form = e.currentTarget;
    const res = await kirimPengaduanAction(new FormData(form));
    if (res.error) setPengaduanMsg({ ok: false, text: res.error });
    else if (res.success) {
      setPengaduanMsg({ ok: true, text: res.success });
      form.reset();
    }
  }

  async function handleLoginInfaq(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setInfaqError(null);
    const res = await loginPembayaranInfaqAction(new FormData(e.currentTarget));
    if (res.error) setInfaqError(res.error);
    else setInfaqData(res);
  }

  const klasemenKelasB = kehadiranHariIni
    .filter((k) => k.kelas === 'B')
    .sort((a, b) => (b.totalPointAkhir || 0) - (a.totalPointAkhir || 0));

  return (
    <SimShellLayout
      tema={tema}
      menus={menus}
      activeMenu={activeMenu}
      onSelectMenu={setActiveMenu}
    >
      {/* MENU 1: DASHBOARD UPDATE HARI INI */}
      {activeMenu === 'update' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Update Informasi Harian
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-1">{hariIni}</h2>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
              KBM Aktif
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <p className="text-xs text-slate-500">Total Santri Terdaftar</p>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{totalSantri} Santri</p>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <p className="text-xs text-slate-500">Rombel Kelas</p>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">Kelas A, B, C</p>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <p className="text-xs text-slate-500">Aset Sarpras Terdata</p>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{totalInventaris} Unit</p>
            </div>
          </div>

          <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-3">Pengumuman Madrasah</h3>
            {pengumumanList.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada pengumuman umum hari ini.</p>
            ) : (
              <div className="space-y-3">
                {pengumumanList.map((p) => (
                  <div key={p.id} className="border-l-4 border-amber-500 pl-3.5 py-1">
                    <p className="text-[11px] text-slate-400">{p.tanggal}</p>
                    <h4 className="font-bold text-sm text-slate-900">{p.judul}</h4>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{p.isi}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {(['A', 'B', 'C'] as const).map((kls) => {
              const hadirKelas = kehadiranHariIni.filter((k) => k.kelas === kls);
              const infoKelas = pengumumanKelasList.filter((p) => p.kelas === kls);
              return (
                <div key={kls} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between border-b pb-2">
                    <h4 className="font-bold text-sm text-slate-900">Dashboard Kelas {kls}</h4>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100">
                      {hadirKelas.length} Santri
                    </span>
                  </div>

                  <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 text-xs">
                    <p className="font-bold text-amber-900 mb-1">Pengumuman Kelas {kls}:</p>
                    {infoKelas.length === 0 ? (
                      <p className="text-slate-600">Tidak ada pengumuman khusus kelas.</p>
                    ) : (
                      <p className="text-slate-800">{infoKelas[0].isiPengumuman}</p>
                    )}
                  </div>

                  {kls === 'B' && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs">
                      <p className="font-bold text-emerald-900 mb-1.5">Klasemen Point Kelas B:</p>
                      {klasemenKelasB.length === 0 ? (
                        <p className="text-slate-600">Belum ada skor point hari ini.</p>
                      ) : (
                        <ol className="space-y-1">
                          {klasemenKelasB.slice(0, 5).map((s, idx) => (
                            <li key={s.id} className="flex justify-between">
                              <span>
                                {idx + 1}. {s.namaSantri}
                              </span>
                              <span className="font-bold text-emerald-800">{s.totalPointAkhir} pt</span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  )}

                  <div className="text-xs">
                    <p className="font-semibold text-slate-700 mb-1">Kehadiran Hari Ini:</p>
                    {hadirKelas.length === 0 ? (
                      <p className="text-slate-400">Belum ada presensi diinput hari ini.</p>
                    ) : (
                      <ul className="space-y-1 max-h-40 overflow-y-auto">
                        {hadirKelas.map((h) => (
                          <li key={h.id} className="flex justify-between border-b border-slate-100 pb-1">
                            <span className="truncate pr-2">{h.namaSantri}</span>
                            <span className="font-semibold text-emerald-700 shrink-0">
                              {h.presensi === 'ALFA' ? 'TANPA KETERANGAN' : h.presensi}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MENU 2: LOGIN ORANGTUA (3 KOTAK BOX KELAS A, B, C + ALERT SOPAN INFAQ) */}
      {activeMenu === 'orangtua' && (
        <div className="space-y-6">
          {!loginResult ? (
            <>
              <div className="text-center max-w-xl mx-auto">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">Login Wali Santri</h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Pilih salah satu kotak kelas ananda (Kelas A, Kelas B, atau Kelas C) untuk masuk.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {(['A', 'B', 'C'] as const).map((kelas) => {
                  const dipilih = selectedKelas === kelas;
                  return (
                    <button
                      key={kelas}
                      type="button"
                      onClick={() => {
                        setSelectedKelas(kelas);
                        setLoginError(null);
                      }}
                      style={dipilih ? { borderColor: tema.warnaUtama } : undefined}
                      className={`p-5 rounded-2xl border-2 text-left transition shadow-sm bg-white ${
                        dipilih ? 'ring-2 ring-amber-300' : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <span
                        style={{ backgroundColor: tema.warnaUtama }}
                        className="inline-block px-3 py-1 rounded-lg text-xs font-bold text-white"
                      >
                        KELAS {kelas}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 mt-3">Kotak Kelas {kelas}</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        {kelas === 'A'
                          ? 'Tingkat Dasar / Iqra Pemula'
                          : kelas === 'B'
                          ? 'Tingkat Lanjutan & Klasemen Point'
                          : 'Tingkat Al-Qur’an & Tahfidz'}
                      </p>
                    </button>
                  );
                })}
              </div>

              {selectedKelas && (
                <form
                  onSubmit={handleLoginOrangtua}
                  className="max-w-md mx-auto bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4"
                >
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 border-b pb-2">
                    Masuk Akun Orangtua — Kelas {selectedKelas}
                  </h3>
                  <input type="hidden" name="kelas" value={selectedKelas} />

                  {loginError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                      {loginError}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
                    <input
                      name="username"
                      required
                      className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                    <input
                      name="password"
                      type="password"
                      required
                      className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loadingLogin}
                    style={{ backgroundColor: tema.warnaUtama }}
                    className="w-full text-white font-semibold py-2.5 rounded-xl text-sm"
                  >
                    {loadingLogin ? 'Memeriksa...' : `Masuk Kelas ${selectedKelas}`}
                  </button>
                </form>
              )}
            </>
          ) : (
            <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-5">
              <div className="flex flex-wrap justify-between items-center gap-2 border-b pb-4">
                <div>
                  <p className="text-xs text-slate-500">Wali Santri: {loginResult.akun.nama}</p>
                  <h3 className="text-lg font-bold text-slate-900">
                    Ananda {loginResult.akun.namaAnak} (Kelas {loginResult.akun.kelas})
                  </h3>
                </div>
                <button
                  onClick={() => setLoginResult(null)}
                  className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200"
                >
                  Keluar
                </button>
              </div>

              {loginResult.alertInfaq && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs sm:text-sm leading-relaxed">
                  <p className="font-bold mb-1">Pemberitahuan Infaq Syahriah</p>
                  <p>{loginResult.alertInfaq}</p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="p-4 rounded-xl bg-slate-50 border">
                  <p className="text-xs text-slate-500">Bacaan Al-Qur’an / Iqra</p>
                  <p className="font-bold mt-1">{loginResult.capaian.bacaanAlquranDanIqro || '-'}</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border">
                  <p className="text-xs text-slate-500">Capaian Hafalan</p>
                  <p className="font-bold mt-1">{loginResult.capaian.hafalan || '-'}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-sm">
                <div className="p-3 rounded-xl border">
                  <p className="text-xs text-slate-500">Ujian 1</p>
                  <p className="font-bold text-lg">{loginResult.capaian.nilaiUjian1 ?? '-'}</p>
                </div>
                <div className="p-3 rounded-xl border">
                  <p className="text-xs text-slate-500">Ujian 2</p>
                  <p className="font-bold text-lg">{loginResult.capaian.nilaiUjian2 ?? '-'}</p>
                </div>
                <div className="p-3 rounded-xl border">
                  <p className="text-xs text-slate-500">Ujian 3</p>
                  <p className="font-bold text-lg">{loginResult.capaian.nilaiUjian3 ?? '-'}</p>
                </div>
                <div className="p-3 rounded-xl border bg-emerald-50 border-emerald-200">
                  <p className="text-xs text-emerald-700">Ujian Akhir</p>
                  <p className="font-bold text-lg text-emerald-900">
                    {loginResult.capaian.nilaiUjianAkhir ?? '-'}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border text-xs sm:text-sm">
                <p className="font-semibold text-slate-500">Catatan Ustadz / Ustadzah:</p>
                <p className="mt-1 text-slate-800">{loginResult.capaian.catatan || '-'}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MENU 3: PENGADUAN, MASUKAN & KRITIK */}
      {activeMenu === 'pengaduan' && (
        <div className="max-w-xl mx-auto bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">3. Pengaduan, Masukan & Kritik</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 mb-4">
            Sampaikan masukan, saran sarpras, maupun kritik membangun untuk Madrasah Asmaul Husna.
          </p>

          {pengaduanMsg && (
            <div
              className={`p-3 rounded-xl text-xs mb-4 border ${
                pengaduanMsg.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {pengaduanMsg.text}
            </div>
          )}

          <form onSubmit={handlePengaduan} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Pengirim (Kosongkan jika Anonim)
              </label>
              <input
                name="namaPengirim"
                placeholder="Contoh: Wali Santri / Hamba Allah"
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select name="peran" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white">
                  <option value="Orangtua Santri">Orangtua Santri</option>
                  <option value="Umum">Masyarakat / Umum</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
                <select name="kategori" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white">
                  <option value="Masukan">Masukan</option>
                  <option value="Kritik">Kritik</option>
                  <option value="Pengaduan">Pengaduan</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pesan</label>
              <textarea
                name="pesan"
                rows={4}
                required
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              style={{ backgroundColor: tema.warnaUtama }}
              className="w-full text-white font-semibold py-2.5 rounded-xl text-sm"
            >
              Kirim Pesan
            </button>
          </form>
        </div>
      )}

      {/* MENU 4: PEMBAYARAN INFAQ */}
      {activeMenu === 'infaq' && (
        <div className="max-w-lg mx-auto">
          {!infaqData ? (
            <form
              onSubmit={handleLoginInfaq}
              className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4"
            >
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">4. Pembayaran Infaq</h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Login menggunakan akun orangtua untuk menampilkan Nomor Rekening Transfer & QRIS Wali Kelas.
              </p>

              {infaqError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {infaqError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Username Orangtua</label>
                <input name="username" required className="w-full border rounded-xl px-3 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <input name="password" type="password" required className="w-full border rounded-xl px-3 py-2.5 text-sm" />
              </div>
              <button
                type="submit"
                style={{ backgroundColor: tema.warnaUtama }}
                className="w-full text-white font-semibold py-2.5 rounded-xl text-sm"
              >
                Masuk & Tampilkan No. Rekening / QRIS
              </button>
            </form>
          ) : (
            <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-5">
              <div className="flex justify-between items-center border-b pb-3">
                <div>
                  <p className="text-xs text-slate-500">Wali dari Ananda {infaqData.akun.namaAnak}</p>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Infaq Wali Kelas {infaqData.kelas}
                  </h3>
                </div>
                <button
                  onClick={() => setInfaqData(null)}
                  className="text-xs px-3 py-1.5 rounded-lg bg-slate-100"
                >
                  Keluar
                </button>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                <p className="text-xs font-semibold text-emerald-800">
                  Transfer Bank ({infaqData.rekening.namaBank})
                </p>
                <p className="text-xl sm:text-2xl font-mono font-bold text-slate-900">
                  {infaqData.rekening.noRekening}
                </p>
                <p className="text-xs text-slate-700">a.n. {infaqData.rekening.atasNama}</p>
                <p className="text-xs font-bold text-emerald-900 pt-2">
                  Nominal Infaq: Rp {Number(infaqData.rekening.nominalBulanan).toLocaleString('id-ID')} / bulan
                </p>
              </div>

              <div className="text-center p-4 rounded-xl border bg-slate-50">
                <p className="text-xs font-bold text-slate-700 mb-3">
                  Scan QRIS Infaq Kelas {infaqData.kelas}
                </p>
                <img
                  src={infaqData.rekening.qrisImageUrl}
                  alt={`QRIS Kelas ${infaqData.kelas}`}
                  className="w-52 h-52 sm:w-60 sm:h-60 object-contain mx-auto rounded-xl border bg-white p-2"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </SimShellLayout>
  );
}
