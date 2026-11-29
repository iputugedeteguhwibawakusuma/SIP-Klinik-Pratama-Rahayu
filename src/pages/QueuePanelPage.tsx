import { CheckCircle2, Megaphone, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import ClinicLogo from '../components/ClinicLogo';
import { apiRequest, ApiError } from '../lib/api';
import {
  formatIndonesianDate,
  getTodayClinicDate,
  type Pendaftaran,
  type Poliklinik,
} from '../types';

interface QueuePanelPageProps {
  token: string;
}

interface AntreanResponse {
  tanggal: string;
  poliklinik: Poliklinik;
  sedang_dipanggil: Pendaftaran | null;
  jumlah_menunggu: number;
  jumlah_selesai: number;
  daftar_antrean: Pendaftaran[];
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

export default function QueuePanelPage({ token }: QueuePanelPageProps) {
  const [polikliniks, setPolikliniks] = useState<Poliklinik[]>([]);
  const [selectedPoliId, setSelectedPoliId] = useState<string>('');
  const [tanggal, setTanggal] = useState(getTodayClinicDate());
  const [queueData, setQueueData] = useState<AntreanResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [acting, setActing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'warning' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    apiRequest<{ poliklinik: Poliklinik[] }>('/master/poliklinik', { token })
      .then((res) => {
        setPolikliniks(res.poliklinik);
        if (res.poliklinik.length > 0) {
          setSelectedPoliId(String(res.poliklinik[0].id));
        }
      })
      .catch(() => {});
  }, [token]);

  const loadQueue = useCallback(async () => {
    if (!selectedPoliId) return;
    setLoading(true);
    try {
      const res = await apiRequest<AntreanResponse>(
        `/antrean?poliklinik_id=${encodeURIComponent(selectedPoliId)}&tanggal=${encodeURIComponent(tanggal)}`,
        { token }
      );
      setQueueData(res);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Gagal memuat antrean.',
      });
    } finally {
      setLoading(false);
    }
  }, [selectedPoliId, tanggal, token]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleCallNext = async () => {
    if (!selectedPoliId) return;
    setActing(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ antrean: Pendaftaran }>('/antrean/panggil', {
        method: 'POST',
        token,
        body: { poliklinik_id: Number(selectedPoliId), tanggal },
      });
      setFeedback({
        type: 'success',
        text: `Nomor antrean ${res.antrean.nomor_antrean} (${res.antrean.nama_pasien}) dipanggil.`,
      });
      await loadQueue();
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setFeedback({ type: 'warning', text: err.message });
      } else {
        setFeedback({
          type: 'error',
          text: err instanceof ApiError ? err.message : 'Gagal memanggil antrean berikutnya.',
        });
      }
    } finally {
      setActing(false);
    }
  };

  const handleMarkDone = async (id: number) => {
    setActing(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ antrean: Pendaftaran }>(`/antrean/${id}/selesai`, {
        method: 'POST',
        token,
      });
      setFeedback({
        type: 'success',
        text: `Nomor antrean ${res.antrean.nomor_antrean} ditandai selesai.`,
      });
      await loadQueue();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Gagal menyelesaikan antrean.',
      });
    } finally {
      setActing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <ClinicLogo className="w-11 h-11 border border-slate-200" />
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">Panel Antrean Poliklinik</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Panggil antrean berdasarkan urutan kedatangan (FIFO) dan perbarui status layanan.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="queue-poli" className="block text-xs font-medium text-slate-500 mb-1">
              Poliklinik
            </label>
            <select
              id="queue-poli"
              value={selectedPoliId}
              onChange={(e) => {
                setSelectedPoliId(e.target.value);
                setFeedback(null);
              }}
              className="px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {polikliniks.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.kode} - {p.nama}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="queue-date" className="block text-xs font-medium text-slate-500 mb-1">
              Tanggal
            </label>
            <input
              id="queue-date"
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className="px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <button
            type="button"
            onClick={loadQueue}
            className="mt-5 inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* 3 Status Cards matching Gambar 3.11 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center">
          <div className="text-xs font-semibold text-slate-500">Sedang Dipanggil</div>
          <div className="mt-2 font-mono tabular-nums text-4xl font-bold text-teal-700">
            {queueData?.sedang_dipanggil?.nomor_antrean ?? '---'}
          </div>
          <div className="mt-1.5 text-xs text-slate-600 truncate">
            {queueData?.sedang_dipanggil ? (
              <>
                {queueData.sedang_dipanggil.nama_pasien} ·{' '}
                <span
                  className={
                    queueData.sedang_dipanggil.jenis_penjamin === 'bpjs'
                      ? 'font-semibold text-teal-700'
                      : 'font-medium text-slate-700'
                  }
                >
                  {queueData.sedang_dipanggil.jenis_penjamin === 'bpjs' ? 'BPJS' : 'Umum'}
                </span>
              </>
            ) : (
              'Belum ada panggilan'
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center">
          <div className="text-xs font-semibold text-slate-500">Menunggu</div>
          <div className="mt-2 font-mono tabular-nums text-4xl font-bold text-slate-900">
            {queueData?.jumlah_menunggu ?? 0}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Tanggal {formatIndonesianDate(tanggal)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center">
          <div className="text-xs font-semibold text-slate-500">Selesai</div>
          <div className="mt-2 font-mono tabular-nums text-4xl font-bold text-emerald-700">
            {queueData?.jumlah_selesai ?? 0}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">Pasien telah dilayani</div>
        </div>
      </div>

      {/* Action Buttons matching Gambar 3.11 */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleCallNext}
          disabled={acting || !selectedPoliId}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
        >
          <Megaphone className="w-4 h-4" />
          <span>Panggil Berikutnya</span>
        </button>

        <button
          type="button"
          onClick={() => queueData?.sedang_dipanggil && handleMarkDone(queueData.sedang_dipanggil.id)}
          disabled={acting || !queueData?.sedang_dipanggil}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-teal-800 bg-white border border-teal-600 hover:bg-teal-50 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Tandai Selesai</span>
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`p-3.5 text-sm rounded-xl border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : feedback.type === 'warning'
                ? 'bg-amber-50 text-amber-900 border-amber-200'
                : 'bg-red-50 text-red-800 border-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Queue List Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Daftar Antrean {queueData?.poliklinik?.nama ?? ''}
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            Total: {queueData?.daftar_antrean.length ?? 0} kunjungan
          </span>
        </div>

        {loading && !queueData ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat daftar antrean...</div>
        ) : !queueData || queueData.daftar_antrean.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Belum ada antrean pada poliklinik dan tanggal yang dipilih.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">No. Antrean</th>
                  <th className="px-5 py-3">No. Urut Harian</th>
                  <th className="px-5 py-3">No. RM</th>
                  <th className="px-5 py-3">Nama Pasien</th>
                  <th className="px-5 py-3">Penjamin</th>
                  <th className="px-5 py-3">Dokter</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Waktu Dipanggil</th>
                  <th className="px-5 py-3">Waktu Selesai</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {queueData.daftar_antrean.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3 font-mono font-bold text-teal-700">
                      {item.nomor_antrean}
                    </td>
                    <td className="px-5 py-3 font-mono tabular-nums text-xs font-medium text-slate-800 whitespace-nowrap">
                      {item.no_kunjungan ?? '-'}
                    </td>
                    <td className="px-5 py-3 font-mono text-slate-600 whitespace-nowrap">{item.no_rm}</td>
                    <td className="px-5 py-3 font-medium text-slate-900">{item.nama_pasien}</td>
                    <td className="px-5 py-3">
                      <div
                        className={
                          item.jenis_penjamin === 'bpjs'
                            ? 'font-semibold text-teal-700'
                            : 'font-medium text-slate-700'
                        }
                      >
                        {item.jenis_penjamin === 'bpjs' ? 'BPJS' : 'Umum'}
                      </div>
                      {item.jenis_penjamin === 'bpjs' && item.no_rujukan && (
                        <div className="text-xs font-mono text-slate-500 truncate max-w-[160px]">
                          {item.no_rujukan}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3 text-slate-700">{item.dokter_nama}</td>
                    <td className={`px-5 py-3 ${STATUS_CLASS[item.status] ?? ''}`}>
                      {STATUS_LABEL[item.status] ?? item.status}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-600 tabular-nums">
                      {item.waktu_dipanggil ? item.waktu_dipanggil.slice(11, 19) : '-'}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-600 tabular-nums">
                      {item.waktu_selesai ? item.waktu_selesai.slice(11, 19) : '-'}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {item.status === 'dipanggil' ? (
                        <button
                          type="button"
                          disabled={acting}
                          onClick={() => handleMarkDone(item.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-md whitespace-nowrap"
                        >
                          Tandai Selesai
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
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
