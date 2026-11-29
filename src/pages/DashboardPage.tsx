import { ArrowRight, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import ClinicLogo from '../components/ClinicLogo';
import { apiRequest } from '../lib/api';
import { formatIndonesianDayDate, type DashboardResponse, type User } from '../types';
import type { AppRoute } from '../components/Layout';

interface DashboardPageProps {
  token: string;
  user: User;
  onNavigate: (route: AppRoute) => void;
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

export default function DashboardPage({ token, user, onNavigate }: DashboardPageProps) {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<DashboardResponse>('/dashboard', { token });
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <ClinicLogo className="w-11 h-11 border border-slate-200" />
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Ringkasan Layanan Hari Ini
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Tanggal operasional: <span className="font-medium text-slate-900">{formatIndonesianDayDate(data.tanggal)}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Segarkan</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('pendaftaran')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <span>Daftar Pasien Baru</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('pendaftaran-lama')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap"
          >
            <span>Daftar Pasien Lama</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('laporan')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Buka Laporan</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Guidance banner when admin hasn't created any Petugas account yet */}
      {user.role === 'admin' && data.kpi.total_petugas === 0 && (
        <div className="bg-white border border-amber-300 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Belum Ada Akun Petugas Loket Terpisah
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Anda dapat langsung mendaftarkan pasien melalui menu Pendaftaran Pasien, atau buat akun khusus Petugas Pendaftaran pada menu Kelola Pengguna.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('users')}
            className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg whitespace-nowrap shrink-0"
          >
            Kelola Pengguna
          </button>
        </div>
      )}

      {/* 4-column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Kunjungan Hari Ini</div>
          <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-slate-900">
            {data.kpi.total_hari_ini}
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            Baru: {data.kpi.baru_hari_ini} · Lama: {data.kpi.lama_hari_ini}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
            Umum: {data.kpi.umum_hari_ini} · BPJS: {data.kpi.bpjs_hari_ini}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Antrean Menunggu</div>
          <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-slate-900">
            {data.kpi.antrean_menunggu}
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            Sedang dipanggil: {data.kpi.antrean_dipanggil}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Antrean Selesai</div>
          <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-emerald-700">
            {data.kpi.antrean_selesai}
          </div>
          <div className="mt-2 text-xs text-slate-500">Pelayanan selesai hari ini</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Total Pasien Terdaftar</div>
          <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-slate-900">
            {data.kpi.total_pasien}
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            Dokter aktif: {data.kpi.total_dokter}
          </div>
        </div>
      </div>

      {/* Poliklinik Queue Breakdown */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Status Antrean per Poliklinik Hari Ini
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('antrean')}
            className="text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
          >
            Buka Panel Antrean
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-left text-xs font-semibold text-slate-600">
                <th className="px-6 py-3">Kode</th>
                <th className="px-6 py-3">Poliklinik</th>
                <th className="px-6 py-3 text-right">Menunggu</th>
                <th className="px-6 py-3 text-right">Dipanggil</th>
                <th className="px-6 py-3 text-right">Selesai</th>
                <th className="px-6 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.per_poliklinik.map((poli) => (
                <tr key={poli.id} className="hover:bg-slate-50/80">
                  <td className="px-6 py-3 font-mono font-semibold text-slate-900">{poli.kode}</td>
                  <td className="px-6 py-3 font-medium text-slate-900">{poli.nama}</td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums text-slate-700">
                    {poli.menunggu ?? 0}
                  </td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums text-amber-700 font-medium">
                    {poli.dipanggil ?? 0}
                  </td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums text-emerald-700 font-medium">
                    {poli.selesai ?? 0}
                  </td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {poli.total ?? 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Registrations */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Pendaftaran Terbaru Hari Ini
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('riwayat-kunjungan')}
            className="text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
          >
            Lihat Riwayat &amp; Data Harian
          </button>
        </div>
        {data.recent_registrations.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Belum ada pendaftaran kunjungan pada hari ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-left text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">No. Urut Harian</th>
                  <th className="px-5 py-3">No. Antrean</th>
                  <th className="px-5 py-3">No. RM</th>
                  <th className="px-5 py-3">Nama Pasien</th>
                  <th className="px-5 py-3">Jenis</th>
                  <th className="px-5 py-3">Penjamin</th>
                  <th className="px-5 py-3">Poliklinik</th>
                  <th className="px-5 py-3">Dokter</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.recent_registrations.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3 font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {row.no_kunjungan ?? '-'}
                    </td>
                    <td className="px-5 py-3 font-mono font-semibold text-teal-700">
                      {row.nomor_antrean}
                    </td>
                    <td className="px-5 py-3 font-mono text-slate-600 whitespace-nowrap">{row.no_rm}</td>
                    <td className="px-5 py-3 font-medium text-slate-900">{row.nama_pasien}</td>
                    <td className="px-5 py-3 text-slate-600">
                      {row.jenis_pasien === 'baru' ? 'Pasien Baru' : 'Pasien Lama'}
                    </td>
                    <td
                      className={`px-5 py-3 ${
                        row.jenis_penjamin === 'bpjs' ? 'font-semibold text-teal-700' : 'text-slate-700'
                      }`}
                    >
                      {row.jenis_penjamin === 'bpjs' ? 'BPJS' : 'Umum'}
                    </td>
                    <td className="px-5 py-3 text-slate-700">{row.poliklinik_nama}</td>
                    <td className="px-5 py-3 text-slate-700">{row.dokter_nama}</td>
                    <td className={`px-6 py-3 ${STATUS_CLASS[row.status] ?? 'text-slate-700'}`}>
                      {STATUS_LABEL[row.status] ?? row.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
