'use client';

import { useState } from 'react';
import SimShellLayout, { TemaSim } from './SimShellLayout';
import {
  kirimBotWaAction,
  logoutStaffAction,
  simpanCapaianDanPointAction,
  simpanDokumentasiDanPengumumanKelasAction,
  simpanPengaturanInfaqAction,
  simpanPresensiSajaAction,
  simpanTampilanMasterAction,
  tambahSantriKelasAction,
  tambahStaffMasterAction,
} from '@/app/actions';

type StaffSession = {
  nama: string;
  tugas: 'GURU' | 'ADMIN' | 'DEVELOPER';
  waliKelas: 'A' | 'B' | 'C' | null;
};

type SantriItem = {
  id: string;
  nama: string;
  kelas: string;
  namaOrangtua: string;
};

type Props = {
  tema: TemaSim;
  staff: StaffSession;
  santriList: SantriItem[];
  totalInventaris: number;
  pengaduanList: { id: number; namaPengirim: string; kategori: string; pesan: string; tanggal: string }[];
  kegiatanList: {
    id: number;
    tanggal: string;
    kelas: string;
    namaSantri: string;
    presensi: string;
    capaianHariIni: string | null;
    totalPointAkhir: number | null;
  }[];
};

const OPSI_PRESENSI = [
  { value: 'HADIR', label: 'Hadir', activeClass: 'bg-emerald-600 text-white border-emerald-600' },
  { value: 'SAKIT', label: 'Sakit', activeClass: 'bg-amber-500 text-white border-amber-500' },
  { value: 'IZIN', label: 'Izin', activeClass: 'bg-sky-600 text-white border-sky-600' },
  { value: 'ALFA', label: 'Tanpa Keterangan', activeClass: 'bg-rose-600 text-white border-rose-600' },
] as const;

const SUB_MENU_KELAS: Record<'A' | 'B' | 'C', { id: 'sub1' | 'sub2' | 'sub3'; title: string; subtitle: string }[]> = {
  A: [
    {
      id: 'sub1',
      title: '1. Presensi Kelas A',
      subtitle: 'Halaman utama absensi harian: klik kotak Hadir, Sakit, Izin, atau Tanpa Keterangan.',
    },
    {
      id: 'sub2',
      title: '2. Capaian Iqra & Dasar',
      subtitle: 'Input halaman Iqra, huruf hijaiyah, dan doa harian santri Kelas A.',
    },
    {
      id: 'sub3',
      title: '3. Dokumentasi & Info Kelas A',
      subtitle: 'Upload link foto kegiatan hari ini dan pengumuman khusus wali santri Kelas A.',
    },
  ],
  B: [
    {
      id: 'sub1',
      title: '1. Presensi Kelas B (+3 Pt)',
      subtitle: 'Halaman utama absensi harian Kelas B (Hadir otomatis mendapat +3 poin dasar).',
    },
    {
      id: 'sub2',
      title: '2. Penilaian Point & Capaian',
      subtitle: 'Input Menulis Rapih (+10), Sholat Bercanda (-5), hasil akhir × 10 poin & capaian Iqra.',
    },
    {
      id: 'sub3',
      title: '3. Foto Kegiatan & Info Kelas B',
      subtitle: 'Dokumentasi kegiatan Kelas B dan papan pengumuman kelas.',
    },
  ],
  C: [
    {
      id: 'sub1',
      title: '1. Presensi Kelas C',
      subtitle: 'Halaman utama absensi harian santri tingkat Al-Qur’an & Tahfidz.',
    },
    {
      id: 'sub2',
      title: '2. Setoran Al-Qur’an & Tahfidz',
      subtitle: 'Input setoran tilawah Al-Qur’an, tajwid, dan hafalan surat/juz santri Kelas C.',
    },
    {
      id: 'sub3',
      title: '3. Galeri & Info Kelas C',
      subtitle: 'Dokumentasi kegiatan Kelas C dan pengumuman untuk wali santri Kelas C.',
    },
  ],
};

