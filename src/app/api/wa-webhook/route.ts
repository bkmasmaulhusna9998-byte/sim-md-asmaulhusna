import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { pengaturanBotWa, pengumumanWa } from "@/db/schema";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sender = (body.sender || body.from || "").replace(/[^0-9]/g, "");
    const message: string = (body.message || body.text || "").trim();

    const cfg = (await db.select().from(pengaturanBotWa).limit(1))[0];
    if (!cfg) return NextResponse.json({ ok: false, error: "Konfigurasi WA belum siap" });

    const allowedAdmin = (cfg.nomorAdminWa || "").replace(/[^0-9]/g, "");
    if (allowedAdmin && !sender.endsWith(allowedAdmin.slice(-9))) {
      return NextResponse.json({ ok: false, error: "Nomor pengirim bukan Admin Master terdaftar." }, { status: 403 });
    }

    if (!message.toLowerCase().startsWith("/info")) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const parts = message.replace(/^\/info\s*/i, "").split("|").map((s) => s.trim());
    const targetRaw = (parts[0] || "ORTU_GURU").toUpperCase();
    const judul = parts[1] || "Pengumuman Resmi Madrasah";
    const isiPesan = parts[2] || parts[1] || message;

    const targets: string[] = [];
    const grupIds: string[] = [];

    if (targetRaw.includes("SEMUA") || targetRaw.includes("ORTU")) {
      targets.push("ORTU_GURU");
      if (cfg.idGrupOrtuGuru) grupIds.push(cfg.idGrupOrtuGuru);
    }
    if (targetRaw.includes("SEMUA") || targetRaw.includes("GURU")) {
      targets.push("GURU");
      if (cfg.idGrupGuru) grupIds.push(cfg.idGrupGuru);
    }
    if (targetRaw.includes("SEMUA") || targetRaw.includes("ROHIS") || targetRaw.includes("SANTRI")) {
      targets.push("SANTRI_ROHIS");
      if (cfg.idGrupSantriRohis) grupIds.push(cfg.idGrupSantriRohis);
    }

    const broadcastText = `*PENGUMUMAN RESMI MADRASAH ASMAUL HUSNA*\n*${judul}*\n\n${isiPesan}\n\n_Diolah otomatis melalui SIM Madrasah Asmaul Husna_`;

    if (cfg.apiToken && grupIds.length > 0) {
      for (const gid of grupIds) {
        try {
          await fetch(cfg.apiUrl || "https://api.fonnte.com/send", {
            method: "POST",
            headers: {
              Authorization: cfg.apiToken,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ target: gid, message: broadcastText }),
          });
        } catch {}
      }
    }

    await db.insert(pengumumanWa).values({
      tanggal: new Date().toISOString().slice(0, 10),
      pengirim: `Master WA (${sender})`,
      sumber: "WHATSAPP_BOT",
      targetGrup: targets.join(", "),
      judul,
      isiPesan,
      statusKirim: `DIOLAH & DIKIRIM KE ${grupIds.length} GRUP`,
    });

    return NextResponse.json({ ok: true, forwardedTo: grupIds.length });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
