import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import {
  dataSantri,
  inventaris,
  kegiatanHarianKelas,
  pengaduan,
  pengaturanTampilan,
} from '@/db/schema';
import { desc, eq } from 'drizzle-orm';
import InternalDashboardClient from '@/components/InternalDashboardClient';

export const dynamic = 'force-dynamic';

export default async function InternalPage() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('sim_staff_session')?.value;
  if (!sessionCookie) redirect('/login-staff');

  const staff = JSON.parse(sessionCookie);

  const [temaRow, santriRows, inventarisRows, pengaduanRows, kegiatanRows] = await Promise.all([
    db.select().from(pengaturanTampilan).where(eq(pengaturanTampilan.id, 1)).get(),
    db.select().from(dataSantri),
    db.select().from(inventaris),
    db.select().from(pengaduan).orderBy(desc(pengaduan.id)).limit(20),
    db.select().from(kegiatanHarianKelas).orderBy(desc(kegiatanHarianKelas.id)).limit(100),
  ]);

  const tema = temaRow || {
    warnaUtama: '#0f4c5c',
    warnaAksen: '#d4af37',
    jenisFont: 'font-sans',
    gayaLatar: 'bg-slate-50',
    urlLatarCustom: null,
  };

  return (
    <InternalDashboardClient
      tema={tema}
      staff={staff}
      santriList={santriRows}
      totalInventaris={inventarisRows.length}
      pengaduanList={pengaduanRows}
      kegiatanList={kegiatanRows}
    />
  );
}
