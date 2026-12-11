'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@/db';
import {
  akunOrangtua,
  akunStaff,
  capaianSantri,
  dataSantri,
  kegiatanHarianKelas,
  logBotWa,
  pengaduan,
  pengaturanInfaq,
  pengaturanTampilan,
  pengumumanKelas,
  statusInfaq,
} from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { hitungPointKelasB } from '@/lib/hitungPointKelasB';

// 1. LOGIN ORANGTUA + CEK INFAQ BULAN INI
export async function loginOrangtuaAction(formData: FormData) {
  const kelasDipilih = formData.get('kelas') as string;
  const username = (formData.get('username') as string).trim();
  const password = (formData.get('password') as string).trim();

  const akun = await db
    .select()
    .from(akunOrangtua)
    .where(and(eq(akunOrangtua.username, username), eq(akunOrangtua.password, password)))
    .get();

  if (!akun) {
    return { error: 'Username atau password tidak sesuai. Silakan periksa kembali.' };
  }

  const capaian = await db
    .select()
    .from(capaianSantri)
    .where(and(eq(capaianSantri.nama, akun.namaAnak), eq(capaianSantri.kelas, kelasDipilih)))
    .get();

  const santriData = await db
    .select()
    .from(dataSantri)
    .where(and(eq(dataSantri.nama, akun.namaAnak), eq(dataSantri.kelas, kelasDipilih)))
    .get();

  if (!capaian && !santriData) {
    return {
      error: `Data ananda ${akun.namaAnak} tidak terdaftar di Kelas ${kelasDipilih}. Silakan pilih kotak kelas yang sesuai.`,
    };
  }

  const bulanIni = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const tagihanBelum = await db
    .select()
    .from(statusInfaq)
    .where(
      and(
        eq(statusInfaq.idAkunOrangtua, akun.idAkun),
        eq(statusInfaq.bulan, bulanIni),
        eq(statusInfaq.status, 'BELUM')
      )
    )
    .get();

  return {
    success: true,
    akun: { nama: akun.nama, namaAnak: akun.namaAnak, kelas: kelasDipilih },
    capaian: capaian || {
      bacaanAlquranDanIqro: '-',
      hafalan: '-',
      nilaiUjian1: null,
      nilaiUjian2: null,
      nilaiUjian3: null,
      nilaiUjianAkhir: null,
      point: 0,
      catatan: 'Belum ada catatan capaian.',
    },
    alertInfaq: tagihanBelum
      ? `Assalamu'alaikum Bapak/Ibu ${akun.nama}, izin mengingatkan dengan penuh hormat bahwa infaq syahriah ananda ${akun.namaAnak} untuk bulan ${bulanIni} belum tercatat lunas. Apabila sudah melakukan pembayaran, mohon abaikan pemberitahuan ini atau konfirmasi kepada Admin Madrasah. Jazakumullahu khairan katsiran.`
      : null,
  };
}

// 2. LOGIN PEMBAYARAN INFAQ (MENU UMUM 4)
export async function loginPembayaranInfaqAction(formData: FormData) {
  const username = (formData.get('username') as string).trim();
  const password = (formData.get('password') as string).trim();

  const akun = await db
    .select()
    .from(akunOrangtua)
    .where(and(eq(akunOrangtua.username, username), eq(akunOrangtua.password, password)))
    .get();

  if (!akun) {
    return { error: 'Username atau password orangtua tidak ditemukan.' };
  }

  const santri = await db
    .select()
    .from(dataSantri)
    .where(eq(dataSantri.nama, akun.namaAnak))
    .get();

  const kelas = santri?.kelas || 'A';

  const rekening = await db
    .select()
    .from(pengaturanInfaq)
    .where(eq(pengaturanInfaq.kelas, kelas))
    .get();

  return {
    success: true,
    akun: { nama: akun.nama, namaAnak: akun.namaAnak },
    kelas,
    rekening: rekening || {
      namaBank: 'BSI (Bank Syariah Indonesia)',
      noRekening: 'Belum diatur oleh Admin',
      atasNama: `Bendahara Kelas ${kelas} Madrasah Asmaul Husna`,
      qrisImageUrl: '/logo-asmaul-husna.png',
      nominalBulanan: 50000,
    },
  };
}

