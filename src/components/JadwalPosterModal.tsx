"use client";
import React, { useState } from "react";
import {
  HARI_MINGGUAN,
  getDesainJadwalPreset,
  type DesainJadwalPreset,
} from "@/lib/constants";
import { useToast } from "@/components/ToastSystem";

export interface JadwalSlotRow {
  id?: number;
  kelas: string;
  subKelas?: string;
  hari: string;
  materi: string;
  keteranganCustom?: string;
  jamMulai?: string;
  jamSelesai?: string;
  pengajar?: string;
  urutan?: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  const s = String(text || "");
  if (ctx.measureText(s).width <= maxWidth) return s;
  let out = s;
  while (out.length > 1 && ctx.measureText(out + "…").width > maxWidth) {
    out = out.slice(0, -1);
  }
  return out + "…";
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function JadwalPosterCard({
  madrasahName,
  kelas,
  subKelasLabel,
  judulPoster,
  subJudulPoster,
  catatanFooter,
  preset,
  slots,
  printId,
}: {
  madrasahName: string;
  kelas: string;
  subKelasLabel?: string;
  judulPoster: string;
  subJudulPoster: string;
  catatanFooter: string;
  preset: DesainJadwalPreset;
  slots: JadwalSlotRow[];
  printId?: string;
}) {
  const twoCol = preset.layout === "playful" || preset.layout === "columns" || preset.layout === "parchment";
  const activeDays = HARI_MINGGUAN.filter((h) => slots.some((s) => s.hari === h));

  return (
    <div
      id={printId}
      style={{
        backgroundImage: `linear-gradient(155deg, ${preset.bgStart} 0%, ${preset.bgEnd} 100%)`,
        color: preset.ink,
        border: preset.layout === "frame" ? `7px solid ${preset.headerBg}` : `1.5px solid ${preset.cardBorder}`,
        borderRadius: `${preset.radius + 4}px`,
      }}
      className="p-4 sm:p-6 shadow-md space-y-4 overflow-hidden"
    >
      <div
        style={{
          background: preset.headerBg,
          color: preset.headerText,
          borderRadius: `${preset.radius}px`,
          border: preset.isDark ? `2px solid ${preset.accentBg}` : "none",
          textAlign: preset.layout === "ribbon" ? "left" : "center",
        }}
        className="px-4 sm:px-6 py-4 sm:py-5 space-y-1.5"
      >
        <span
          style={{ background: preset.accentBg, color: preset.accentText }}
          className="inline-block text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full"
        >
          JADWAL PELAJARAN • KELAS {kelas}{subKelasLabel && subKelasLabel !== "UMUM" ? ` (${subKelasLabel})` : ""}
        </span>
        <h3 className="text-lg sm:text-2xl font-extrabold leading-tight">
          {judulPoster || `Jadwal Pelajaran Kelas ${kelas}`}
        </h3>
        <p className="text-xs opacity-90 font-semibold">
          {madrasahName}{subJudulPoster ? ` • ${subJudulPoster}` : ""}
        </p>
      </div>

      {activeDays.length === 0 ? (
        <div
          style={{
            background: preset.cardBg,
            border: `1.5px dashed ${preset.cardBorder}`,
            borderRadius: `${preset.radius}px`,
            color: preset.muted,
          }}
          className="p-8 text-center text-xs sm:text-sm font-bold"
        >
          Belum ada slot mata pelajaran untuk kelas ini.
        </div>
      ) : (
        <div className={`grid gap-3 ${twoCol ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
          {activeDays.map((hari) => {
            const items = slots
              .filter((s) => s.hari === hari)
              .sort((a, b) => String(a.jamMulai || "").localeCompare(String(b.jamMulai || "")) || Number(a.urutan || 1) - Number(b.urutan || 1));

            return (
              <div
                key={hari}
                style={{
                  background: preset.cardBg,
                  border: `1.5px solid ${preset.cardBorder}`,
                  borderRadius: `${preset.radius}px`,
                }}
                className="p-3.5 space-y-2.5"
              >
                <div
                  style={{ borderBottom: `1px solid ${preset.cardBorder}` }}
                  className="flex items-center justify-between pb-2 gap-2"
                >
                  <span
                    style={{
                      background: preset.dayBadgeBg,
                      color: preset.dayBadgeText,
                      borderRadius: preset.layout === "playful" ? "999px" : "8px",
                    }}
                    className="px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider"
                  >
                    {hari}
                  </span>
                  <span style={{ color: preset.muted }} className="text-[10px] font-bold">
                    {items.length} pelajaran
                  </span>
                </div>

                <div className="space-y-2">
                  {items.map((item, idx) => (
                    <div
                      key={item.id || `${hari}-${idx}`}
                      style={{
                        background: preset.isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.025)",
                      }}
                      className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl"
                    >
                      {(item.jamMulai || item.jamSelesai) && (
                        <span
                          style={{ background: preset.timeBg, color: preset.timeText }}
                          className="px-2 py-1 rounded-lg text-[10px] font-extrabold whitespace-nowrap shrink-0"
                        >
                          {item.jamMulai || "15:30"}–{item.jamSelesai || "16:30"}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p style={{ color: preset.ink }} className="text-xs sm:text-[13px] font-extrabold truncate">
                          {item.materi}
                        </p>
                        {(item.pengajar || item.keteranganCustom) && (
                          <p style={{ color: preset.muted }} className="text-[10px] truncate">
                            {[item.pengajar, item.keteranganCustom].filter(Boolean).join(" • ")}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div
        style={{
          background: preset.accentBg,
          color: preset.accentText,
          borderRadius: `${preset.radius}px`,
        }}
        className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-extrabold"
      >
        <span>Catatan: {catatanFooter || "Hadir tepat waktu & siapkan buku ngaji."}</span>
        <span>Desain: {preset.nama}</span>
      </div>
    </div>
  );
}

export async function downloadJadwalPosterPng(opts: {
  madrasahName: string;
  logoUrl?: string;
  kelas: string;
  subKelasLabel?: string;
  judulPoster: string;
  subJudulPoster: string;
  catatanFooter: string;
  preset: DesainJadwalPreset;
  slots: JadwalSlotRow[];
}): Promise<void> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung HTML5 Canvas.");

  const { preset } = opts;

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, preset.bgStart);
  grad.addColorStop(1, preset.bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  if (preset.layout === "playful") {
    ctx.fillStyle = "rgba(242,206,114,0.22)";
    ctx.beginPath(); ctx.arc(980, 90, 140, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(43,106,68,0.10)";
    ctx.beginPath(); ctx.arc(70, 1270, 160, 0, Math.PI * 2); ctx.fill();
  } else if (preset.layout === "editorial") {
    ctx.strokeStyle = "rgba(229,206,147,0.18)";
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 26, 26, W - 52, H - 52, 28);
    ctx.stroke();
  } else if (preset.layout === "frame") {
    ctx.strokeStyle = preset.headerBg;
    ctx.lineWidth = 24;
    ctx.strokeRect(12, 12, W - 24, H - 24);
  } else if (preset.layout === "columns") {
    ctx.fillStyle = "rgba(212,175,55,0.14)";
    ctx.fillRect(0, 0, 22, H);
    ctx.fillRect(W - 22, 0, 22, H);
  }

  const padX = preset.layout === "frame" ? 64 : 52;
  const contentW = W - padX * 2;
  const headerY = preset.layout === "frame" ? 58 : 48;
  const headerH = 222;

  drawRoundedRect(ctx, padX, headerY, contentW, headerH, preset.radius + 8);
  ctx.fillStyle = preset.headerBg;
  ctx.fill();
  if (preset.isDark) {
    ctx.strokeStyle = preset.accentBg;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  const logoImg = await loadImg(opts.logoUrl || "/logo-madrasah.png");
  if (logoImg) {
    const ls = 86;
    const lx = preset.layout === "ribbon" ? padX + contentW - ls - 34 : padX + 34;
    const ly = headerY + (headerH - ls) / 2;
    ctx.save();
    drawRoundedRect(ctx, lx, ly, ls, ls, 20);
    ctx.clip();
    ctx.drawImage(logoImg, lx, ly, ls, ls);
    ctx.restore();
    ctx.strokeStyle = preset.accentBg;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, lx, ly, ls, ls, 20);
    ctx.stroke();
  }

  const isRibbon = preset.layout === "ribbon";
  const textX = isRibbon ? padX + 38 : W / 2;
  ctx.textAlign = isRibbon ? "left" : "center";

  const badgeText = `JADWAL PELAJARAN • KELAS ${opts.kelas}${opts.subKelasLabel && opts.subKelasLabel !== "UMUM" ? ` (${opts.subKelasLabel})` : ""}`;
  ctx.font = "bold 20px sans-serif";
  const bw = Math.min(contentW - 80, ctx.measureText(badgeText).width + 48);
  const bx = isRibbon ? textX : W / 2 - bw / 2;
  drawRoundedRect(ctx, bx, headerY + 34, bw, 40, 20);
  ctx.fillStyle = preset.accentBg;
  ctx.fill();
  ctx.fillStyle = preset.accentText;
  ctx.textBaseline = "middle";
  ctx.fillText(badgeText, bx + bw / 2, headerY + 55);

  ctx.textAlign = isRibbon ? "left" : "center";
  ctx.fillStyle = preset.headerText;
  ctx.font = "bold 46px sans-serif";
  ctx.fillText(truncateText(ctx, opts.judulPoster || `Jadwal Pelajaran Kelas ${opts.kelas}`, contentW - 220), textX, headerY + 118);

  ctx.font = "600 23px sans-serif";
  ctx.fillStyle = preset.headerText;
  ctx.globalAlpha = 0.88;
  const subTxt = [opts.madrasahName, opts.subJudulPoster].filter(Boolean).join(" • ");
  ctx.fillText(truncateText(ctx, subTxt, contentW - 220), textX, headerY + 168);
  ctx.globalAlpha = 1;

  const bodyTop = headerY + headerH + 30;
  const footerH = 74;
  const footerY = H - (preset.layout === "frame" ? 56 : 46) - footerH;
  const availH = footerY - bodyTop - 24;

  const activeDays = HARI_MINGGUAN.filter((h) => opts.slots.some((s) => s.hari === h));
  if (activeDays.length === 0) {
    drawRoundedRect(ctx, padX, bodyTop, contentW, availH, preset.radius);
    ctx.fillStyle = preset.isDark ? "rgba(255,255,255,0.08)" : preset.cardBg;
    ctx.fill();
    ctx.strokeStyle = preset.cardBorder;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = preset.muted;
    ctx.font = "bold 30px sans-serif";
    ctx.fillText("Belum ada slot pelajaran untuk kelas ini.", W / 2, bodyTop + availH / 2);
  } else {
    const twoCol = preset.layout === "playful" || preset.layout === "columns" || preset.layout === "parchment";
    const gap = 20;
    const cols = twoCol ? 2 : 1;
    const rowsCount = Math.ceil(activeDays.length / cols);
    const cardW = (contentW - gap * (cols - 1)) / cols;
    const cardH = Math.min(rowsCount === 1 ? availH : (availH - gap * (rowsCount - 1)) / rowsCount, twoCol ? 390 : 210);

    activeDays.forEach((hari, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = padX + col * (cardW + gap);
      const cy = bodyTop + row * (cardH + gap);

      drawRoundedRect(ctx, cx, cy, cardW, cardH, preset.radius);
      ctx.fillStyle = preset.isDark ? "rgba(255,255,255,0.09)" : preset.cardBg;
      ctx.fill();
      ctx.strokeStyle = preset.cardBorder;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.font = "bold 20px sans-serif";
      const dayLabel = hari.toUpperCase();
      const dw = ctx.measureText(dayLabel).width + 36;
      drawRoundedRect(ctx, cx + 22, cy + 18, dw, 38, preset.layout === "playful" ? 19 : 9);
      ctx.fillStyle = preset.dayBadgeBg;
      ctx.fill();
      ctx.fillStyle = preset.dayBadgeText;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(dayLabel, cx + 22 + dw / 2, cy + 38);

      const items = opts.slots
        .filter((s) => s.hari === hari)
        .sort((a, b) => String(a.jamMulai || "").localeCompare(String(b.jamMulai || "")) || Number(a.urutan || 1) - Number(b.urutan || 1));

      ctx.textAlign = "right";
      ctx.fillStyle = preset.muted;
      ctx.font = "600 17px sans-serif";
      ctx.fillText(`${items.length} mapel`, cx + cardW - 22, cy + 38);

      ctx.strokeStyle = preset.cardBorder;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + 22, cy + 68);
      ctx.lineTo(cx + cardW - 22, cy + 68);
      ctx.stroke();

      const slotTop = cy + 80;
      const slotAvail = cardH - 94;
      const slotGap = 10;
      const maxShown = Math.min(items.length, twoCol ? 4 : 3);
      const slotH = Math.min(68, Math.max(40, (slotAvail - slotGap * (maxShown - 1)) / Math.max(1, maxShown)));

      items.slice(0, maxShown).forEach((item, sIdx) => {
        const sy = slotTop + sIdx * (slotH + slotGap);
        drawRoundedRect(ctx, cx + 20, sy, cardW - 40, slotH, 12);
        ctx.fillStyle = preset.isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.03)";
        ctx.fill();

        const timeLabel = `${item.jamMulai || "15:30"}-${item.jamSelesai || "16:30"}`;
        const tw = 142;
        drawRoundedRect(ctx, cx + 30, sy + (slotH - 36) / 2, tw, 36, 9);
        ctx.fillStyle = preset.timeBg;
        ctx.fill();
        ctx.fillStyle = preset.timeText;
        ctx.textAlign = "center";
        ctx.font = "bold 17px sans-serif";
        ctx.fillText(timeLabel, cx + 30 + tw / 2, sy + slotH / 2 + 1);

        ctx.textAlign = "left";
        const tx = cx + 30 + tw + 16;
        const maxTw = cardW - 60 - tw - 26;
        const hasSub = Boolean(item.pengajar || item.keteranganCustom);
        ctx.fillStyle = preset.ink;
        ctx.font = `bold ${slotH >= 56 ? 21 : 18}px sans-serif`;
        ctx.fillText(truncateText(ctx, item.materi, maxTw), tx, sy + (hasSub ? slotH * 0.36 : slotH * 0.52));

        if (hasSub) {
          ctx.fillStyle = preset.muted;
          ctx.font = "500 15px sans-serif";
          ctx.fillText(
            truncateText(ctx, [item.pengajar, item.keteranganCustom].filter(Boolean).join(" • "), maxTw),
            tx,
            sy + slotH * 0.72
          );
        }
      });

      if (items.length > maxShown) {
        ctx.textAlign = "right";
        ctx.fillStyle = preset.muted;
        ctx.font = "italic 14px sans-serif";
        ctx.fillText(`+${items.length - maxShown} pelajaran lagi`, cx + cardW - 22, cy + cardH - 12);
      }
    });
  }

  drawRoundedRect(ctx, padX, footerY, contentW, footerH, preset.radius);
  ctx.fillStyle = preset.accentBg;
  ctx.fill();
  ctx.fillStyle = preset.accentText;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText(
    truncateText(ctx, `Catatan: ${opts.catatanFooter || "Hadir tepat waktu & bawa buku mengaji."}`, contentW - 290),
    padX + 28,
    footerY + footerH / 2
  );
  ctx.textAlign = "right";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText(`Desain: ${preset.nama}`, padX + contentW - 28, footerY + footerH / 2);

  await new Promise<void>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error("Gagal membuat gambar PNG."));
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeSub = opts.subKelasLabel && opts.subKelasLabel !== "UMUM" ? `_${opts.subKelasLabel.replace(/\s+/g, "-")}` : "";
      a.download = `Jadwal_Kelas_${opts.kelas}${safeSub}_${preset.id}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      resolve();
    }, "image/png");
  });
}

export default function JadwalPosterModal({
  onClose,
  madrasahName,
  logoUrl,
  kelas,
  subKelasLabel,
  judulPoster,
  subJudulPoster,
  catatanFooter,
  temaId,
  slots,
}: {
  onClose: () => void;
  madrasahName: string;
  logoUrl?: string;
  kelas: string;
  subKelasLabel?: string;
  judulPoster: string;
  subJudulPoster: string;
  catatanFooter: string;
  temaId?: string;
  slots: JadwalSlotRow[];
}) {
  const { notify } = useToast();
  const [downloading, setDownloading] = useState(false);
  const preset = getDesainJadwalPreset(temaId, kelas);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadJadwalPosterPng({
        madrasahName,
        logoUrl,
        kelas,
        subKelasLabel,
        judulPoster,
        subJudulPoster,
        catatanFooter,
        preset,
        slots,
      });
      notify(`Poster jadwal Kelas ${kelas} (${preset.nama}) berhasil diunduh!`, "success");
    } catch (err: any) {
      notify(err?.message || "Gagal mengunduh PNG jadwal.", "error");
    }
    setDownloading(false);
  };

  return (
    <div className="fixed inset-0 z-[95] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4 animate-soft-fade">
      <div className="bg-white w-full max-w-3xl max-h-[92vh] rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-modal-pop">
        <div className="no-print px-5 py-4 bg-gradient-to-r from-[#0F5132] to-[#0F4C5C] text-white flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#E6C768]">Poster Resmi • 1080×1350 PNG &amp; A4</p>
            <h3 className="text-base font-extrabold">Pratinjau &amp; Download Jadwal Kelas {kelas}</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownload}
              className="px-4 py-2 rounded-xl bg-[#D4AF37] text-slate-950 text-xs font-extrabold hover:brightness-95 disabled:opacity-60"
            >
              {downloading ? "Membuat PNG..." : "⬇ Download PNG"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
            >
              🖨 Cetak A4
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 font-bold"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto bg-slate-100">
          <JadwalPosterCard
            printId="print-jadwal-area"
            madrasahName={madrasahName}
            kelas={kelas}
            subKelasLabel={subKelasLabel}
            judulPoster={judulPoster}
            subJudulPoster={subJudulPoster}
            catatanFooter={catatanFooter}
            preset={preset}
            slots={slots}
          />
        </div>
      </div>
    </div>
  );
}
