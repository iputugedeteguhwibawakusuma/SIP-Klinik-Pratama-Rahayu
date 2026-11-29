import { CalendarDays, FileDown, History, RefreshCw, RotateCcw, Search } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import ClinicLogo from '../components/ClinicLogo';
import PatientHistoryModal from '../components/PatientHistoryModal';
import { apiRequest, ApiError } from '../lib/api';
import { exportRiwayatHarianPdf, exportTiketAntreanPdf } from '../lib/pdf';
import {
  formatIndonesianDate,
  formatIndonesianDayDate,
  getTodayClinicDate,
  type KunjunganHarianItem,
  type KunjunganHarianResponse,
  type Pasien,
  type Poliklinik,
} from '../types';

interface VisitHistoryPageProps {
  token: string;
  onRegisterVisit: (pasien: Pasien) => void;
}

const STATUS_LABEL: Record<string, string> = {
  menunggu: 'Menunggu',
  dipanggil: 'Dipanggil',
  selesai: 'Selesai',
};

const STATUS_CLASS: Record<string, string> = {
  menunggu: 'text-slate-700',
  dipanggil: 'text-amber-700 font-semibold',
  selesai: 'text-emerald-700 font-medium',
};

function shiftDate(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

export default function VisitHistoryPage({ token, onRegisterVisit }: VisitHistoryPageProps) {
  const today = getTodayClinicDate();
  const [mode, setMode] = useState<'harian' | 'rentang'>('harian');
  const [tanggal, setTanggal] = useState(today);
  const [tanggalAwal, setTanggalAwal] = useState(shiftDate(today, -6));
  const [tanggalAkhir, setTanggalAkhir] = useState(today);
  const [poliklinikId, setPoliklinikId] = useState('');
  const [jenisPasien, setJenisPasien] = useState('');
  const [jenisPenjamin, setJenisPenjamin] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');

  const [polikliniks, setPolikliniks] = useState<Poliklinik[]>([]);
  const [data, setData] = useState<KunjunganHarianResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [historyPatientId, setHistoryPatientId] = useState<number | null>(null);

  useEffect(() => {
    apiRequest<{ poliklinik: Poliklinik[] }>('/master/poliklinik', { token })
      .then((res) => setPolikliniks(res.poliklinik))
      .catch(() => {});
  }, [token]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ mode });
      if (mode === 'harian') {
        params.set('tanggal', tanggal);
      } else {
        params.set('tanggal_awal', tanggalAwal);
        params.set('tanggal_akhir', tanggalAkhir);
      }
      if (poliklinikId) params.set('poliklinik_id', poliklinikId);
      if (jenisPasien) params.set('jenis_pasien', jenisPasien);
      if (jenisPenjamin) params.set('jenis_penjamin', jenisPenjamin);
      if (statusFilter) params.set('status', statusFilter);
      if (appliedQuery) params.set('q', appliedQuery);

      const res = await apiRequest<KunjunganHarianResponse>(
        `/kunjungan/harian?${params.toString()}`,
        { token }
      );
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal memuat riwayat kunjungan harian.');
    } finally {
      setLoading(false);
    }
  }, [
    mode,
    tanggal,
    tanggalAwal,
    tanggalAkhir,
    poliklinikId,
    jenisPasien,
    jenisPenjamin,
    statusFilter,
    appliedQuery,
    token,
  ]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setAppliedQuery(searchInput.trim());
  };

  const handleResetFilters = () => {
    setMode('harian');
    setTanggal(today);
    setTanggalAwal(shiftDate(today, -6));
    setTanggalAkhir(today);
    setPoliklinikId('');
    setJenisPasien('');
    setJenisPenjamin('');
    setStatusFilter('');
    setSearchInput('');
    setAppliedQuery('');
  };

  const handleDownloadPdf = () => {
    if (!data) return;
    const poliLabel = poliklinikId
      ? polikliniks.find((p) => String(p.id) === poliklinikId)?.nama ?? 'Poliklinik Terpilih'
      : 'Semua Poliklinik';
    exportRiwayatHarianPdf(data, poliLabel);
  };

  const buildTicketPayload = (row: KunjunganHarianItem) => ({
    id: row.id,
    pasien_id: row.pasien_id,
    poliklinik_id: row.poliklinik_id,
    dokter_id: row.dokter_id,
    user_id: row.user_id,
    tanggal_kunjungan: row.tanggal_kunjungan,
    jenis_pasien: row.jenis_pasien,
    jenis_penjamin: row.jenis_penjamin,
    no_rujukan: row.no_rujukan,
    nomor_urut: row.nomor_urut,
    nomor_antrean: row.nomor_antrean,
    urutan_harian: row.urutan_harian,
    no_kunjungan: row.no_kunjungan,
    status: row.status,
    waktu_dipanggil: row.waktu_dipanggil,
    waktu_selesai: row.waktu_selesai,
    no_rm: row.no_rm,
    nik: row.nik,
    no_bpjs: row.no_bpjs,
    nama_pasien: row.nama_pasien,
    poliklinik_kode: row.poliklinik_kode,
    poliklinik_nama: row.poliklinik_nama,
    dokter_nama: row.dokter_nama,
  });

  const hasActiveFilter =
    Boolean(poliklinikId || jenisPasien || jenisPenjamin || statusFilter || appliedQuery) ||
    mode === 'rentang' ||
    tanggal !== today;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <ClinicLogo className="w-11 h-11 border border-slate-200" />
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Riwayat Kunjungan &amp; Data Pasien Harian
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Pantau daftar pasien harian dan riwayat kunjungan lengkap berdasarkan seluruh pendaftaran yang telah dicatat.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Segarkan</span>
          </button>
          <button
            type="button"
            disabled={!data || loading}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <FileDown className="w-4 h-4" />
            <span>Unduh PDF</span>
          </button>
        </div>
      </div>

      {/* Filter & Date Selection Panel */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-4 border-b border-slate-200">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setMode('harian')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'harian'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Per Tanggal (Harian)
            </button>
            <button
              type="button"
              onClick={() => setMode('rentang')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'rentang'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Rentang Tanggal
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMode('harian');
                setTanggal(today);
              }}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-md whitespace-nowrap"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('harian');
                setTanggal(shiftDate(today, -1));
              }}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-md whitespace-nowrap"
            >
              Kemarin
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('rentang');
                setTanggalAwal(shiftDate(today, -6));
                setTanggalAkhir(today);
              }}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-md whitespace-nowrap"
            >
              7 Hari Terakhir
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('rentang');
                setTanggalAwal(shiftDate(today, -29));
                setTanggalAkhir(today);
              }}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-md whitespace-nowrap"
            >
              30 Hari Terakhir
            </button>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Registered Visit Dates Quick Selector */}
        {data && data.tanggal_tersedia.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-500">
              Tanggal yang memiliki data pendaftaran (klik untuk langsung melihat pasien hari tersebut):
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {data.tanggal_tersedia.map((item) => {
                const isSelected = mode === 'harian' && tanggal === item.tanggal;
                return (
                  <button
                    key={item.tanggal}
                    type="button"
                    onClick={() => {
                      setMode('harian');
                      setTanggal(item.tanggal);
                    }}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs rounded-lg border transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-teal-700 text-white border-teal-700 font-semibold'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                    <span>{formatIndonesianDayDate(item.tanggal)}</span>
                    <span
                      className={`font-mono tabular-nums ${
                        isSelected ? 'text-teal-100' : 'text-slate-500'
                      }`}
                    >
                      ({item.total})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Filter Inputs */}
        <form
          onSubmit={handleSearchSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end pt-1"
        >
          {mode === 'harian' ? (
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal Kunjungan</label>
              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          ) : (
            <>
              <div className="lg:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal Awal</label>
                <input
                  type="date"
                  required
                  value={tanggalAwal}
                  onChange={(e) => setTanggalAwal(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal Akhir</label>
                <input
                  type="date"
                  required
                  value={tanggalAkhir}
                  onChange={(e) => setTanggalAkhir(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </>
          )}

          <div className={mode === 'harian' ? 'lg:col-span-2' : 'lg:col-span-2'}>
            <label className="block text-xs font-medium text-slate-600 mb-1">Poliklinik</label>
            <select
              value={poliklinikId}
              onChange={(e) => setPoliklinikId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="">Semua Poliklinik</option>
              {polikliniks.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.kode} - {p.nama}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Jenis &amp; Penjamin</label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={jenisPasien}
                onChange={(e) => setJenisPasien(e.target.value)}
                aria-label="Filter jenis pasien"
                className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="">Semua</option>
                <option value="baru">Baru</option>
                <option value="lama">Lama</option>
              </select>
              <select
                value={jenisPenjamin}
                onChange={(e) => setJenisPenjamin(e.target.value)}
                aria-label="Filter penjamin"
                className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="">Semua</option>
                <option value="umum">Umum</option>
                <option value="bpjs">BPJS</option>
              </select>
            </div>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Status Antrean</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="">Semua Status</option>
              <option value="menunggu">Menunggu</option>
              <option value="dipanggil">Dipanggil</option>
              <option value="selesai">Selesai</option>
            </select>
          </div>

          <div className={mode === 'harian' ? 'lg:col-span-4' : 'lg:col-span-2'}>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Cari Pasien / No. RM / Urutan
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    if (e.target.value === '') setAppliedQuery('');
                  }}
                  placeholder="Nama, No. RM, NIK, No. Urut..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap"
              >
                Cari
              </button>
            </div>
          </div>
        </form>
      </section>

      {error && (
        <div className="p-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
          <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      ) : null}

      {data && (
        <>
          {/* 4-Column Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Total Kunjungan</div>
              <div className="mt-1.5 font-mono tabular-nums text-3xl font-bold text-slate-900">
                {data.summary.total_kunjungan}
              </div>
              <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
                Baru: {data.summary.pasien_baru} · Lama: {data.summary.pasien_lama}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Pasien Unik Terdaftar</div>
              <div className="mt-1.5 font-mono tabular-nums text-3xl font-bold text-teal-700">
                {data.summary.pasien_unik}
              </div>
              <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
                {data.filter.mode === 'harian'
                  ? formatIndonesianDayDate(data.filter.tanggal)
                  : `${formatIndonesianDate(data.filter.tanggal_awal)} – ${formatIndonesianDate(data.filter.tanggal_akhir)}`}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Rekap Penjamin</div>
              <div className="mt-1.5 font-mono tabular-nums text-3xl font-bold text-slate-900">
                {data.summary.penjamin_bpjs}
                <span className="text-sm font-sans font-normal text-slate-500 ml-1.5">BPJS</span>
              </div>
              <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
                Pasien Umum: {data.summary.penjamin_umum}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Kunjungan Selesai</div>
              <div className="mt-1.5 font-mono tabular-nums text-3xl font-bold text-emerald-700">
                {data.summary.selesai}
              </div>
              <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
                Menunggu: {data.summary.menunggu} · Dipanggil: {data.summary.dipanggil}
              </div>
            </div>
          </div>

          {/* Daily Summary Table when viewing a range */}
          {data.filter.mode === 'rentang' && data.rekap_harian.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    Ringkasan Data Pasien Per Hari
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pilih salah satu tanggal untuk melihat daftar pasien khusus pada hari tersebut.
                  </p>
                </div>
                <span className="text-xs text-slate-500 tabular-nums">
                  {data.rekap_harian.length} hari aktif
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                      <th className="px-5 py-3">Hari / Tanggal</th>
                      <th className="px-4 py-3 text-right">Pasien Baru</th>
                      <th className="px-4 py-3 text-right">Pasien Lama</th>
                      <th className="px-4 py-3 text-right">Umum</th>
                      <th className="px-4 py-3 text-right">BPJS</th>
                      <th className="px-4 py-3 text-right">Selesai</th>
                      <th className="px-4 py-3 text-right">Total Kunjungan</th>
                      <th className="px-5 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.rekap_harian.map((day) => (
                      <tr key={day.tanggal} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap">
                          {formatIndonesianDayDate(day.tanggal)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                          {day.baru}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                          {day.lama}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                          {day.umum}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-teal-700 font-medium">
                          {day.bpjs}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-700 font-medium">
                          {day.selesai}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {day.total}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setMode('harian');
                              setTanggal(day.tanggal);
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-md whitespace-nowrap"
                          >
                            Buka Data Harian
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Main Daily Patient & Visit History Table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  {data.filter.mode === 'harian'
                    ? `Data Pasien & Kunjungan (${formatIndonesianDayDate(data.filter.tanggal)})`
                    : `Data Pasien & Riwayat Kunjungan (${formatIndonesianDate(data.filter.tanggal_awal)} – ${formatIndonesianDate(data.filter.tanggal_akhir)})`}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Klik tombol Riwayat Pasien pada baris mana pun untuk melihat seluruh catatan kunjungan pasien tersebut dari awal terdaftar.
                </p>
              </div>
              <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
                Menampilkan {data.kunjungan.length} entri
              </span>
            </div>

            {data.kunjungan.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm text-slate-600">
                  Belum ada data pasien yang didaftarkan pada tanggal atau filter yang dipilih.
                </p>
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Tampilkan Hari Ini</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                      {data.filter.mode === 'rentang' && <th className="px-4 py-3">Hari / Tanggal</th>}
                      <th className="px-4 py-3">No. Urut Harian</th>
                      <th className="px-4 py-3">No. Antrean</th>
                      <th className="px-4 py-3">No. RM</th>
                      <th className="px-4 py-3">Data Pasien</th>
                      <th className="px-4 py-3">Jenis</th>
                      <th className="px-4 py-3">Penjamin</th>
                      <th className="px-4 py-3">Poliklinik &amp; Dokter</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.kunjungan.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/80">
                        {data.filter.mode === 'rentang' && (
                          <td className="px-4 py-3 tabular-nums text-slate-600 whitespace-nowrap">
                            {formatIndonesianDayDate(row.tanggal_kunjungan)}
                          </td>
                        )}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-mono tabular-nums font-semibold text-slate-900">
                            {row.no_kunjungan ?? '-'}
                          </div>
                          {row.urutan_harian && (
                            <div className="text-[11px] text-slate-500 tabular-nums">
                              Urutan ke-{row.urutan_harian}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums font-semibold text-teal-700 whitespace-nowrap">
                          {row.nomor_antrean}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                          {row.no_rm}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{row.nama_pasien}</div>
                          <div className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                            NIK {row.nik} · {row.jenis_kelamin} · {row.no_telepon || '-'}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                          {row.jenis_pasien === 'baru' ? 'Baru' : 'Lama'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div
                            className={
                              row.jenis_penjamin === 'bpjs'
                                ? 'font-semibold text-teal-700'
                                : 'text-slate-700'
                            }
                          >
                            {row.jenis_penjamin === 'bpjs' ? 'BPJS' : 'Umum'}
                          </div>
                          {row.jenis_penjamin === 'bpjs' && (
                            <div className="text-[11px] font-mono tabular-nums text-slate-500">
                              {row.no_bpjs ?? '-'} · {row.no_rujukan ?? '-'}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-slate-900">{row.poliklinik_nama}</div>
                          <div className="text-xs text-slate-500">{row.dokter_nama}</div>
                        </td>
                        <td className={`px-4 py-3 whitespace-nowrap ${STATUS_CLASS[row.status] ?? 'text-slate-700'}`}>
                          {STATUS_LABEL[row.status] ?? row.status}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setHistoryPatientId(row.pasien_id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-md"
                            >
                              <History className="w-3.5 h-3.5" />
                              <span>Riwayat Pasien</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => exportTiketAntreanPdf(buildTicketPayload(row))}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                              <span>Tiket</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <PatientHistoryModal
        token={token}
        pasienId={historyPatientId}
        onClose={() => setHistoryPatientId(null)}
        onRegisterVisit={onRegisterVisit}
      />
    </div>
  );
}
