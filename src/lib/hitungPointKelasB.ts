export function hitungPointKelasB(params: {
  presensi: 'HADIR' | 'IZIN' | 'SAKIT' | 'ALFA';
  menulisSelesaiRapih: boolean;
  sholatBercanda: boolean;
}) {
  const pointHadir = params.presensi === 'HADIR' ? 3 : 0;
  const pointMenulis = params.menulisSelesaiRapih ? 10 : 0;
  const pointSholat = params.sholatBercanda ? -5 : 0;
  const totalPointAkhir = (pointHadir + pointMenulis + pointSholat) * 10;

  return {
    pointHadir,
    pointMenulis,
    pointSholat,
    totalPointAkhir,
  };
}