// 3. KIRIM PENGADUAN, MASUKAN & KRITIK (MENU UMUM 3)
export async function kirimPengaduanAction(formData: FormData) {
  const namaPengirim = ((formData.get('namaPengirim') as string) || '').trim() || 'Hamba Allah (Anonim)';
  const peran = formData.get('peran') as string;
  const kategori = formData.get('kategori') as string;
  const pesan = (formData.get('pesan') as string).trim();

  if (pesan.length < 5) {
    return { error: 'Mohon tuliskan pesan masukan atau kritik dengan jelas.' };
  }

  await db.insert(pengaduan).values({
    namaPengirim,
    peran,
    kategori,
    pesan,
    tanggal: new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
  });

  revalidatePath('/');
  revalidatePath('/internal');
  return { success: 'Terima kasih. Pengaduan/masukan Anda berhasil dikirim ke pengurus Madrasah.' };
}

// 4. LOGIN INTERNAL (GURU / WALI KELAS / ADMIN / DEVELOPER)
export async function loginStaffAction(formData: FormData) {
  const username = (formData.get('username') as string).trim();
  const password = (formData.get('password') as string).trim();

  const allStaff = await db.select().from(akunStaff);
  if (allStaff.length === 0 && username === 'admin' && password === 'asmaulhusna') {
    const cookieStore = await cookies();
    cookieStore.set(
      'sim_staff_session',
      JSON.stringify({
        nama: 'Administrator Utama',
        tugas: 'DEVELOPER',
        waliKelas: null,
      }),
      { httpOnly: true, path: '/' }
    );
    redirect('/internal');
  }

  const staff = await db
    .select()
    .from(akunStaff)
    .where(and(eq(akunStaff.username, username), eq(akunStaff.password, password)))
    .get();

  if (!staff) {
    return { error: 'Username atau password staff tidak valid.' };
  }

  const cookieStore = await cookies();
  cookieStore.set(
    'sim_staff_session',
    JSON.stringify({
      nama: staff.nama,
      tugas: staff.tugas,
      waliKelas: staff.waliKelas,
    }),
    { httpOnly: true, path: '/' }
  );

  redirect('/internal');
}

export async function logoutStaffAction() {
  const cookieStore = await cookies();
  cookieStore.delete('sim_staff_session');
  redirect('/');
}

// 5A. TAMBAH NAMA SANTRI KE KELAS A / B / C
export async function tambahSantriKelasAction(formData: FormData) {
  const kelas = formData.get('kelas') as string;
  const nama = (formData.get('nama') as string).trim();
  const namaOrangtua = ((formData.get('namaOrangtua') as string) || '-').trim();

  if (!nama) return { error: 'Nama santri wajib diisi.' };

  const id = `SNT-${kelas}-${Date.now().toString().slice(-5)}`;
  await db.insert(dataSantri).values({
    id,
    nama,
    kelas,
    namaOrangtua,
  });

  revalidatePath('/');
  revalidatePath('/internal');
  return { success: `Santri "${nama}" berhasil ditambahkan ke daftar Kelas ${kelas}.` };
}

