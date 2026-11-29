import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CLINIC_LOGO_SRC } from '../components/ClinicLogo';
import {
  formatIndonesianDate,
  formatIndonesianDayDate,
  type KunjunganHarianResponse,
  type LaporanResponse,
  type Pendaftaran,
} from '../types';

let cachedLogoDataUrl: string | null = null;

async function loadClinicLogoDataUrl(): Promise<string | null> {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  if (typeof window === 'undefined') return null;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 256;
        canvas.height = img.naturalHeight || 256;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        cachedLogoDataUrl = canvas.toDataURL('image/png');
        resolve(cachedLogoDataUrl);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = CLINIC_LOGO_SRC;
  });
}

export async function exportTiketAntreanPdf(item: Pendaftaran): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [105, 148] });
  const logoDataUrl = await loadClinicLogoDataUrl();

  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', 10, 8, 13, 13);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text('KLINIK PRATAMA RAHAYU', 57, 13.5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('Bukti Pendaftaran & Nomor Antrean Poliklinik', 57, 18.5, { align: 'center' });
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('KLINIK PRATAMA RAHAYU', 52.5, 13, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text('Bukti Pendaftaran & Nomor Antrean Poliklinik', 52.5, 18.5, { align: 'center' });
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(10, 23, 95, 23);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('NOMOR ANTREAN POLI', 52.5, 30, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(15, 118, 110);
  doc.text(item.nomor_antrean, 52.5, 41, { align: 'center' });

  if (item.no_kunjungan) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `No. Urut Harian: ${item.no_kunjungan} (Ke-${item.urutan_harian ?? '-'})`,
      52.5,
      47,
      { align: 'center' }
    );
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(10, 51, 95, 51);

  doc.setTextColor(15, 23, 42);
  const rows: Array<[string, string]> = [
    ['Hari / Tgl', formatIndonesianDayDate(item.tanggal_kunjungan)],
    ['No. RM', item.no_rm ?? '-'],
    ['Nama Pasien', item.nama_pasien ?? '-'],
    ['Jenis Pasien', item.jenis_pasien === 'baru' ? 'Pasien Baru' : 'Pasien Lama'],
    ['Penjamin', item.jenis_penjamin === 'bpjs' ? 'BPJS Kesehatan' : 'Pasien Umum'],
  ];

  if (item.jenis_penjamin === 'bpjs') {
    rows.push(['No. BPJS', item.no_bpjs ?? '-']);
    rows.push(['No. Rujukan', item.no_rujukan ?? '-']);
  }

  rows.push(['Poliklinik', item.poliklinik_nama ?? '-']);
  rows.push(['Dokter', item.dokter_nama ?? '-']);

  let y = 58;
  for (const [label, value] of rows) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(label, 10, y);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    const wrapped = doc.splitTextToSize(value, 56);
    doc.text(wrapped, 39, y);
    y += wrapped.length * 4.5 + 2;
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(10, 131, 95, 131);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Harap menunggu panggilan nomor antrean di ruang tunggu.', 52.5, 137, { align: 'center' });

  doc.save(`bukti-antrean-${item.nomor_antrean}.pdf`);
}

export async function exportLaporanPdf(data: LaporanResponse, poliklinikLabel: string): Promise<void> {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const logoDataUrl = await loadClinicLogoDataUrl();

  const textStartX = logoDataUrl ? 31 : 14;
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', 14, 9, 13, 13);
  }

  // Header Klinik
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('KLINIK PRATAMA RAHAYU', textStartX, 14.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Laporan Riwayat Pendaftaran dan Rekapitulasi Kunjungan Pasien', textStartX, 20.5);

  doc.setDrawColor(203, 213, 225);
  doc.line(14, 24, 283, 24);

  // Filter info
  doc.setFontSize(9);
  const jenisLabel =
    data.filter.jenis_pasien === 'baru'
      ? 'Pasien Baru'
      : data.filter.jenis_pasien === 'lama'
        ? 'Pasien Lama'
        : 'Semua Jenis Pasien';

  const penjaminLabel =
    data.filter.jenis_penjamin === 'bpjs'
      ? 'BPJS'
      : data.filter.jenis_penjamin === 'umum'
        ? 'Umum'
        : 'Semua Penjamin';

  doc.text(
    `Periode Tanggal: ${formatIndonesianDate(data.filter.tanggal_awal)} s.d. ${formatIndonesianDate(data.filter.tanggal_akhir)}   |   Poliklinik: ${poliklinikLabel}   |   Jenis Pasien: ${jenisLabel}   |   Penjamin: ${penjaminLabel}`,
    14,
    30
  );

  doc.text(
    `Total Kunjungan: ${data.summary.total_kunjungan}   ·   Baru: ${data.summary.pasien_baru}   ·   Lama: ${data.summary.pasien_lama}   ·   Umum: ${data.summary.penjamin_umum}   ·   BPJS: ${data.summary.penjamin_bpjs}   ·   Selesai: ${data.summary.selesai}`,
    14,
    36
  );

  // Rekap Poliklinik
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Rekapitulasi per Poliklinik', 14, 44);

  autoTable(doc, {
    startY: 46,
    head: [['Kode', 'Nama Poliklinik', 'Pasien Baru', 'Pasien Lama', 'Umum', 'BPJS', 'Total Kunjungan']],
    body:
      data.rekap_poliklinik.length > 0
        ? data.rekap_poliklinik.map((r) => [
            r.kode,
            r.nama,
            String(r.baru),
            String(r.lama),
            String(r.umum),
            String(r.bpjs),
            String(r.total),
          ])
        : [['-', 'Tidak ada data pada filter ini', '0', '0', '0', '0', '0']],
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    theme: 'grid',
    margin: { left: 14, right: 14 },
  });

  const afterRekapY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 70;

  // Riwayat Pendaftaran
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Riwayat Pendaftaran Pasien', 14, afterRekapY + 8);

  autoTable(doc, {
    startY: afterRekapY + 10,
    head: [
      [
        'No',
        'Hari / Tanggal',
        'No. Urut Harian',
        'No. Antrean',
        'No. RM',
        'NIK',
        'Nama Pasien',
        'Jenis',
        'Penjamin',
        'No. BPJS / Rujukan',
        'Poliklinik',
        'Dokter',
        'Status',
      ],
    ],
    body:
      data.riwayat.length > 0
        ? data.riwayat.map((row, idx) => [
            String(idx + 1),
            formatIndonesianDayDate(row.tanggal_kunjungan),
            row.no_kunjungan ?? '-',
            row.nomor_antrean,
            row.no_rm,
            row.nik,
            row.nama_pasien,
            row.jenis_pasien === 'baru' ? 'Baru' : 'Lama',
            row.jenis_penjamin === 'bpjs' ? 'BPJS' : 'Umum',
            row.jenis_penjamin === 'bpjs' ? `${row.no_bpjs ?? '-'} / ${row.no_rujukan ?? '-'}` : '-',
            row.poliklinik_nama,
            row.dokter_nama,
            row.status.charAt(0).toUpperCase() + row.status.slice(1),
          ])
        : [['-', '-', '-', '-', '-', '-', 'Tidak ada riwayat pendaftaran', '-', '-', '-', '-', '-', '-']],
    styles: { fontSize: 7.5, cellPadding: 1.8 },
    headStyles: { fillColor: [15, 118, 110], textColor: 255 },
    theme: 'grid',
    margin: { left: 14, right: 14 },
  });

  doc.save(`laporan-kunjungan-${data.filter.tanggal_awal}_sd_${data.filter.tanggal_akhir}.pdf`);
}

