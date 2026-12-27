"use client";
import React from "react";
import LogoMadrasah from "@/components/LogoMadrasah";

export default function SuratPersetujuanCetak({
  registration,
  sim,
  waliNama,
  sopList,
  onClose,
}: {
  registration: any;
  sim: any;
  waliNama?: string;
  sopList?: any[];
  onClose: () => void;
}) {
  if (!registration) return null;

  const namaMadrasah = (sim?.namaMadrasah || "MADRASAH ASMAUL HUSNA").toUpperCase();
  const subJudul = sim?.subJudul || "Yayasan Pendidikan & Sosial Asmaul Husna";
  const alamat = sim?.alamat || "Kompleks Masjid Asmaul Husna, Subang, Jawa Barat";
  const publishedSop = (sopList || []).filter((s: any) => s.statusPublish === "PUBLISHED");

  const tgl = registration.tanggalDaftar || new Date().toISOString().slice(0, 10);

  return (
    <div className="fixed inset-0 z-[110] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-soft-fade">
      <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto animate-modal-pop">
        {/* Action Bar (hidden on print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-slate-50 border-b border-slate-200">
          <div>
            <p className="text-sm font-extrabold text-[#0F4C5C]">Pratinjau Surat Persetujuan (Siap Cetak A4)</p>
            <p className="text-[11px] text-slate-500">Kode Pendaftaran: <b>{registration.kodeDaftar}</b></p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-[#0F5132] text-white text-xs sm:text-sm font-bold shadow hover:bg-[#0c4228] transition"
            >
              🖨 Cetak / Simpan PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold hover:bg-slate-300 transition"
            >
              Tutup
            </button>
          </div>
        </div>

        {/* Area Cetak Resmi (A4 Kop Surat) */}
        <div id="print-surat-area" className="p-6 sm:p-10 text-slate-900 max-h-[80vh] overflow-y-auto">
          {/* Kop Surat */}
          <div className="flex items-center gap-4 pb-4 border-b-4 border-double border-slate-900">
            <LogoMadrasah logoUrl={sim?.logoUrl} size={78} />
            <div className="flex-1 text-center pr-0 sm:pr-10">
              <p className="text-[11px] sm:text-xs font-bold tracking-[0.14em] uppercase text-[#0F4C5C]">
                {subJudul}
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-wide text-[#0F5132] mt-0.5">
                {namaMadrasah}
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-600 mt-1">
                {alamat}
              </p>
            </div>
          </div>

          {/* Judul Surat */}
          <div className="text-center my-6">
            <h2 className="text-sm sm:text-base font-extrabold uppercase underline underline-offset-4 tracking-wide">
              SURAT IZIN &amp; PERSETUJUAN ORANGTUA / WALI SANTRI
            </h2>
            <p className="text-xs text-slate-600 mt-1.5">
              Nomor Registrasi: <span className="font-mono font-bold text-slate-900">{registration.kodeDaftar}</span> &nbsp;|&nbsp; Tanggal: <b>{tgl}</b>
            </p>
          </div>

          {/* Isi Pengantar */}
          <p className="text-xs sm:text-sm leading-relaxed mb-4">
            Yang bertanda tangan di bawah ini, orangtua/wali dari calon santri <b>{namaMadrasah}</b>, menerangkan bahwa data berikut adalah benar:
          </p>

          {/* Biodata Ringkas */}
          <div className="space-y-3 mb-5">
            <div className="border border-slate-300 rounded-xl p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F4C5C] mb-2">
                A. Data Orangtua / Wali
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-1.5 gap-x-4 text-xs sm:text-sm">
                <p><span className="text-slate-500">Nama Lengkap:</span> <b>{registration.namaOrtu}</b></p>
                <p><span className="text-slate-500">No. WhatsApp:</span> <b>{registration.noWaOrtu}</b></p>
                <p className="sm:col-span-2"><span className="text-slate-500">Alamat:</span> <b>{registration.alamat}</b></p>
              </div>
            </div>

            <div className="border border-slate-300 rounded-xl p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F4C5C] mb-2">
                B. Data Calon Santri
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-1.5 gap-x-4 text-xs sm:text-sm">
                <p><span className="text-slate-500">Nama Lengkap:</span> <b>{registration.namaAnak}</b></p>
                <p><span className="text-slate-500">Usia:</span> <b>{registration.usia ? `${registration.usia} tahun` : "-"}</b></p>
                <p><span className="text-slate-500">Sekolah / Kelas:</span> <b>{registration.sekolahKelas || "-"}</b></p>
                <p><span className="text-slate-500">Tujuan Kelas Madrasah:</span> <b>Kelas {registration.targetKelas}</b></p>
                <p><span className="text-slate-500">Terakhir Mengaji:</span> <b>{registration.terakhirNgaji || "-"}</b></p>
                <p><span className="text-slate-500">Hafalan Saat Ini:</span> <b>{registration.hafalanSaatIni || "-"}</b></p>
              </div>
            </div>
          </div>

          {/* Pernyataan Persetujuan */}
          <div className="mb-6 text-xs sm:text-sm leading-relaxed space-y-2">
            <p className="font-bold text-slate-900">C. Pernyataan Persetujuan Tata Tertib &amp; Peraturan</p>
            <p>
              Dengan ini saya selaku orangtua/wali menyatakan telah membaca secara menyeluruh, memahami, serta menyetujui seluruh peraturan, SOP, dan tata tertib yang berlaku di <b>{namaMadrasah}</b>, termasuk:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-700 text-xs">
              {publishedSop.length > 0 ? (
                publishedSop.map((s: any) => (
                  <li key={s.id}><b>{s.judul}</b> ({s.kategori})</li>
                ))
              ) : (
                <>
                  <li>Mematuhi jadwal kehadiran, adab berpakaian, serta tata tertib belajar di area masjid &amp; madrasah.</li>
                  <li>Menyampaikan informasi apabila santri berhalangan hadir (izin/sakit) kepada wali kelas.</li>
                  <li>Mendukung kelancaran kegiatan pendidikan dan infaq syahriah sesuai ketentuan madrasah.</li>
                </>
              )}
            </ul>
            <p className="text-xs italic text-slate-600 pt-1">
              *Persetujuan digital telah dikonfirmasi melalui SIM Madrasah Asmaul Husna pada tanggal {tgl}.
            </p>
          </div>

          {/* Tanda Tangan Dua Kolom */}
          <div className="grid grid-cols-2 gap-8 pt-4 text-xs sm:text-sm text-center">
            <div>
              <p className="text-slate-600">Mengetahui,</p>
              <p className="font-bold">Wali Kelas {registration.targetKelas} / Pengurus</p>
              <div className="h-20" />
              <p className="font-bold underline underline-offset-4">
                {waliNama || `Wali Kelas ${registration.targetKelas}`}
              </p>
            </div>
            <div>
              <p className="text-slate-600">Subang, {tgl}</p>
              <p className="font-bold">Orangtua / Wali Santri</p>
              <div className="h-20" />
              <p className="font-bold underline underline-offset-4">
                {registration.namaOrtu}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
