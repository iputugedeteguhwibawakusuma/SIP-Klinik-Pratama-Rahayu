import { FileDown, Filter } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import ClinicLogo from '../components/ClinicLogo';
import { apiRequest, ApiError } from '../lib/api';
import { exportLaporanPdf } from '../lib/pdf';
import {
  formatIndonesianDate,
  formatIndonesianDayDate,
  getTodayClinicDate,
  type LaporanResponse,
  type Poliklinik,
} from '../types';

interface ReportsPageProps {
  token: string;
}

function getThirtyDaysAgo(todayStr: string): string {
  const [y, m, d] = todayStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() - 30);
  return dt.toISOString().slice(0, 10);
}

export default function ReportsPage({ token }: ReportsPageProps) {
  const today = getTodayClinicDate();
  const [tanggalAwal, setTanggalAwal] = useState(getThirtyDaysAgo(today));
  const [tanggalAkhir, setTanggalAkhir] = useState(today);
  const [poliklinikId, setPoliklinikId] = useState('');
  const [jenisPasien, setJenisPasien] = useState('');
  const [jenisPenjamin, setJenisPenjamin] = useState('');
  const [periode, setPeriode] = useState<'harian' | 'mingguan' | 'bulanan'>('harian');

  const [polikliniks, setPolikliniks] = useState<Poliklinik[]>([]);
  const [data, setData] = useState<LaporanResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ poliklinik: Poliklinik[] }>('/poliklinik', { token })
      .then((res) => setPolikliniks(res.poliklinik))
      .catch(() => {});
  }, [token]);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        tanggal_awal: tanggalAwal,
        tanggal_akhir: tanggalAkhir,
        periode,
      });
      if (poliklinikId) params.set('poliklinik_id', poliklinikId);
      if (jenisPasien) params.set('jenis_pasien', jenisPasien);
      if (jenisPenjamin) params.set('jenis_penjamin', jenisPenjamin);

      const res = await apiRequest<LaporanResponse>(`/laporan?${params.toString()}`, { token });
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal memuat laporan kunjungan.');
    } finally {
      setLoading(false);
    }
  }, [tanggalAwal, tanggalAkhir, poliklinikId, jenisPasien, jenisPenjamin, periode, token]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleFilterSubmit = (e: FormEvent) => {
    e.preventDefault();
    fetchReport();
  };

  const handleDownloadPdf = () => {
    if (!data) return;
    const poliLabel = poliklinikId
      ? polikliniks.find((p) => String(p.id) === poliklinikId)?.nama ?? 'Poliklinik Terpilih'
      : 'Semua Poliklinik';
    exportLaporanPdf(data, poliLabel);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <ClinicLogo className="w-11 h-11 border border-slate-200" />
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Laporan Riwayat dan Kunjungan Pasien
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Rekapitulasi kunjungan harian, mingguan, dan bulanan beserta riwayat pendaftaran.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!data || loading}
          onClick={handleDownloadPdf}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap self-start"
        >
          <FileDown className="w-4 h-4" />
          <span>Unduh Laporan PDF</span>
        </button>
      </div>

      {/* Filter Form */}
      <form
        onSubmit={handleFilterSubmit}
        className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-4 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal Awal</label>
          <input
            type="date"
            required
            value={tanggalAwal}
            onChange={(e) => setTanggalAwal(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal Akhir</label>
          <input
            type="date"
            required
            value={tanggalAkhir}
            onChange={(e) => setTanggalAkhir(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div>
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

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Jenis Pasien</label>
          <select
            value={jenisPasien}
            onChange={(e) => setJenisPasien(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="">Semua</option>
            <option value="baru">Pasien Baru</option>
            <option value="lama">Pasien Lama</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Jenis Penjamin</label>
          <select
            value={jenisPenjamin}
            onChange={(e) => setJenisPenjamin(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="">Semua</option>
            <option value="umum">Umum</option>
            <option value="bpjs">BPJS</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Rekap Periode</label>
          <select
            value={periode}
            onChange={(e) => setPeriode(e.target.value as 'harian' | 'mingguan' | 'bulanan')}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="harian">Harian</option>
            <option value="mingguan">Mingguan</option>
            <option value="bulanan">Bulanan</option>
          </select>
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
        >
          <Filter className="w-4 h-4" />
          <span>Terapkan</span>
        </button>
      </form>

      {error && (
        <div className="p-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl">
          {error}
        </div>
      )}

      {data && (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Total Kunjungan</div>
              <div className="mt-1.5 font-mono tabular-nums text-3xl font-bold text-slate-900">
                {data.summary.total_kunjungan}
              </div>
              <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
                Umum: {data.summary.penjamin_umum} · BPJS: {data.summary.penjamin_bpjs}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Pasien Baru</div>
              <div className="mt-1.5 font-mono tabular-nums text-3xl font-bold text-teal-700">
                {data.summary.pasien_baru}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Pasien Lama</div>
              <div className="mt-1.5 font-mono tabular-nums text-3xl font-bold text-slate-900">
                {data.summary.pasien_lama}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Kunjungan Selesai</div>
              <div className="mt-1.5 font-mono tabular-nums text-3xl font-bold text-emerald-700">
                {data.summary.selesai}
              </div>
            </div>
          </div>

          {/* 2-Column Aggregation Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Rekapitulasi per Poliklinik
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                      <th className="px-4 py-2.5">Poliklinik</th>
                      <th className="px-3 py-2.5 text-right">Baru</th>
                      <th className="px-3 py-2.5 text-right">Lama</th>
                      <th className="px-3 py-2.5 text-right">Umum</th>
                      <th className="px-3 py-2.5 text-right">BPJS</th>
                      <th className="px-4 py-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.rekap_poliklinik.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-6 text-center text-slate-500">
                          Tidak ada data pada filter yang dipilih.
                        </td>
                      </tr>
                    ) : (
                      data.rekap_poliklinik.map((r) => (
                        <tr key={r.poliklinik_id}>
                          <td className="px-4 py-2.5 font-medium text-slate-900">
                            <span className="font-mono text-xs text-slate-500 mr-1.5">
                              [{r.kode}]
                            </span>
                            {r.nama}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                            {r.baru}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                            {r.lama}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                            {r.umum}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-teal-700 font-medium">
                            {r.bpjs}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {r.total}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Rekapitulasi Periode ({periode.charAt(0).toUpperCase() + periode.slice(1)})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                      <th className="px-4 py-2.5">Periode</th>
                      <th className="px-3 py-2.5 text-right">Baru</th>
                      <th className="px-3 py-2.5 text-right">Lama</th>
                      <th className="px-3 py-2.5 text-right">Umum</th>
                      <th className="px-3 py-2.5 text-right">BPJS</th>
                      <th className="px-4 py-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.rekap_periode.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-6 text-center text-slate-500">
                          Tidak ada data pada filter yang dipilih.
                        </td>
                      </tr>
                    ) : (
                      data.rekap_periode.map((p) => (
                        <tr key={p.label}>
                          <td className="px-4 py-2.5 font-mono text-slate-900">
                            {periode === 'harian' ? formatIndonesianDate(p.label) : p.label}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                            {p.baru}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                            {p.lama}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                            {p.umum}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-teal-700 font-medium">
                            {p.bpjs}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {p.total}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Full History Table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Riwayat Pendaftaran Pasien
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {data.riwayat.length} entri
              </span>
            </div>

            {data.riwayat.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Tidak ada riwayat pendaftaran pada rentang dan filter yang dipilih.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">Hari / Tanggal</th>
                      <th className="px-4 py-3">No. Urut Harian</th>
                      <th className="px-4 py-3">No. Antrean</th>
                      <th className="px-4 py-3">No. RM</th>
                      <th className="px-4 py-3">NIK</th>
                      <th className="px-4 py-3">Nama Pasien</th>
                      <th className="px-4 py-3">Jenis</th>
                      <th className="px-4 py-3">Penjamin</th>
                      <th className="px-4 py-3">No. BPJS / Rujukan</th>
                      <th className="px-4 py-3">Poliklinik</th>
                      <th className="px-4 py-3">Dokter</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.riwayat.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3 tabular-nums text-slate-600 whitespace-nowrap">
                          {formatIndonesianDayDate(row.tanggal_kunjungan)}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {row.no_kunjungan ?? '-'}
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-teal-700">
                          {row.nomor_antrean}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">{row.no_rm}</td>
                        <td className="px-4 py-3 font-mono text-slate-600">{row.nik}</td>
                        <td className="px-4 py-3 font-medium text-slate-900">{row.nama_pasien}</td>
                        <td className="px-4 py-3 text-slate-600">
                          {row.jenis_pasien === 'baru' ? 'Baru' : 'Lama'}
                        </td>
                        <td
                          className={`px-4 py-3 ${
                            row.jenis_penjamin === 'bpjs' ? 'font-semibold text-teal-700' : 'text-slate-700'
                          }`}
                        >
                          {row.jenis_penjamin === 'bpjs' ? 'BPJS' : 'Umum'}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">
                          {row.jenis_penjamin === 'bpjs' ? (
                            <div>
                              <div className="text-slate-900">{row.no_bpjs ?? '-'}</div>
                              <div className="text-slate-500">{row.no_rujukan ?? '-'}</div>
                            </div>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-700">{row.poliklinik_nama}</td>
                        <td className="px-4 py-3 text-slate-700">{row.dokter_nama}</td>
                        <td className="px-4 py-3 text-slate-700">
                          {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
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
    </div>
  );
}
