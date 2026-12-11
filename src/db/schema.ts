import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const pengaturanSim = sqliteTable("pengaturan_sim", {
  id: integer("id").primaryKey(),
  namaMadrasah: text("nama_madrasah").default("MADRASAH ASMAUL HUSNA"),
  subJudul: text("sub_judul").default("Yayasan Pendidikan & Sosial Asmaul Husna"),
  logoUrl: text("logo_url").default(""),
  warnaUtama: text("warna_utama").default("#0F5132"),
  warnaAksen: text("warna_aksen").default("#D4AF37"),
  warnaKetiga: text("warna_ketiga").default("#0F4C5C"),
  fontFamily: text("font_family").default("Plus Jakarta Sans"),
  borderRadius: text("border_radius").default("rounded-2xl"),
  latarUmum: text("latar_umum").default("striping-gold-green"),
  latarKelasA: text("latar_kelas_a").default("tema-hijau-lembut"),
  latarKelasB: text("latar_kelas_b").default("tema-biru-emas"),
  latarKelasC: text("latar_kelas_c").default("tema-emerald-klasik"),
  linkSimMasjid: text("link_sim_masjid").default("#promosi-masjid"),
  teksPromosiMasjid: text("teks_promosi_masjid").default("Mari Dukung Program Pembangunan & Kemakmuran Masjid Asmaul Husna"),
});

export const akunStaff = sqliteTable("akun_staff", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  idTugas: text("id_tugas").notNull().unique(),
  nama: text("nama").notNull(),
  role: text("role").notNull(),
  waliKelas: text("wali_kelas").default(""),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  hakAksesMenu: text("hak_akses_menu").default('["1","2","3","4","5","6","7","8"]'),
  namaBank: text("nama_bank").default(""),
  noRekening: text("no_rekening").default(""),
  atasNama: text("atas_nama").default(""),
  nominalInfaq: integer("nominal_infaq").default(50000),
  qrisUrl: text("qris_url").default(""),
});

export const dataSantri = sqliteTable("data_santri", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nis: text("nis").notNull(),
  nama: text("nama").notNull(),
  kelas: text("kelas").notNull(),
  subKelas: text("sub_kelas").default(""),
  namaOrtu: text("nama_ortu").notNull(),
  noWaOrtu: text("no_wa_ortu").default(""),
  statusInfaqBulanIni: text("status_infaq_bulan_ini").default("BELUM"),
  totalPoin: integer("total_poin").default(0),
  totalHadir: integer("total_hadir").default(0),
});

export const akunOrangtua = sqliteTable("akun_orangtua", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  santriId: integer("santri_id").notNull(),
  kelas: text("kelas").notNull(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const jadwalKelas = sqliteTable("jadwal_kelas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kelas: text("kelas").notNull(),
  subKelas: text("sub_kelas").default("UMUM"),
  hari: text("hari").notNull(),
  materi: text("materi").notNull(),
  keteranganCustom: text("keterangan_custom").default(""),
});

export const presensiCapaian = sqliteTable("presensi_capaian", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tanggal: text("tanggal").notNull(),
  santriId: integer("santri_id").notNull(),
  kelas: text("kelas").notNull(),
  statusHadir: text("status_hadir").notNull(),
  jenisCapaian: text("jenis_capaian").default(""),
  iqraJilid: text("iqra_jilid").default(""),
  iqraHalaman: text("iqra_halaman").default(""),
  iqraBaris: text("iqra_baris").default(""),
  quranJuz: text("quran_juz").default(""),
  quranSurat: text("quran_surat").default(""),
  quranAyat: text("quran_ayat").default(""),
  doaAdab: text("doa_adab").default(""),
  catatanGuru: text("catatan_guru").default(""),
  poinHarian: integer("poin_harian").default(0),
  detailPoin: text("detail_poin").default(""),
});

export const logPoinKelasB = sqliteTable("log_poin_kelas_b", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tanggal: text("tanggal").notNull(),
  santriId: integer("santri_id").notNull(),
  hadirPlus3: integer("hadir_plus_3").default(0),
  menulisPlus10: integer("menulis_plus_10").default(0),
  sholatRapihPlus5: integer("sholat_rapih_plus_5").default(0),
  sholatBercandaMin10: integer("sholat_bercanda_min_10").default(0),
  bercandaBelajarMin5: integer("bercanda_belajar_min_5").default(0),
  totalHariIni: integer("total_hari_ini").default(0),
});

export const dokumentasiKelas = sqliteTable("dokumentasi_kelas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tanggal: text("tanggal").notNull(),
  kelas: text("kelas").notNull(),
  judul: text("judul").notNull(),
  deskripsi: text("deskripsi").default(""),
  fotoUrl: text("foto_url").default(""),
});

export const pengaturanBotWa = sqliteTable("pengaturan_bot_wa", {
  id: integer("id").primaryKey(),
  provider: text("provider").default("fonnte"),
  apiUrl: text("api_url").default("https://api.fonnte.com/send"),
  apiToken: text("api_token").default(""),
  nomorAdminWa: text("nomor_admin_wa").default(""),
  idGrupOrtuGuru: text("id_grup_ortu_guru").default(""),
  idGrupGuru: text("id_grup_guru").default(""),
  idGrupSantriRohis: text("id_grup_santri_rohis").default(""),
});

export const pengumumanWa = sqliteTable("pengumuman_wa", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tanggal: text("tanggal").notNull(),
  pengirim: text("pengirim").notNull(),
  sumber: text("sumber").default("SIM"),
  targetGrup: text("target_grup").notNull(),
  judul: text("judul").notNull(),
  isiPesan: text("isi_pesan").notNull(),
  statusKirim: text("status_kirim").default("TERKIRIM"),
});

export const aduanSaran = sqliteTable("aduan_saran", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tanggal: text("tanggal").notNull(),
  namaPengirim: text("nama_pengirim").default("Hamba Allah (Anonim)"),
  kategori: text("kategori").notNull(),
  pesan: text("pesan").notNull(),
  status: text("status").default("Belum Dibaca"),
  catatanPengurus: text("catatan_pengurus").default(""),
});

export const sarprasMadrasah = sqliteTable("sarpras_madrasah", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  namaBarang: text("nama_barang").notNull(),
  jumlah: integer("jumlah").default(1),
  kondisi: text("kondisi").default("Baik"),
});

export const infoKbm = sqliteTable("info_kbm", {
  id: integer("id").primaryKey(),
  statusKbm: text("status_kbm").default("AKTIF - KBM BERJALAN NORMAL"),
  jamBelajar: text("jam_belajar").default("15.30 - 17.30 WIB"),
  catatanHariIni: text("catatan_hari_ini").default("Mohon kehadiran santri 10 menit sebelum sholat Ashar berjamaah."),
});
