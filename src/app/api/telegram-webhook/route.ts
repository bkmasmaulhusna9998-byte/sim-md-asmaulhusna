import { NextResponse } from 'next/server';
import { db } from '@/db';
import { kegiatanHarianKelas } from '@/db/schema';
import { hitungPointKelasB } from '@/lib/hitungPointKelasB';

export async function POST(req: Request) {
  const body = await req.json();
  const text: string = body?.message?.text || '';

  if (text.startsWith('/input ')) {
    const parts = text.replace('/input ', '').split('|').map((s) => s.trim());
    const [kelasRaw, namaSantri, presensiRaw, capaianHariIni, rapihRaw, bercandaRaw] = parts;
    const kelas = (kelasRaw || 'A').toUpperCase();
    const presensi = (presensiRaw?.toUpperCase() || 'HADIR') as 'HADIR' | 'IZIN' | 'SAKIT' | 'ALFA';

    let pointData = { pointHadir: 0, pointMenulis: 0, pointSholat: 0, totalPointAkhir: 0 };
    if (kelas === 'B') {
      pointData = hitungPointKelasB({
        presensi,
        menulisSelesaiRapih: rapihRaw?.toUpperCase() === 'YA',
        sholatBercanda: bercandaRaw?.toUpperCase() === 'YA',
      });
    }

    await db.insert(kegiatanHarianKelas).values({
      tanggal: new Date().toISOString().slice(0, 10),
      kelas,
      namaSantri,
      presensi,
      capaianHariIni: capaianHariIni || '-',
      ...pointData,
    });
  }

  return NextResponse.json({ ok: true });
}
