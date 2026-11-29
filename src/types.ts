export type UserRole = 'admin' | 'petugas';

export interface User {
  id: number;
  name: string;
  username: string;
  role: UserRole;
  aktif: number;
  has_pin?: boolean;
  created_at?: string;
}

export interface LoginProfile {
  id: number;
  name: string;
  username: string;
  role: UserRole;
  has_pin: boolean;
}

export interface Poliklinik {
  id: number;
  kode: string;
  nama: string;
  aktif: number;
}

export interface Dokter {
  id: number;
  poliklinik_id: number;
  nama: string;
  no_telepon: string;
  aktif: number;
  poliklinik_kode?: string;
  poliklinik_nama?: string;
}

export interface DokterPraktik {
  id: number;
  nama: string;
  no_telepon: string;
  poliklinik_id: number;
  hari: number;
  jam_mulai: string;
  jam_selesai: string;
}

export interface JadwalPraktik {
  id: number;
  dokter_id: number;
  hari: number;
  jam_mulai: string;
  jam_selesai: string;
  dokter_nama: string;
  poliklinik_id: number;
  poliklinik_kode: string;
  poliklinik_nama: string;
}

export type JenisPenjamin = 'umum' | 'bpjs';

export interface Pasien {
  id: number;
  no_rm: string;
  nik: string;
  no_bpjs: string | null;
  nama: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  jenis_kelamin: 'L' | 'P';
  alamat: string;
  no_telepon: string;
  created_at?: string;
}

export type QueueStatus = 'menunggu' | 'dipanggil' | 'selesai';

export interface Pendaftaran {
  id: number;
  pasien_id: number;
  poliklinik_id: number;
  dokter_id: number;
  user_id: number;
  tanggal_kunjungan: string;
  jenis_pasien: 'baru' | 'lama';
  jenis_penjamin: JenisPenjamin;
  no_rujukan: string | null;
  nomor_urut: number;
  nomor_antrean: string;
  urutan_harian?: number | null;
  no_kunjungan?: string | null;
  status: QueueStatus;
  waktu_dipanggil: string | null;
  waktu_selesai: string | null;
  no_rm?: string;
  nik?: string;
  no_bpjs?: string | null;
  nama_pasien?: string;
  poliklinik_kode?: string;
  poliklinik_nama?: string;
  dokter_nama?: string;
}

export interface PublicPoliQueue {
  id: number;
  kode: string;
  nama: string;
  sedang_dipanggil: string | null;
  jumlah_menunggu: number;
}

export interface PublicAntreanResponse {
  tanggal: string;
  updated_at: string;
  poliklinik: PublicPoliQueue[];
}

export interface DashboardResponse {
  tanggal: string;
  kpi: {
    total_hari_ini: number;
    baru_hari_ini: number;
    lama_hari_ini: number;
    umum_hari_ini: number;
    bpjs_hari_ini: number;
    antrean_menunggu: number;
    antrean_dipanggil: number;
    antrean_selesai: number;
    total_pasien: number;
    total_dokter: number;
    total_petugas: number;
  };
  per_poliklinik: Array<{
    id: number;
    kode: string;
    nama: string;
    total: number;
    menunggu: number;
    dipanggil: number;
    selesai: number;
  }>;
  recent_registrations: Array<{
    id: number;
    nomor_antrean: string;
    urutan_harian?: number | null;
    no_kunjungan?: string | null;
    jenis_pasien: 'baru' | 'lama';
    jenis_penjamin: JenisPenjamin;
    no_rujukan: string | null;
    status: QueueStatus;
    created_at: string;
    no_rm: string;
    no_bpjs: string | null;
    nama_pasien: string;
    poliklinik_nama: string;
    dokter_nama: string;
  }>;
}