// 5B. SUB-MENU 1 (PALING DEPAN): SIMPAN PRESENSI SEKELAS SAJA (KLIK KOTAK HADIR / SAKIT / IZIN / TANPA KETERANGAN)
export async function simpanPresensiSajaAction(formData: FormData) {
  const kelas = formData.get('kelas') as string;
  const jumlahSantri = Number(formData.get('jumlahSantri') || 0);
  const tanggalHariIni = new Date().toISOString().slice(0, 10);

  if (jumlahSantri === 0) {
    return { error: `Belum ada daftar santri di Kelas ${kelas}. Tambahkan nama santri terlebih dahulu.` };
  }

  for (let i = 0; i < jumlahSantri; i++) {
    const namaSantri = formData.get(`nama_${i}`) as string;
    const presensi = (formData.get(`presensi_${i}`) as 'HADIR' | 'SAKIT' | 'IZIN' | 'ALFA') || 'HADIR';

    const existing = await db
      .select()
      .from(kegiatanHarianKelas)
      .where(
        and(
          eq(kegiatanHarianKelas.kelas, kelas),
          eq(kegiatanHarianKelas.tanggal, tanggalHariIni),
          eq(kegiatanHarianKelas.namaSantri, namaSantri)
        )
      )
      .get();

    const pointHadir = kelas === 'B' && presensi === 'HADIR' ? 3 : 0;

    if (existing) {
      const totalPointAkhir =
        kelas === 'B'
          ? (pointHadir + (existing.pointMenulis || 0) + (existing.pointSholat || 0)) * 10
          : 0;
      await db
        .update(kegiatanHarianKelas)
        .set({ presensi, pointHadir, totalPointAkhir })
        .where(eq(kegiatanHarianKelas.id, existing.id));
    } else {
      await db.insert(kegiatanHarianKelas).values({
        tanggal: tanggalHariIni,
        kelas,
        namaSantri,
        presensi,
        capaianHariIni: '-',
        pointHadir,
        pointMenulis: 0,
        pointSholat: 0,
        totalPointAkhir: kelas === 'B' ? pointHadir * 10 : 0,
      });
    }
  }

  revalidatePath('/');
  revalidatePath('/internal');
  return { success: `Presensi ${jumlahSantri} santri Kelas ${kelas} hari ini berhasil disimpan!` };
}

// 5C. SUB-MENU 2: SIMPAN CAPAIAN HARI INI (KELAS A / B / C) + POINT KHUSUS KELAS B
export async function simpanCapaianDanPointAction(formData: FormData) {
  const kelas = formData.get('kelas') as string;
  const jumlahSantri = Number(formData.get('jumlahSantri') || 0);
  const tanggalHariIni = new Date().toISOString().slice(0, 10);

  if (jumlahSantri === 0) {
    return { error: `Belum ada daftar santri di Kelas ${kelas}.` };
  }

  for (let i = 0; i < jumlahSantri; i++) {
    const namaSantri = formData.get(`nama_${i}`) as string;
    const capaianHariIni = ((formData.get(`capaian_${i}`) as string) || '').trim() || '-';
    const menulisRapih = formData.get(`rapih_${i}`) === 'on';
    const sholatBercanda = formData.get(`bercanda_${i}`) === 'on';

    const existing = await db
      .select()
      .from(kegiatanHarianKelas)
      .where(
        and(
          eq(kegiatanHarianKelas.kelas, kelas),
          eq(kegiatanHarianKelas.tanggal, tanggalHariIni),
          eq(kegiatanHarianKelas.namaSantri, namaSantri)
        )
      )
      .get();

    const presensiSaatIni = (existing?.presensi || 'HADIR') as 'HADIR' | 'SAKIT' | 'IZIN' | 'ALFA';
    const pointData =
      kelas === 'B'
        ? hitungPointKelasB({
            presensi: presensiSaatIni,
            menulisSelesaiRapih: menulisRapih,
            sholatBercanda,
          })
        : { pointHadir: 0, pointMenulis: 0, pointSholat: 0, totalPointAkhir: 0 };

    if (existing) {
      await db
        .update(kegiatanHarianKelas)
        .set({
          capaianHariIni,
          ...pointData,
        })
        .where(eq(kegiatanHarianKelas.id, existing.id));
    } else {
      await db.insert(kegiatanHarianKelas).values({
        tanggal: tanggalHariIni,
        kelas,
        namaSantri,
        presensi: presensiSaatIni,
        capaianHariIni,
        ...pointData,
      });
    }
  }

  revalidatePath('/');
  revalidatePath('/internal');
  return {
    success:
      kelas === 'B'
        ? 'Penilaian Point Kelas B & Capaian Lanjutan hari ini berhasil disimpan!'
        : `Capaian belajar Kelas ${kelas} hari ini berhasil disimpan!`,
  };
}