export async function exportRiwayatHarianPdf(
  data: KunjunganHarianResponse,
  poliklinikLabel: string
): Promise<void> {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const logoDataUrl = await loadClinicLogoDataUrl();

  const textStartX = logoDataUrl ? 31 : 14;
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', 14, 9, 13, 13);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('KLINIK PRATAMA RAHAYU', textStartX, 14.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Data Pasien Harian dan Riwayat Kunjungan Terdaftar', textStartX, 20.5);

  doc.setDrawColor(203, 213, 225);
  doc.line(14, 24, 283, 24);

  doc.setFontSize(9);
  const periodeLabel =
    data.filter.mode === 'harian'
      ? formatIndonesianDayDate(data.filter.tanggal)
      : `${formatIndonesianDate(data.filter.tanggal_awal)} s.d. ${formatIndonesianDate(data.filter.tanggal_akhir)}`;

  doc.text(`Periode: ${periodeLabel}   |   Poliklinik: ${poliklinikLabel}`, 14, 30);
  doc.text(
    `Total Kunjungan: ${data.summary.total_kunjungan}   ·   Pasien Unik: ${data.summary.pasien_unik}   ·   Baru: ${data.summary.pasien_baru}   ·   Lama: ${data.summary.pasien_lama}   ·   Umum: ${data.summary.penjamin_umum}   ·   BPJS: ${data.summary.penjamin_bpjs}`,
    14,
    36
  );

  autoTable(doc, {
    startY: 42,
    head: [
      [
        'No',
        'Hari / Tanggal',
        'No. Urut Harian',
        'No. Antrean',
        'No. RM',
        'NIK',
        'Nama Pasien',
        'JK',
        'No. Telepon',
        'Jenis',
        'Penjamin',
        'Poliklinik',
        'Dokter',
        'Status',
      ],
    ],
    body:
      data.kunjungan.length > 0
        ? data.kunjungan.map((row, idx) => [
            String(idx + 1),
            formatIndonesianDayDate(row.tanggal_kunjungan),
            row.no_kunjungan ?? '-',
            row.nomor_antrean,
            row.no_rm,
            row.nik,
            row.nama_pasien,
            row.jenis_kelamin,
            row.no_telepon || '-',
            row.jenis_pasien === 'baru' ? 'Baru' : 'Lama',
            row.jenis_penjamin === 'bpjs' ? 'BPJS' : 'Umum',
            row.poliklinik_nama,
            row.dokter_nama,
            row.status.charAt(0).toUpperCase() + row.status.slice(1),
          ])
        : [['-', '-', '-', '-', '-', '-', 'Tidak ada data kunjungan pada filter ini', '-', '-', '-', '-', '-', '-', '-']],
    styles: { fontSize: 7.5, cellPadding: 1.8 },
    headStyles: { fillColor: [15, 118, 110], textColor: 255 },
    theme: 'grid',
    margin: { left: 14, right: 14 },
  });

  const fileSuffix =
    data.filter.mode === 'harian'
      ? data.filter.tanggal
      : `${data.filter.tanggal_awal}_sd_${data.filter.tanggal_akhir}`;
  doc.save(`data-pasien-harian-${fileSuffix}.pdf`);
}
