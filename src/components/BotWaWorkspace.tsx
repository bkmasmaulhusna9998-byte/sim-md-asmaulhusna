"use client";
import React, { useEffect, useState } from "react";
import { useToast } from "@/components/ToastSystem";

const PROVIDERS = [
  { id: "fonnte", label: "Fonnte (Rekomendasi)", url: "https://api.fonnte.com/send" },
  { id: "wablas", label: "Wablas", url: "https://pati.wablas.com/api/send-message" },
  { id: "custom", label: "Custom JSON API", url: "" },
];

export default function BotWaWorkspace({
  data,
  staffUser,
  onRefresh,
}: {
  data: any;
  staffUser: any;
  onRefresh: () => void;
}) {
  const { notify } = useToast();
  const radius = data?.sim?.borderRadius || "rounded-2xl";
  const isMaster = staffUser?.role === "ADMIN" || staffUser?.role === "DEVELOPER";

  const [cfg, setCfg] = useState<any>({
    provider: "fonnte",
    apiUrl: "https://api.fonnte.com/send",
    apiToken: "",
    nomorAdminWa: "",
    idGrupOrtuGuru: "",
    idGrupGuru: "",
    idGrupSantriRohis: "",
    autoAlertInfaq: true,
    notifDaftarBaru: true,
    templateAlertInfaq: "",
  });

  const [showToken, setShowToken] = useState(false);
  const [testing, setTesting] = useState(false);
  const [savingCfg, setSavingCfg] = useState(false);

  const [waTargets, setWaTargets] = useState<string[]>(["ORTU_GURU"]);
  const [waJudul, setWaJudul] = useState("");
  const [waIsi, setWaIsi] = useState("");
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  useEffect(() => {
    const c = data?.waConfig;
    if (c) {
      setCfg({
        provider: c.provider || "fonnte",
        apiUrl: c.apiUrl || "https://api.fonnte.com/send",
        apiToken: c.apiToken || "",
        nomorAdminWa: c.nomorAdminWa || "",
        idGrupOrtuGuru: c.idGrupOrtuGuru || "",
        idGrupGuru: c.idGrupGuru || "",
        idGrupSantriRohis: c.idGrupSantriRohis || "",
        autoAlertInfaq: (c.autoAlertInfaq ?? 1) === 1,
        notifDaftarBaru: (c.notifDaftarBaru ?? 1) === 1,
        templateAlertInfaq:
          c.templateAlertInfaq ||
          "Assalamu'alaikum Wr. Wb. Bapak/Ibu {nama_ortu}, kami mengingatkan dengan lembut bahwa infaq syahriah ananda {nama_santri} (Kelas {kelas}) sebesar Rp {nominal} untuk bulan ini belum tercatat. Pembayaran dapat ditransfer ke {bank} {rekening} a.n. {atas_nama} atau melalui QRIS di SIM Madrasah Asmaul Husna. Jazakumullahu Khairan.",
      });
    }
  }, [data?.waConfig]);

  if (!isMaster) {
    return (
      <div className={`bg-white p-8 ${radius} border border-slate-200 text-center space-y-2`}>
        <p className="text-base font-extrabold text-rose-700">Akses Terbatas</p>
        <p className="text-xs text-slate-600">
          Pengaturan Bot &amp; Broadcast WhatsApp hanya dapat diakses oleh akun Admin atau Developer.
        </p>
      </div>
    );
  }

  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/wa-webhook`
      : "https://domain-madrasah-anda.vercel.app/api/wa-webhook";

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${label} disalin!`, "success");
    } catch {
      notify(`Silakan salin manual: ${text}`, "info");
    }
  };

  const hasToken = !!(cfg.apiToken || "").trim();
  const hasGuruGroup = !!(cfg.idGrupGuru || "").trim();
  const hasOrtuGroup = !!(cfg.idGrupOrtuGuru || "").trim();

  const saveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCfg(true);
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SAVE_WA_CONFIG", payload: cfg }),
    });
    const json = await res.json();
    setSavingCfg(false);
    if (json.ok) {
      onRefresh();
      notify("Pengaturan Bot WhatsApp berhasil disimpan.", "success");
    } else {
      notify(json.error || "Gagal menyimpan pengaturan Bot WA.", "error");
    }
  };

  const testConnection = async () => {
    setTesting(true);
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TEST_WA_CONFIG", payload: cfg }),
    });
    const json = await res.json();
    setTesting(false);
    if (json.ok) {
      notify("Pesan tes berhasil dikirim ke nomor WA Admin Master!", "success", "Bot WA Aktif");
    } else {
      notify(json.error || "Tes koneksi gagal.", "error");
    }
  };

  const sendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (waTargets.length === 0) {
      notify("Pilih minimal 1 grup tujuan terlebih dahulu.", "warning");
      return;
    }
    setSendingBroadcast(true);
    const res = await fetch("/api/sim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "KIRIM_PENGUMUMAN_WA",
        payload: { pengirim: staffUser.nama, targets: waTargets, judul: waJudul, isiPesan: waIsi },
      }),
    });
    const json = await res.json();
    setSendingBroadcast(false);
    if (json.ok) {
      setWaJudul("");
      setWaIsi("");
      onRefresh();
      notify(`Status: ${json.statusKirim}`, "success", "Pengumuman Diproses");
    } else {
      notify(json.error || "Gagal mengirim pengumuman.", "error");
    }
  };

  return (
    <div className="space-y-4">
      {/* Status Checklist */}
      <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 shadow-sm space-y-3`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200">
              Menu 5 • Integrasi Otomatis
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0F4C5C] mt-1">
              Pengaturan Bot &amp; Broadcast WhatsApp
            </h2>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-extrabold self-start sm:self-center ${hasToken ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
            {hasToken ? "● Token Terpasang" : "○ Token Belum Diisi"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <div className={`p-3 rounded-xl border ${hasToken ? "bg-emerald-50/70 border-emerald-200 text-emerald-900" : "bg-slate-50 border-slate-200 text-slate-600"}`}>
            <b>1. API Token</b> — {hasToken ? "Siap digunakan" : "Ambil dari dashboard Fonnte/Wablas"}
          </div>
          <div className={`p-3 rounded-xl border ${hasGuruGroup ? "bg-emerald-50/70 border-emerald-200 text-emerald-900" : "bg-slate-50 border-slate-200 text-slate-600"}`}>
            <b>2. ID Grup Guru</b> — {hasGuruGroup ? "Siap terima notif daftar baru" : "Isi untuk notif pendaftaran otomatis"}
          </div>
          <div className={`p-3 rounded-xl border ${hasOrtuGroup ? "bg-emerald-50/70 border-emerald-200 text-emerald-900" : "bg-slate-50 border-slate-200 text-slate-600"}`}>
            <b>3. ID Grup Ortu</b> — {hasOrtuGroup ? "Siap broadcast info madrasah" : "Isi untuk pengumuman ke wali santri"}
          </div>
        </div>
      </div>

      {/* Form Pengaturan Gateway */}
      <form onSubmit={saveConfig} className={`bg-white p-4 sm:p-6 ${radius} border border-slate-200 shadow-sm space-y-4`}>
        <h3 className="text-sm sm:text-base font-extrabold text-[#0F4C5C]">Langkah 1 — Konfigurasi Gateway &amp; Grup WA</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-xs font-bold text-slate-700">Provider Gateway WA</label>
            <select
              value={cfg.provider}
              onChange={(e) => {
                const chosen = PROVIDERS.find((p) => p.id === e.target.value);
                setCfg({
                  ...cfg,
                  provider: e.target.value,
                  apiUrl: chosen && chosen.url ? chosen.url : cfg.apiUrl,
                });
              }}
              className="app-select w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              {PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">Endpoint URL API</label>
            <input type="text" placeholder="https://api.fonnte.com/send" value={cfg.apiUrl} onChange={(e) => setCfg({ ...cfg, apiUrl: e.target.value })} className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono" />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">API Token Gateway</label>
            <div className="relative mt-1">
              <input
                type={showToken ? "text" : "password"}
                placeholder="Tempel token dari Fonnte / Wablas"
                value={cfg.apiToken}
                onChange={(e) => setCfg({ ...cfg, apiToken: e.target.value })}
                className="app-input w-full px-3.5 py-2.5 pr-16 rounded-xl border border-slate-200 text-sm font-mono"
              />
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-bold text-slate-600"
              >
                {showToken ? "Tutup" : "Lihat"}
              </button>
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">Nomor WA Admin Master</label>
            <input type="tel" placeholder="Contoh: 6281234567890" value={cfg.nomorAdminWa} onChange={(e) => setCfg({ ...cfg, nomorAdminWa: e.target.value })} className="app-input w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono" />
            <p className="text-[10px] text-slate-500 mt-1">Format internasional (awalan 628...). Dipakai untuk tes &amp; verifikasi perintah /info.</p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div>
            <p className="text-xs font-extrabold text-[#0F5132]">ID Grup WhatsApp Tujuan</p>
            <p className="text-[11px] text-slate-500">Salin ID grup dari dashboard provider WA Anda (biasanya berakhiran <code>@g.us</code>).</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="text-[11px] font-bold text-slate-600">Grup Ortu &amp; Guru</label>
              <input type="text" placeholder="120363xxxx@g.us" value={cfg.idGrupOrtuGuru} onChange={(e) => setCfg({ ...cfg, idGrupOrtuGuru: e.target.value })} className="app-input w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Grup Guru (Wali Kelas)</label>
              <input type="text" placeholder="120363xxxx@g.us" value={cfg.idGrupGuru} onChange={(e) => setCfg({ ...cfg, idGrupGuru: e.target.value })} className="app-input w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600">Grup Santri / Rohis</label>
              <input type="text" placeholder="120363xxxx@g.us" value={cfg.idGrupSantriRohis} onChange={(e) => setCfg({ ...cfg, idGrupSantriRohis: e.target.value })} className="app-input w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white" />
            </div>
          </div>
        </div>

        {/* Notifikasi Otomatis */}
        <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-3">
          <p className="text-xs font-extrabold text-[#0F5132]">Otomatisasi Bot WhatsApp</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-emerald-200 cursor-pointer text-xs">
              <input type="checkbox" checked={cfg.notifDaftarBaru} onChange={(e) => setCfg({ ...cfg, notifDaftarBaru: e.target.checked })} className="mt-0.5 accent-[#0F5132]" />
              <span>
                <b className="text-slate-900 block">Notif Anak Baru ke Grup Guru</b>
                Otomatis meneruskan info pendaftaran baru sesuai wali kelas tujuannya.
              </span>
            </label>
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-emerald-200 cursor-pointer text-xs">
              <input type="checkbox" checked={cfg.autoAlertInfaq} onChange={(e) => setCfg({ ...cfg, autoAlertInfaq: e.target.checked })} className="mt-0.5 accent-[#0F5132]" />
              <span>
                <b className="text-slate-900 block">Alert Pengingat Infaq Otomatis</b>
                Aktifkan pengiriman pengingat infaq bulanan santri yang belum lunas.
              </span>
            </label>
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-700">
              Template Pesan Pengingat Infaq (Variabel: <code>{"{nama_ortu}"}</code>, <code>{"{nama_santri}"}</code>, <code>{"{kelas}"}</code>, <code>{"{nominal}"}</code>, <code>{"{bank}"}</code>, <code>{"{rekening}"}</code>, <code>{"{atas_nama}"}</code>)
            </label>
            <textarea rows={3} value={cfg.templateAlertInfaq} onChange={(e) => setCfg({ ...cfg, templateAlertInfaq: e.target.value })} className="app-input w-full mt-1 px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs leading-relaxed" />
          </div>
        </div>

        {/* Webhook URL & Perintah */}
        <div className="p-3.5 rounded-2xl bg-sky-50/60 border border-sky-200 space-y-2">
          <p className="text-xs font-extrabold text-[#0F4C5C]">Webhook Bot (Opsional untuk perintah /info dari HP Admin)</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input readOnly value={webhookUrl} className="flex-1 px-3 py-2 rounded-xl border border-sky-200 bg-white text-xs font-mono text-slate-700" />
            <button type="button" onClick={() => copyText(webhookUrl, "Webhook URL")} className="px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-bold whitespace-nowrap">
              Salin URL
            </button>
          </div>
          <p className="text-[11px] text-slate-600">
            Format chat WA dari Admin Master: <code>/info SEMUA | Judul | Isi pengumuman</code> (pilihan target: <code>ORTU</code>, <code>GURU</code>, <code>ROHIS</code>, atau <code>SEMUA</code>).
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <button type="submit" disabled={savingCfg} className="px-6 py-3 rounded-2xl bg-[#0F5132] text-white font-bold text-sm shadow hover:bg-[#0c4228] transition">
            {savingCfg ? "Menyimpan..." : "Simpan Pengaturan Bot WA"}
          </button>
          <button type="button" disabled={testing} onClick={testConnection} className="px-5 py-3 rounded-2xl bg-slate-100 text-[#0F4C5C] border border-slate-200 font-bold text-sm hover:bg-slate-200 transition">
            {testing ? "Mengirim Tes..." : "Tes Kirim ke WA Admin"}
          </button>
        </div>
      </form>

      {/* Form Broadcast Manual */}
      <form onSubmit={sendBroadcast} className={`bg-white p-4 sm:p-6 ${radius} border border-slate-200 shadow-sm space-y-3.5`}>
        <h3 className="text-sm sm:text-base font-extrabold text-[#0F4C5C]">Langkah 2 — Kirim Pengumuman Resmi ke Grup</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {[
            { id: "ORTU_GURU", label: "Grup Ortu & Guru" },
            { id: "GURU", label: "Grup Guru" },
            { id: "SANTRI_ROHIS", label: "Grup Santri / Rohis" },
          ].map((g) => {
            const checked = waTargets.includes(g.id);
            return (
              <label key={g.id} className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer flex items-center gap-2 transition ${checked ? "bg-[#0F5132] text-white border-[#0F5132]" : "bg-slate-50 text-slate-700 border-slate-200"}`}>
                <input type="checkbox" checked={checked} onChange={() => setWaTargets(checked ? waTargets.filter((x) => x !== g.id) : [...waTargets, g.id])} className="accent-[#D4AF37]" />
                <span>{g.label}</span>
              </label>
            );
          })}
        </div>
        <input required type="text" placeholder="Judul pengumuman..." value={waJudul} onChange={(e) => setWaJudul(e.target.value)} className="app-input w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
        <textarea required rows={3} placeholder="Isi pengumuman resmi madrasah..." value={waIsi} onChange={(e) => setWaIsi(e.target.value)} className="app-input w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
        <button type="submit" disabled={sendingBroadcast} className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#0F4C5C] text-white font-bold text-sm shadow hover:bg-[#0b3a46] transition">
          {sendingBroadcast ? "Mengirim..." : "Kirim Pengumuman Sekarang"}
        </button>
      </form>

      {/* Riwayat Broadcast & Notifikasi */}
      <div className={`bg-white p-4 sm:p-5 ${radius} border border-slate-200 shadow-sm space-y-3`}>
        <h3 className="text-sm sm:text-base font-extrabold text-[#0F4C5C]">Riwayat Pesan &amp; Notifikasi Otomatis</h3>
        {(data?.pengumuman || []).length === 0 ? (
          <p className="text-xs text-slate-500">Belum ada riwayat pesan terkirim.</p>
        ) : (
          <div className="space-y-2.5">
            {(data?.pengumuman || []).slice(0, 12).map((p: any) => (
              <div key={p.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-[#0F4C5C]">{p.judul}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">{p.statusKirim}</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{p.isiPesan}</p>
                <p className="text-[10px] text-slate-500">{p.tanggal} • Tujuan: {p.targetGrup} • Sumber: {p.sumber}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
