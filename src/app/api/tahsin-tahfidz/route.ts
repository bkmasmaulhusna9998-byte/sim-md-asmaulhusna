import { NextResponse } from 'next/server';
import { db } from '@/db';
import { tahsinTahfidzLog } from '@/db/schema';
import { desc, eq } from 'drizzle-orm';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tanggal = searchParams.get('tanggal');
    const q = searchParams.get('q')?.trim().toLowerCase();

    const rows = tanggal
      ? await db
          .select()
          .from(tahsinTahfidzLog)
          .where(eq(tahsinTahfidzLog.tanggal, tanggal))
          .orderBy(desc(tahsinTahfidzLog.id))
          .limit(200)
      : await db
          .select()
          .from(tahsinTahfidzLog)
          .orderBy(desc(tahsinTahfidzLog.tanggal), desc(tahsinTahfidzLog.id))
          .limit(200);

    const filtered = q
      ? rows.filter(
          (r) =>
            r.namaSantri.toLowerCase().includes(q) ||
            r.kelas.toLowerCase().includes(q) ||
            (r.tahsinJilid || '').toLowerCase().includes(q) ||
            (r.tahfidzSurahAyat || '').toLowerCase().includes(q) ||
            (r.namaUstadz || '').toLowerCase().includes(q)
        )
      : rows;

    return NextResponse.json({ success: true, data: filtered });
  } catch (err) {
    console.error('GET /api/tahsin-tahfidz error:', err);
    return NextResponse.json(
      { success: false, error: 'Gagal memuat data setoran harian' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.namaSantri || !body.kelas || !body.tanggal) {
      return NextResponse.json(
        { success: false, error: 'Tanggal, Nama Santri, dan Kelas wajib diisi' },
        { status: 400 }
      );
    }

    const inserted = await db
      .insert(tahsinTahfidzLog)
      .values({
        santriId: body.santriId || null,
        tanggal: body.tanggal,
        namaSantri: String(body.namaSantri).trim(),
        kelas: String(body.kelas).trim(),
        tahsinJilid: body.tahsinJilid ? String(body.tahsinJilid).trim() : null,
        tahsinHalaman: body.tahsinHalaman ? String(body.tahsinHalaman).trim() : null,
        tahsinNilai: body.tahsinNilai || 'A',
        tahfidzJenis: body.tahfidzJenis || 'Ziyadah',
        tahfidzSurahAyat: body.tahfidzSurahAyat ? String(body.tahfidzSurahAyat).trim() : null,
        tahfidzNilai: body.tahfidzNilai || 'A',
        catatanUstadz: body.catatanUstadz ? String(body.catatanUstadz).trim() : null,
        namaUstadz: body.namaUstadz ? String(body.namaUstadz).trim() : null,
        parafWali: Boolean(body.parafWali),
      })
      .returning();

    return NextResponse.json({ success: true, data: inserted[0] }, { status: 201 });
  } catch (err) {
    console.error('POST /api/tahsin-tahfidz error:', err);
    return NextResponse.json(
      { success: false, error: 'Gagal menyimpan setoran harian' },
      { status: 500 }
    );
  }
}
