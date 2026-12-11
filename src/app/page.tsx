import { db } from '@/db';
import {
  dataSantri,
  inventaris,
  kegiatanHarianKelas,
  pengaturanTampilan,
  pengumuman,
  pengumumanKelas,
} from '@/db/schema';
import { desc, eq } from 'drizzle-orm';
import PublicDashboardClient from '@/components/PublicDashboardClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const todayStr = new Date().toISOString().slice(0, 10);

  const [
    temaRow,
    santriRows,
    inventarisRows,
    pengumumanRows,
    kehadiranRows,
    pengumumanKelasRows,
  ] = await Promise.all([
    db.select().from(pengaturanTampilan).where(eq(pengaturanTampilan.id, 1)).get(),
    db.select().from(dataSantri),
    db.select().from(inventaris),
    db.select().from(pengumuman).orderBy(desc(pengumuman.id)).limit(5),
    db.select().from(kegiatanHarianKelas).where(eq(kegiatanHarianKelas.tanggal, todayStr)),
    db.select().from(pengumumanKelas).orderBy(desc(pengumumanKelas.id)).limit(10),
  ]);

  const tema = temaRow || {
    warnaUtama: '#0f4c5c',
    warnaAksen: '#d4af37',
    jenisFont: 'font-sans',
    gayaLatar: 'bg-slate-50',
    urlLatarCustom: null,
  };

  const hariIni = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <PublicDashboardClient
      tema={tema}
      hariIni={hariIni}
      totalSantri={santriRows.length}
      totalInventaris={inventarisRows.length}
      pengumumanList={pengumumanRows}
      kehadiranHariIni={kehadiranRows}
      pengumumanKelasList={pengumumanKelasRows}
    />
  );
}
