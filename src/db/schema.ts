import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const pengaturanSim = sqliteTable("pengaturan_sim", {
  id: integer("id").primaryKey(),
  namaMadrasah: text("nama_madrasah").default("MADRASAH ASMAUL HUSNA"),
  subJudul: text("sub_judul").default("Yayasan Pendidikan & Sosial Asmaul Husna"),
  alamat: text("alamat").default("Kompleks Masjid Asmaul Husna, Subang, Jawa Barat"),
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
  namaMasjid: text("nama_masjid").default("Masjid Asmaul Husna"),
  bankMasjid: text("bank_masjid").default(""),
  noRekMasjid: text("no_rek_masjid").default(""),
  atasNamaMasjid: text("atas_nama_masjid").default("DKM Masjid Asmaul Husna"),
  qrisMasjidUrl: text("qris_masjid_url").default(""),
});

export const akunStaff = sqliteTable("akun_staff", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  idTugas: text("id_tugas").notNull().unique(),
  nama: text("nama").notNull(),
  role: text("role").notNull(),
  waliKelas: text("wali_kelas").default(""),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  hakAksesMenu: text("hak_akses_menu").default('["1","2","3","4","5","6","7","8","9","10"]'),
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
  tanggalBayarInfaq: text("tanggal_bayar_infaq").default(""),
  nominalBayarInfaq: integer("nominal_bayar_infaq").default(0),
  metodeInfaq: text("metode_infaq").default(""),
  catatanInfaq: text("catatan_infaq").default(""),
  terakhirAlertInfaq: text("terakhir_alert_infaq").default(""),
  totalPoin: integer("total_poin").default(0),
  totalHadir: integer("total_hadir").default(0),
  fotoUrl: text("foto_url").default(""),
});

export const akunOrangtua = sqliteTable("akun_orangtua", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  santriId: integer("santri_id").notNull(),
  kelas: text("kelas").notNull(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  wajibGantiPassword: integer("wajib_ganti_password").default(1),
  isDefaultUsername: integer("is_default_username").default(1),
  updatedAt: text("updated_at").default(""),
});

export const jadwalKelas = sqliteTable("jadwal_kelas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kelas: text("kelas").notNull(),
  subKelas: text("sub_kelas").default("UMUM"),
  hari: text("hari").notNull(),
  materi: text("materi").notNull(),
  keteranganCustom: text("keterangan_custom").default(""),
  jamMulai: text("jam_mulai").default("15:30"),
  jamSelesai: text("jam_selesai").default("16:30"),
  pengajar: text("pengajar").default(""),
  urutan: integer("urutan").default(1),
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
  quranList: text("quran_list").default(""),
  nilai: text("nilai").default(""),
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
  autoAlertInfaq: integer("auto_alert_infaq").default(1),
  notifDaftarBaru: integer("notif_daftar_baru").default(1),
  templateAlertInfaq: text("template_alert_infaq").default("Assalamu'alaikum Wr. Wb. Bapak/Ibu {nama_ortu}, kami mengingatkan dengan lembut bahwa infaq syahriah ananda {nama_santri} (Kelas {kelas}) sebesar Rp {nominal} untuk bulan ini belum tercatat. Pembayaran dapat ditransfer ke {bank} {rekening} a.n. {atas_nama} atau melalui QRIS di SIM Madrasah Asmaul Husna. Jazakumullahu Khairan."),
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

export const acaraPhbi = sqliteTable("acara_phbi", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  judul: text("judul").notNull(),
  kategori: text("kategori").default("PHBI"),
  tanggal: text("tanggal").default(""),
  deskripsi: text("deskripsi").default(""),
  nominalSaran: integer("nominal_saran").default(25000),
  namaBank: text("nama_bank").default(""),
  noRekening: text("no_rekening").default(""),
  atasNama: text("atas_nama").default("Panitia PHBI Masjid Asmaul Husna"),
  qrisUrl: text("qris_url").default(""),
  posterUrl: text("poster_url").default("/posters/phbi-maulid-nabi.png"),
  linkTujuan: text("link_tujuan").default(""),
  urutanBanner: integer("urutan_banner").default(1),
  modeTampil: text("mode_tampil").default("cover"),
  statusAktif: text("status_aktif").default("AKTIF"),
  tampilDiBanner: integer("tampil_di_banner").default(1),
});

