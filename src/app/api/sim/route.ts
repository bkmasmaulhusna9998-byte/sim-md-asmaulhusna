import crypto from "crypto";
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
  acaraPhbi,
  dokumenSop,
  pendaftaranSantri,
  logInfaqSantri,
  masterMapel,
  desainJadwalKelas,
  kriteriaBintangKelas,
  perolehanBintangSantri,
} from "@/db/schema";
import { eq, desc, and, asc } from "drizzle-orm";
import {
  formatWaNumber,
  computeAverageNilai,
  getTodayWib,
  getCurrentMonthWib,
  getTimestampWib,
  DEFAULT_MAPEL_LIST,
  generateShortUsername,
  getDefaultTemaKelas,
  isWeakOrDefaultPassword,
  validateUsernameFormat,
  normalizeSubKelasA,
  DEFAULT_KRITERIA_BINTANG,
} from "@/lib/constants";

function hashOrtuPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

function verifyOrtuPassword(plain: string, stored: string): boolean {
  if (!plain || !stored) return false;
  if (stored.startsWith("scrypt$")) {
    const parts = stored.split("$");
    if (parts.length !== 3) return false;
    const [, salt, hexHash] = parts;
    try {
      const derived = crypto.scryptSync(plain, salt, 64);
      const expected = Buffer.from(hexHash, "hex");
      if (derived.length !== expected.length) return false;
      return crypto.timingSafeEqual(derived, expected);
    } catch {
      return false;
    }
  }
  return stored === plain;
}

async function generateUniqueOrtuUsername(nis?: string, fallbackId?: number): Promise<string> {
  const base = generateShortUsername(nis, fallbackId);
  const allOrtu = await db.select({ username: akunOrangtua.username }).from(akunOrangtua);
  const allStaff = await db.select({ username: akunStaff.username }).from(akunStaff);
  const taken = new Set([
    ...allOrtu.map((o) => (o.username || "").toLowerCase()),
    ...allStaff.map((s) => (s.username || "").toLowerCase()),
  ]);
  if (!taken.has(base)) return base;
  let seq = 2;
  while (taken.has(`${base}${seq}`) && seq < 999) seq++;
  return `${base}${seq}`;
}

async function verifyWaliKelasAccess(payload: any, targetKelas: string): Promise<{ ok: boolean; error?: string }> {
  const actorStaffId = Number(payload?.actorStaffId || 0);
  if (actorStaffId <= 0) return { ok: true };
  const rows = await db.select().from(akunStaff).where(eq(akunStaff.id, actorStaffId)).limit(1);
  if (rows.length === 0) return { ok: false, error: "Akun staf tidak ditemukan." };
  const st = rows[0];
  const role = String(st.role || "").toUpperCase();
  const isGlobal = ["DEVELOPER", "ADMIN", "KEPALA", "KEPALA MADRASAH", "BENDAHARA", "PENGURUS", "SUPER_ADMIN"].includes(role);
  if (isGlobal || !st.waliKelas) return { ok: true };
  if (String(st.waliKelas).toUpperCase() !== String(targetKelas || "").toUpperCase()) {
    return {
      ok: false,
      error: `Akses ditolak: Anda hanya dapat mengelola data untuk Kelas ${st.waliKelas}.`,
    };
  }
  return { ok: true };
}

export const dynamic = "force-dynamic";

let tablesInitialized = false;

async function safeAlter(sql: string) {
  try {
    await client.execute(sql);
  } catch {
    // Kolom sudah ada — abaikan dengan aman
  }
}