export interface LaporanResponse {
  filter: {
    tanggal_awal: string;
    tanggal_akhir: string;
    poliklinik_id: number | null;
    jenis_pasien: 'baru' | 'lama' | null;
    jenis_penjamin: JenisPenjamin | null;
    periode: 'harian' | 'mingguan' | 'bulanan';
  };
  summary: {
    total_kunjungan: number;
    pasien_baru: number;
    pasien_lama: number;
    penjamin_umum: number;
    penjamin_bpjs: number;
    menunggu: number;
    dipanggil: number;
    selesai: number;
  };
  rekap_poliklinik: Array<{
    poliklinik_id: number;
    kode: string;
    nama: string;
    total: number;
    baru: number;
    lama: number;
    umum: number;
    bpjs: number;
  }>;
  rekap_periode: Array<{
    label: string;
    total: number;
    baru: number;
    lama: number;
    umum: number;
    bpjs: number;
  }>;
  riwayat: Array<{
    id: number;
    tanggal_kunjungan: string;
    nomor_antrean: string;
    urutan_harian?: number | null;
    no_kunjungan?: string | null;
    jenis_pasien: 'baru' | 'lama';
    jenis_penjamin: JenisPenjamin;
    no_rujukan: string | null;
    status: QueueStatus;
    waktu_dipanggil: string | null;
    waktu_selesai: string | null;
    no_rm: string;
    nik: string;
    no_bpjs: string | null;
    nama_pasien: string;
    jenis_kelamin: string;
    poliklinik_id: number;
    poliklinik_kode: string;
    poliklinik_nama: string;
    dokter_nama: string;
    petugas_nama: string;
  }>;
}

export interface KunjunganHarianItem {
  id: number;
  pasien_id: number;
  poliklinik_id: number;
  dokter_id: number;
  user_id: number;
  tanggal_kunjungan: string;
  nomor_urut: number;
  nomor_antrean: string;
  urutan_harian: number | null;
  no_kunjungan: string | null;
  jenis_pasien: 'baru' | 'lama';
  jenis_penjamin: JenisPenjamin;
  no_rujukan: string | null;
  status: QueueStatus;
  waktu_dipanggil: string | null;
  waktu_selesai: string | null;
  created_at: string;
  no_rm: string;
  nik: string;
  no_bpjs: string | null;
  nama_pasien: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  jenis_kelamin: 'L' | 'P';
  alamat: string;
  no_telepon: string;
  poliklinik_kode: string;
  poliklinik_nama: string;
  dokter_nama: string;
  petugas_nama: string;
}

export interface RekapHarianEntry {
  tanggal: string;
  total: number;
  baru: number;
  lama: number;
  umum: number;
  bpjs: number;
  selesai: number;
}

export interface TanggalTersediaEntry {
  tanggal: string;
  total: number;
  baru: number;
  lama: number;
}

export interface KunjunganHarianResponse {
  filter: {
    mode: 'harian' | 'rentang';
    tanggal: string;
    tanggal_awal: string;
    tanggal_akhir: string;
    poliklinik_id: number | null;
    jenis_pasien: 'baru' | 'lama' | null;
    jenis_penjamin: JenisPenjamin | null;
    status: QueueStatus | null;
    q: string;
  };
  summary: {
    total_kunjungan: number;
    pasien_unik: number;
    pasien_baru: number;
    pasien_lama: number;
    penjamin_umum: number;
    penjamin_bpjs: number;
    menunggu: number;
    dipanggil: number;
    selesai: number;
  };
  rekap_harian: RekapHarianEntry[];
  tanggal_tersedia: TanggalTersediaEntry[];
  kunjungan: KunjunganHarianItem[];
}

export interface PasienRiwayatResponse {
  pasien: Pasien;
  total_kunjungan: number;
  kunjungan: Array<Pendaftaran & { petugas_nama: string; created_at?: string }>;
}

export const HARI_MAP: Record<number, string> = {
  1: 'Senin',
  2: 'Selasa',
  3: 'Rabu',
  4: 'Kamis',
  5: 'Jumat',
  6: 'Sabtu',
  7: 'Minggu',
};

export function getTodayClinicDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function formatIndonesianDate(dateStr: string): string {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatIndonesianDayDate(dateStr: string): string {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
