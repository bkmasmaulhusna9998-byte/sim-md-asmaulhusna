'use client';

import React, { useState, useEffect, useCallback } from 'react';

interface LogSetoran {
  id: number;
  santriId: string | null;
  tanggal: string;
  namaSantri: string;
  kelas: string;
  tahsinJilid: string | null;
  tahsinHalaman: string | null;
  tahsinNilai: string | null;
  tahfidzJenis: string | null;
  tahfidzSurahAyat: string | null;
  tahfidzNilai: string | null;
  catatanUstadz: string | null;
  namaUstadz: string | null;
  parafWali: boolean | null;
}

export default function TahsinTahfidzPage() {
  const [logs, setLogs] = useState<LogSetoran[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [filterTanggal, setFilterTanggal] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [form, setForm] = useState({
    santriId: '',
    tanggal: new Date().toISOString().split('T')[0],
    namaSantri: '',
    kelas: '',
    tahsinJilid: '',
    tahsinHalaman: '',
    tahsinNilai: 'A',
    tahfidzJenis: 'Ziyadah',
    tahfidzSurahAyat: '',
    tahfidzNilai: 'A',
    catatanUstadz: '',
    namaUstadz: '',
    parafWali: false,
  });

  const fetchLogs = useCallback(async () => {
    setFetching(true);
    try {
      const params = new URLSearchParams();
      if (filterTanggal) params.set('tanggal', filterTanggal);
      if (searchQuery) params.set('q', searchQuery);
      const queryStr = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`/api/tahsin-tahfidz${queryStr}`);
      const json = await res.json();
      if (json.success) {
        setLogs(json.data || []);
      }
    } catch {
      setMessage({ type: 'err', text: 'Gagal memuat riwayat setoran dari database.' });
    } finally {
      setFetching(false);
    }
  }, [filterTanggal, searchQuery]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/tahsin-tahfidz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setMessage({ type: 'ok', text: 'Setoran harian santri berhasil disimpan ke Turso.' });
        setForm((prev) => ({
          ...prev,
          tahsinHalaman: '',
          tahfidzSurahAyat: '',
          catatanUstadz: '',
          parafWali: false,
        }));
        await fetchLogs();
      } else {
        setMessage({ type: 'err', text: json.error || 'Gagal menyimpan data.' });
      }
    } catch {
      setMessage({ type: 'err', text: 'Terjadi kesalahan jaringan saat menyimpan.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-800 p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <header className="bg-teal-900 text-amber-50 p-5 md:p-6 rounded-2xl shadow-sm border border-amber-400/40">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
            <div>
              <p className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                Madrasah Diniyah (MD) Asmaul Husna
              </p>
              <h1 className="text-xl md:text-2xl font-bold text-white mt-0.5">
                Form Isian Harian Tahsin &amp; Tahfidz
              </h1>
              <p className="text-xs md:text-sm text-teal-100 mt-1">
                Kartu kontrol setoran mengaji harian santri (Tahsin, Ziyadah/Muraja&apos;ah, Nilai &amp; Paraf)
              </p>
            </div>
            <div className="text-xs bg-teal-800/80 border border-amber-300/30 rounded-lg px-3 py-2 text-amber-100">
              Total Catatan Ditampilkan: <strong className="text-amber-300">{logs.length}</strong>
            </div>
          </div>
        </header>

        {/* Notifikasi */}
        {message && (
          <div
            className={`p-3.5 rounded-xl text-sm font-medium border ${
              message.type === 'ok'
                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                : 'bg-rose-50 text-rose-900 border-rose-200'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Form Isian Harian */}
        <form
          onSubmit={handleSubmit}
          className="bg-white p-5 md:p-6 rounded-2xl shadow-sm border border-stone-200 space-y-5"
        >
          <div className="border-b border-stone-100 pb-3">
            <h2 className="text-base font-bold text-teal-950">Input Setoran Harian Santri</h2>
            <p className="text-xs text-stone-500">
              Isi data setoran harian secara langsung oleh ustadz/ustadzah penyimak.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Tanggal *</label>
              <input
                type="date"
                required
                value={form.tanggal}
                onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">Nama Santri *</label>
              <input
                type="text"
                required
                placeholder="Nama lengkap santri"
                value={form.namaSantri}
                onChange={(e) => setForm({ ...form, namaSantri: e.target.value })}
                className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Kelas / Halaqah *</label>
              <input
                type="text"
                required
                placeholder="Contoh: Kelas 2 / Halaqah A"
                value={form.kelas}
                onChange={(e) => setForm({ ...form, kelas: e.target.value })}
                className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          {/* Blok Tahsin & Tahfidz */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Tahsin */}
            <div className="bg-teal-50/60 p-4 rounded-xl border border-teal-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-teal-950">Setoran Tahsin (Bacaan)</h3>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-teal-100 text-teal-900">
                  Jilid / Al-Qur&apos;an
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-stone-600 mb-1">Jilid / Juz</label>
                  <input
                    type="text"
                    placeholder="Contoh: Iqro 4 / Juz 1"
                    value={form.tahsinJilid}
                    onChange={(e) => setForm({ ...form, tahsinJilid: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-lg px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-600 mb-1">Halaman / Ayat</label>
                  <input
                    type="text"
                    placeholder="Contoh: Hal. 12 - 14"
                    value={form.tahsinHalaman}
                    onChange={(e) => setForm({ ...form, tahsinHalaman: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-lg px-3 py-1.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-stone-600 mb-1">Predikat Tahsin</label>
                <select
                  value={form.tahsinNilai}
                  onChange={(e) => setForm({ ...form, tahsinNilai: e.target.value })}
                  className="w-full sm:w-56 bg-white border border-stone-300 rounded-lg px-3 py-1.5 text-sm font-semibold text-teal-900"
                >
                  <option value="A">A — Sangat Lancar / Tartil</option>
                  <option value="B">B — Lancar</option>
                  <option value="C">C — Cukup / Perlu Latihan</option>
                  <option value="D">D — Mengulang</option>
                </select>
              </div>
            </div>

            {/* Tahfidz */}
            <div className="bg-amber-50/70 p-4 rounded-xl border border-amber-200/90 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-amber-950">Setoran Tahfidz (Hafalan)</h3>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                  Ziyadah &amp; Muraja&apos;ah
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-stone-600 mb-1">Jenis Setoran</label>
                  <select
                    value={form.tahfidzJenis}
                    onChange={(e) => setForm({ ...form, tahfidzJenis: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-lg px-3 py-1.5 text-sm"
                  >
                    <option value="Ziyadah">Ziyadah</option>
                    <option value="Muraja'ah">Muraja&apos;ah</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-stone-600 mb-1">Surah &amp; Ayat</label>
                  <input
                    type="text"
                    placeholder="Contoh: An-Naba' : 1 - 15"
                    value={form.tahfidzSurahAyat}
                    onChange={(e) => setForm({ ...form, tahfidzSurahAyat: e.target.value })}
                    className="w-full bg-white border border-stone-300 rounded-lg px-3 py-1.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-stone-600 mb-1">Predikat Tahfidz</label>
                <select
                  value={form.tahfidzNilai}
                  onChange={(e) => setForm({ ...form, tahfidzNilai: e.target.value })}
                  className="w-full sm:w-56 bg-white border border-stone-300 rounded-lg px-3 py-1.5 text-sm font-semibold text-amber-900"
                >
                  <option value="A">A — Mutqin / Sangat Lancar</option>
                  <option value="B">B — Lancar</option>
                  <option value="C">C — Masih Terbata</option>
                  <option value="D">D — Mengulang</option>
                </select>
              </div>
            </div>
          </div>

          {/* Catatan, Penyimak & Paraf Wali */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Catatan Perbaikan Tajwid / Hafalan
              </label>
              <input
                type="text"
                placeholder="Contoh: Perhatikan panjang mad thabi'i & makhraj huruf"
                value={form.catatanUstadz}
                onChange={(e) => setForm({ ...form, catatanUstadz: e.target.value })}
                className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Ustadz / Ustadzah Penyimak
              </label>
              <input
                type="text"
                placeholder="Nama ustadz / ustadzah"
                value={form.namaUstadz}
                onChange={(e) => setForm({ ...form, namaUstadz: e.target.value })}
                className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-stone-100">
            <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.parafWali}
                onChange={(e) => setForm({ ...form, parafWali: e.target.checked })}
                className="w-4 h-4 rounded border-stone-300 text-teal-800 focus:ring-teal-600"
              />
              <span>Sudah diparaf / diketahui Orang Tua / Wali Santri</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="bg-teal-900 hover:bg-teal-800 disabled:opacity-60 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition shadow-sm"
            >
              {loading ? 'Menyimpan...' : 'Simpan Setoran Harian'}
            </button>
          </div>
        </form>

        {/* Filter & Tabel Riwayat Harian */}
        <section className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
          <div className="p-4 md:p-5 border-b border-stone-100 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-stone-900">Riwayat Setoran Harian Santri</h2>
              <p className="text-xs text-stone-500">Data tersimpan langsung di database Turso.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="date"
                value={filterTanggal}
                onChange={(e) => setFilterTanggal(e.target.value)}
                aria-label="Filter tanggal"
                className="border border-stone-300 rounded-lg px-3 py-1.5 text-sm"
              />
              <input
                type="text"
                placeholder="Cari santri, kelas, surah..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="border border-stone-300 rounded-lg px-3 py-1.5 text-sm"
              />
              {(filterTanggal || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterTanggal('');
                    setSearchQuery('');
                  }}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-teal-950 text-amber-200 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-3.5 py-3">Tanggal</th>
                  <th className="px-3.5 py-3">Santri</th>
                  <th className="px-3.5 py-3">Tahsin</th>
                  <th className="px-3.5 py-3 text-center">Nilai</th>
                  <th className="px-3.5 py-3">Tahfidz</th>
                  <th className="px-3.5 py-3 text-center">Nilai</th>
                  <th className="px-3.5 py-3">Catatan</th>
                  <th className="px-3.5 py-3">Ustadz</th>
                  <th className="px-3.5 py-3 text-center">Wali</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {fetching ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-stone-500">
                      Memuat data setoran...
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-stone-500">
                      Belum ada catatan setoran harian yang sesuai.
                    </td>
                  </tr>
                ) : (
                  logs.map((row) => (
                    <tr key={row.id} className="hover:bg-stone-50/80">
                      <td className="px-3.5 py-3 whitespace-nowrap text-xs font-medium text-stone-700">
                        {row.tanggal}
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="font-semibold text-stone-900">{row.namaSantri}</div>
                        <div className="text-xs text-stone-500">{row.kelas}</div>
                      </td>
                      <td className="px-3.5 py-3 text-stone-700">
                        {row.tahsinJilid || row.tahsinHalaman ? (
                          <span>
                            {row.tahsinJilid || '-'}{' '}
                            {row.tahsinHalaman ? `(${row.tahsinHalaman})` : ''}
                          </span>
                        ) : (
                          <span className="text-stone-400">-</span>
                        )}
                      </td>
                      <td className="px-3.5 py-3 text-center">
                        <span className="inline-block px-2 py-0.5 rounded bg-teal-100 text-teal-900 font-bold text-xs">
                          {row.tahsinNilai || '-'}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 text-stone-700">
                        {row.tahfidzSurahAyat ? (
                          <span>
                            <span className="inline-block text-[11px] font-medium px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 mr-1.5">
                              {row.tahfidzJenis || 'Ziyadah'}
                            </span>
                            {row.tahfidzSurahAyat}
                          </span>
                        ) : (
                          <span className="text-stone-400">-</span>
                        )}
                      </td>
                      <td className="px-3.5 py-3 text-center">
                        <span className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-950 font-bold text-xs">
                          {row.tahfidzNilai || '-'}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 text-xs text-stone-600 max-w-xs">
                        {row.catatanUstadz || '-'}
                      </td>
                      <td className="px-3.5 py-3 text-xs text-stone-700 whitespace-nowrap">
                        {row.namaUstadz || '-'}
                      </td>
                      <td className="px-3.5 py-3 text-center text-xs font-semibold">
                        {row.parafWali ? (
                          <span className="text-emerald-700">✓</span>
                        ) : (
                          <span className="text-stone-400">-</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