async function initTablesIfNeeded() {
  if (tablesInitialized) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS pengaturan_sim (
      id INTEGER PRIMARY KEY,
      nama_madrasah TEXT DEFAULT 'MADRASAH ASMAUL HUSNA',
      sub_judul TEXT DEFAULT 'Yayasan Pendidikan & Sosial Asmaul Husna',
      alamat TEXT DEFAULT 'Kompleks Masjid Asmaul Husna, Subang, Jawa Barat',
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
      teks_promosi_masjid TEXT DEFAULT 'Mari Dukung Program Pembangunan & Kemakmuran Masjid Asmaul Husna',
      nama_masjid TEXT DEFAULT 'Masjid Asmaul Husna',
      bank_masjid TEXT DEFAULT '',
      no_rek_masjid TEXT DEFAULT '',
      atas_nama_masjid TEXT DEFAULT 'DKM Masjid Asmaul Husna',
      qris_masjid_url TEXT DEFAULT ''
    )`,
    `CREATE TABLE IF NOT EXISTS akun_staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      id_tugas TEXT NOT NULL UNIQUE,
      nama TEXT NOT NULL,
      role TEXT NOT NULL,
      wali_kelas TEXT DEFAULT '',
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      hak_akses_menu TEXT DEFAULT '["1","2","3","4","5","6","7","8","9","10"]',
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
      tanggal_bayar_infaq TEXT DEFAULT '',
      nominal_bayar_infaq INTEGER DEFAULT 0,
      metode_infaq TEXT DEFAULT '',
      catatan_infaq TEXT DEFAULT '',
      terakhir_alert_infaq TEXT DEFAULT '',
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
      quran_list TEXT DEFAULT '',
      nilai TEXT DEFAULT '',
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
      id_grup_santri_rohis TEXT DEFAULT '',
      auto_alert_infaq INTEGER DEFAULT 1,
      notif_daftar_baru INTEGER DEFAULT 1,
      template_alert_infaq TEXT DEFAULT ''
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
    )`,
    `CREATE TABLE IF NOT EXISTS acara_phbi (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      judul TEXT NOT NULL,
      kategori TEXT DEFAULT 'PHBI',
      tanggal TEXT DEFAULT '',
      deskripsi TEXT DEFAULT '',
      nominal_saran INTEGER DEFAULT 25000,
      nama_bank TEXT DEFAULT '',
      no_rekening TEXT DEFAULT '',
      atas_nama TEXT DEFAULT 'Panitia PHBI Masjid Asmaul Husna',
      qris_url TEXT DEFAULT '',
      poster_url TEXT DEFAULT '/posters/phbi-maulid-nabi.png',
      link_tujuan TEXT DEFAULT '',
      urutan_banner INTEGER DEFAULT 1,
      mode_tampil TEXT DEFAULT 'cover',
      status_aktif TEXT DEFAULT 'AKTIF',
      tampil_di_banner INTEGER DEFAULT 1
    )`,
    `CREATE TABLE IF NOT EXISTS dokumen_sop (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      judul TEXT NOT NULL,
      kategori TEXT DEFAULT 'Tata Tertib',
      isi TEXT NOT NULL,
      urutan INTEGER DEFAULT 1,
      file_pdf_url TEXT DEFAULT '',
      status_publish TEXT DEFAULT 'PUBLISHED',
      updated_at TEXT DEFAULT ''
    )`,
    `CREATE TABLE IF NOT EXISTS pendaftaran_santri (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kode_daftar TEXT NOT NULL UNIQUE,
      tanggal_daftar TEXT NOT NULL,
      nama_ortu TEXT NOT NULL,
      alamat TEXT NOT NULL,
      no_wa_ortu TEXT NOT NULL,
      nama_anak TEXT NOT NULL,
      usia TEXT DEFAULT '',
      sekolah_kelas TEXT DEFAULT '',
      target_kelas TEXT NOT NULL,
      terakhir_ngaji TEXT DEFAULT '',
      hafalan_saat_ini TEXT DEFAULT '',
      status_persetujuan INTEGER DEFAULT 1,
      status_terima TEXT DEFAULT 'MENUNGGU',
      catatan TEXT DEFAULT ''
    )`,
  ];

  for (const sql of statements) {
    await client.execute(sql);
  }

  // Migrasi aman untuk database Turso versi lama (v2.x)
  await safeAlter("ALTER TABLE pengaturan_sim ADD COLUMN alamat TEXT DEFAULT 'Kompleks Masjid Asmaul Husna, Subang, Jawa Barat'");
  await safeAlter("ALTER TABLE pengaturan_sim ADD COLUMN nama_masjid TEXT DEFAULT 'Masjid Asmaul Husna'");
  await safeAlter("ALTER TABLE pengaturan_sim ADD COLUMN bank_masjid TEXT DEFAULT ''");
  await safeAlter("ALTER TABLE pengaturan_sim ADD COLUMN no_rek_masjid TEXT DEFAULT ''");
  await safeAlter("ALTER TABLE pengaturan_sim ADD COLUMN atas_nama_masjid TEXT DEFAULT 'DKM Masjid Asmaul Husna'");
  await safeAlter("ALTER TABLE pengaturan_sim ADD COLUMN qris_masjid_url TEXT DEFAULT ''");

  await safeAlter("ALTER TABLE data_santri ADD COLUMN terakhir_alert_infaq TEXT DEFAULT ''");

  await safeAlter("ALTER TABLE pengaturan_bot_wa ADD COLUMN auto_alert_infaq INTEGER DEFAULT 1");
  await safeAlter("ALTER TABLE pengaturan_bot_wa ADD COLUMN notif_daftar_baru INTEGER DEFAULT 1");
  await safeAlter("ALTER TABLE pengaturan_bot_wa ADD COLUMN template_alert_infaq TEXT DEFAULT ''");

  await safeAlter("ALTER TABLE acara_phbi ADD COLUMN link_tujuan TEXT DEFAULT ''");
  await safeAlter("ALTER TABLE acara_phbi ADD COLUMN urutan_banner INTEGER DEFAULT 1");
  await safeAlter("ALTER TABLE acara_phbi ADD COLUMN mode_tampil TEXT DEFAULT 'cover'");

  await safeAlter("ALTER TABLE dokumen_sop ADD COLUMN file_pdf_url TEXT DEFAULT ''");

  await client.execute(`CREATE TABLE IF NOT EXISTS log_infaq_santri (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    santri_id INTEGER NOT NULL,
    kelas TEXT NOT NULL,
    bulan TEXT NOT NULL,
    status TEXT DEFAULT 'LUNAS',
    tanggal_bayar TEXT DEFAULT '',
    nominal INTEGER DEFAULT 0,
    metode TEXT DEFAULT 'Tunai',
    catatan TEXT DEFAULT '',
    updated_by TEXT DEFAULT '',
    updated_at TEXT DEFAULT ''
  )`);

  await safeAlter("ALTER TABLE presensi_capaian ADD COLUMN quran_list TEXT DEFAULT ''");
  await safeAlter("ALTER TABLE presensi_capaian ADD COLUMN nilai TEXT DEFAULT ''");

  await safeAlter("ALTER TABLE data_santri ADD COLUMN tanggal_bayar_infaq TEXT DEFAULT ''");
  await safeAlter("ALTER TABLE data_santri ADD COLUMN nominal_bayar_infaq INTEGER DEFAULT 0");
  await safeAlter("ALTER TABLE data_santri ADD COLUMN metode_infaq TEXT DEFAULT ''");
  await safeAlter("ALTER TABLE data_santri ADD COLUMN catatan_infaq TEXT DEFAULT ''");

  await safeAlter("ALTER TABLE akun_orangtua ADD COLUMN wajib_ganti_password INTEGER DEFAULT 1");
  await safeAlter("ALTER TABLE akun_orangtua ADD COLUMN is_default_username INTEGER DEFAULT 1");
  await safeAlter("ALTER TABLE akun_orangtua ADD COLUMN updated_at TEXT DEFAULT ''");

  await safeAlter("ALTER TABLE jadwal_kelas ADD COLUMN jam_mulai TEXT DEFAULT '15:30'");
  await safeAlter("ALTER TABLE jadwal_kelas ADD COLUMN jam_selesai TEXT DEFAULT '16:30'");
  await safeAlter("ALTER TABLE jadwal_kelas ADD COLUMN pengajar TEXT DEFAULT ''");
  await safeAlter("ALTER TABLE jadwal_kelas ADD COLUMN urutan INTEGER DEFAULT 1");

  await client.execute(`CREATE TABLE IF NOT EXISTS master_mapel (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nama TEXT NOT NULL,
    singkatan TEXT DEFAULT '',
    kelas_target TEXT DEFAULT 'SEMUA',
    aktif INTEGER DEFAULT 1,
    urutan INTEGER DEFAULT 1
  )`);

  await client.execute(`CREATE TABLE IF NOT EXISTS desain_jadwal_kelas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kelas TEXT NOT NULL UNIQUE,
    tema_id TEXT DEFAULT 'ceria-sage',
    judul_poster TEXT DEFAULT '',
    sub_judul_poster TEXT DEFAULT '',
    catatan_footer TEXT DEFAULT '',
    updated_at TEXT DEFAULT ''
  )`);

  // Migrasi aman v3.8: foto santri + kriteria & perolehan bintang kesolehan tiap kelas
  await safeAlter("ALTER TABLE data_santri ADD COLUMN foto_url TEXT DEFAULT ''");

  await client.execute(`CREATE TABLE IF NOT EXISTS kriteria_bintang_kelas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kelas TEXT NOT NULL,
    nama_kriteria TEXT NOT NULL,
    deskripsi TEXT DEFAULT '',
    tipe_sumber TEXT DEFAULT 'MANUAL',
    ikon TEXT DEFAULT '⭐',
    urutan INTEGER DEFAULT 1,
    aktif INTEGER DEFAULT 1,
    updated_at TEXT DEFAULT ''
  )`);

  await client.execute(`CREATE TABLE IF NOT EXISTS perolehan_bintang_santri (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kriteria_id INTEGER NOT NULL,
    kelas TEXT NOT NULL,
    santri_id INTEGER NOT NULL,
    peringkat INTEGER DEFAULT 1,
    jumlah_bintang INTEGER DEFAULT 5,
    label_nilai TEXT DEFAULT '',
    catatan TEXT DEFAULT '',
    periode TEXT DEFAULT '',
    updated_by TEXT DEFAULT '',
    updated_at TEXT DEFAULT ''
  )`);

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

  const existingPhbi = await db.select().from(acaraPhbi).limit(1);
  if (existingPhbi.length === 0) {
    await db.insert(acaraPhbi).values([
      {
        judul: "Maulid Nabi Muhammad SAW",
        kategori: "PHBI",
        tanggal: "Segera Diumumkan",
        deskripsi: "Peringatan Maulid Nabi Muhammad SAW bersama santri, wali santri, dan jamaah Masjid Asmaul Husna. Infaq kegiatan disalurkan melalui QRIS resmi.",
        nominalSaran: 25000,
        namaBank: "",
        noRekening: "",
        atasNama: "Panitia PHBI Masjid Asmaul Husna",
        qrisUrl: "",
        posterUrl: "/posters/phbi-maulid-nabi.png",
        urutanBanner: 1,
        statusAktif: "AKTIF",
        tampilDiBanner: 1,
      },
      {
        judul: "Isra' Mi'raj Nabi Muhammad SAW",
        kategori: "PHBI",
        tanggal: "Segera Diumumkan",
        deskripsi: "Refleksi ibadah sholat, tausiyah pendidikan akhlak, dan penampilan hafalan santri di Masjid Asmaul Husna.",
        nominalSaran: 25000,
        namaBank: "",
        noRekening: "",
        atasNama: "Panitia PHBI Masjid Asmaul Husna",
        qrisUrl: "",
        posterUrl: "/posters/phbi-isra-miraj.png",
        urutanBanner: 2,
        statusAktif: "AKTIF",
        tampilDiBanner: 1,
      },
      {
        judul: "Ramadhan Berkah & Santunan Yatim",
        kategori: "Program Masjid",
        tanggal: "Bulan Ramadhan",
        deskripsi: "Program tadarus santri, kajian menjelang berbuka, buka bersama, serta santunan yatim & dhuafa Masjid Asmaul Husna.",
        nominalSaran: 50000,
        namaBank: "",
        noRekening: "",
        atasNama: "DKM Masjid Asmaul Husna",
        qrisUrl: "",
        posterUrl: "/posters/phbi-ramadhan.png",
        urutanBanner: 3,
        statusAktif: "AKTIF",
        tampilDiBanner: 1,
      },
    ]);
  }

  const existingSop = await db.select().from(dokumenSop).limit(1);
  if (existingSop.length === 0) {
    const today = new Date().toISOString().slice(0, 10);
    await db.insert(dokumenSop).values([
      {
        judul: "Tata Tertib & Adab Santri",
        kategori: "Tata Tertib",
        isi: "1. Santri hadir dengan berpakaian muslim/muslimah yang rapi, bersih, dan sopan.\n2. Membawa buku Iqra / Al-Qur'an, buku catatan, dan alat tulis masing-masing.\n3. Menjaga adab selama berada di area Masjid & Madrasah Asmaul Husna: tidak berlari, tidak berteriak, dan menghormati guru serta teman.\n4. Mengikuti sholat berjamaah dengan tertib dan menjaga kebersihan tempat wudhu maupun ruang belajar.",
        urutan: 1,
        statusPublish: "PUBLISHED",
        updatedAt: today,
      },
      {
        judul: "SOP Kehadiran, Izin & Penjemputan",
        kategori: "Kehadiran & Penjemputan",
        isi: "1. Santri hadir minimal 10 menit sebelum kegiatan KBM / sholat berjamaah dimulai.\n2. Apabila berhalangan hadir (sakit atau izin), orangtua/wali dimohon mengabari wali kelas atau pengurus sebelum jam belajar.\n3. Penjemputan santri dilakukan tepat waktu di area halaman madrasah oleh orangtua/wali yang dikenal.\n4. Kehadiran dan capaian harian dapat dipantau langsung melalui Portal Wali Santri.",
        urutan: 2,
        statusPublish: "PUBLISHED",
        updatedAt: today,
      },
      {
        judul: "SOP Infaq Syahriah, Masjid & PHBI",
        kategori: "Infaq & PHBI",
        isi: "1. Infaq syahriah bulanan digunakan untuk mendukung kelancaran operasional pendidikan dan fasilitas belajar santri.\n2. Pembayaran dapat dilakukan melalui rekening/QRIS resmi wali kelas masing-masing sesuai informasi di Portal Wali Santri.\n3. Infaq kemakmuran Masjid Asmaul Husna dan kegiatan PHBI bersifat terpisah dan tersedia pada menu Infaq & PHBI.\n4. Pengingat infaq akan dikirimkan secara sopan melalui WhatsApp apabila infaq bulan berjalan belum tercatat.",
        urutan: 3,
        statusPublish: "PUBLISHED",
        updatedAt: today,
      },
    ]);
  }

  const existingMapel = await db.select().from(masterMapel).limit(1);
  if (existingMapel.length === 0) {
    await db.insert(masterMapel).values(
      DEFAULT_MAPEL_LIST.map((m) => ({
        nama: m.nama,
        singkatan: m.singkatan,
        kelasTarget: m.kelasTarget,
        aktif: 1,
        urutan: m.urutan,
      }))
    );
  }

  const existingDesain = await db.select().from(desainJadwalKelas).limit(1);
  if (existingDesain.length === 0) {
    const nowStr = getTimestampWib();
    await db.insert(desainJadwalKelas).values([
      {
        kelas: "A",
        temaId: "ceria-sage",
        judulPoster: "Jadwal Pelajaran Kelas A",
        subJudulPoster: "Program Dasar Iqra, Doa Harian & Adab Anak Muslim",
        catatanFooter: "Bawa buku Iqra, pensil & botol minum setiap pertemuan.",
        updatedAt: nowStr,
      },
      {
        kelas: "B",
        temaId: "modern-teal",
        judulPoster: "Jadwal Pelajaran Kelas B",
        subJudulPoster: "Program Tahsin, Hafalan Doa, Praktik Ibadah & Poin",
        catatanFooter: "Hadir 10 menit sebelum Ashar berjamaah.",
        updatedAt: nowStr,
      },
      {
        kelas: "C",
        temaId: "zamrud-elegan",
        judulPoster: "Jadwal Pelajaran Kelas C",
        subJudulPoster: "Program Al-Qur'an, Tajwid, Fiqih & Tahfidz Juz 30",
        catatanFooter: "Wajib membawa Al-Qur'an, Juz Amma & buku catatan.",
        updatedAt: nowStr,
      },
    ]);
  }

  const existingKriteria = await db.select().from(kriteriaBintangKelas).limit(1);
  if (existingKriteria.length === 0) {
    const nowStr = getTimestampWib();
    await db.insert(kriteriaBintangKelas).values(
      DEFAULT_KRITERIA_BINTANG.map((k) => ({
        kelas: k.kelas,
        namaKriteria: k.namaKriteria,
        deskripsi: k.deskripsi,
        tipeSumber: k.tipeSumber,
        ikon: k.ikon,
        urutan: k.urutan,
        aktif: 1,
        updatedAt: nowStr,
      }))
    );
  }
}

async function sendWhatsAppMessage(cfg: any, target: string, message: string): Promise<boolean> {
  if (!cfg?.apiToken || !target) return false;
  const provider = (cfg.provider || "fonnte").toLowerCase();
  const apiUrl = (cfg.apiUrl || "https://api.fonnte.com/send").trim();
  const token = cfg.apiToken.trim();

  try {
    if (provider === "wablas") {
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: {
          Authorization: token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone: target, message }),
      });
      return res.ok;
    }
    // Default: Fonnte / Generic JSON API
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        Authorization: token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ target, message }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function upsertInfaqLog(opts: {
  santriId: number;
  kelas: string;
  bulan: string;
  status: "LUNAS" | "BELUM";
  tanggalBayar?: string;
  nominal?: number;
  metode?: string;
  catatan?: string;
  updatedBy?: string;
}) {
  const todayWib = getTodayWib();
  const currentMonthWib = getCurrentMonthWib();
  const updatedAt = getTimestampWib();
  const isLunas = opts.status === "LUNAS";
  const tgl = isLunas ? (opts.tanggalBayar?.trim() || todayWib) : "";
  const nom = isLunas ? Number(opts.nominal || 0) : 0;
  const met = isLunas ? (opts.metode?.trim() || "Tunai") : "";
  const cat = (opts.catatan ?? "").trim();
  const by = (opts.updatedBy ?? "").trim();

  const existing = await db
    .select()
    .from(logInfaqSantri)
    .where(and(eq(logInfaqSantri.santriId, opts.santriId), eq(logInfaqSantri.bulan, opts.bulan)))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(logInfaqSantri)
      .set({
        kelas: opts.kelas,
        status: opts.status,
        tanggalBayar: tgl,
        nominal: nom,
        metode: met,
        catatan: cat,
        updatedBy: by,
        updatedAt,
      })
      .where(eq(logInfaqSantri.id, existing[0].id));
  } else {
    await db.insert(logInfaqSantri).values({
      santriId: opts.santriId,
      kelas: opts.kelas,
      bulan: opts.bulan,
      status: opts.status,
      tanggalBayar: tgl,
      nominal: nom,
      metode: met,
      catatan: cat,
      updatedBy: by,
      updatedAt,
    });
  }

  if (opts.bulan === currentMonthWib) {
    await db
      .update(dataSantri)
      .set({
        statusInfaqBulanIni: opts.status,
        tanggalBayarInfaq: tgl,
        nominalBayarInfaq: nom,
        metodeInfaq: met,
        catatanInfaq: cat,
      })
      .where(eq(dataSantri.id, opts.santriId));
  }
}

export async function GET() {
  try {
    await ensureSeedData();
    const [
      sim, staff, santri, ortu, jadwal, presensi, poinB, dok,
      waConfig, pengumuman, aduan, sarpras, kbm, phbi, sop, pendaftaran, infaqLog,
      mapelList, desainJadwal, kriteriaBintang, perolehanBintang,
    ] = await Promise.all([
      db.select().from(pengaturanSim).limit(1),
      db.select().from(akunStaff),
      db.select().from(dataSantri),
      db.select().from(akunOrangtua),
      db.select().from(jadwalKelas).orderBy(asc(jadwalKelas.jamMulai), asc(jadwalKelas.urutan), asc(jadwalKelas.id)),
      db.select().from(presensiCapaian).orderBy(desc(presensiCapaian.id)).limit(2500),
      db.select().from(logPoinKelasB).orderBy(desc(logPoinKelasB.id)).limit(300),
      db.select().from(dokumentasiKelas).orderBy(desc(dokumentasiKelas.id)).limit(50),
      db.select().from(pengaturanBotWa).limit(1),
      db.select().from(pengumumanWa).orderBy(desc(pengumumanWa.id)).limit(50),
      db.select().from(aduanSaran).orderBy(desc(aduanSaran.id)).limit(100),
      db.select().from(sarprasMadrasah),
      db.select().from(infoKbm).limit(1),
      db.select().from(acaraPhbi).orderBy(asc(acaraPhbi.urutanBanner), asc(acaraPhbi.id)),
      db.select().from(dokumenSop).orderBy(asc(dokumenSop.urutan), asc(dokumenSop.id)),
      db.select().from(pendaftaranSantri).orderBy(desc(pendaftaranSantri.id)).limit(200),
      db.select().from(logInfaqSantri).orderBy(desc(logInfaqSantri.id)).limit(2000),
      db.select().from(masterMapel).orderBy(desc(masterMapel.aktif), asc(masterMapel.urutan), asc(masterMapel.nama)),
      db.select().from(desainJadwalKelas),
      db.select().from(kriteriaBintangKelas).orderBy(asc(kriteriaBintangKelas.kelas), asc(kriteriaBintangKelas.urutan), asc(kriteriaBintangKelas.id)),
      db.select().from(perolehanBintangSantri).orderBy(asc(perolehanBintangSantri.kriteriaId), asc(perolehanBintangSantri.peringkat), asc(perolehanBintangSantri.id)),
    ]);

    return NextResponse.json({
      ok: true,
      sim: sim[0],
      staff: staff.map(({ password, ...rest }) => rest),
      santri,
      ortu: ortu.map(({ password, ...rest }) => ({
        ...rest,
        wajibGantiPassword: rest.wajibGantiPassword === null || rest.wajibGantiPassword === undefined ? 1 : rest.wajibGantiPassword,
        isDefaultUsername: rest.isDefaultUsername === null || rest.isDefaultUsername === undefined ? 1 : rest.isDefaultUsername,
      })),
      jadwal,
      presensi,
      poinB,
      dok,
      waConfig: waConfig[0],
      pengumuman,
      aduan,
      sarpras,
      kbm: kbm[0],
      phbi,
      sop,
      pendaftaran,
      infaqLog,
      masterMapel: mapelList,
      desainJadwal,
      kriteriaBintang,
      perolehanBintang,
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
    const todayStr = getTodayWib();
    const currentMonthWib = getCurrentMonthWib();

    if (action === "LOGIN_STAFF") {
      const uname = (payload.username || "").trim();
      const pass = payload.password || "";
      const allStaff = await db.select().from(akunStaff);
      if (allStaff.length === 0) {
        if (uname === "admin" && pass === "asmaulhusna") {
          return NextResponse.json({
            ok: true,
            user: {
              id: 0, idTugas: "MASTER-DEFAULT", nama: "Master Admin Awal",
              role: "DEVELOPER", waliKelas: "", username: "admin",
              hakAksesMenu: '["1","2","3","4","5","6","7","8","9","10"]',
              namaBank: "", noRekening: "", atasNama: "", nominalInfaq: 50000, qrisUrl: "",
            },
          });
        }
        return NextResponse.json({ ok: false, error: "Username atau password salah." }, { status: 401 });
      }
      const found = allStaff.find((s) => s.username.trim() === uname && s.password === pass);
      if (!found) return NextResponse.json({ ok: false, error: "Akun tidak ditemukan atau password salah." }, { status: 401 });
      const { password, ...safeUser } = found;
      return NextResponse.json({ ok: true, user: safeUser });
    }

    if (action === "LOGIN_ORTU") {
      const uname = (payload.username || "").trim().toLowerCase();
      const pass = String(payload.password || "");
      if (!uname || !pass) {
        return NextResponse.json({ ok: false, error: "Username dan password wajib diisi." }, { status: 400 });
      }
      const allOrtu = await db.select().from(akunOrangtua);
      const found = allOrtu.find((o) => o.username.trim().toLowerCase() === uname);
      if (!found || !verifyOrtuPassword(pass, found.password)) {
        return NextResponse.json({ ok: false, error: "Username atau password wali santri belum sesuai." }, { status: 401 });
      }
      const isPlainDefault = found.password === "123456";
      const wajibGanti = isPlainDefault || Number(found.wajibGantiPassword ?? 1) === 1;
      const { password: _hidden, ...safeOrtu } = found;
      return NextResponse.json({
        ok: true,
        ortu: {
          ...safeOrtu,
          wajibGantiPassword: wajibGanti ? 1 : 0,
        },
        wajibGantiPassword: wajibGanti,
      });
    }

    if (action === "AKTIVASI_ORTU_WA") {
      const kelas = (payload.kelas || "").trim();
      const namaAnak = (payload.namaAnak || "").trim().toLowerCase();
      const verifikasi = (payload.verifikasi || "").trim().toLowerCase();
      const noWaRaw = (payload.noWaOrtu || "").trim();
      const noWa = formatWaNumber(noWaRaw);

      if (!kelas || !namaAnak || !noWa || noWa.length < 10) {
        return NextResponse.json({ ok: false, error: "Lengkapi kelas, nama anak, dan nomor WhatsApp aktif." }, { status: 400 });
      }

      const santriList = await db.select().from(dataSantri).where(eq(dataSantri.kelas, kelas));
      const matched = santriList.find((s) => {
        const namaOk = s.nama.trim().toLowerCase() === namaAnak || s.nama.trim().toLowerCase().includes(namaAnak);
        if (!namaOk) return false;
        if (!verifikasi) return true;
        return (
          s.nis.trim().toLowerCase() === verifikasi ||
          s.namaOrtu.trim().toLowerCase().includes(verifikasi) ||
          formatWaNumber(s.noWaOrtu || "") === formatWaNumber(verifikasi)
        );
      });

      if (!matched) {
        return NextResponse.json({
          ok: false,
          error: "Data santri belum ditemukan di kelas tersebut. Pastikan ejaan nama anak/NIS sesuai data madrasah.",
        }, { status: 404 });
      }

      // Cegah pengambilalihan akun jika sudah terdaftar dengan WA berbeda (harus verifikasi NIS atau reset lewat admin)
      const existingWa = formatWaNumber(matched.noWaOrtu || "");
      if (existingWa && existingWa !== noWa && (!verifikasi || matched.nis.trim().toLowerCase() !== verifikasi)) {
        return NextResponse.json({
          ok: false,
          error: "Santri ini sudah diaktivasi dengan nomor WA lain. Masukkan NIS yang benar atau hubungi wali kelas.",
        }, { status: 403 });
      }

      await db.update(dataSantri).set({ noWaOrtu: noWa }).where(eq(dataSantri.id, matched.id));

      let ortuRows = await db.select().from(akunOrangtua).where(eq(akunOrangtua.santriId, matched.id)).limit(1);
      let isDefaultPassword = false;
      let plainPassToShow = "";
      if (ortuRows.length === 0) {
        const shortUser = await generateUniqueOrtuUsername(matched.nis, matched.id);
        isDefaultPassword = true;
        plainPassToShow = "123456";
        ortuRows = await db.insert(akunOrangtua).values({
          santriId: matched.id,
          kelas: matched.kelas,
          username: shortUser,
          password: hashOrtuPassword(plainPassToShow),
          wajibGantiPassword: 1,
          isDefaultUsername: 1,
          updatedAt: getTimestampWib(),
        }).returning();
      } else {
        const existingAkun = ortuRows[0];
        if (existingAkun.password === "123456" || Number(existingAkun.wajibGantiPassword ?? 1) === 1) {
          isDefaultPassword = verifyOrtuPassword("123456", existingAkun.password);
          if (isDefaultPassword) plainPassToShow = "123456";
        }
      }

      const akun = ortuRows[0];
      const cfg = (await db.select().from(pengaturanBotWa).limit(1))[0];
      const infoPassWa = isDefaultPassword
        ? `Password Awal: *${plainPassToShow}* (wajib diganti sendiri setelah login di tab *Atur Akun*)`
        : "Password: *(menggunakan password pribadi Anda — hubungi wali kelas jika lupa)*";
      const pesanWa = `*AKTIVASI AKUN MADRASAH ASMAUL HUSNA*\n\nAssalamu'alaikum Wr. Wb.\nAkun Portal Wali Santri untuk ananda *${matched.nama}* (Kelas ${matched.kelas}) telah aktif.\n\nUsername: *${akun.username}*\n${infoPassWa}\n\nSilakan masuk melalui Portal Wali Santri. _Anda juga bisa mengganti username agar lebih mudah diingat._`;
      const waSent = await sendWhatsAppMessage(cfg, noWa, pesanWa);

      if (waSent) {
        await db.insert(pengumumanWa).values({
          tanggal: todayStr,
          pengirim: "Sistem Aktivasi Akun",
          sumber: "AKTIVASI_ORTU",
          targetGrup: `WA ${noWa}`,
          judul: `Aktivasi Akun: ${matched.nama}`,
          isiPesan: `Kredensial portal wali santri dikirim ke ${noWa}.`,
          statusKirim: "TERKIRIM",
        });
      }

      return NextResponse.json({
        ok: true,
        santriNama: matched.nama,
        kelas: matched.kelas,
        username: akun.username,
        password: isDefaultPassword ? plainPassToShow : "",
        isDefaultPassword,
        noWaOrtu: noWa,
        waSent,
      });
    }

    if (action === "SAVE_DESAIN") {
      await db.update(pengaturanSim).set({
        namaMadrasah: payload.namaMadrasah,
        subJudul: payload.subJudul,
        alamat: payload.alamat || "",
        logoUrl: payload.logoUrl || "",
        warnaUtama: payload.warnaUtama,
        warnaAksen: payload.warnaAksen,
        warnaKetiga: payload.warnaKetiga,
        fontFamily: payload.fontFamily,
        borderRadius: payload.borderRadius,
        latarUmum: payload.latarUmum,
        latarKelasA: payload.latarKelasA,
        latarKelasB: payload.latarKelasB,
        latarKelasC: payload.latarKelasC,
        linkSimMasjid: payload.linkSimMasjid,
        teksPromosiMasjid: payload.teksPromosiMasjid,
      }).where(eq(pengaturanSim.id, 1));
      return NextResponse.json({ ok: true });
    }

    if (action === "SAVE_INFAQ_MASJID") {
      await db.update(pengaturanSim).set({
        namaMasjid: payload.namaMasjid || "Masjid Asmaul Husna",
        bankMasjid: payload.bankMasjid || "",
        noRekMasjid: payload.noRekMasjid || "",
        atasNamaMasjid: payload.atasNamaMasjid || "DKM Masjid Asmaul Husna",
        qrisMasjidUrl: payload.qrisMasjidUrl || "",
      }).where(eq(pengaturanSim.id, 1));
      return NextResponse.json({ ok: true });
    }

    if (action === "SAVE_PHBI") {
      const fields = {
        judul: (payload.judul || "").trim(),
        kategori: payload.kategori || "PHBI",
        tanggal: payload.tanggal || "",
        deskripsi: payload.deskripsi || "",
        nominalSaran: Number(payload.nominalSaran || 0),
        namaBank: payload.namaBank || "",
        noRekening: payload.noRekening || "",
        atasNama: payload.atasNama || "Panitia PHBI Masjid Asmaul Husna",
        qrisUrl: payload.qrisUrl || "",
        posterUrl: payload.posterUrl || "/posters/phbi-maulid-nabi.png",
        linkTujuan: (payload.linkTujuan || "").trim(),
        urutanBanner: Number(payload.urutanBanner || 1),
        modeTampil: payload.modeTampil === "contain" ? "contain" : "cover",
        statusAktif: payload.statusAktif || "AKTIF",
        tampilDiBanner: payload.tampilDiBanner ? 1 : 0,
      };
      if (!fields.judul) return NextResponse.json({ ok: false, error: "Judul acara PHBI wajib diisi." }, { status: 400 });
      if (payload.id) {
        await db.update(acaraPhbi).set(fields).where(eq(acaraPhbi.id, payload.id));
      } else {
        await db.insert(acaraPhbi).values(fields);
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "REORDER_PHBI") {
      const updates: { id: number; urutanBanner: number }[] = Array.isArray(payload.items) ? payload.items : [];
      for (const item of updates) {
        await db.update(acaraPhbi).set({ urutanBanner: Number(item.urutanBanner || 1) }).where(eq(acaraPhbi.id, item.id));
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "DELETE_PHBI") {
      await db.delete(acaraPhbi).where(eq(acaraPhbi.id, payload.id));
      return NextResponse.json({ ok: true });
    }

    if (action === "SAVE_SOP") {
      const fields = {
        judul: (payload.judul || "").trim(),
        kategori: payload.kategori || "Tata Tertib",
        isi: (payload.isi || "").trim(),
        urutan: Number(payload.urutan || 1),
        filePdfUrl: (payload.filePdfUrl || "").trim(),
        statusPublish: payload.statusPublish || "PUBLISHED",
        updatedAt: todayStr,
      };
      if (!fields.judul || !fields.isi) {
        return NextResponse.json({ ok: false, error: "Judul dan isi SOP wajib diisi." }, { status: 400 });
      }
      if (payload.id) {
        await db.update(dokumenSop).set(fields).where(eq(dokumenSop.id, payload.id));
      } else {
        await db.insert(dokumenSop).values(fields);
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "DELETE_SOP") {
      await db.delete(dokumenSop).where(eq(dokumenSop.id, payload.id));
      return NextResponse.json({ ok: true });
    }

    if (action === "DAFTAR_SANTRI_BARU") {
      if (!payload.setujuPeraturan) {
        return NextResponse.json({ ok: false, error: "Orangtua wajib membaca dan menyetujui peraturan madrasah terlebih dahulu." }, { status: 400 });
      }
      const requiredFields = [
        ["namaOrtu", "Nama Orangtua"],
        ["alamat", "Alamat"],
        ["noWaOrtu", "Nomor WhatsApp"],
        ["namaAnak", "Nama Anak"],
        ["targetKelas", "Pilihan Kelas"],
      ];
      for (const [k, label] of requiredFields) {
        if (!payload[k] || !String(payload[k]).trim()) {
          return NextResponse.json({ ok: false, error: `${label} wajib diisi.` }, { status: 400 });
        }
      }

      const year = new Date().getFullYear();
      const rand = Math.floor(1000 + Math.random() * 9000);
      const kodeDaftar = `REG-${year}-${rand}`;
      const noWa = formatWaNumber(payload.noWaOrtu);

      const inserted = await db.insert(pendaftaranSantri).values({
        kodeDaftar,
        tanggalDaftar: todayStr,
        namaOrtu: String(payload.namaOrtu).trim(),
        alamat: String(payload.alamat).trim(),
        noWaOrtu: noWa,
        namaAnak: String(payload.namaAnak).trim(),
        usia: String(payload.usia || "").trim(),
        sekolahKelas: String(payload.sekolahKelas || "").trim(),
        targetKelas: String(payload.targetKelas).trim(),
        terakhirNgaji: String(payload.terakhirNgaji || "").trim(),
        hafalanSaatIni: String(payload.hafalanSaatIni || "").trim(),
        statusPersetujuan: 1,
        statusTerima: "MENUNGGU",
        catatan: "",
      }).returning();

      const reg = inserted[0];
      const allStaff = await db.select().from(akunStaff);
      const waliTarget = allStaff.find((s) => s.waliKelas === reg.targetKelas);
      const namaWali = waliTarget?.nama || `Wali Kelas ${reg.targetKelas}`;

      const cfg = (await db.select().from(pengaturanBotWa).limit(1))[0];
      let notifWaStatus = "TERSIMPAN DI SIM";
      const notifMsg = `*PENDAFTARAN SANTRI BARU — ${kodeDaftar}*\n\nKepada Yth. *${namaWali}* (Kelas ${reg.targetKelas})\n\nCalon Santri: *${reg.namaAnak}*\nUsia / Sekolah: ${reg.usia || "-"} th / ${reg.sekolahKelas || "-"}\nTerakhir Ngaji: ${reg.terakhirNgaji || "-"}\nHafalan Saat Ini: ${reg.hafalanSaatIni || "-"}\n\nOrangtua/Wali: *${reg.namaOrtu}*\nNo. WA: ${reg.noWaOrtu}\nAlamat: ${reg.alamat}\nStatus Persetujuan: ✅ Sudah membaca & menyetujui peraturan.\n\n_Mohon ditindaklanjuti di Menu 10 (Pendaftaran Baru) SIM Madrasah Asmaul Husna._`;

      if (cfg && (cfg.notifDaftarBaru ?? 1) === 1 && cfg.idGrupGuru) {
        const sent = await sendWhatsAppMessage(cfg, cfg.idGrupGuru, notifMsg);
        notifWaStatus = sent ? "TERKIRIM KE GRUP GURU" : "TERSIMPAN (TOKEN WA BELUM AKTIF)";
      }

      await db.insert(pengumumanWa).values({
        tanggal: todayStr,
        pengirim: `Pendaftaran Baru (${reg.namaOrtu})`,
        sumber: "PENDAFTARAN_BARU",
        targetGrup: `GURU (Wali Kelas ${reg.targetKelas}: ${namaWali})`,
        judul: `Santri Baru: ${reg.namaAnak} (Kls ${reg.targetKelas})`,
        isiPesan: `Kode ${kodeDaftar} — ${reg.terakhirNgaji || "-"} • Hafalan: ${reg.hafalanSaatIni || "-"} • WA: ${reg.noWaOrtu}`,
        statusKirim: notifWaStatus,
      });

      return NextResponse.json({ ok: true, registration: reg, namaWali, notifWaStatus });
    }

    if (action === "TERIMA_PENDAFTARAN") {
      const rows = await db.select().from(pendaftaranSantri).where(eq(pendaftaranSantri.id, payload.id)).limit(1);
      if (rows.length === 0) return NextResponse.json({ ok: false, error: "Data pendaftaran tidak ditemukan." }, { status: 404 });
      const reg = rows[0];
      if (reg.statusTerima === "DITERIMA") {
        return NextResponse.json({ ok: false, error: "Pendaftaran ini sudah diterima sebelumnya." }, { status: 400 });
      }

      const nis = `${reg.targetKelas}-${Date.now().toString().slice(-4)}`;
      const resSantri = await db.insert(dataSantri).values({
        nis,
        nama: reg.namaAnak,
        kelas: reg.targetKelas,
        subKelas: reg.targetKelas === "A" ? (Number(reg.usia || 0) >= 7 ? "A Besar" : "A Kecil") : "Reguler",
        namaOrtu: reg.namaOrtu,
        noWaOrtu: reg.noWaOrtu,
        statusInfaqBulanIni: "BELUM",
      }).returning();

      const santriBaru = resSantri[0];
      const baseUser = await generateUniqueOrtuUsername(nis, santriBaru.id);
      const defaultPass = "123456";
      await db.insert(akunOrangtua).values({
        santriId: santriBaru.id,
        kelas: reg.targetKelas,
        username: baseUser,
        password: hashOrtuPassword(defaultPass),
        wajibGantiPassword: 1,
        isDefaultUsername: 1,
        updatedAt: getTimestampWib(),
      });

      await db.update(pendaftaranSantri).set({ statusTerima: "DITERIMA", catatan: payload.catatan || "" }).where(eq(pendaftaranSantri.id, reg.id));

      // Kirim info penerimaan ke WA orangtua jika bot aktif
      const cfg = (await db.select().from(pengaturanBotWa).limit(1))[0];
      const msg = `*ALHAMDULILLAH — PENDAFTARAN DITERIMA*\n\nAssalamu'alaikum Wr. Wb. Bapak/Ibu ${reg.namaOrtu},\nAnanda *${reg.namaAnak}* resmi diterima di *Kelas ${reg.targetKelas}* Madrasah Asmaul Husna.\n\nAkun Portal Wali Santri:\nUsername: *${baseUser}*\nPassword: *${defaultPass}*\n\nJazakumullahu Khairan.`;
      await sendWhatsAppMessage(cfg, reg.noWaOrtu, msg);

      return NextResponse.json({ ok: true, username: baseUser, password: defaultPass, nis });
    }

    if (action === "UPDATE_STATUS_PENDAFTARAN") {
      await db.update(pendaftaranSantri).set({
        statusTerima: payload.statusTerima,
        catatan: payload.catatan || "",
      }).where(eq(pendaftaranSantri.id, payload.id));
      return NextResponse.json({ ok: true });
    }

    if (action === "DELETE_PENDAFTARAN") {
      await db.delete(pendaftaranSantri).where(eq(pendaftaranSantri.id, payload.id));
      return NextResponse.json({ ok: true });
    }

    if (action === "UPDATE_STATUS_INFAQ_SANTRI") {
      const santriId = Number(payload.santriId);
      const statusBaru: "LUNAS" | "BELUM" = payload.statusInfaqBulanIni === "LUNAS" ? "LUNAS" : "BELUM";
      const bulan = String(payload.bulan || currentMonthWib).trim() || currentMonthWib;
      const rows = await db.select().from(dataSantri).where(eq(dataSantri.id, santriId)).limit(1);
      if (rows.length === 0) {
        return NextResponse.json({ ok: false, error: "Santri tidak ditemukan." }, { status: 404 });
      }
      const s = rows[0];
      const staffAll = await db.select().from(akunStaff);
      const wali = staffAll.find((st) => st.waliKelas === s.kelas);
      const defaultNominal = Number(wali?.nominalInfaq || 50000);
      const nominal = payload.nominal !== undefined && payload.nominal !== "" && payload.nominal !== null
        ? Number(payload.nominal)
        : defaultNominal;

      await upsertInfaqLog({
        santriId: s.id,
        kelas: s.kelas,
        bulan,
        status: statusBaru,
        tanggalBayar: payload.tanggalBayar || todayStr,
        nominal,
        metode: payload.metode || "Tunai",
        catatan: payload.catatan || "",
        updatedBy: payload.updatedBy || wali?.nama || "Admin / Wali Kelas",
      });

      return NextResponse.json({ ok: true, bulan, status: statusBaru });
    }

    if (action === "BULK_STATUS_INFAQ_KELAS") {
      const kelas = String(payload.kelas || "").trim();
      const statusBaru: "LUNAS" | "BELUM" = payload.statusInfaqBulanIni === "LUNAS" ? "LUNAS" : "BELUM";
      const bulan = String(payload.bulan || currentMonthWib).trim() || currentMonthWib;
      if (!kelas) {
        return NextResponse.json({ ok: false, error: "Kelas wajib ditentukan." }, { status: 400 });
      }
      const staffAll = await db.select().from(akunStaff);
      const wali = staffAll.find((st) => st.waliKelas === kelas);
      const defaultNominal = Number(payload.nominal || wali?.nominalInfaq || 50000);
      const santriKelasRows = await db.select().from(dataSantri).where(eq(dataSantri.kelas, kelas));
      const existingLogs = await db
        .select()
        .from(logInfaqSantri)
        .where(and(eq(logInfaqSantri.kelas, kelas), eq(logInfaqSantri.bulan, bulan)));

      let updatedCount = 0;
      for (const s of santriKelasRows) {
        const oldLog = existingLogs.find((l) => l.santriId === s.id);
        // Jika "Tandai Semua Lunas", jangan menimpa tanggal bayar santri yang sudah LUNAS sebelumnya
        if (statusBaru === "LUNAS" && oldLog?.status === "LUNAS" && oldLog.tanggalBayar) {
          continue;
        }
        await upsertInfaqLog({
          santriId: s.id,
          kelas: s.kelas,
          bulan,
          status: statusBaru,
          tanggalBayar: statusBaru === "LUNAS" ? (payload.tanggalBayar || todayStr) : "",
          nominal: statusBaru === "LUNAS" ? defaultNominal : 0,
          metode: statusBaru === "LUNAS" ? (payload.metode || "Tunai") : "",
          catatan: statusBaru === "LUNAS" ? (payload.catatan || "") : "",
          updatedBy: payload.updatedBy || wali?.nama || "Admin / Wali Kelas",
        });
        updatedCount++;
      }

      if (bulan === currentMonthWib && statusBaru === "BELUM") {
        await db
          .update(dataSantri)
          .set({
            statusInfaqBulanIni: "BELUM",
            tanggalBayarInfaq: "",
            nominalBayarInfaq: 0,
            metodeInfaq: "",
            catatanInfaq: "",
          })
          .where(eq(dataSantri.kelas, kelas));
      }

      return NextResponse.json({ ok: true, kelas, bulan, statusInfaqBulanIni: statusBaru, updatedCount });
    }

    if (action === "SYNC_LEGACY_INFAQ_DATE") {
      const bulan = String(payload.bulan || currentMonthWib).trim() || currentMonthWib;
      const tanggalBayar = String(payload.tanggalBayar || todayStr).trim() || todayStr;
      const kelasFilter = String(payload.kelas || "").trim().toUpperCase();
      const ids: number[] = Array.isArray(payload.santriIds)
        ? payload.santriIds.map((x: any) => Number(x)).filter((n: number) => Number.isInteger(n) && n > 0)
        : [];
      const staffAll = await db.select().from(akunStaff);
      const allSantriRows = await db.select().from(dataSantri);
      const targets = allSantriRows.filter((s) => {
        if (ids.length > 0) return ids.includes(Number(s.id));
        if (kelasFilter && kelasFilter !== "SEMUA" && s.kelas !== kelasFilter) return false;
        return s.statusInfaqBulanIni === "LUNAS" && !s.tanggalBayarInfaq;
      });
      let updatedCount = 0;
      for (const s of targets) {
        const wali = staffAll.find((st) => st.waliKelas === s.kelas);
        const defNom = Number(s.nominalBayarInfaq || wali?.nominalInfaq || 50000);
        await upsertInfaqLog({
          santriId: s.id,
          kelas: s.kelas,
          bulan,
          status: "LUNAS",
          tanggalBayar,
          nominal: defNom,
          metode: s.metodeInfaq || "Tunai",
          catatan: s.catatanInfaq || "",
          updatedBy: payload.updatedBy || wali?.nama || "Admin / Wali Kelas",
        });
        updatedCount++;
      }
      return NextResponse.json({
        ok: true,
        updatedCount,
        tanggalBayar,
        message: `${updatedCount} data lunas lama berhasil dilengkapi tanggal bayar (${tanggalBayar}).`,
      });
    }

    if (action === "KIRIM_ALERT_INFAQ_WA") {
      const cfg = (await db.select().from(pengaturanBotWa).limit(1))[0];
      const allStaff = await db.select().from(akunStaff);
      const allSantri = await db.select().from(dataSantri);
      const targetIds: number[] = Array.isArray(payload.santriIds)
        ? payload.santriIds
        : payload.santriId
        ? [payload.santriId]
        : [];
      const targets = targetIds.length > 0
        ? allSantri.filter((s) => targetIds.includes(s.id) && s.statusInfaqBulanIni !== "LUNAS")
        : allSantri.filter((s) => (!payload.kelas || s.kelas === payload.kelas) && s.statusInfaqBulanIni !== "LUNAS");

      const templateDefault = "Assalamu'alaikum Wr. Wb. Bapak/Ibu {nama_ortu}, kami mengingatkan dengan lembut bahwa infaq syahriah ananda {nama_santri} (Kelas {kelas}) sebesar Rp {nominal} untuk bulan ini belum tercatat. Pembayaran dapat ditransfer ke {bank} {rekening} a.n. {atas_nama} atau melalui QRIS di SIM Madrasah Asmaul Husna. Jazakumullahu Khairan.";
      const template = (cfg?.templateAlertInfaq || "").trim() || templateDefault;

      let sentCount = 0;
      let skippedNoWa = 0;
      let failCount = 0;
      const waLinks: { santriId: number; nama: string; noWa: string; url: string }[] = [];

      for (const s of targets) {
        const noWa = formatWaNumber(s.noWaOrtu || "");
        if (!noWa || noWa.length < 10) {
          skippedNoWa++;
          continue;
        }
        const wali = allStaff.find((st) => st.waliKelas === s.kelas);
        const nominal = Number(wali?.nominalInfaq || 50000).toLocaleString("id-ID");
        const msg = template
          .replace(/\{nama_ortu\}/g, s.namaOrtu || "Wali Santri")
          .replace(/\{nama_santri\}/g, s.nama)
          .replace(/\{kelas\}/g, s.kelas)
          .replace(/\{nominal\}/g, nominal)
          .replace(/\{bank\}/g, wali?.namaBank || "Bank Resmi")
          .replace(/\{rekening\}/g, wali?.noRekening || "-")
          .replace(/\{atas_nama\}/g, wali?.atasNama || wali?.nama || "Madrasah Asmaul Husna");

        waLinks.push({
          santriId: s.id,
          nama: s.nama,
          noWa,
          url: `https://wa.me/${noWa}?text=${encodeURIComponent(msg)}`,
        });

        const okSend = await sendWhatsAppMessage(cfg, noWa, msg);
        if (okSend) {
          sentCount++;
          await db.update(dataSantri).set({ terakhirAlertInfaq: todayStr }).where(eq(dataSantri.id, s.id));
        } else {
          failCount++;
        }
      }

      if (sentCount > 0 || waLinks.length > 0) {
        await db.insert(pengumumanWa).values({
          tanggal: todayStr,
          pengirim: payload.pengirim || "Admin / Wali Kelas",
          sumber: "ALERT_INFAQ",
          targetGrup: `${targets.length} Wali Santri Belum Lunas`,
          judul: `Pengingat Infaq (${sentCount} terkirim via Bot)`,
          isiPesan: `Total target belum lunas: ${targets.length}. Terkirim otomatis: ${sentCount}, Menunggu manual/Token WA: ${failCount}, Belum ada no WA: ${skippedNoWa}.`,
          statusKirim: sentCount > 0 ? `TERKIRIM (${sentCount})` : "SIAP KIRIM MANUAL",
        });
      }

      return NextResponse.json({
        ok: true,
        totalTarget: targets.length,
        sentCount,
        failCount,
        skippedNoWa,
        waLinks,
      });
    }

    if (action === "IMPORT_SANTRI") {
      const rows = Array.isArray(payload.rows) ? payload.rows : [];
      const kelas = String(payload.kelas || "").trim().toUpperCase();
      if (!kelas) return NextResponse.json({ ok: false, error: "Kelas tujuan wajib dipilih." }, { status: 400 });
      const access = await verifyWaliKelasAccess(payload, kelas);
      if (!access.ok) return NextResponse.json({ ok: false, error: access.error }, { status: 403 });

      const existingSantri = await db.select().from(dataSantri).where(eq(dataSantri.kelas, kelas));
      const defaultPassHash = hashOrtuPassword("123456");
      let inserted = 0;
      let updated = 0;
      let skipped = 0;

      for (const r of rows) {
        const nama = String(r.nama || "").trim();
        if (!nama) { skipped++; continue; }
        const nis = String(r.nis || "").trim().toUpperCase() || `${kelas}-${String(inserted + existingSantri.length + 1).padStart(3, "0")}`;
        const rawSubExcel = String(r.subKelas || "").trim();
        const subKelas = kelas === "A" ? normalizeSubKelasA(rawSubExcel) : (rawSubExcel || "Reguler");
        const namaOrtu = String(r.namaOrtu || "").trim() || `Wali ${nama}`;
        const noWa = formatWaNumber(String(r.noWaOrtu || ""));
        const dup = existingSantri.find((s) => s.nis.trim().toUpperCase() === nis);

        if (dup) {
          await db.update(dataSantri).set({
            nama,
            subKelas: kelas === "A" ? (subKelas || normalizeSubKelasA(dup.subKelas)) : (subKelas || dup.subKelas),
            namaOrtu: r.namaOrtu ? String(r.namaOrtu).trim() : dup.namaOrtu,
            noWaOrtu: noWa || dup.noWaOrtu,
          }).where(eq(dataSantri.id, dup.id));
          updated++;
        } else {
          const res = await db.insert(dataSantri).values({
            nis, nama, kelas, subKelas, namaOrtu, noWaOrtu: noWa, statusInfaqBulanIni: "BELUM",
          }).returning();
          const santriBaru = res[0];
          const rawUser = String(r.usernameOrtu || "").trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
          const uname = rawUser && rawUser.length >= 4
            ? await generateUniqueOrtuUsername(rawUser, santriBaru.id)
            : await generateUniqueOrtuUsername(nis, santriBaru.id);
          const rawPass = String(r.passwordOrtu || "").trim();
          const passHash = rawPass ? hashOrtuPassword(rawPass) : defaultPassHash;
          await db.insert(akunOrangtua).values({
            santriId: santriBaru.id,
            kelas,
            username: uname,
            password: passHash,
            wajibGantiPassword: 1,
            isDefaultUsername: rawUser ? 0 : 1,
            updatedAt: getTimestampWib(),
          });
          inserted++;
        }
      }
      return NextResponse.json({
        ok: true,
        inserted,
        updated,
        skipped,
        message: `Impor selesai: ${inserted} santri baru, ${updated} diperbarui, ${skipped} dilewati.`,
      });
    }

    if (action === "ADD_SANTRI") {
      const kelas = String(payload.kelas || "").trim().toUpperCase();
      const nama = String(payload.nama || "").trim();
      if (!kelas || !nama) {
        return NextResponse.json({ ok: false, error: "Kelas dan nama lengkap santri wajib diisi." }, { status: 400 });
      }
      const access = await verifyWaliKelasAccess(payload, kelas);
      if (!access.ok) return NextResponse.json({ ok: false, error: access.error }, { status: 403 });

      const existingClass = await db.select().from(dataSantri).where(eq(dataSantri.kelas, kelas));
      const nis = String(payload.nis || "").trim().toUpperCase() || `${kelas}-${String(existingClass.length + 1).padStart(3, "0")}`;
      if (existingClass.some((s) => s.nis.trim().toUpperCase() === nis)) {
        return NextResponse.json({ ok: false, error: `NIS ${nis} sudah terdaftar di Kelas ${kelas}.` }, { status: 409 });
      }

      const rawUser = String(payload.username || "").trim().toLowerCase();
      if (rawUser) {
        const uErr = validateUsernameFormat(rawUser);
        if (uErr) return NextResponse.json({ ok: false, error: uErr }, { status: 400 });
        const allOrtu = await db.select({ username: akunOrangtua.username }).from(akunOrangtua);
        if (allOrtu.some((o) => o.username.trim().toLowerCase() === rawUser)) {
          return NextResponse.json({ ok: false, error: `Username "${rawUser}" sudah dipakai akun lain.` }, { status: 409 });
        }
      }

      const res = await db.insert(dataSantri).values({
        nis, nama, kelas,
        subKelas: kelas === "A" ? normalizeSubKelasA(String(payload.subKelas || "")) : String(payload.subKelas || "Reguler").trim(),
        namaOrtu: String(payload.namaOrtu || `Wali ${nama}`).trim(),
        noWaOrtu: formatWaNumber(String(payload.noWaOrtu || "")),
        fotoUrl: String(payload.fotoUrl || "").trim(),
        statusInfaqBulanIni: "BELUM",
      }).returning();
      const santriBaru = res[0];
      const uname = rawUser || (await generateUniqueOrtuUsername(nis, santriBaru.id));
      const plainPass = String(payload.password || "").trim() || "123456";

      await db.insert(akunOrangtua).values({
        santriId: santriBaru.id,
        kelas,
        username: uname,
        password: hashOrtuPassword(plainPass),
        wajibGantiPassword: 1,
        isDefaultUsername: rawUser ? 0 : 1,
        updatedAt: getTimestampWib(),
      });

      return NextResponse.json({ ok: true, santri: santriBaru, username: uname, defaultPassword: plainPass });
    }

    if (action === "UPDATE_SANTRI_ORTU") {
      const santriId = Number(payload.santriId);
      const curRows = await db.select().from(dataSantri).where(eq(dataSantri.id, santriId)).limit(1);
      if (curRows.length === 0) {
        return NextResponse.json({ ok: false, error: "Data santri tidak ditemukan." }, { status: 404 });
      }
      const curSantri = curRows[0];
      const access = await verifyWaliKelasAccess(payload, curSantri.kelas);
      if (!access.ok) return NextResponse.json({ ok: false, error: access.error }, { status: 403 });

      const newUname = String(payload.username || "").trim().toLowerCase();
      const newPass = String(payload.password || "").trim();
      const akunRows = await db.select().from(akunOrangtua).where(eq(akunOrangtua.santriId, santriId)).limit(1);

      if (newUname) {
        const uErr = validateUsernameFormat(newUname);
        if (uErr) return NextResponse.json({ ok: false, error: uErr }, { status: 400 });
        const allOrtu = await db.select().from(akunOrangtua);
        if (allOrtu.some((o) => o.santriId !== santriId && o.username.trim().toLowerCase() === newUname)) {
          return NextResponse.json({ ok: false, error: `Username "${newUname}" sudah dipakai santri lain.` }, { status: 409 });
        }
      }

      const nextInfaqStatus = payload.statusInfaqBulanIni || curSantri.statusInfaqBulanIni;
      await db.update(dataSantri).set({
        nis: payload.nis ? String(payload.nis).trim().toUpperCase() : curSantri.nis,
        nama: String(payload.nama || curSantri.nama).trim(),
        subKelas:
          curSantri.kelas === "A"
            ? payload.subKelas !== undefined
              ? normalizeSubKelasA(String(payload.subKelas || ""))
              : normalizeSubKelasA(curSantri.subKelas)
            : String(payload.subKelas ?? curSantri.subKelas).trim(),
        namaOrtu: String(payload.namaOrtu ?? curSantri.namaOrtu).trim(),
        noWaOrtu: formatWaNumber(String(payload.noWaOrtu ?? curSantri.noWaOrtu ?? "")),
        fotoUrl: payload.fotoUrl !== undefined ? String(payload.fotoUrl || "").trim() : curSantri.fotoUrl,
        statusInfaqBulanIni: nextInfaqStatus,
      }).where(eq(dataSantri.id, santriId));

      if (payload.statusInfaqBulanIni && payload.statusInfaqBulanIni !== curSantri.statusInfaqBulanIni) {
        const staffAll = await db.select().from(akunStaff);
        const wali = staffAll.find((st) => st.waliKelas === curSantri.kelas);
        const defNom = Number(wali?.nominalInfaq || 50000);
        await upsertInfaqLog({
          santriId: curSantri.id,
          kelas: curSantri.kelas,
          bulan: currentMonthWib,
          status: nextInfaqStatus === "LUNAS" ? "LUNAS" : "BELUM",
          tanggalBayar: nextInfaqStatus === "LUNAS" ? todayStr : "",
          nominal: nextInfaqStatus === "LUNAS" ? defNom : 0,
          metode: nextInfaqStatus === "LUNAS" ? "Tunai" : "",
          catatan: curSantri.catatanInfaq || "",
          updatedBy: payload.updatedBy || wali?.nama || "Admin / Wali Kelas",
        });
      }

      if (newUname || newPass) {
        if (akunRows.length > 0) {
          const upd: any = { updatedAt: getTimestampWib() };
          if (newUname && newUname !== akunRows[0].username.toLowerCase()) {
            upd.username = newUname;
            upd.isDefaultUsername = 0;
          }
          if (newPass) {
            upd.password = hashOrtuPassword(newPass);
            upd.wajibGantiPassword = 1;
          }
          await db.update(akunOrangtua).set(upd).where(eq(akunOrangtua.santriId, santriId));
        } else {
          const fallbackUser = newUname || (await generateUniqueOrtuUsername(curSantri.nis, santriId));
          await db.insert(akunOrangtua).values({
            santriId,
            kelas: curSantri.kelas,
            username: fallbackUser,
            password: hashOrtuPassword(newPass || "123456"),
            wajibGantiPassword: 1,
            isDefaultUsername: newUname ? 0 : 1,
            updatedAt: getTimestampWib(),
          });
        }
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "SET_SUB_KELAS_A") {
      const santriId = Number(payload.santriId);
      const access = await verifyWaliKelasAccess(payload, "A");
      if (!access.ok) return NextResponse.json({ ok: false, error: access.error }, { status: 403 });
      const rows = await db.select().from(dataSantri).where(eq(dataSantri.id, santriId)).limit(1);
      if (rows.length === 0) return NextResponse.json({ ok: false, error: "Santri tidak ditemukan." }, { status: 404 });
      if (String(rows[0].kelas || "").toUpperCase() !== "A") {
        return NextResponse.json({ ok: false, error: "Pembagian A Kecil / A Besar hanya berlaku untuk Kelas A." }, { status: 400 });
      }
      const nextSub = normalizeSubKelasA(String(payload.subKelas || ""));
      await db.update(dataSantri).set({ subKelas: nextSub }).where(eq(dataSantri.id, santriId));
      return NextResponse.json({ ok: true, subKelas: nextSub });
    }

    if (action === "BULK_SET_SUB_KELAS_A") {
      const access = await verifyWaliKelasAccess(payload, "A");
      if (!access.ok) return NextResponse.json({ ok: false, error: access.error }, { status: 403 });
      const ids: number[] = Array.isArray(payload.santriIds)
        ? payload.santriIds.map((x: any) => Number(x)).filter((n: number) => Number.isInteger(n) && n > 0)
        : [];
      if (ids.length === 0) {
        return NextResponse.json({ ok: false, error: "Pilih minimal 1 santri terlebih dahulu." }, { status: 400 });
      }
      const nextSub = normalizeSubKelasA(String(payload.subKelas || ""));
      let updated = 0;
      const kelasARows = await db.select({ id: dataSantri.id }).from(dataSantri).where(eq(dataSantri.kelas, "A"));
      const validIds = new Set(kelasARows.map((r) => Number(r.id)));
      for (const id of ids) {
        if (!validIds.has(id)) continue;
        await db.update(dataSantri).set({ subKelas: nextSub }).where(eq(dataSantri.id, id));
        updated++;
      }
      return NextResponse.json({
        ok: true,
        updated,
        subKelas: nextSub,
        message: `${updated} santri Kelas A dipindahkan ke ${nextSub || "Belum Diatur"}.`,
      });
    }

    if (action === "RESET_AKUN_ORTU") {
      const santriId = Number(payload.santriId);
      const curRows = await db.select().from(dataSantri).where(eq(dataSantri.id, santriId)).limit(1);
      if (curRows.length === 0) return NextResponse.json({ ok: false, error: "Santri tidak ditemukan." }, { status: 404 });
      const s = curRows[0];
      const access = await verifyWaliKelasAccess(payload, s.kelas);
      if (!access.ok) return NextResponse.json({ ok: false, error: access.error }, { status: 403 });

      const tempPass = String(payload.customPassword || "").trim() || "123456";
      const resetUser = Boolean(payload.resetUsername);
      const akunRows = await db.select().from(akunOrangtua).where(eq(akunOrangtua.santriId, santriId)).limit(1);
      const nextUname = resetUser || akunRows.length === 0
        ? await generateUniqueOrtuUsername(s.nis, s.id)
        : akunRows[0].username;

      if (akunRows.length === 0) {
        await db.insert(akunOrangtua).values({
          santriId, kelas: s.kelas, username: nextUname,
          password: hashOrtuPassword(tempPass), wajibGantiPassword: 1, isDefaultUsername: 1, updatedAt: getTimestampWib(),
        });
      } else {
        await db.update(akunOrangtua).set({
          username: nextUname,
          password: hashOrtuPassword(tempPass),
          wajibGantiPassword: 1,
          isDefaultUsername: resetUser ? 1 : akunRows[0].isDefaultUsername,
          updatedAt: getTimestampWib(),
        }).where(eq(akunOrangtua.santriId, santriId));
      }

      return NextResponse.json({
        ok: true,
        username: nextUname,
        tempPassword: tempPass,
        message: `Akun orang tua ${s.nama} direset. Wajib ganti password saat login berikutnya.`,
      });
    }

    if (action === "UPDATE_AKUN_ORTU_MANDIRI") {
      const santriId = Number(payload.santriId);
      const currentPassword = String(payload.currentPassword || "");
      const newUsernameRaw = String(payload.newUsername || "").trim().toLowerCase();
      const newPassword = String(payload.newPassword || "");

      if (!santriId || !currentPassword) {
        return NextResponse.json({ ok: false, error: "Masukkan password saat ini untuk verifikasi." }, { status: 400 });
      }
      if (!newUsernameRaw && !newPassword) {
        return NextResponse.json({ ok: false, error: "Isi username baru atau password baru yang ingin diubah." }, { status: 400 });
      }

      const [akunRows, santriRows] = await Promise.all([
        db.select().from(akunOrangtua).where(eq(akunOrangtua.santriId, santriId)).limit(1),
        db.select().from(dataSantri).where(eq(dataSantri.id, santriId)).limit(1),
      ]);
      if (akunRows.length === 0 || santriRows.length === 0) {
        return NextResponse.json({ ok: false, error: "Akun orang tua tidak ditemukan." }, { status: 404 });
      }
      const akun = akunRows[0];
      const santri = santriRows[0];

      if (!verifyOrtuPassword(currentPassword, akun.password)) {
        return NextResponse.json({ ok: false, error: "Password saat ini tidak cocok." }, { status: 401 });
      }

      const masihDefault = akun.password === "123456" || Number(akun.wajibGantiPassword ?? 1) === 1;
      if (masihDefault && !newPassword) {
        return NextResponse.json({ ok: false, error: "Karena masih memakai password default, mohon buat password baru sekaligus." }, { status: 400 });
      }

      const upd: any = { updatedAt: getTimestampWib() };
      let finalUsername = akun.username;
      const changed: string[] = [];

      if (newUsernameRaw && newUsernameRaw !== akun.username.trim().toLowerCase()) {
        const uErr = validateUsernameFormat(newUsernameRaw);
        if (uErr) return NextResponse.json({ ok: false, error: uErr }, { status: 400 });

        const [allOrtu, allStaff] = await Promise.all([
          db.select({ id: akunOrangtua.id, username: akunOrangtua.username }).from(akunOrangtua),
          db.select({ username: akunStaff.username }).from(akunStaff),
        ]);
        const dup = allOrtu.some((o) => o.id !== akun.id && o.username.trim().toLowerCase() === newUsernameRaw)
          || allStaff.some((st) => st.username.trim().toLowerCase() === newUsernameRaw);
        if (dup) {
          return NextResponse.json({ ok: false, error: `Username "${newUsernameRaw}" sudah dipakai akun lain. Pilih username lain.` }, { status: 409 });
        }
        upd.username = newUsernameRaw;
        upd.isDefaultUsername = 0;
        finalUsername = newUsernameRaw;
        changed.push("username");
      }

      if (newPassword) {
        if (newPassword.length < 8) {
          return NextResponse.json({ ok: false, error: "Password baru minimal 8 karakter." }, { status: 400 });
        }
        if (newPassword === currentPassword) {
          return NextResponse.json({ ok: false, error: "Password baru tidak boleh sama dengan password saat ini." }, { status: 400 });
        }
        if (isWeakOrDefaultPassword(newPassword, [finalUsername, santri.nis, santri.nis.replace(/[^a-zA-Z0-9]/g, "")])) {
          return NextResponse.json({
            ok: false,
            error: "Password terlalu lemah / sama dengan NIS / username / default. Gunakan kombinasi huruf & angka minimal 8 karakter.",
          }, { status: 400 });
        }
        upd.password = hashOrtuPassword(newPassword);
        upd.wajibGantiPassword = 0;
        changed.push("password");
      }

      if (changed.length === 0) {
        return NextResponse.json({ ok: false, error: "Tidak ada perubahan dari data saat ini." }, { status: 400 });
      }

      await db.update(akunOrangtua).set(upd).where(eq(akunOrangtua.id, akun.id));
      const [fresh] = await db.select().from(akunOrangtua).where(eq(akunOrangtua.id, akun.id)).limit(1);
      const { password: _hidden, ...safeOrtu } = fresh;

      return NextResponse.json({
        ok: true,
        ortu: safeOrtu,
        message:
          changed.includes("username") && changed.includes("password")
            ? `Berhasil! Username menjadi "${finalUsername}" & password pribadi aktif.`
            : changed.includes("username")
            ? `Username berhasil diubah menjadi "${finalUsername}".`
            : "Password pribadi berhasil diperbarui!",
      });
    }

    if (action === "DELETE_SANTRI") {
      const santriId = Number(payload.santriId);
      const curRows = await db.select().from(dataSantri).where(eq(dataSantri.id, santriId)).limit(1);
      if (curRows.length > 0) {
        const access = await verifyWaliKelasAccess(payload, curRows[0].kelas);
        if (!access.ok) return NextResponse.json({ ok: false, error: access.error }, { status: 403 });
      }
      await db.delete(akunOrangtua).where(eq(akunOrangtua.santriId, santriId));
      await db.delete(presensiCapaian).where(eq(presensiCapaian.santriId, santriId));
      await db.delete(logPoinKelasB).where(eq(logPoinKelasB.santriId, santriId));
      await db.delete(logInfaqSantri).where(eq(logInfaqSantri.santriId, santriId));
      await db.delete(perolehanBintangSantri).where(eq(perolehanBintangSantri.santriId, santriId));
      await db.delete(dataSantri).where(eq(dataSantri.id, santriId));
      return NextResponse.json({ ok: true });
    }

    if (action === "UPDATE_FOTO_SANTRI") {
      const santriId = Number(payload.santriId);
      const rows = await db.select().from(dataSantri).where(eq(dataSantri.id, santriId)).limit(1);
      if (rows.length === 0) return NextResponse.json({ ok: false, error: "Santri tidak ditemukan." }, { status: 404 });
      const access = await verifyWaliKelasAccess(payload, rows[0].kelas);
      if (!access.ok) return NextResponse.json({ ok: false, error: access.error }, { status: 403 });
      const fotoUrl = String(payload.fotoUrl || "").trim();
      if (fotoUrl.length > 450000) {
        return NextResponse.json({ ok: false, error: "Ukuran foto terlalu besar. Gunakan foto lebih kecil." }, { status: 400 });
      }
      await db.update(dataSantri).set({ fotoUrl }).where(eq(dataSantri.id, santriId));
      return NextResponse.json({ ok: true });
    }

    if (action === "SAVE_KRITERIA_BINTANG") {
      const kelas = String(payload.kelas || "").trim().toUpperCase();
      const namaKriteria = String(payload.namaKriteria || "").trim();
      if (!kelas || !namaKriteria) {
        return NextResponse.json({ ok: false, error: "Kelas dan nama kriteria bintang wajib diisi." }, { status: 400 });
      }
      const access = await verifyWaliKelasAccess(payload, kelas);
      if (!access.ok) return NextResponse.json({ ok: false, error: access.error }, { status: 403 });

      const allowedTypes = ["MANUAL", "AUTO_POIN_B", "AUTO_CAPAIAN_B"];
      const tipeRaw = String(payload.tipeSumber || "MANUAL").toUpperCase();
      const tipeSumber = kelas === "B" && allowedTypes.includes(tipeRaw) ? tipeRaw : "MANUAL";

      const rowObj = {
        kelas,
        namaKriteria,
        deskripsi: String(payload.deskripsi || "").trim(),
        tipeSumber,
        ikon: String(payload.ikon || "⭐").trim() || "⭐",
        urutan: Number(payload.urutan || 1),
        aktif: payload.aktif === 0 || payload.aktif === false ? 0 : 1,
        updatedAt: getTimestampWib(),
      };
      if (payload.id) {
        await db.update(kriteriaBintangKelas).set(rowObj).where(eq(kriteriaBintangKelas.id, Number(payload.id)));
      } else {
        await db.insert(kriteriaBintangKelas).values(rowObj);
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "DELETE_KRITERIA_BINTANG") {
      const id = Number(payload.id);
      const cur = await db.select().from(kriteriaBintangKelas).where(eq(kriteriaBintangKelas.id, id)).limit(1);
      if (cur.length > 0) {
        const access = await verifyWaliKelasAccess(payload, cur[0].kelas);
        if (!access.ok) return NextResponse.json({ ok: false, error: access.error }, { status: 403 });
      }
      await db.delete(perolehanBintangSantri).where(eq(perolehanBintangSantri.kriteriaId, id));
      await db.delete(kriteriaBintangKelas).where(eq(kriteriaBintangKelas.id, id));
      return NextResponse.json({ ok: true });
    }

    if (action === "SAVE_PEROLEHAN_BINTANG") {
      const kriteriaId = Number(payload.kriteriaId);
      const curKrit = await db.select().from(kriteriaBintangKelas).where(eq(kriteriaBintangKelas.id, kriteriaId)).limit(1);
      if (curKrit.length === 0) {
        return NextResponse.json({ ok: false, error: "Kriteria bintang tidak ditemukan." }, { status: 404 });
      }
      const kelas = curKrit[0].kelas;
      const access = await verifyWaliKelasAccess(payload, kelas);
      if (!access.ok) return NextResponse.json({ ok: false, error: access.error }, { status: 403 });

      const entries: any[] = Array.isArray(payload.entries) ? payload.entries : [];
      const periode = String(payload.periode || currentMonthWib).trim();
      const updatedBy = String(payload.updatedBy || "Wali Kelas").trim();
      const nowStr = getTimestampWib();

      // Validasi santri berasal dari kelas yang sesuai
      const santriClassRows = await db.select({ id: dataSantri.id }).from(dataSantri).where(eq(dataSantri.kelas, kelas));
      const validIds = new Set(santriClassRows.map((s) => Number(s.id)));

      await db.delete(perolehanBintangSantri).where(eq(perolehanBintangSantri.kriteriaId, kriteriaId));

      const seenSantri = new Set<number>();
      let savedCount = 0;
      for (const item of entries.slice(0, 3)) {
        const sid = Number(item?.santriId || 0);
        if (!sid || !validIds.has(sid) || seenSantri.has(sid)) continue;
        seenSantri.add(sid);
        const rank = Math.max(1, Math.min(3, Number(item.peringkat || savedCount + 1)));
        const stars = Math.max(1, Math.min(5, Number(item.jumlahBintang || (rank === 1 ? 5 : rank === 2 ? 4 : 3))));
        await db.insert(perolehanBintangSantri).values({
          kriteriaId,
          kelas,
          santriId: sid,
          peringkat: rank,
          jumlahBintang: stars,
          labelNilai: String(item.labelNilai || "").trim(),
          catatan: String(item.catatan || "").trim(),
          periode,
          updatedBy,
          updatedAt: nowStr,
        });
        savedCount++;
      }

      return NextResponse.json({
        ok: true,
        savedCount,
        message:
          savedCount === 0
            ? "Pilihan manual dikosongkan (otomatis mengikuti data kelas jika mode otomatis aktif)."
            : `${savedCount} santri Bintang Kesolehan berhasil disimpan!`,
      });
    }

    if (action === "ADD_BONUS_POIN_B") {
      const santriId = Number(payload.santriId);
      const delta = Number(payload.poin || 0);
      if (!santriId || !Number.isFinite(delta) || delta === 0) {
        return NextResponse.json({ ok: false, error: "Pilih santri Kelas B dan masukkan nominal poin (tidak boleh 0)." }, { status: 400 });
      }
      const access = await verifyWaliKelasAccess(payload, "B");
      if (!access.ok) return NextResponse.json({ ok: false, error: access.error }, { status: 403 });

      const rows = await db.select().from(dataSantri).where(eq(dataSantri.id, santriId)).limit(1);
      if (rows.length === 0 || String(rows[0].kelas || "").toUpperCase() !== "B") {
        return NextResponse.json({ ok: false, error: "Santri Kelas B tidak ditemukan." }, { status: 404 });
      }
      const nextPoin = Number(rows[0].totalPoin || 0) + Math.round(delta);
      await db.update(dataSantri).set({ totalPoin: nextPoin }).where(eq(dataSantri.id, santriId));
      await db.insert(logPoinKelasB).values({
        tanggal: todayStr,
        santriId,
        hadirPlus3: 0,
        menulisPlus10: delta > 0 ? Math.round(delta) : 0,
        sholatRapihPlus5: 0,
        sholatBercandaMin10: delta < 0 ? Math.round(delta) : 0,
        bercandaBelajarMin5: 0,
        totalHariIni: Math.round(delta),
      });
      return NextResponse.json({
        ok: true,
        totalPoin: nextPoin,
        message: `Poin ${rows[0].nama} ${delta > 0 ? `+${delta}` : delta} pts (Total kini: ${nextPoin} pts).`,
      });
    }

    if (action === "SAVE_STAFF") {
      if (payload.id) {
        const updateObj: any = {
          idTugas: payload.idTugas, nama: payload.nama, role: payload.role, waliKelas: payload.waliKelas || "",
          username: payload.username.trim(), hakAksesMenu: JSON.stringify(payload.hakAksesMenu || []),
          namaBank: payload.namaBank || "", noRekening: payload.noRekening || "", atasNama: payload.atasNama || "",
          nominalInfaq: Number(payload.nominalInfaq || 50000), qrisUrl: payload.qrisUrl || "",
        };
        if (payload.password) updateObj.password = payload.password;
        await db.update(akunStaff).set(updateObj).where(eq(akunStaff.id, payload.id));
      } else {
        await db.insert(akunStaff).values({
          idTugas: payload.idTugas, nama: payload.nama, role: payload.role, waliKelas: payload.waliKelas || "",
          username: payload.username.trim(), password: payload.password || "123456",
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
      const targetId = Number(payload.staffId || 0);
      if (targetId <= 0) {
        return NextResponse.json({
          ok: false,
          error: "Belum ada akun wali kelas terdaftar di database. Buat dulu di Menu 7 → Akun Guru & Hak Akses.",
        }, { status: 400 });
      }
      await db.update(akunStaff).set({
        namaBank: payload.namaBank || "",
        noRekening: payload.noRekening || "",
        atasNama: payload.atasNama || "",
        nominalInfaq: Number(payload.nominalInfaq || 50000),
        qrisUrl: payload.qrisUrl || "",
      }).where(eq(akunStaff.id, targetId));
      return NextResponse.json({ ok: true });
    }

    if (action === "SAVE_MAPEL") {
      const nama = String(payload.nama || "").trim();
      if (!nama) return NextResponse.json({ ok: false, error: "Nama mata pelajaran wajib diisi." }, { status: 400 });
      const dataObj = {
        nama,
        singkatan: String(payload.singkatan || "").trim().toUpperCase().slice(0, 12),
        kelasTarget: String(payload.kelasTarget || "SEMUA").trim().toUpperCase(),
        aktif: payload.aktif === 0 || payload.aktif === false ? 0 : 1,
        urutan: Number(payload.urutan || 1),
      };
      if (payload.id) {
        await db.update(masterMapel).set(dataObj).where(eq(masterMapel.id, Number(payload.id)));
      } else {
        await db.insert(masterMapel).values(dataObj);
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "DELETE_MAPEL") {
      await db.delete(masterMapel).where(eq(masterMapel.id, Number(payload.id)));
      return NextResponse.json({ ok: true });
    }

    if (action === "SAVE_JADWAL") {
      const access = await verifyWaliKelasAccess(payload, String(payload.kelas || ""));
      if (!access.ok) return NextResponse.json({ ok: false, error: access.error }, { status: 403 });
      const existing = await db.select().from(jadwalKelas).where(
        and(eq(jadwalKelas.kelas, payload.kelas), eq(jadwalKelas.subKelas, payload.subKelas || "UMUM"), eq(jadwalKelas.hari, payload.hari))
      ).limit(1);
      if (existing.length > 0) {
        await db.update(jadwalKelas).set({
          materi: payload.materi,
          keteranganCustom: payload.keteranganCustom || "",
          jamMulai: payload.jamMulai || existing[0].jamMulai || "15:30",
          jamSelesai: payload.jamSelesai || existing[0].jamSelesai || "16:30",
          pengajar: payload.pengajar ?? existing[0].pengajar ?? "",
        }).where(eq(jadwalKelas.id, existing[0].id));
      } else {
        await db.insert(jadwalKelas).values({
          kelas: payload.kelas,
          subKelas: payload.subKelas || "UMUM",
          hari: payload.hari,
          materi: payload.materi,
          keteranganCustom: payload.keteranganCustom || "",
          jamMulai: payload.jamMulai || "15:30",
          jamSelesai: payload.jamSelesai || "16:30",
          pengajar: payload.pengajar || "",
          urutan: Number(payload.urutan || 1),
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "SAVE_JADWAL_SLOT") {
      const kelas = String(payload.kelas || "").trim().toUpperCase();
      const materi = String(payload.materi || "").trim();
      const hari = String(payload.hari || "").trim();
      if (!kelas || !materi || !hari) {
        return NextResponse.json({ ok: false, error: "Kelas, hari, dan nama mata pelajaran wajib diisi." }, { status: 400 });
      }
      const access = await verifyWaliKelasAccess(payload, kelas);
      if (!access.ok) return NextResponse.json({ ok: false, error: access.error }, { status: 403 });

      const slotObj = {
        kelas,
        subKelas: String(payload.subKelas || (kelas === "A" ? "A Kecil" : "UMUM")).trim(),
        hari,
        materi,
        keteranganCustom: String(payload.keteranganCustom || "").trim(),
        jamMulai: String(payload.jamMulai || "15:30").trim(),
        jamSelesai: String(payload.jamSelesai || "16:30").trim(),
        pengajar: String(payload.pengajar || "").trim(),
        urutan: Number(payload.urutan || 1),
      };
      if (payload.id) {
        await db.update(jadwalKelas).set(slotObj).where(eq(jadwalKelas.id, Number(payload.id)));
      } else {
        await db.insert(jadwalKelas).values(slotObj);
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "DELETE_JADWAL_SLOT") {
      const id = Number(payload.id);
      const cur = await db.select().from(jadwalKelas).where(eq(jadwalKelas.id, id)).limit(1);
      if (cur.length > 0) {
        const access = await verifyWaliKelasAccess(payload, cur[0].kelas);
        if (!access.ok) return NextResponse.json({ ok: false, error: access.error }, { status: 403 });
      }
      await db.delete(jadwalKelas).where(eq(jadwalKelas.id, id));
      return NextResponse.json({ ok: true });
    }

    if (action === "SAVE_DESAIN_JADWAL") {
      const kelas = String(payload.kelas || "").trim().toUpperCase();
      if (!kelas) return NextResponse.json({ ok: false, error: "Kelas wajib dipilih." }, { status: 400 });
      const access = await verifyWaliKelasAccess(payload, kelas);
      if (!access.ok) return NextResponse.json({ ok: false, error: access.error }, { status: 403 });

      const existing = await db.select().from(desainJadwalKelas).where(eq(desainJadwalKelas.kelas, kelas)).limit(1);
      const rowData = {
        kelas,
        temaId: String(payload.temaId || getDefaultTemaKelas(kelas)),
        judulPoster: String(payload.judulPoster || `Jadwal Pelajaran Kelas ${kelas}`).trim(),
        subJudulPoster: String(payload.subJudulPoster || "").trim(),
        catatanFooter: String(payload.catatanFooter || "").trim(),
        updatedAt: getTimestampWib(),
      };
      if (existing.length > 0) {
        await db.update(desainJadwalKelas).set(rowData).where(eq(desainJadwalKelas.id, existing[0].id));
      } else {
        await db.insert(desainJadwalKelas).values(rowData);
      }
      return NextResponse.json({ ok: true });
    }

    const simpanSatuPresensi = async (item: any) => {
      const {
        tanggal, santriId, kelas, statusHadir, jenisCapaian,
        iqraJilid, iqraHalaman, iqraBaris,
        quranJuz, quranSurat, quranAyat, quranList, nilai,
        doaAdab, catatanGuru, poinInput,
      } = item;
      const isMasuk = statusHadir === "Masuk";
      const isKelasB = kelas === "B";
      const isQuran = isMasuk && jenisCapaian === "Hafalan Al-Quran";

      let normalizedQuranList: { quranJuz: string; quranSurat: string; quranAyat: string; nilai: string }[] = [];
      if (isQuran) {
        if (Array.isArray(quranList) && quranList.length > 0) {
          normalizedQuranList = quranList
            .filter((q: any) => q && (q.quranSurat || q.surat))
            .map((q: any) => ({
              quranJuz: String(q.quranJuz || q.juz || "Juz 30").trim(),
              quranSurat: String(q.quranSurat || q.surat || "An-Naba").trim(),
              quranAyat: String(q.quranAyat ?? q.ayat ?? "").trim(),
              nilai: String(q.nilai || "").trim(),
            }));
        } else if (quranSurat || quranAyat) {
          normalizedQuranList = [
            {
              quranJuz: String(quranJuz || "Juz 30").trim(),
              quranSurat: String(quranSurat || "An-Naba").trim(),
              quranAyat: String(quranAyat || "").trim(),
              nilai: String(nilai || "").trim(),
            },
          ];
        }
      }

      const uniqueJuz = Array.from(new Set(normalizedQuranList.map((q) => q.quranJuz).filter(Boolean))).join(", ");
      const joinedSurat = normalizedQuranList.map((q) => q.quranSurat).filter(Boolean).join(", ");
      const summaryAyat =
        normalizedQuranList.length === 1
          ? normalizedQuranList[0].quranAyat
          : normalizedQuranList.length > 1
          ? `${normalizedQuranList.length} surat`
          : "";

      const computedNilai = !isMasuk
        ? ""
        : isQuran
        ? (String(nilai || "").trim() || computeAverageNilai(normalizedQuranList))
        : String(nilai || "").trim();

      let pHadir = 0, pMenulis = 0, pSholatRapih = 0, pSholatBercanda = 0, pBercandaBelajar = 0;
      let poinHarian = 0;
      let detailPoin = "";

      if (isKelasB && isMasuk) {
        const pi = poinInput || {};
        pHadir = 3;
        pMenulis = pi.menulis ? 10 : 0;
        pSholatRapih = pi.sholatRapih ? 5 : 0;
        pSholatBercanda = pi.sholatBercanda ? -10 : 0;
        pBercandaBelajar = pi.bercandaBelajar ? -5 : 0;
        poinHarian = pHadir + pMenulis + pSholatRapih + pSholatBercanda + pBercandaBelajar;
        detailPoin = `Hadir:${pHadir}, Menulis:${pMenulis}, SholatRapih:${pSholatRapih}, SholatBercanda:${pSholatBercanda}, BercandaBelajar:${pBercandaBelajar}`;
      }

      const recordData = {
        tanggal,
        santriId,
        kelas,
        statusHadir,
        jenisCapaian: isMasuk ? (jenisCapaian || "") : "",
        iqraJilid: isMasuk && jenisCapaian === "Iqra" ? (iqraJilid || "") : "",
        iqraHalaman: isMasuk && jenisCapaian === "Iqra" ? (iqraHalaman || "") : "",
        iqraBaris: isMasuk && jenisCapaian === "Iqra" ? (iqraBaris || "") : "",
        quranJuz: isQuran ? uniqueJuz : "",
        quranSurat: isQuran ? joinedSurat : "",
        quranAyat: isQuran ? summaryAyat : "",
        quranList: isQuran && normalizedQuranList.length > 0 ? JSON.stringify(normalizedQuranList) : "",
        nilai: computedNilai,
        doaAdab: isMasuk && (jenisCapaian === "Doa-Doa Harian" || jenisCapaian === "Materi Adab" || jenisCapaian === "Lainnya") ? (doaAdab || "") : "",
        catatanGuru: isMasuk ? (catatanGuru || "") : "",
        poinHarian: isKelasB ? poinHarian : 0,
        detailPoin: isKelasB ? detailPoin : "",
      };

      const existingRows = await db.select().from(presensiCapaian).where(
        and(eq(presensiCapaian.tanggal, tanggal), eq(presensiCapaian.santriId, santriId))
      ).orderBy(desc(presensiCapaian.id)).limit(1);

      let deltaHadir = isMasuk ? 1 : 0;
      let deltaPoin = isKelasB ? poinHarian : 0;

      if (existingRows.length > 0) {
        const old = existingRows[0];
        deltaHadir = (isMasuk ? 1 : 0) - (old.statusHadir === "Masuk" ? 1 : 0);
        deltaPoin = isKelasB ? (poinHarian - (old.poinHarian || 0)) : 0;
        await db.update(presensiCapaian).set(recordData).where(eq(presensiCapaian.id, old.id));
      } else {
        await db.insert(presensiCapaian).values(recordData);
      }

      if (isKelasB) {
        const existingLog = await db.select().from(logPoinKelasB).where(
          and(eq(logPoinKelasB.tanggal, tanggal), eq(logPoinKelasB.santriId, santriId))
        ).orderBy(desc(logPoinKelasB.id)).limit(1);
        if (isMasuk) {
          const logData = {
            tanggal, santriId,
            hadirPlus3: pHadir, menulisPlus10: pMenulis, sholatRapihPlus5: pSholatRapih,
            sholatBercandaMin10: pSholatBercanda, bercandaBelajarMin5: pBercandaBelajar,
            totalHariIni: poinHarian,
          };
          if (existingLog.length > 0) {
            await db.update(logPoinKelasB).set(logData).where(eq(logPoinKelasB.id, existingLog[0].id));
          } else {
            await db.insert(logPoinKelasB).values(logData);
          }
        } else if (existingLog.length > 0) {
          await db.delete(logPoinKelasB).where(eq(logPoinKelasB.id, existingLog[0].id));
        }
      }

      const currentSantri = await db.select().from(dataSantri).where(eq(dataSantri.id, santriId)).limit(1);
      if (currentSantri.length > 0 && (deltaHadir !== 0 || deltaPoin !== 0)) {
        const s = currentSantri[0];
        await db.update(dataSantri).set({
          totalHadir: Math.max(0, (s.totalHadir || 0) + deltaHadir),
          totalPoin: isKelasB ? ((s.totalPoin || 0) + deltaPoin) : (s.totalPoin || 0),
        }).where(eq(dataSantri.id, santriId));
      }

      return poinHarian;
    };

    if (action === "SAVE_PRESENSI_HARIAN") {
      const poinHarian = await simpanSatuPresensi(payload);
      return NextResponse.json({ ok: true, poinHarian });
    }

    if (action === "SAVE_PRESENSI_MASSAL") {
      const entries = Array.isArray(payload.entries) ? payload.entries : [];
      let savedCount = 0;
      for (const entry of entries) {
        if (!entry?.santriId || !entry?.tanggal) continue;
        await simpanSatuPresensi(entry);
        savedCount++;
      }
      return NextResponse.json({ ok: true, savedCount });
    }

    if (action === "SAVE_DOKUMENTASI") {
      await db.insert(dokumentasiKelas).values({
        tanggal: payload.tanggal, kelas: payload.kelas, judul: payload.judul, deskripsi: payload.deskripsi || "", fotoUrl: payload.fotoUrl || "",
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "SAVE_WA_CONFIG") {
      await db.update(pengaturanBotWa).set({
        provider: payload.provider || "fonnte",
        apiUrl: payload.apiUrl || "https://api.fonnte.com/send",
        apiToken: payload.apiToken || "",
        nomorAdminWa: formatWaNumber(payload.nomorAdminWa || ""),
        idGrupOrtuGuru: payload.idGrupOrtuGuru || "",
        idGrupGuru: payload.idGrupGuru || "",
        idGrupSantriRohis: payload.idGrupSantriRohis || "",
        autoAlertInfaq: payload.autoAlertInfaq ? 1 : 0,
        notifDaftarBaru: payload.notifDaftarBaru ? 1 : 0,
        templateAlertInfaq: payload.templateAlertInfaq || "",
      }).where(eq(pengaturanBotWa.id, 1));
      return NextResponse.json({ ok: true });
    }

    if (action === "TEST_WA_CONFIG") {
      const cfg = (await db.select().from(pengaturanBotWa).limit(1))[0];
      const target = formatWaNumber(cfg?.nomorAdminWa || payload.nomorAdminWa || "");
      if (!cfg?.apiToken) {
        return NextResponse.json({ ok: false, error: "API Token gateway WA belum diisi." }, { status: 400 });
      }
      if (!target) {
        return NextResponse.json({ ok: false, error: "Nomor WA Admin Master belum diisi." }, { status: 400 });
      }
      const okSend = await sendWhatsAppMessage(
        cfg,
        target,
        `*TEST KONEKSI BOT WA*\nAssalamu'alaikum! Bot WhatsApp SIM Madrasah Asmaul Husna sudah terhubung dengan baik (${todayStr}).`
      );
      if (!okSend) {
        return NextResponse.json({ ok: false, error: "Gagal mengirim pesan tes. Cek kembali Provider, Endpoint URL, dan Token API." }, { status: 500 });
      }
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
      let sentGroups = 0;
      if (cfg?.apiToken && grupIds.length > 0) {
        for (const gid of grupIds) {
          const okSend = await sendWhatsAppMessage(cfg, gid, formattedMsg);
          if (okSend) sentGroups++;
        }
      }
      const statusKirim = sentGroups > 0
        ? `TERKIRIM KE ${sentGroups}/${grupIds.length} GRUP`
        : grupIds.length > 0
        ? "TERSIMPAN (TOKEN BELUM AKTIF)"
        : "TERSIMPAN DI SIM";
      await db.insert(pengumumanWa).values({
        tanggal: todayStr,
        pengirim: payload.pengirim || "Admin Master",
        sumber: "SIM",
        targetGrup: targets.join(", "),
        judul: payload.judul,
        isiPesan: payload.isiPesan,
        statusKirim,
      });
      return NextResponse.json({ ok: true, statusKirim });
    }

    if (action === "KIRIM_ADUAN") {
      await db.insert(aduanSaran).values({
        tanggal: todayStr,
        namaPengirim: payload.namaPengirim?.trim() || "Hamba Allah (Anonim)",
        kategori: payload.kategori || "Saran",
        pesan: payload.pesan,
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