// 5D. SUB-MENU 3: SIMPAN FOTO KEGIATAN HARI INI & PENGUMUMAN KELAS
export async function simpanDokumentasiDanPengumumanKelasAction(formData: FormData) {
  const kelas = formData.get('kelas') as string;
  const fotoKegiatanUrl = ((formData.get('fotoKegiatanUrl') as string) || '').trim();
  const isiPengumuman = ((formData.get('isiPengumuman') as string) || '').trim();
  const tanggalHariIni = new Date().toISOString().slice(0, 10);

  if (fotoKegiatanUrl) {
    await db
      .update(kegiatanHarianKelas)
      .set({ fotoKegiatanUrl })
      .where(
        and(
          eq(kegiatanHarianKelas.kelas, kelas),
          eq(kegiatanHarianKelas.tanggal, tanggalHariIni)
        )
      );
  }

  if (isiPengumuman) {
    await db.insert(pengumumanKelas).values({
      kelas,
      tanggal: new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      isiPengumuman,
    });
  }

  revalidatePath('/');
  revalidatePath('/internal');
  return { success: `Dokumentasi foto & pengumuman Kelas ${kelas} berhasil diperbarui!` };
}

// 6. SIMPAN PENGATURAN INFAQ PER KELAS (MENU INTERNAL 6)
export async function simpanPengaturanInfaqAction(formData: FormData) {
  const kelas = formData.get('kelas') as string;
  const namaBank = formData.get('namaBank') as string;
  const noRekening = formData.get('noRekening') as string;
  const atasNama = formData.get('atasNama') as string;
  const nominalBulanan = Number(formData.get('nominalBulanan') || 50000);
  const qrisImageUrl = (formData.get('qrisImageUrl') as string) || '/logo-asmaul-husna.png';

  await db
    .insert(pengaturanInfaq)
    .values({ kelas, namaBank, noRekening, atasNama, nominalBulanan, qrisImageUrl })
    .onConflictDoUpdate({
      target: pengaturanInfaq.kelas,
      set: { namaBank, noRekening, atasNama, nominalBulanan, qrisImageUrl },
    });

  revalidatePath('/');
  revalidatePath('/internal');
  return { success: `Pengaturan Rekening & QRIS Infaq Kelas ${kelas} tersimpan.` };
}

// 7. KIRIM PENGUMUMAN BOT GRUP WA (MENU INTERNAL 5)
export async function kirimBotWaAction(formData: FormData) {
  const targetGrup = formData.get('targetGrup') as string;
  const pesan = (formData.get('pesan') as string).trim();
  if (!pesan) return { error: 'Pesan tidak boleh kosong.' };

  await db.insert(logBotWa).values({
    targetGrup,
    pesan,
    waktuKirim: new Date().toLocaleString('id-ID'),
    statusKirim: 'TERKIRIM KE ANTREAN BOT WA',
  });

  revalidatePath('/internal');
  return { success: `Pengumuman ke ${targetGrup} telah diproses oleh Bot WA.` };
}

// 8. SIMPAN TAMPILAN WARNA, FONT, LATAR DI MASTER SIM (MENU INTERNAL 7)
export async function simpanTampilanMasterAction(formData: FormData) {
  const warnaUtama = formData.get('warnaUtama') as string;
  const warnaAksen = formData.get('warnaAksen') as string;
  const jenisFont = formData.get('jenisFont') as string;
  const gayaLatar = formData.get('gayaLatar') as string;
  const urlLatarCustom = (formData.get('urlLatarCustom') as string) || null;

  await db
    .insert(pengaturanTampilan)
    .values({ id: 1, warnaUtama, warnaAksen, jenisFont, gayaLatar, urlLatarCustom })
    .onConflictDoUpdate({
      target: pengaturanTampilan.id,
      set: { warnaUtama, warnaAksen, jenisFont, gayaLatar, urlLatarCustom },
    });

  revalidatePath('/');
  revalidatePath('/internal');
  return { success: 'Tema warna, font, dan latar belakang berhasil diterapkan!' };
}

// 9. TAMBAH DATA STAFF DI MASTER SIM (MENU INTERNAL 7)
export async function tambahStaffMasterAction(formData: FormData) {
  const idTugas = formData.get('idTugas') as string;
  const nama = formData.get('nama') as string;
  const tugas = formData.get('tugas') as string;
  const waliKelas = (formData.get('waliKelas') as string) || null;
  const username = formData.get('username') as string;
  const password = formData.get('password') as string;

  await db.insert(akunStaff).values({ idTugas, nama, tugas, waliKelas, username, password });
  revalidatePath('/internal');
  return { success: `Akun ${nama} (${tugas}) berhasil ditambahkan.` };
}
