import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

// 1. DATA SANTRI
export const dataSantri = sqliteTable('data_santri', {
  id: text('id').primaryKey(),
  nama: text('nama').notNull(),
  kelas: text('kelas').notNull(), // 'A' | 'B' | 'C'
  namaOrangtua: text('nama_orangtua').notNull(),
});

// 2. DATA AKUN LOGIN ORANGTUA
export const akunOrangtua = sqliteTable('akun_orangtua', {
  idAkun: text('id_akun').primaryKey(),
  nama: text('nama').notNull(),
  namaAnak: text('nama_anak').notNull(),
  username: text('username').notNull().unique(),
  password: text('password').notNull(),
});

// 3. DATA GURU, ADMIN DAN DEVELOPER
export const akunStaff = sqliteTable('akun_staff', {
  idTugas: text('id_tugas').primaryKey(),
  nama: text('nama').notNull(),
  tugas: text('tugas').notNull(), // 'GURU' | 'ADMIN' | 'DEVELOPER'
  waliKelas: text('wali_kelas'), // 'A' | 'B' | 'C' | null
  username: text('username').notNull().unique(),
  password: text('password').notNull(),
});

// 4. INVENTARIS (SARPRAS)
export const inventaris = sqliteTable('inventaris', {
  idCode: text('id_code').primaryKey(),
  namaBarang: text('nama_barang').notNull(),
  sumberDana: text('sumber_dana').notNull(),
  lokasiBarang: text('lokasi_barang').notNull(),
  tahunPengadaan: integer('tahun_pengadaan').notNull(),
  barcodeQrCode: text('barcode_qr_code'),
});

// 5. CAPAIAN SANTRI KELAS A, B, C
export const capaianSantri = sqliteTable('capaian_santri', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  kelas: text('kelas').notNull(), // 'A' | 'B' | 'C'
  nama: text('nama').notNull(),
  bacaanAlquranDanIqro: text('bacaan_alquran_dan_iqro'),
  hafalan: text('hafalan'),
  nilaiUjian1: integer('nilai_ujian_1'),
  nilaiUjian2: integer('nilai_ujian_2'),
  nilaiUjian3: integer('nilai_ujian_3'),
  nilaiUjianAkhir: integer('nilai_ujian_akhir'),
  point: integer('point').default(0),
  catatan: text('catatan'),
});

// 6. PENGUMUMAN UMUM MADRASAH
export const pengumuman = sqliteTable('pengumuman', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tanggal: text('tanggal').notNull(),
  judul: text('judul').notNull(),
  isi: text('isi').notNull(),
  target: text('target').notNull(),
});

// 7. KEGIATAN HARIAN KELAS (PRESENSI, CAPAIAN, FOTO, POINT KELAS B)
export const kegiatanHarianKelas = sqliteTable('kegiatan_harian_kelas', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tanggal: text('tanggal').notNull(),
  kelas: text('kelas').notNull(), // 'A' | 'B' | 'C'
  namaSantri: text('nama_santri').notNull(),
  presensi: text('presensi').notNull(), // 'HADIR' | 'SAKIT' | 'IZIN' | 'ALFA'
  capaianHariIni: text('capaian_hari_ini'),
  fotoKegiatanUrl: text('foto_kegiatan_url'),
  pointHadir: integer('point_hadir').default(0),
  pointMenulis: integer('point_menulis').default(0),
  pointSholat: integer('point_sholat').default(0),
  totalPointAkhir: integer('total_point_akhir').default(0),
});

// 8. PENGUMUMAN KHUSUS PER KELAS
export const pengumumanKelas = sqliteTable('pengumuman_kelas', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  kelas: text('kelas').notNull(), // 'A' | 'B' | 'C'
  tanggal: text('tanggal').notNull(),
  isiPengumuman: text('isi_pengumuman').notNull(),
});

// 9. STATUS INFAQ BULANAN ORANGTUA
export const statusInfaq = sqliteTable('status_infaq', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  idAkunOrangtua: text('id_akun_orangtua').notNull(),
  namaAnak: text('nama_anak').notNull(),
  kelas: text('kelas').notNull(),
  bulan: text('bulan').notNull(),
  status: text('status').notNull(), // 'LUNAS' | 'BELUM'
  nominal: integer('nominal'),
});

// 10. PENGATURAN REKENING & QRIS INFAQ PER KELAS
export const pengaturanInfaq = sqliteTable('pengaturan_infaq', {
  kelas: text('kelas').primaryKey(), // 'A' | 'B' | 'C'
  namaBank: text('nama_bank').notNull(),
  noRekening: text('no_rekening').notNull(),
  atasNama: text('atas_nama').notNull(),
  qrisImageUrl: text('qris_image_url').notNull(),
  nominalBulanan: integer('nominal_bulanan').notNull(),
});

// 11. PENGADUAN, MASUKAN & KRITIK
export const pengaduan = sqliteTable('pengaduan', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  namaPengirim: text('nama_pengirim').notNull(),
  peran: text('peran').notNull(),
  kategori: text('kategori').notNull(),
  pesan: text('pesan').notNull(),
  tanggal: text('tanggal').notNull(),
});

// 12. PENGATURAN TAMPILAN (WARNA, FONT, LATAR)
export const pengaturanTampilan = sqliteTable('pengaturan_tampilan', {
  id: integer('id').primaryKey().default(1),
  warnaUtama: text('warna_utama').notNull().default('#0f4c5c'),
  warnaAksen: text('warna_aksen').notNull().default('#d4af37'),
  jenisFont: text('jenis_font').notNull().default('font-sans'),
  gayaLatar: text('gaya_latar').notNull().default('bg-slate-50'),
  urlLatarCustom: text('url_latar_custom'),
});

// 13. LOG BOT GRUP WHATSAPP
export const logBotWa = sqliteTable('log_bot_wa', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  targetGrup: text('target_grup').notNull(),
  pesan: text('pesan').notNull(),
  waktuKirim: text('waktu_kirim').notNull(),
  statusKirim: text('status_kirim').notNull(),
});