export const dokumenSop = sqliteTable("dokumen_sop", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  judul: text("judul").notNull(),
  kategori: text("kategori").default("Tata Tertib"),
  isi: text("isi").notNull(),
  urutan: integer("urutan").default(1),
  filePdfUrl: text("file_pdf_url").default(""),
  statusPublish: text("status_publish").default("PUBLISHED"),
  updatedAt: text("updated_at").default(""),
});

export const pendaftaranSantri = sqliteTable("pendaftaran_santri", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kodeDaftar: text("kode_daftar").notNull().unique(),
  tanggalDaftar: text("tanggal_daftar").notNull(),
  namaOrtu: text("nama_ortu").notNull(),
  alamat: text("alamat").notNull(),
  noWaOrtu: text("no_wa_ortu").notNull(),
  namaAnak: text("nama_anak").notNull(),
  usia: text("usia").default(""),
  sekolahKelas: text("sekolah_kelas").default(""),
  targetKelas: text("target_kelas").notNull(),
  terakhirNgaji: text("terakhir_ngaji").default(""),
  hafalanSaatIni: text("hafalan_saat_ini").default(""),
  statusPersetujuan: integer("status_persetujuan").default(1),
  statusTerima: text("status_terima").default("MENUNGGU"),
  catatan: text("catatan").default(""),
});

export const logInfaqSantri = sqliteTable("log_infaq_santri", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  santriId: integer("santri_id").notNull(),
  kelas: text("kelas").notNull(),
  bulan: text("bulan").notNull(), // YYYY-MM
  status: text("status").default("LUNAS"), // LUNAS | BELUM
  tanggalBayar: text("tanggal_bayar").default(""), // YYYY-MM-DD
  nominal: integer("nominal").default(0),
  metode: text("metode").default("Tunai"), // Tunai | Transfer | QRIS
  catatan: text("catatan").default(""),
  updatedBy: text("updated_by").default(""),
  updatedAt: text("updated_at").default(""),
});
export const masterMapel = sqliteTable("master_mapel", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nama: text("nama").notNull(),
  singkatan: text("singkatan").default(""),
  kelasTarget: text("kelas_target").default("SEMUA"),
  aktif: integer("aktif").default(1),
  urutan: integer("urutan").default(1),
});

export const desainJadwalKelas = sqliteTable("desain_jadwal_kelas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kelas: text("kelas").notNull().unique(),
  temaId: text("tema_id").default("ceria-sage"),
  judulPoster: text("judul_poster").default(""),
  subJudulPoster: text("sub_judul_poster").default(""),
  catatanFooter: text("catatan_footer").default(""),
  updatedAt: text("updated_at").default(""),
});
export const kriteriaBintangKelas = sqliteTable("kriteria_bintang_kelas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kelas: text("kelas").notNull(), // A | B | C
  namaKriteria: text("nama_kriteria").notNull(),
  deskripsi: text("deskripsi").default(""),
  tipeSumber: text("tipe_sumber").default("MANUAL"), // MANUAL | AUTO_POIN_B | AUTO_CAPAIAN_B
  ikon: text("ikon").default("⭐"),
  urutan: integer("urutan").default(1),
  aktif: integer("aktif").default(1),
  updatedAt: text("updated_at").default(""),
});

export const perolehanBintangSantri = sqliteTable("perolehan_bintang_santri", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kriteriaId: integer("kriteria_id").notNull(),
  kelas: text("kelas").notNull(),
  santriId: integer("santri_id").notNull(),
  peringkat: integer("peringkat").default(1), // 1 | 2 | 3
  jumlahBintang: integer("jumlah_bintang").default(5),
  labelNilai: text("label_nilai").default(""),
  catatan: text("catatan").default(""),
  periode: text("periode").default(""),
  updatedBy: text("updated_by").default(""),
  updatedAt: text("updated_at").default(""),
});
