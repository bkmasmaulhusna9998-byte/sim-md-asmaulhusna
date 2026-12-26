import { NextRequest, NextResponse } from "next/server";
import { db, client } from "@/db";
import {
  pengaturanSim,
  akunStaff,
  dataSantri,
  akunOrangtua,
  jadwalKelas,
  presensiCapaian,
  logPoinKelasB,
  dokumentasiKelas,
  pengaturanBotWa,
  pengumumanWa,
  aduanSaran,
  sarprasMadrasah,
  infoKbm,
} from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";

export const dynamic = "force-dynamic";

let tablesInitialized = false;

async function initTablesIfNeeded() {
  if (tablesInitialized) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS pengaturan_sim (
      id INTEGER PRIMARY KEY,
      nama_madrasah TEXT DEFAULT 'MADRASAH ASMAUL HUSNA',
      sub_judul TEXT DEFAULT 'Yayasan Pendidikan & Sosial Asmaul Husna',
      logo_url TEXT DEFAULT '',
      warna_utama TEXT DEFAULT '#0F5132',
      warna_aksen TEXT DEFAULT '#D4AF37',
      warna_ketiga TEXT DEFAULT '#0F4C5C',
      font_family TEXT DEFAULT 'Plus Jakarta Sans',
      border_radius TEXT DEFAULT 'rounded-2xl',
      latar_umum TEXT DEFAULT 'striping-gold-green',
      latar_kelas_a TEXT DEFAULT 'tema-hijau-lembut',
      latar_kelas_b TEXT DEFAULT 'tema-biru-emas',
      latar_kelas_c TEXT DEFAULT 'tema-emerald-klasik',
      link_sim_masjid TEXT DEFAULT '#promosi-masjid',
      teks_promosi_masjid TEXT DEFAULT 'Mari Dukung Program Pembangunan & Kemakmuran Masjid Asmaul Husna'
    )`,
    `CREATE TABLE IF NOT EXISTS akun_staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      id_tugas TEXT NOT NULL UNIQUE,
      nama TEXT NOT NULL,
      role TEXT NOT NULL,
      wali_kelas TEXT DEFAULT '',
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      hak_akses_menu TEXT DEFAULT '["1","2","3","4","5","6","7","8"]',
      nama_bank TEXT DEFAULT '',
      no_rekening TEXT DEFAULT '',
      atas_nama TEXT DEFAULT '',
      nominal_infaq INTEGER DEFAULT 50000,
      qris_url TEXT DEFAULT ''
    )`,
    `CREATE TABLE IF NOT EXISTS data_santri (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nis TEXT NOT NULL,
      nama TEXT NOT NULL,
      kelas TEXT NOT NULL,
      sub_kelas TEXT DEFAULT '',
      nama_ortu TEXT NOT NULL,
      no_wa_ortu TEXT DEFAULT '',
      status_infaq_bulan_ini TEXT DEFAULT 'BELUM',
      total_poin INTEGER DEFAULT 0,
      total_hadir INTEGER DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS akun_orangtua (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      santri_id INTEGER NOT NULL,
      kelas TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS jadwal_kelas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kelas TEXT NOT NULL,
      sub_kelas TEXT DEFAULT 'UMUM',
      hari TEXT NOT NULL,
      materi TEXT NOT NULL,
      keterangan_custom TEXT DEFAULT ''
    )`,
    `CREATE TABLE IF NOT EXISTS presensi_capaian (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tanggal TEXT NOT NULL,
      santri_id INTEGER NOT NULL,
      kelas TEXT NOT NULL,
      status_hadir TEXT NOT NULL,
      jenis_capaian TEXT DEFAULT '',
      iqra_jilid TEXT DEFAULT '',
      iqra_halaman TEXT DEFAULT '',
      iqra_baris TEXT DEFAULT '',
      quran_juz TEXT DEFAULT '',
      quran_surat TEXT DEFAULT '',
      quran_ayat TEXT DEFAULT '',
      doa_adab TEXT DEFAULT '',
      catatan_guru TEXT DEFAULT '',
      poin_harian INTEGER DEFAULT 0,
      detail_poin TEXT DEFAULT ''
    )`,
    `CREATE TABLE IF NOT EXISTS log_poin_kelas_b (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tanggal TEXT NOT NULL,
      santri_id INTEGER NOT NULL,
      hadir_plus_3 INTEGER DEFAULT 0,
      menulis_plus_10 INTEGER DEFAULT 0,
      sholat_rapih_plus_5 INTEGER DEFAULT 0,
      sholat_bercanda_min_10 INTEGER DEFAULT 0,
      bercanda_belajar_min_5 INTEGER DEFAULT 0,
      total_hari_ini INTEGER DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS dokumentasi_kelas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tanggal TEXT NOT NULL,
      kelas TEXT NOT NULL,
      judul TEXT NOT NULL,
      deskripsi TEXT DEFAULT '',
      foto_url TEXT DEFAULT ''
    )`,
    `CREATE TABLE IF NOT EXISTS pengaturan_bot_wa (
      id INTEGER PRIMARY KEY,
      provider TEXT DEFAULT 'fonnte',
      api_url TEXT DEFAULT 'https://api.fonnte.com/send',
      api_token TEXT DEFAULT '',
      nomor_admin_wa TEXT DEFAULT '',
      id_grup_ortu_guru TEXT DEFAULT '',
      id_grup_guru TEXT DEFAULT '',
      id_grup_santri_rohis TEXT DEFAULT ''
    )`,
    `CREATE TABLE IF NOT EXISTS pengumuman_wa (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tanggal TEXT NOT NULL,
      pengirim TEXT NOT NULL,
      sumber TEXT DEFAULT 'SIM',
      target_grup TEXT NOT NULL,
      judul TEXT NOT NULL,
      isi_pesan TEXT NOT NULL,
      status_kirim TEXT DEFAULT 'TERKIRIM'
    )`,
    `CREATE TABLE IF NOT EXISTS aduan_saran (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tanggal TEXT NOT NULL,
      nama_pengirim TEXT DEFAULT 'Hamba Allah (Anonim)',
      kategori TEXT NOT NULL,
      pesan TEXT NOT NULL,
      status TEXT DEFAULT 'Belum Dibaca',
      catatan_pengurus TEXT DEFAULT ''
    )`,
    `CREATE TABLE IF NOT EXISTS sarpras_madrasah (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nama_barang TEXT NOT NULL,
      jumlah INTEGER DEFAULT 1,
      kondisi TEXT DEFAULT 'Baik'
    )`,
    `CREATE TABLE IF NOT EXISTS info_kbm (
      id INTEGER PRIMARY KEY,
      status_kbm TEXT DEFAULT 'AKTIF - KBM BERJALAN NORMAL',
      jam_belajar TEXT DEFAULT '15.30 - 17.30 WIB',
      catatan_hari_ini TEXT DEFAULT 'Mohon kehadiran santri 10 menit sebelum sholat Ashar berjamaah.'
    )`
  ];
  for (const sql of statements) {
    await client.execute(sql);
  }
  tablesInitialized = true;
}

async function ensureSeedData() {
  await initTablesIfNeeded();
  const existingSim = await db.select().from(pengaturanSim).limit(1);
  if (existingSim.length === 0) await db.insert(pengaturanSim).values({ id: 1 });
  const existingKbm = await db.select().from(infoKbm).limit(1);
  if (existingKbm.length === 0) await db.insert(infoKbm).values({ id: 1 });
  const existingWa = await db.select().from(pengaturanBotWa).limit(1);
  if (existingWa.length === 0) await db.insert(pengaturanBotWa).values({ id: 1 });
}

export async function GET() {
  try {
    await ensureSeedData();
    const [
      sim, staff, santri, ortu, jadwal, presensi, poinB, dok,
      waConfig, pengumuman, aduan, sarpras, kbm,
    ] = await Promise.all([
      db.select().from(pengaturanSim).limit(1),
      db.select().from(akunStaff),
      db.select().from(dataSantri),
      db.select().from(akunOrangtua),
      db.select().from(jadwalKelas),
      db.select().from(presensiCapaian).orderBy(desc(presensiCapaian.id)).limit(250),
      db.select().from(logPoinKelasB).orderBy(desc(logPoinKelasB.id)).limit(150),
      db.select().from(dokumentasiKelas).orderBy(desc(dokumentasiKelas.id)).limit(30),
      db.select().from(pengaturanBotWa).limit(1),
      db.select().from(pengumumanWa).orderBy(desc(pengumumanWa.id)).limit(30),
      db.select().from(aduanSaran).orderBy(desc(aduanSaran.id)).limit(100),
      db.select().from(sarprasMadrasah),
      db.select().from(infoKbm).limit(1),
    ]);

    return NextResponse.json({
      ok: true,
      sim: sim[0],
      staff: staff.map(({ password, ...rest }) => rest),
      santri, ortu, jadwal, presensi, poinB, dok,
      waConfig: waConfig[0], pengumuman, aduan, sarpras, kbm: kbm[0],
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureSeedData();
    const body = await req.json();
    const { action, payload } = body;

    if (action === "LOGIN_STAFF") {
      const allStaff = await db.select().from(akunStaff);
      if (allStaff.length === 0) {
        if (payload.username === "admin" && payload.password === "asmaulhusna") {
          return NextResponse.json({
            ok: true,
            user: {
              id: 0, idTugas: "MASTER-DEFAULT", nama: "Master Admin Awal",
              role: "DEVELOPER", waliKelas: "", username: "admin",
              hakAksesMenu: '["1","2","3","4","5","6","7","8"]',
              namaBank: "", noRekening: "", atasNama: "", nominalInfaq: 50000, qrisUrl: "",
            },
          });
        }
        return NextResponse.json({ ok: false, error: "Username atau password salah." }, { status: 401 });
      }
      const found = allStaff.find((s) => s.username === payload.username && s.password === payload.password);
      if (!found) return NextResponse.json({ ok: false, error: "Akun tidak ditemukan atau password salah." }, { status: 401 });
      const { password, ...safeUser } = found;
      return NextResponse.json({ ok: true, user: safeUser });
    }

    if (action === "LOGIN_ORTU") {
      const found = await db.select().from(akunOrangtua).where(
        and(eq(akunOrangtua.username, payload.username), eq(akunOrangtua.password, payload.password), eq(akunOrangtua.kelas, payload.kelas))
      ).limit(1);
      if (found.length === 0) return NextResponse.json({ ok: false, error: "Username/Password Orangtua atau Kelas tidak sesuai." }, { status: 401 });
      return NextResponse.json({ ok: true, ortu: found[0] });
    }

    if (action === "SAVE_DESAIN") {
      await db.update(pengaturanSim).set({
        namaMadrasah: payload.namaMadrasah, subJudul: payload.subJudul, logoUrl: payload.logoUrl,
        warnaUtama: payload.warnaUtama, warnaAksen: payload.warnaAksen, warnaKetiga: payload.warnaKetiga,
        fontFamily: payload.fontFamily, borderRadius: payload.borderRadius, latarUmum: payload.latarUmum,
        latarKelasA: payload.latarKelasA, latarKelasB: payload.latarKelasB, latarKelasC: payload.latarKelasC,
        linkSimMasjid: payload.linkSimMasjid, teksPromosiMasjid: payload.teksPromosiMasjid,
      }).where(eq(pengaturanSim.id, 1));
      return NextResponse.json({ ok: true });
    }

    if (action === "IMPORT_SANTRI") {
      const rows = payload.rows || [];
      const kelas = payload.kelas;
      let inserted = 0;
      for (const r of rows) {
        if (!r.nama) continue;
        const nis = r.nis || `${kelas}-${Date.now().toString().slice(-4)}-${inserted + 1}`;
        const res = await db.insert(dataSantri).values({
          nis, nama: r.nama.trim(), kelas,
          subKelas: r.subKelas || (kelas === "A" ? "A Kecil" : "Reguler"),
          namaOrtu: (r.namaOrtu || `Wali ${r.nama}`).trim(),
          noWaOrtu: (r.noWaOrtu || "").trim(),
        }).returning();
        const santriBaru = res[0];
        const baseUser = (r.usernameOrtu || r.nama.toLowerCase().replace(/[^a-z0-9]/g, "")) + santriBaru.id;
        await db.insert(akunOrangtua).values({
          santriId: santriBaru.id, kelas, username: baseUser, password: r.passwordOrtu || "123456",
        });
        inserted++;
      }
      return NextResponse.json({ ok: true, inserted });
    }

    if (action === "UPDATE_SANTRI_ORTU") {
      await db.update(dataSantri).set({
        nama: payload.nama, subKelas: payload.subKelas, namaOrtu: payload.namaOrtu, statusInfaqBulanIni: payload.statusInfaqBulanIni,
      }).where(eq(dataSantri.id, payload.santriId));
      await db.update(akunOrangtua).set({ username: payload.username, password: payload.password }).where(eq(akunOrangtua.santriId, payload.santriId));
      return NextResponse.json({ ok: true });
    }

    if (action === "DELETE_SANTRI") {
      await db.delete(akunOrangtua).where(eq(akunOrangtua.santriId, payload.santriId));
      await db.delete(dataSantri).where(eq(dataSantri.id, payload.santriId));
      return NextResponse.json({ ok: true });
    }

    if (action === "SAVE_STAFF") {
      if (payload.id) {
        const updateObj: any = {
          idTugas: payload.idTugas, nama: payload.nama, role: payload.role, waliKelas: payload.waliKelas || "",
          username: payload.username, hakAksesMenu: JSON.stringify(payload.hakAksesMenu || []),
          namaBank: payload.namaBank || "", noRekening: payload.noRekening || "", atasNama: payload.atasNama || "",
          nominalInfaq: Number(payload.nominalInfaq || 50000), qrisUrl: payload.qrisUrl || "",
        };
        if (payload.password) updateObj.password = payload.password;
        await db.update(akunStaff).set(updateObj).where(eq(akunStaff.id, payload.id));
      } else {
        await db.insert(akunStaff).values({
          idTugas: payload.idTugas, nama: payload.nama, role: payload.role, waliKelas: payload.waliKelas || "",
          username: payload.username, password: payload.password || "123456",
          hakAksesMenu: JSON.stringify(payload.hakAksesMenu || ["1"]),
          namaBank: payload.namaBank || "", noRekening: payload.noRekening || "", atasNama: payload.atasNama || "",
          nominalInfaq: Number(payload.nominalInfaq || 50000), qrisUrl: payload.qrisUrl || "",
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "DELETE_STAFF") {
      await db.delete(akunStaff).where(eq(akunStaff.id, payload.id));
      return NextResponse.json({ ok: true });
    }

    if (action === "SAVE_INFAQ_PERSONAL") {
      if (payload.staffId && payload.staffId > 0) {
        await db.update(akunStaff).set({
          namaBank: payload.namaBank, noRekening: payload.noRekening, atasNama: payload.atasNama,
          nominalInfaq: Number(payload.nominalInfaq || 50000), qrisUrl: payload.qrisUrl,
        }).where(eq(akunStaff.id, payload.staffId));
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "SAVE_JADWAL") {
      const existing = await db.select().from(jadwalKelas).where(
        and(eq(jadwalKelas.kelas, payload.kelas), eq(jadwalKelas.subKelas, payload.subKelas || "UMUM"), eq(jadwalKelas.hari, payload.hari))
      ).limit(1);
      if (existing.length > 0) {
        await db.update(jadwalKelas).set({ materi: payload.materi, keteranganCustom: payload.keteranganCustom || "" }).where(eq(jadwalKelas.id, existing[0].id));
      } else {
        await db.insert(jadwalKelas).values({ kelas: payload.kelas, subKelas: payload.subKelas || "UMUM", hari: payload.hari, materi: payload.materi, keteranganCustom: payload.keteranganCustom || "" });
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "SAVE_PRESENSI_HARIAN") {
      const { tanggal, santriId, kelas, statusHadir, jenisCapaian, iqraJilid, iqraHalaman, iqraBaris, quranJuz, quranSurat, quranAyat, doaAdab, catatanGuru, poinInput } = payload;
      let poinHarian = 0;
      let detailPoin = "";
      if (kelas === "B" && poinInput) {
        const pHadir = statusHadir === "Masuk" ? 3 : 0;
        const pMenulis = poinInput.menulis ? 10 : 0;
        const pSholatRapih = poinInput.sholatRapih ? 5 : 0;
        const pSholatBercanda = poinInput.sholatBercanda ? -10 : 0;
        const pBercandaBelajar = poinInput.bercandaBelajar ? -5 : 0;
        poinHarian = pHadir + pMenulis + pSholatRapih + pSholatBercanda + pBercandaBelajar;
        detailPoin = `Hadir:${pHadir}, Menulis:${pMenulis}, SholatRapih:${pSholatRapih}, SholatBercanda:${pSholatBercanda}, BercandaBelajar:${pBercandaBelajar}`;
        await db.insert(logPoinKelasB).values({
          tanggal, santriId, hadirPlus3: pHadir, menulisPlus10: pMenulis, sholatRapihPlus5: pSholatRapih,
          sholatBercandaMin10: pSholatBercanda, bercandaBelajarMin5: pBercandaBelajar, totalHariIni: poinHarian,
        });
      }
      await db.insert(presensiCapaian).values({
        tanggal, santriId, kelas, statusHadir, jenisCapaian: jenisCapaian || "", iqraJilid: iqraJilid || "",
        iqraHalaman: iqraHalaman || "", iqraBaris: iqraBaris || "", quranJuz: quranJuz || "",
        quranSurat: quranSurat || "", quranAyat: quranAyat || "", doaAdab: doaAdab || "",
        catatanGuru: catatanGuru || "", poinHarian, detailPoin,
      });
      const currentSantri = await db.select().from(dataSantri).where(eq(dataSantri.id, santriId)).limit(1);
      if (currentSantri.length > 0) {
        const s = currentSantri[0];
        await db.update(dataSantri).set({
          totalHadir: (s.totalHadir || 0) + (statusHadir === "Masuk" ? 1 : 0),
          totalPoin: (s.totalPoin || 0) + poinHarian,
        }).where(eq(dataSantri.id, santriId));
      }
      return NextResponse.json({ ok: true, poinHarian });
    }

    if (action === "SAVE_DOKUMENTASI") {
      await db.insert(dokumentasiKelas).values({
        tanggal: payload.tanggal, kelas: payload.kelas, judul: payload.judul, deskripsi: payload.deskripsi || "", fotoUrl: payload.fotoUrl || "",
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "SAVE_WA_CONFIG") {
      await db.update(pengaturanBotWa).set({
        apiUrl: payload.apiUrl, apiToken: payload.apiToken, nomorAdminWa: payload.nomorAdminWa,
        idGrupOrtuGuru: payload.idGrupOrtuGuru, idGrupGuru: payload.idGrupGuru, idGrupSantriRohis: payload.idGrupSantriRohis,
      }).where(eq(pengaturanBotWa.id, 1));
      return NextResponse.json({ ok: true });
    }

    if (action === "KIRIM_PENGUMUMAN_WA") {
      const cfg = (await db.select().from(pengaturanBotWa).limit(1))[0];
      const targets: string[] = payload.targets || [];
      const grupIds: string[] = [];
      if (targets.includes("ORTU_GURU") && cfg?.idGrupOrtuGuru) grupIds.push(cfg.idGrupOrtuGuru);
      if (targets.includes("GURU") && cfg?.idGrupGuru) grupIds.push(cfg.idGrupGuru);
      if (targets.includes("SANTRI_ROHIS") && cfg?.idGrupSantriRohis) grupIds.push(cfg.idGrupSantriRohis);
      const formattedMsg = `*PENGUMUMAN RESMI MADRASAH ASMAUL HUSNA*\n*${payload.judul}*\n\n${payload.isiPesan}\n\n_Dikirim melalui SIM Madrasah Asmaul Husna_`;
      let statusKirim = "TERSIMPAN DI SIM";
      if (cfg?.apiToken && grupIds.length > 0) {
        for (const gid of grupIds) {
          try {
            await fetch(cfg.apiUrl || "https://api.fonnte.com/send", {
              method: "POST", headers: { Authorization: cfg.apiToken, "Content-Type": "application/json" },
              body: JSON.stringify({ target: gid, message: formattedMsg }),
            });
          } catch {}
        }
        statusKirim = `TERKIRIM KE ${grupIds.length} GRUP WA`;
      }
      await db.insert(pengumumanWa).values({
        tanggal: new Date().toISOString().slice(0, 10), pengirim: payload.pengirim || "Admin Master",
        sumber: "SIM", targetGrup: targets.join(", "), judul: payload.judul, isiPesan: payload.isiPesan, statusKirim,
      });
      return NextResponse.json({ ok: true, statusKirim });
    }

    if (action === "KIRIM_ADUAN") {
      await db.insert(aduanSaran).values({
        tanggal: new Date().toISOString().slice(0, 10),
        namaPengirim: payload.namaPengirim?.trim() || "Hamba Allah (Anonim)",
        kategori: payload.kategori || "Saran", pesan: payload.pesan,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "UPDATE_ADUAN") {
      await db.update(aduanSaran).set({ status: payload.status, catatanPengurus: payload.catatanPengurus }).where(eq(aduanSaran.id, payload.id));
      return NextResponse.json({ ok: true });
    }

    if (action === "SAVE_KBM") {
      await db.update(infoKbm).set({ statusKbm: payload.statusKbm, jamBelajar: payload.jamBelajar, catatanHariIni: payload.catatanHariIni }).where(eq(infoKbm.id, 1));
      return NextResponse.json({ ok: true });
    }

    if (action === "ADD_SARPRAS") {
      await db.insert(sarprasMadrasah).values({ namaBarang: payload.namaBarang, jumlah: Number(payload.jumlah || 1), kondisi: payload.kondisi || "Baik" });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, error: "Aksi tidak dikenali" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
