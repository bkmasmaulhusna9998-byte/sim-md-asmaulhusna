import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const tahsinTahfidzLog = sqliteTable('tahsin_tahfidz_log', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  santriId: text('santri_id'),
  tanggal: text('tanggal').notNull(), // Format: YYYY-MM-DD
  namaSantri: text('nama_santri').notNull(),
  kelas: text('kelas').notNull(),
  tahsinJilid: text('tahsin_jilid'),
  tahsinHalaman: text('tahsin_halaman'),
  tahsinNilai: text('tahsin_nilai').default('A'),
  tahfidzJenis: text('tahfidz_jenis').default('Ziyadah'), // Ziyadah | Muraja'ah
  tahfidzSurahAyat: text('tahfidz_surah_ayat'),
  tahfidzNilai: text('tahfidz_nilai').default('A'),
  catatanUstadz: text('catatan_ustadz'),
  namaUstadz: text('nama_ustadz'),
  parafWali: integer('paraf_wali', { mode: 'boolean' }).default(false),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});