export default function InternalDashboardClient({
  tema,
  staff,
  santriList,
  totalInventaris,
  pengaduanList,
  kegiatanList,
}: Props) {
  const defaultMenu =
    staff.tugas === 'GURU' && staff.waliKelas
      ? `kelas_${staff.waliKelas.toLowerCase()}`
      : 'ikhtisar';

  const [activeMenu, setActiveMenu] = useState(defaultMenu);
  const [activeSubKelas, setActiveSubKelas] = useState<'sub1' | 'sub2' | 'sub3'>('sub1');
  const [notif, setNotif] = useState<string | null>(null);
  const [pilihanPresensi, setPilihanPresensi] = useState<Record<string, string>>({});

  const canAccessKelas = (target: 'A' | 'B' | 'C') => {
    if (staff.tugas === 'ADMIN' || staff.tugas === 'DEVELOPER') return true;
    return staff.waliKelas === target;
  };

  const isMaster = staff.tugas === 'ADMIN' || staff.tugas === 'DEVELOPER';

  const menus = [
    { id: 'ikhtisar', label: '1. Ikhtisar SIM' },
    {
      id: 'kelas_a',
      label: '2. Kelas A',
      disabled: !canAccessKelas('A'),
      badge: !canAccessKelas('A') ? 'Terkunci' : undefined,
    },
    {
      id: 'kelas_b',
      label: '3. Kelas B (Point)',
      disabled: !canAccessKelas('B'),
      badge: !canAccessKelas('B') ? 'Terkunci' : undefined,
    },
    {
      id: 'kelas_c',
      label: '4. Kelas C',
      disabled: !canAccessKelas('C'),
      badge: !canAccessKelas('C') ? 'Terkunci' : undefined,
    },
    {
      id: 'bot_wa',
      label: '5. Pengumuman Bot Grup WA',
      disabled: !isMaster,
      badge: !isMaster ? 'Admin' : undefined,
    },
    {
      id: 'pengaturan_infaq',
      label: '6. Pengaturan Infaq',
      disabled: !isMaster,
      badge: !isMaster ? 'Admin' : undefined,
    },
    {
      id: 'master_sim',
      label: '7. Master SIM',
      disabled: !isMaster,
      badge: !isMaster ? 'Master' : undefined,
    },
  ];

  async function handleForm(
    action: (fd: FormData) => Promise<any>,
    e: React.FormEvent<HTMLFormElement>,
    resetForm = true
  ) {
    e.preventDefault();
    const form = e.currentTarget;
    const res = await action(new FormData(form));
    if (res?.success) {
      setNotif(res.success);
      if (resetForm) form.reset();
    } else if (res?.error) {
      setNotif(res.error);
    }
  }

  return (
    <SimShellLayout
      tema={tema}
      menus={menus}
      activeMenu={activeMenu}
      onSelectMenu={(id) => {
        setActiveMenu(id);
        setActiveSubKelas('sub1');
        setNotif(null);
      }}
      isInternal
      staffInfo={`${staff.nama} (${staff.tugas}${staff.waliKelas ? ` - Wali ${staff.waliKelas}` : ''})`}
    >
      <div className="mb-4 flex justify-between items-center gap-2">
        {notif ? (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex-1">
            {notif}
          </div>
        ) : (
          <div />
        )}
        <form action={logoutStaffAction}>
          <button
            type="submit"
            className="text-xs font-semibold px-3 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 shrink-0"
          >
            Keluar Akun
          </button>
        </form>
      </div>

      {/* 1. IKHTISAR SIM */}
      {activeMenu === 'ikhtisar' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl shadow-sm border">
              <p className="text-xs text-slate-500">Total Santri</p>
              <p className="text-2xl font-bold mt-1">{santriList.length}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border">
              <p className="text-xs text-slate-500">Inventaris Sarpras</p>
              <p className="text-2xl font-bold mt-1">{totalInventaris}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border">
              <p className="text-xs text-slate-500">Pengaduan & Masukan</p>
              <p className="text-2xl font-bold mt-1">{pengaduanList.length}</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm border space-y-3">
            <h2 className="font-bold text-base">Kotak Masuk Pengaduan, Masukan & Kritik</h2>
            {pengaduanList.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada masukan dari wali santri.</p>
            ) : (
              <div className="space-y-2.5">
                {pengaduanList.map((p) => (
                  <div key={p.id} className="p-3.5 rounded-xl bg-slate-50 border text-xs">
                    <div className="flex justify-between font-bold text-slate-800">
                      <span>
                        {p.namaPengirim} ({p.kategori})
                      </span>
                      <span className="text-slate-400">{p.tanggal}</span>
                    </div>
                    <p className="mt-1 text-slate-700">{p.pesan}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2, 3, 4. KELAS A, B, C — 3 KOLOM SUB-MENU */}
      {(activeMenu === 'kelas_a' || activeMenu === 'kelas_b' || activeMenu === 'kelas_c') && (() => {
        const kodeKelas = activeMenu.slice(-1).toUpperCase() as 'A' | 'B' | 'C';
        const santriKelasIni = santriList.filter((s) => s.kelas.toUpperCase() === kodeKelas);
        const dataKelasIni = kegiatanList.filter((k) => k.kelas === kodeKelas);
        const subMenus = SUB_MENU_KELAS[kodeKelas];
        const currentSubInfo = subMenus.find((s) => s.id === activeSubKelas)!;

        return (
          <div className="space-y-5">
            <div className="bg-white p-4 sm:p-5 rounded-2xl shadow-sm border flex flex-wrap justify-between items-center gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  Ruang Wali Kelas {kodeKelas}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{currentSubInfo.subtitle}</p>
              </div>
              <a
                href={`/api/template-excel?kelas=${kodeKelas}`}
                className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border"
              >
                Download Template Excel Kelas {kodeKelas}
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {subMenus.map((sub, idx) => {
                const aktif = activeSubKelas === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setActiveSubKelas(sub.id);
                      setNotif(null);
                    }}
                    style={
                      aktif
                        ? { backgroundColor: tema.warnaUtama, borderColor: tema.warnaUtama }
                        : undefined
                    }
                    className={`p-4 rounded-2xl border-2 text-left transition shadow-sm ${
                      aktif
                        ? 'text-white ring-2 ring-amber-300'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        style={
                          aktif
                            ? { backgroundColor: tema.warnaAksen, color: '#0f172a' }
                            : undefined
                        }
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          aktif ? '' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        KOLOM {idx + 1} {idx === 0 ? '• UTAMA' : ''}
                      </span>
                    </div>
                    <p className="font-bold text-sm mt-2">{sub.title}</p>
                  </button>
                );
              })}
            </div>

            {/* HALAMAN SUB-MENU 1 (PALING DEPAN): PRESENSI KLIK KOTAK SAJA */}
            {activeSubKelas === 'sub1' && (
              <div className="space-y-5">
                <form
                  onSubmit={(e) => handleForm(tambahSantriKelasAction, e)}
                  className="bg-white p-4 rounded-2xl shadow-sm border flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
                >
                  <input type="hidden" name="kelas" value={kodeKelas} />
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      + Tambah Nama Santri ke Daftar Kelas {kodeKelas}
                    </label>
                    <input
                      name="nama"
                      required
                      placeholder="Ketik nama lengkap santri..."
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Orangtua / Wali (Opsional)
                    </label>
                    <input
                      name="namaOrangtua"
                      placeholder="Nama orangtua..."
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    style={{ backgroundColor: tema.warnaUtama }}
                    className="px-4 py-2.5 rounded-xl text-white text-xs sm:text-sm font-semibold shrink-0"
                  >
                    Simpan Nama Santri
                  </button>
                </form>

                <form
                  onSubmit={(e) => handleForm(simpanPresensiSajaAction, e, false)}
                  className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border space-y-4"
                >
                  <input type="hidden" name="kelas" value={kodeKelas} />
                  <input type="hidden" name="jumlahSantri" value={santriKelasIni.length} />

                  <div className="flex flex-wrap justify-between items-center gap-2 border-b pb-3">
                    <h3 className="font-bold text-base text-slate-900">
                      Daftar Hadir Santri Kelas {kodeKelas} Hari Ini
                    </h3>
                    <span className="text-xs text-slate-500">
                      Tinggal klik kotak pilihan di samping nama anak
                    </span>
                  </div>

                  {santriKelasIni.length === 0 ? (
                    <div className="p-6 text-center border-2 border-dashed rounded-2xl text-xs sm:text-sm text-slate-500">
                      Belum ada nama santri di Kelas {kodeKelas}. Silakan isi nama santri pada kotak di atas terlebih dahulu.
                    </div>
                  ) : (
                    <div className="overflow-x-auto border rounded-xl">
                      <table className="w-full text-xs sm:text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-100 border-b text-slate-700">
                            <th className="p-3 w-12 text-center">No</th>
                            <th className="p-3 min-w-[180px]">Nama Santri</th>
                            <th className="p-3 min-w-[360px]">
                              Status Kehadiran (Klik Kotak Pilihan)
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {santriKelasIni.map((santri, idx) => {
                            const statusTerpilih = pilihanPresensi[santri.id] || 'HADIR';
                            return (
                              <tr key={santri.id} className="border-b hover:bg-slate-50">
                                <td className="p-3 text-center font-semibold text-slate-500">
                                  {idx + 1}
                                </td>
                                <td className="p-3 font-bold text-slate-900">
                                  {santri.nama}
                                  <input type="hidden" name={`nama_${idx}`} value={santri.nama} />
                                  <input type="hidden" name={`presensi_${idx}`} value={statusTerpilih} />
                                </td>
                                <td className="p-3">
                                  <div className="flex flex-wrap gap-2">
                                    {OPSI_PRESENSI.map((opsi) => {
                                      const aktif = statusTerpilih === opsi.value;
                                      return (
                                        <button
                                          key={opsi.value}
                                          type="button"
                                          onClick={() =>
                                            setPilihanPresensi((prev) => ({
                                              ...prev,
                                              [santri.id]: opsi.value,
                                            }))
                                          }
                                          className={`px-3 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                                            aktif
                                              ? `${opsi.activeClass} shadow-sm scale-[1.02]`
                                              : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                                          }`}
                                        >
                                          {opsi.label}
                                          {kodeKelas === 'B' && opsi.value === 'HADIR' ? ' (+3)' : ''}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {santriKelasIni.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <button
                        type="submit"
                        style={{ backgroundColor: tema.warnaUtama }}
                        className="w-full sm:w-auto px-6 py-3 rounded-xl text-white text-xs sm:text-sm font-bold shadow-sm hover:opacity-95"
                      >
                        Simpan Presensi Kelas {kodeKelas}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveSubKelas('sub2')}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                      >
                        Lanjut ke Kolom 2 ({subMenus[1].title}) &rarr;
                      </button>
                    </div>
                  )}
                </form>
              </div>
            )}

            {/* HALAMAN SUB-MENU 2: CAPAIAN BELAJAR */}
            {activeSubKelas === 'sub2' && (
              <form
                onSubmit={(e) => handleForm(simpanCapaianDanPointAction, e, false)}
                className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border space-y-4"
              >
                <input type="hidden" name="kelas" value={kodeKelas} />
                <input type="hidden" name="jumlahSantri" value={santriKelasIni.length} />

                <div className="border-b pb-3">
                  <h3 className="font-bold text-base text-slate-900">{currentSubInfo.title}</h3>
                  {kodeKelas === 'B' && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mt-2">
                      Rumus Point Kelas B: <strong>(Hadir +3 | Menulis Selesai &amp; Rapih +10 | Sholat Bercanda -5) × 10</strong>
                    </p>
                  )}
                </div>

                {santriKelasIni.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Belum ada nama santri di Kelas {kodeKelas}. Silakan tambahkan di Kolom 1 (Presensi).
                  </p>
                ) : (
                  <div className="overflow-x-auto border rounded-xl">
                    <table className="w-full text-xs sm:text-sm text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-100 border-b text-slate-700">
                          <th className="p-3 w-12 text-center">No</th>
                          <th className="p-3 min-w-[160px]">Nama Santri</th>
                          <th className="p-3 min-w-[220px]">
                            {kodeKelas === 'A'
                              ? 'Bacaan Iqra & Hafalan Doa'
                              : kodeKelas === 'B'
                              ? 'Capaian Iqra / Bacaan'
                              : 'Setoran Al-Qur’an & Hafalan Juz'}
                          </th>
                          {kodeKelas === 'B' && (
                            <th className="p-3 min-w-[230px]">Indikator Point Kelas B</th>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {santriKelasIni.map((santri, idx) => (
                          <tr key={santri.id} className="border-b">
                            <td className="p-3 text-center text-slate-500">{idx + 1}</td>
                            <td className="p-3 font-bold text-slate-900">
                              {santri.nama}
                              <input type="hidden" name={`nama_${idx}`} value={santri.nama} />
                            </td>
                            <td className="p-3">
                              <input
                                name={`capaian_${idx}`}
                                placeholder={
                                  kodeKelas === 'A'
                                    ? 'Contoh: Iqra 2 Hal 8'
                                    : kodeKelas === 'B'
                                    ? 'Contoh: Iqra 5 Hal 14'
                                    : 'Contoh: QS. An-Naba 1-15'
                                }
                                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
                              />
                            </td>
                            {kodeKelas === 'B' && (
                              <td className="p-3 space-y-1.5 text-xs">
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input type="checkbox" name={`rapih_${idx}`} />
                                  <span>Menulis selesai &amp; rapih (+10 pt)</span>
                                </label>
                                <label className="flex items-center gap-2 text-rose-700 cursor-pointer">
                                  <input type="checkbox" name={`bercanda_${idx}`} />
                                  <span>Sholat bercanda (-5 pt)</span>
                                </label>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {santriKelasIni.length > 0 && (
                  <button
                    type="submit"
                    style={{ backgroundColor: tema.warnaUtama }}
                    className="w-full sm:w-auto px-6 py-3 rounded-xl text-white text-xs sm:text-sm font-bold"
                  >
                    Simpan {currentSubInfo.title}
                  </button>
                )}
              </form>
            )}

            {/* HALAMAN SUB-MENU 3: FOTO KEGIATAN, PENGUMUMAN & RIWAYAT KELAS */}
            {activeSubKelas === 'sub3' && (
              <div className="space-y-5">
                <form
                  onSubmit={(e) => handleForm(simpanDokumentasiDanPengumumanKelasAction, e)}
                  className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border space-y-4"
                >
                  <h3 className="font-bold text-base text-slate-900">{currentSubInfo.title}</h3>
                  <input type="hidden" name="kelas" value={kodeKelas} />

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Link / URL Foto Kegiatan Kelas {kodeKelas} Hari Ini
                    </label>
                    <input
                      name="fotoKegiatanUrl"
                      placeholder="https://..."
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Pengumuman Khusus Kelas {kodeKelas} (Tampil di Dashboard Umum)
                    </label>
                    <textarea
                      name="isiPengumuman"
                      rows={3}
                      placeholder={`Tulis pengumuman untuk wali santri Kelas ${kodeKelas}...`}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    style={{ backgroundColor: tema.warnaUtama }}
                    className="px-5 py-2.5 rounded-xl text-white text-xs sm:text-sm font-bold"
                  >
                    Simpan Dokumentasi &amp; Pengumuman Kelas {kodeKelas}
                  </button>
                </form>

                <div className="bg-white p-5 rounded-2xl shadow-sm border overflow-x-auto">
                  <h4 className="font-bold text-sm mb-3">
                    Rekap Harian &amp; {kodeKelas === 'B' ? 'Klasemen Point ' : ''}Kelas {kodeKelas}
                  </h4>
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b">
                        <th className="p-2.5">Tanggal</th>
                        <th className="p-2.5">Nama Santri</th>
                        <th className="p-2.5">Presensi</th>
                        <th className="p-2.5">Capaian</th>
                        {kodeKelas === 'B' && <th className="p-2.5">Total Point (×10)</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {dataKelasIni.map((item) => (
                        <tr key={item.id} className="border-b">
                          <td className="p-2.5">{item.tanggal}</td>
                          <td className="p-2.5 font-semibold">{item.namaSantri}</td>
                          <td className="p-2.5">
                            {item.presensi === 'ALFA' ? 'TANPA KETERANGAN' : item.presensi}
                          </td>
                          <td className="p-2.5">{item.capaianHariIni}</td>
                          {kodeKelas === 'B' && (
                            <td className="p-2.5 font-bold text-emerald-700">{item.totalPointAkhir} pt</td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* 5. PENGUMUMAN BOT GRUP WA */}
      {activeMenu === 'bot_wa' && (
        <form
          onSubmit={(e) => handleForm(kirimBotWaAction, e)}
          className="max-w-xl bg-white p-6 rounded-2xl shadow-sm border space-y-4"
        >
          <h2 className="text-lg font-bold">5. Pengumuman Bot Grup WhatsApp</h2>
          <select name="targetGrup" className="w-full border rounded-xl px-3 py-2.5 text-sm bg-white">
            <option value="SEMUA GRUP">Semua Grup Wali Santri (Kelas A, B, C)</option>
            <option value="GRUP KELAS A">Grup Wali Santri Kelas A</option>
            <option value="GRUP KELAS B">Grup Wali Santri Kelas B</option>
            <option value="GRUP KELAS C">Grup Wali Santri Kelas C</option>
          </select>
          <textarea
            name="pesan"
            rows={4}
            required
            placeholder="Ketik pengumuman untuk dikirim otomatis ke grup WhatsApp..."
            className="w-full border rounded-xl px-3 py-2 text-sm"
          />
          <button
            type="submit"
            style={{ backgroundColor: tema.warnaUtama }}
            className="px-5 py-2.5 rounded-xl text-white text-sm font-semibold"
          >
            Kirim via Bot Grup WA
          </button>
        </form>
      )}

      {/* 6. PENGATURAN INFAQ */}
      {activeMenu === 'pengaturan_infaq' && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold">6. Pengaturan Infaq (Rekening & QRIS Wali Kelas)</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['A', 'B', 'C'] as const).map((kls) => (
              <form
                key={kls}
                onSubmit={(e) => handleForm(simpanPengaturanInfaqAction, e)}
                className="bg-white p-5 rounded-2xl shadow-sm border space-y-3"
              >
                <h3 className="font-bold text-sm border-b pb-2">Kolom Infaq Kelas {kls}</h3>
                <input type="hidden" name="kelas" value={kls} />
                <input name="namaBank" required placeholder="Nama Bank (misal: BSI)" className="w-full border rounded-xl px-3 py-2 text-xs" />
                <input name="noRekening" required placeholder="Nomor Rekening" className="w-full border rounded-xl px-3 py-2 text-xs" />
                <input name="atasNama" required placeholder="Atas Nama Rekening" className="w-full border rounded-xl px-3 py-2 text-xs" />
                <input name="nominalBulanan" type="number" required placeholder="Nominal per Bulan (Rp)" className="w-full border rounded-xl px-3 py-2 text-xs" />
                <input name="qrisImageUrl" placeholder="URL Gambar QRIS Kelas" className="w-full border rounded-xl px-3 py-2 text-xs" />
                <button
                  type="submit"
                  style={{ backgroundColor: tema.warnaUtama }}
                  className="w-full py-2 rounded-xl text-white text-xs font-semibold"
                >
                  Simpan Infaq Kelas {kls}
                </button>
              </form>
            ))}
          </div>
        </div>
      )}

      {/* 7. MASTER SIM */}
      {activeMenu === 'master_sim' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => handleForm(simpanTampilanMasterAction, e)}
            className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border space-y-4"
          >
            <h2 className="text-lg font-bold border-b pb-2">
              7. Master SIM — Editor Warna, Font & Latar Belakang
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3 rounded-xl border bg-slate-50 flex items-center justify-between">
                <span className="text-xs font-bold">Warna Utama Sidebar & Tombol</span>
                <input type="color" name="warnaUtama" defaultValue={tema.warnaUtama} className="w-10 h-9 cursor-pointer" />
              </div>
              <div className="p-3 rounded-xl border bg-slate-50 flex items-center justify-between">
                <span className="text-xs font-bold">Warna Aksen Emas & Menu Aktif</span>
                <input type="color" name="warnaAksen" defaultValue={tema.warnaAksen} className="w-10 h-9 cursor-pointer" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">Jenis Huruf (Font)</label>
                <select name="jenisFont" defaultValue={tema.jenisFont} className="w-full border rounded-xl px-3 py-2 text-sm bg-white">
                  <option value="font-sans">Sans-Serif Modern</option>
                  <option value="font-serif">Serif Formal</option>
                  <option value="font-mono">Monospace</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Warna Latar Halaman</label>
                <select name="gayaLatar" defaultValue={tema.gayaLatar} className="w-full border rounded-xl px-3 py-2 text-sm bg-white">
                  <option value="bg-slate-50">Putih Abu Bersih</option>
                  <option value="bg-amber-50/40">Krem Lembut</option>
                  <option value="bg-emerald-50/40">Hijau Lembut Madrasah</option>
                  <option value="bg-stone-100">Abu Hangat</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">URL Gambar Latar Belakang Custom (Opsional)</label>
              <input
                name="urlLatarCustom"
                defaultValue={tema.urlLatarCustom || ''}
                placeholder="https://..."
                className="w-full border rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              style={{ backgroundColor: tema.warnaUtama }}
              className="px-5 py-2.5 rounded-xl text-white text-sm font-semibold"
            >
              Simpan & Terapkan Tampilan
            </button>
          </form>

          <form
            onSubmit={(e) => handleForm(tambahStaffMasterAction, e)}
            className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border space-y-4"
          >
            <h3 className="font-bold text-base border-b pb-2">Tambah Akun Wali Kelas / Admin</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <input name="idTugas" required placeholder="ID Tugas (misal: GURU-A)" className="border rounded-xl px-3 py-2" />
              <input name="nama" required placeholder="Nama Ustadz / Ustadzah" className="border rounded-xl px-3 py-2" />
              <select name="tugas" className="border rounded-xl px-3 py-2 bg-white">
                <option value="GURU">GURU (Wali Kelas)</option>
                <option value="ADMIN">ADMIN</option>
                <option value="DEVELOPER">DEVELOPER</option>
              </select>
              <select name="waliKelas" className="border rounded-xl px-3 py-2 bg-white">
                <option value="">-- Bukan Wali Kelas --</option>
                <option value="A">Wali Kelas A</option>
                <option value="B">Wali Kelas B</option>
                <option value="C">Wali Kelas C</option>
              </select>
              <input name="username" required placeholder="Username Login" className="border rounded-xl px-3 py-2" />
              <input name="password" required placeholder="Password Login" className="border rounded-xl px-3 py-2" />
            </div>
            <button
              type="submit"
              style={{ backgroundColor: tema.warnaUtama }}
              className="px-5 py-2.5 rounded-xl text-white text-sm font-semibold"
            >
              Tambah Akun Staff
            </button>
          </form>
        </div>
      )}
    </SimShellLayout>
  );
}
