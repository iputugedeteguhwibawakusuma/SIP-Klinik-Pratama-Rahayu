import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import ClinicLogo from '../components/ClinicLogo';
import { apiRequest } from '../lib/api';
import type { PublicAntreanResponse } from '../types';

interface PublicQueuePageProps {
  isAuthenticated: boolean;
  onBackToPortal: () => void;
}

export default function PublicQueuePage({
  isAuthenticated,
  onBackToPortal,
}: PublicQueuePageProps) {
  const [data, setData] = useState<PublicAntreanResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nowText, setNowText] = useState('');

  const updateClock = useCallback(() => {
    const formatted = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Makassar',
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date());
    setNowText(formatted);
  }, []);

  const fetchQueue = useCallback(async () => {
    try {
      const res = await apiRequest<PublicAntreanResponse>('/public/antrean');
      setData(res);
      setError('');
    } catch {
      setError('Gagal memperbarui data antrean.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    updateClock();
    const clockTimer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(clockTimer);
  }, [updateClock]);

  useEffect(() => {
    fetchQueue();
    // Polling otomatis setiap 4 detik (< 5 detik sesuai KNF-04)
    const pollTimer = window.setInterval(fetchQueue, 4000);
    return () => window.clearInterval(pollTimer);
  }, [fetchQueue]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <ClinicLogo className="w-11 h-11 sm:w-12 sm:h-12 border border-slate-200" />
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-2xl font-bold tracking-tight text-slate-900 truncate">
              ANTREAN KLINIK PRATAMA RAHAYU
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 tabular-nums mt-0.5">{nowText}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToPortal}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isAuthenticated ? 'Kembali ke Panel' : 'Portal Petugas'}</span>
        </button>
      </header>

      {/* Main Queue Cards */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-12 flex flex-col justify-center">
        {error && (
          <div className="mb-6 p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg text-center">
            {error}
          </div>
        )}

        {loading && !data ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white border border-slate-200 rounded-xl p-8 animate-pulse h-64"
              />
            ))}
          </div>
        ) : data && data.poliklinik.length > 0 ? (
          <div
            className={`grid grid-cols-1 gap-6 ${
              data.poliklinik.length === 1
                ? 'md:grid-cols-1 max-w-md mx-auto w-full'
                : data.poliklinik.length === 2
                  ? 'md:grid-cols-2 max-w-4xl mx-auto w-full'
                  : 'md:grid-cols-3'
            }`}
          >
            {data.poliklinik.map((poli) => (
              <section
                key={poli.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col text-center"
              >
                <div className="bg-slate-900 text-white px-6 py-4">
                  <h2 className="font-display text-lg sm:text-xl font-semibold tracking-tight">
                    {poli.nama}
                  </h2>
                </div>

                <div className="px-6 py-10 flex-1 flex flex-col items-center justify-center">
                  <div className="text-sm font-medium text-slate-500 mb-3">
                    Sedang Dipanggil
                  </div>
                  <div
                    className={`font-mono tabular-nums text-5xl sm:text-6xl font-bold tracking-tight ${
                      poli.sedang_dipanggil ? 'text-teal-700' : 'text-slate-300'
                    }`}
                  >
                    {poli.sedang_dipanggil ?? '---'}
                  </div>
                </div>

                <div className="border-t border-slate-200 bg-slate-50/70 px-6 py-4 text-sm font-medium text-slate-700 tabular-nums">
                  Menunggu: <span className="font-mono font-bold text-slate-900">{poli.jumlah_menunggu}</span>
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-500">
            Belum ada poliklinik aktif yang ditampilkan.
          </div>
        )}
      </main>

      <footer className="px-4 sm:px-8 py-4 border-t border-slate-200 bg-white text-center text-xs text-slate-500">
        Diperbarui otomatis setiap 4 detik · Informasi hanya menampilkan nomor antrean tanpa data identitas pasien
      </footer>
    </div>
  );
}
