"use client";
import React, { useState } from "react";
import { KATEGORI_SOP } from "@/lib/constants";
import { useToast } from "@/components/ToastSystem";
import RoundedSelect from "@/components/RoundedSelect";

export default function SopWorkspace({ data, onRefresh }: { data: any; onRefresh: () => void }) {
  const { notify, askConfirm } = useToast();
  const radius = data?.sim?.borderRadius || "rounded-2xl";

  const emptyForm = {
    id: null as number | null,
    judul: "",
    kategori: "Tata Tertib",
    isi: "",
    urutan: (data?.sop?.length || 0) + 1,
    filePdfUrl: "",
    statusPublish: "PUBLISHED",
  };
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SAVE_SOP", payload: form }),
    });
    const json = await res.json();
    if (json.ok) {
      setForm(emptyForm);
      setShowForm(false);
      onRefresh();
      notify("Dokumen SOP berhasil disimpan.", "success");
    } else {
      notify(json.error || "Gagal menyimpan SOP.", "error");
    }
  };

  const togglePublish = async (sop: any) => {
    const next = sop.statusPublish === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SAVE_SOP", payload: { ...sop, statusPublish: next } }),
    });
    onRefresh();
    notify(
      next === "PUBLISHED" ? `"${sop.judul}" dipublish ke Portal Umum.` : `"${sop.judul}" diubah ke Draft.`,
      next === "PUBLISHED" ? "success" : "info"
    );
  };

  const deleteSop = async (sop: any) => {
    const ok = await askConfirm({
      title: "Hapus Dokumen SOP?",
      message: `SOP "${sop.judul}" akan dihapus permanen dari Portal Umum & formulir pendaftaran.`,
      confirmText: "Hapus",
      danger: true,
    });
    if (!ok) return;
    await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "DELETE_SOP", payload: { id: sop.id } }),
    });
    onRefresh();
    notify("Dokumen SOP dihapus.", "info");
  };

  return (
    <div className="space-y-4">
      <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
        <div>
          <span className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200">
            Menu 9 • Tata Tertib &amp; Regulasi
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#0F4C5C] mt-1">
            Manajemen SOP &amp; Peraturan Madrasah
          </h2>
          <p className="text-xs text-slate-500">
            Isi teks utama untuk wajib-scroll persetujuan orangtua &amp; Kop Surat A4. Anda juga bisa menambahkan lampiran link PDF resmi bila diperlukan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm({ ...emptyForm, urutan: (data?.sop?.length || 0) + 1 });
            setShowForm((v) => !v);
          }}
          className="px-4 py-2.5 rounded-xl bg-[#0F5132] text-white text-xs font-bold shadow hover:bg-[#0c4228] transition whitespace-nowrap"
        >
          {showForm ? "Tutup Form" : "+ Tambah SOP Baru"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className={`bg-white p-5 ${radius} border-2 border-[#D4AF37]/60 shadow-sm space-y-3.5 animate-modal-pop`}>
          <h3 className="text-sm font-extrabold text-[#0F4C5C]">{form.id ? "Edit SOP" : "Buat SOP Baru"}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-slate-600">Judul SOP *</label>
              <input required type="text" placeholder="Contoh: SOP Keamanan & Penjemputan" value={form.judul} onChange={(e) => setForm({ ...form, judul: e.target.value })} className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Kategori</label>
              <RoundedSelect
                className="w-full mt-1"
                value={form.kategori}
                onChange={(val) => setForm({ ...form, kategori: val })}
                options={KATEGORI_SOP.map((k) => ({ value: k, label: k }))}
                searchable={false}
                ariaLabel="Kategori SOP"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">Isi Peraturan / Poin SOP *</label>
            <textarea required rows={5} placeholder="Tuliskan poin-poin SOP dengan rapi (gunakan Enter untuk baris baru)..." value={form.isi} onChange={(e) => setForm({ ...form, isi: e.target.value })} className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm leading-relaxed" />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">Link Lampiran PDF Resmi (Opsional — Google Drive / URL)</label>
            <input type="text" placeholder="Kosongkan jika cukup teks di atas, atau tempel link PDF SK bertanda tangan" value={form.filePdfUrl || ""} onChange={(e) => setForm({ ...form, filePdfUrl: e.target.value })} className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-600">Urutan:</label>
              <input type="number" min={1} value={form.urutan} onChange={(e) => setForm({ ...form, urutan: Number(e.target.value) })} className="app-input w-20 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
            </div>
            <RoundedSelect
              size="sm"
              className="w-48"
              value={form.statusPublish}
              onChange={(val) => setForm({ ...form, statusPublish: val })}
              options={[
                { value: "PUBLISHED", label: "Publish ke Umum" },
                { value: "DRAFT", label: "Simpan sebagai Draft" },
              ]}
              searchable={false}
              ariaLabel="Status publikasi SOP"
            />
            <button type="submit" className="ml-auto px-5 py-2.5 rounded-xl bg-[#0F5132] text-white text-xs font-bold shadow">
              Simpan SOP
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {(data?.sop || []).length === 0 ? (
          <div className={`bg-white p-8 ${radius} border border-slate-200 text-center text-xs text-slate-500`}>
            Belum ada dokumen SOP.
          </div>
        ) : (
          (data?.sop || []).map((sop: any) => {
            const pub = sop.statusPublish === "PUBLISHED";
            return (
              <div key={sop.id} className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 shadow-sm space-y-2.5`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="w-7 h-7 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold flex items-center justify-center">
                      {sop.urutan}
                    </span>
                    <h4 className="text-sm sm:text-base font-extrabold text-[#0F4C5C]">{sop.judul}</h4>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {sop.kategori}
                    </span>
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${pub ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {pub ? "PUBLISHED" : "DRAFT"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => togglePublish(sop)} className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${pub ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-[#0F5132] text-white border-[#0F5132]"}`}>
                      {pub ? "Jadikan Draft" : "Publish ke Umum"}
                    </button>
                    <button type="button" onClick={() => { setForm({ ...emptyForm, ...sop, filePdfUrl: sop.filePdfUrl || "" }); setShowForm(true); }} className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-[11px] font-bold hover:bg-slate-200">
                      Edit
                    </button>
                    <button type="button" onClick={() => deleteSop(sop)} className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-[11px] font-bold hover:bg-rose-100">
                      Hapus
                    </button>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 whitespace-pre-line leading-relaxed border-t border-slate-100 pt-2.5">
                  {sop.isi}
                </p>
                {sop.filePdfUrl && (
                  <div className="pt-1">
                    <a
                      href={sop.filePdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-[#0F4C5C] border border-slate-200 text-[11px] font-bold hover:bg-emerald-50 hover:text-[#0F5132] transition"
                    >
                      📄 Lihat / Unduh Lampiran PDF →
                    </a>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
