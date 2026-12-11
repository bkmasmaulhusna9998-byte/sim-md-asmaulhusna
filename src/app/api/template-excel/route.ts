import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const kelas = (searchParams.get('kelas') || 'A').toUpperCase();

  const rows =
    kelas === 'B'
      ? [
          {
            NAMA_SANTRI: 'Contoh Santri Kelas B',
            PRESENSI: 'HADIR',
            CAPAIAN_HARI_INI: 'Iqra 5 Hal 14',
            MENULIS_SELESAI_RAPIH: 'YA',
            SHOLAT_BERCANDA: 'TIDAK',
          },
        ]
      : [
          {
            NAMA_SANTRI: `Contoh Santri Kelas ${kelas}`,
            PRESENSI: 'HADIR',
            CAPAIAN_HARI_INI: 'Iqra 2 Hal 10',
          },
        ];

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, `KELAS_${kelas}`);

  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="Template_Input_Kelas_${kelas}.xlsx"`,
    },
  });
}
