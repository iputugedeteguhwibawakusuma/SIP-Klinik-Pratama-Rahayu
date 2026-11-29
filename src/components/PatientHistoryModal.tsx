import { ClipboardPlus, FileDown, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, ApiError } from '../lib/api';
import { exportTiketAntreanPdf } from '../lib/pdf';
import ClinicLogo from './ClinicLogo';
import {
  formatIndonesianDate,
  formatIndonesianDayDate,
  type Pasien,
  type PasienRiwayatResponse,
} from '../types';

interface PatientHistoryModalProps {
  token: string;
  pasienId: number | null;
  onClose: () => void;
  onRegisterVisit?: (pasien: Pasien) => void;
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

export default function PatientHistoryModal({
  token,
  pasienId,
  onClose,
  onRegisterVisit,
}: PatientHistoryModalProps) {
  const [data, setData] = useState<PasienRiwayatResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!pasienId) {
      setData(null);
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    apiRequest<PasienRiwayatResponse>(`/pasien/${pasienId}/riwayat`, { token })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Gagal memuat riwayat kunjungan pasien.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [pasienId, token]);

  if (!pasienId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <ClinicLogo className="w-10 h-10 border border-slate-200" />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Riwayat Kunjungan Pasien
              </h2>
              {data ? (
                <p className="text-xs text-slate-600 mt-0.5 tabular-nums truncate">
                  <span className="font-mono font-semibold text-slate-900">{data.pasien.no_rm}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-medium text-slate-900">{data.pasien.nama}</span>
                  <span aria-hidden="true"> · </span>
                  <span>Total {data.total_kunjungan} kunjungan tercatat</span>
                </p>
              ) : (
                <p className="text-xs text-slate-500 mt-0.5">Memuat profil dan riwayat kunjungan...</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
            aria-label="Tutup riwayat pasien"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading && (
            <div className="py-12 text-center text-sm text-slate-500">
              Memuat data riwayat kunjungan pasien...
            </div>
          )}

          {error && (
            <div className="p-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl">
              {error}
            </div>
          )}

          {!loading && !error && data && (
            <>
              {/* Identitas Pasien Ringkas */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                <div>
                  <div className="text-xs text-slate-500">No. Rekam Medis</div>
                  <div className="font-mono font-semibold text-slate-900 mt-0.5 whitespace-nowrap">
                    {data.pasien.no_rm}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">NIK</div>
                  <div className="font-mono tabular-nums text-slate-900 mt-0.5">{data.pasien.nik}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Tempat, Tanggal Lahir</div>
                  <div className="text-slate-900 mt-0.5">
                    {data.pasien.tempat_lahir}, {formatIndonesianDate(data.pasien.tanggal_lahir)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">JK · No. Telepon</div>
                  <div className="text-slate-900 mt-0.5 font-mono tabular-nums">
                    {data.pasien.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'} ·{' '}
                    {data.pasien.no_telepon || '-'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">No. Kartu BPJS</div>
                  <div className="font-mono tabular-nums text-slate-900 mt-0.5">
                    {data.pasien.no_bpjs || '-'}
                  </div>
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <div className="text-xs text-slate-500">Alamat</div>
                  <div className="text-slate-900 mt-0.5">{data.pasien.alamat}</div>
                </div>
              </div>

              {/* Tabel Riwayat Kunjungan Pasien */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Daftar Kunjungan Terdaftar
                  </h3>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {data.kunjungan.length} kunjungan
                  </span>
                </div>

                {data.kunjungan.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    Belum ada riwayat kunjungan yang terdaftar untuk pasien ini.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/50 text-left text-xs font-semibold text-slate-600">
                          <th className="px-4 py-2.5">Hari / Tanggal</th>
                          <th className="px-4 py-2.5">No. Urut Harian</th>
                          <th className="px-4 py-2.5">No. Antrean</th>
                          <th className="px-4 py-2.5">Jenis</th>
                          <th className="px-4 py-2.5">Penjamin</th>
                          <th className="px-4 py-2.5">Poliklinik</th>
                          <th className="px-4 py-2.5">Dokter</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-4 py-2.5 text-right">Bukti</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {data.kunjungan.map((visit) => (
                          <tr key={visit.id} className="hover:bg-slate-50/80">
                            <td className="px-4 py-3 tabular-nums text-slate-700 whitespace-nowrap">
                              {formatIndonesianDayDate(visit.tanggal_kunjungan)}
                            </td>
                            <td className="px-4 py-3 font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                              {visit.no_kunjungan ?? '-'}
                            </td>
                            <td className="px-4 py-3 font-mono tabular-nums font-semibold text-teal-700 whitespace-nowrap">
                              {visit.nomor_antrean}
                            </td>
                            <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                              {visit.jenis_pasien === 'baru' ? 'Baru' : 'Lama'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span
                                className={
                                  visit.jenis_penjamin === 'bpjs'
                                    ? 'font-semibold text-teal-700'
                                    : 'text-slate-700'
                                }
                              >
                                {visit.jenis_penjamin === 'bpjs' ? 'BPJS' : 'Umum'}
                              </span>
                              {visit.jenis_penjamin === 'bpjs' && visit.no_rujukan && (
                                <div className="text-[11px] font-mono text-slate-500">
                                  {visit.no_rujukan}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-700">{visit.poliklinik_nama}</td>
                            <td className="px-4 py-3 text-slate-700">{visit.dokter_nama}</td>
                            <td className={`px-4 py-3 whitespace-nowrap ${STATUS_CLASS[visit.status] ?? 'text-slate-700'}`}>
                              {STATUS_LABEL[visit.status] ?? visit.status}
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => exportTiketAntreanPdf(visit)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md"
                              >
                                <FileDown className="w-3.5 h-3.5" />
                                <span>Tiket</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
          {data && onRegisterVisit ? (
            <button
              type="button"
              onClick={() => {
                const p = data.pasien;
                onClose();
                onRegisterVisit(p);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
            >
              <ClipboardPlus className="w-4 h-4" />
              <span>Daftarkan Kunjungan Baru</span>
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
