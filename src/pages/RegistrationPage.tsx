import { CheckCircle2, FileDown, RefreshCw, Search, UserCheck, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import ClinicLogo from '../components/ClinicLogo';
import { apiRequest, ApiError } from '../lib/api';
import { exportTiketAntreanPdf } from '../lib/pdf';
import {
  formatIndonesianDate,
  formatIndonesianDayDate,
  getTodayClinicDate,
  HARI_MAP,
  type DokterPraktik,
  type JenisPenjamin,
  type Pasien,
  type Pendaftaran,
  type Poliklinik,
} from '../types';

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

interface RegistrationPageProps {
  token: string;
  initialTab?: 'baru' | 'lama';
  preselectedPatient?: Pasien | null;
  onClearPreselectedPatient?: () => void;
  onTabChange?: (tab: 'baru' | 'lama') => void;
}

export default function RegistrationPage({
  token,
  initialTab = 'baru',
  preselectedPatient = null,
  onClearPreselectedPatient,
  onTabChange,
}: RegistrationPageProps) {
  const [tab, setTab] = useState<'baru' | 'lama'>(initialTab);
  const [polikliniks, setPolikliniks] = useState<Poliklinik[]>([]);

  // Shared visit fields
  const [tanggalKunjungan, setTanggalKunjungan] = useState(getTodayClinicDate());
  const [poliklinikId, setPoliklinikId] = useState<string>('');
  const [dokterId, setDokterId] = useState<string>('');
  const [dokterList, setDokterList] = useState<DokterPraktik[]>([]);
  const [hariPraktik, setHariPraktik] = useState<number | null>(null);
  const [loadingDokter, setLoadingDokter] = useState(false);
  const [jenisPenjamin, setJenisPenjamin] = useState<JenisPenjamin>('umum');
  const [noBpjs, setNoBpjs] = useState('');
  const [noRujukan, setNoRujukan] = useState('');

  // Pasien Baru form state (Gambar 3.10)
  const [nik, setNik] = useState('');
  const [nama, setNama] = useState('');
  const [tempatLahir, setTempatLahir] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState<'L' | 'P'>('L');
  const [noTelepon, setNoTelepon] = useState('');
  const [alamat, setAlamat] = useState('');

  // Pasien Lama search & selection state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Pasien[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedPasien, setSelectedPasien] = useState<Pasien | null>(null);

  // Submission & confirmation state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [duplicateNikValue, setDuplicateNikValue] = useState('');
  const [receipt, setReceipt] = useState<Pendaftaran | null>(null);

  // Today's registered visits list
  const [todayRegistrations, setTodayRegistrations] = useState<Pendaftaran[]>([]);
  const [nextVisitInfo, setNextVisitInfo] = useState<{
    urutan: number;
    code: string;
    noRm: string;
  } | null>(null);
  const [loadingToday, setLoadingToday] = useState(false);

  useEffect(() => {
    setTab(initialTab);
    setError('');
    setDuplicateNikValue('');
  }, [initialTab]);

  useEffect(() => {
    apiRequest<{ poliklinik: Poliklinik[] }>('/master/poliklinik', { token })
      .then((res) => setPolikliniks(res.poliklinik))
      .catch(() => {});
  }, [token]);

  const loadTodayRegistrations = useCallback(
    async (tgl: string) => {
      setLoadingToday(true);
      try {
        const res = await apiRequest<{
          tanggal: string;
          next_urutan_harian?: number;
          next_no_kunjungan?: string;
          next_no_rm?: string;
          pendaftaran: Pendaftaran[];
        }>(`/pendaftaran/hari-ini?tanggal=${encodeURIComponent(tgl)}`, { token });
        setTodayRegistrations(res.pendaftaran);
        if (res.next_urutan_harian && res.next_no_kunjungan && res.next_no_rm) {
          setNextVisitInfo({
            urutan: res.next_urutan_harian,
            code: res.next_no_kunjungan,
            noRm: res.next_no_rm,
          });
        } else {
          setNextVisitInfo(null);
        }
      } catch {
        setTodayRegistrations([]);
        setNextVisitInfo(null);
      } finally {
        setLoadingToday(false);
      }
    },
    [token]
  );

  useEffect(() => {
    loadTodayRegistrations(tanggalKunjungan);
  }, [tanggalKunjungan, loadTodayRegistrations]);

  const fetchPasienLama = useCallback(
    async (queryText: string) => {
      setSearching(true);
      setHasSearched(true);
      try {
        const res = await apiRequest<{ pasien: Pasien[] }>(
          `/pasien?q=${encodeURIComponent(queryText.trim())}`,
          { token }
        );
        setSearchResults(res.pasien);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Gagal mencari data pasien.');
      } finally {
        setSearching(false);
      }
    },
    [token]
  );

  useEffect(() => {
    if (tab !== 'lama') return;
    const timer = window.setTimeout(() => {
      fetchPasienLama(searchQuery);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [tab, searchQuery, fetchPasienLama]);

  useEffect(() => {
    if (!preselectedPatient) return;
    setTab('lama');
    setReceipt(null);
    setSelectedPasien(preselectedPatient);
    setJenisPenjamin(preselectedPatient.no_bpjs ? 'bpjs' : 'umum');
    setNoBpjs(preselectedPatient.no_bpjs ?? '');
    setNoRujukan('');
    setError('');
    setDuplicateNikValue('');
    onClearPreselectedPatient?.();
  }, [preselectedPatient, onClearPreselectedPatient]);

  const loadDoctorsForDate = useCallback(
    async (poliId: string, tgl: string) => {
      if (!poliId || !tgl) {
        setDokterList([]);
        setDokterId('');
        setHariPraktik(null);
        return;
      }
      setLoadingDokter(true);
      try {
        const res = await apiRequest<{ tanggal: string; hari: number; dokter: DokterPraktik[] }>(
          `/master/dokter-praktik?poliklinik_id=${encodeURIComponent(poliId)}&tanggal=${encodeURIComponent(tgl)}`,
          { token }
        );
        setDokterList(res.dokter);
        setHariPraktik(res.hari);
        setDokterId(res.dokter.length > 0 ? String(res.dokter[0].id) : '');
      } catch {
        setDokterList([]);
        setDokterId('');
      } finally {
        setLoadingDokter(false);
      }
    },
    [token]
  );

  useEffect(() => {
    loadDoctorsForDate(poliklinikId, tanggalKunjungan);
  }, [poliklinikId, tanggalKunjungan, loadDoctorsForDate]);

  const resetNewPatientForm = () => {
    setNik('');
    setNama('');
    setTempatLahir('');
    setTanggalLahir('');
    setJenisKelamin('L');
    setNoTelepon('');
    setAlamat('');
    setPoliklinikId('');
    setDokterId('');
    setJenisPenjamin('umum');
    setNoBpjs('');
    setNoRujukan('');
    setError('');
    setDuplicateNikValue('');
  };

  const handleSubmitPasienBaru = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setDuplicateNikValue('');
    setReceipt(null);

    const trimmedNik = nik.trim();
    if (!/^\d{16}$/.test(trimmedNik)) {
      setError('NIK harus terdiri dari tepat 16 digit angka.');
      return;
    }

    if (jenisPenjamin === 'bpjs') {
      if (!/^\d{13}$/.test(noBpjs.trim())) {
        setError('Nomor Kartu BPJS harus terdiri dari tepat 13 digit angka.');
        return;
      }
      if (!noRujukan.trim()) {
        setError('Nomor Rujukan / Faskes wajib diisi untuk pasien BPJS.');
        return;
      }
    }

    setSubmitting(true);

    try {
      const res = await apiRequest<{ pasien: Pasien; pendaftaran: Pendaftaran }>(
        '/pendaftaran/pasien-baru',
        {
          method: 'POST',
          token,
          body: {
            nik: trimmedNik,
            nama,
            tempat_lahir: tempatLahir,
            tanggal_lahir: tanggalLahir,
            jenis_kelamin: jenisKelamin,
            no_telepon: noTelepon,
            alamat,
            poliklinik_id: Number(poliklinikId),
            dokter_id: Number(dokterId),
            tanggal_kunjungan: tanggalKunjungan,
            jenis_penjamin: jenisPenjamin,
            no_bpjs: jenisPenjamin === 'bpjs' ? noBpjs.trim() : noBpjs.trim() || undefined,
            no_rujukan: jenisPenjamin === 'bpjs' ? noRujukan.trim() : undefined,
          },
        }
      );
      setReceipt(res.pendaftaran);
      loadTodayRegistrations(tanggalKunjungan);
      resetNewPatientForm();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Gagal menyimpan pendaftaran pasien baru.';
      setError(msg);
      if (msg.toLowerCase().includes('nik sudah terdaftar')) {
        setDuplicateNikValue(trimmedNik);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSearchPasienLama = async (e: FormEvent) => {
    e.preventDefault();
    await fetchPasienLama(searchQuery);
  };

  const handleSelectPasienLama = (p: Pasien) => {
    setSelectedPasien(p);
    setJenisPenjamin(p.no_bpjs ? 'bpjs' : 'umum');
    setNoBpjs(p.no_bpjs ?? '');
    setNoRujukan('');
    setError('');
    setDuplicateNikValue('');
    setReceipt(null);
  };

  const handleSubmitPasienLama = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPasien) {
      setError('Silakan cari dan pilih data pasien terlebih dahulu.');
      return;
    }
    setError('');
    setDuplicateNikValue('');

    if (jenisPenjamin === 'bpjs') {
      if (!/^\d{13}$/.test(noBpjs.trim())) {
        setError('Nomor Kartu BPJS harus terdiri dari tepat 13 digit angka.');
        return;
      }
      if (!noRujukan.trim()) {
        setError('Nomor Rujukan / Faskes wajib diisi untuk pasien BPJS.');
        return;
      }
    }

    setReceipt(null);
    setSubmitting(true);

    try {
      const res = await apiRequest<{ pendaftaran: Pendaftaran }>('/pendaftaran/pasien-lama', {
        method: 'POST',
        token,
        body: {
          pasien_id: selectedPasien.id,
          poliklinik_id: Number(poliklinikId),
          dokter_id: Number(dokterId),
          tanggal_kunjungan: tanggalKunjungan,
          jenis_penjamin: jenisPenjamin,
          no_bpjs: jenisPenjamin === 'bpjs' ? noBpjs.trim() : undefined,
          no_rujukan: jenisPenjamin === 'bpjs' ? noRujukan.trim() : undefined,
        },
      });
      setReceipt(res.pendaftaran);
      loadTodayRegistrations(tanggalKunjungan);
      setSelectedPasien(null);
      setPoliklinikId('');
      setDokterId('');
      setJenisPenjamin('umum');
      setNoBpjs('');
      setNoRujukan('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal menyimpan pendaftaran kunjungan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <ClinicLogo className="w-11 h-11 border border-slate-200" />
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {tab === 'baru' ? 'Pendaftaran Pasien Baru' : 'Pendaftaran Kunjungan Pasien Lama'}
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              {tab === 'baru'
                ? 'Nomor rekam medis dan nomor antrean poliklinik dibuat otomatis setelah data disimpan.'
                : 'Cari pasien berdasarkan No. RM, NIK, No. BPJS, atau nama, lalu pilih penjamin, poliklinik, dan dokter tujuan.'}
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/80 border border-slate-200 rounded-xl self-start">
          <button
            type="button"
            onClick={() => {
              setTab('baru');
              setError('');
              setDuplicateNikValue('');
              setReceipt(null);
              onTabChange?.('baru');
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              tab === 'baru'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Pasien Baru</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('lama');
              setError('');
              setDuplicateNikValue('');
              setReceipt(null);
              onTabChange?.('lama');
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              tab === 'lama'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Pasien Lama</span>
          </button>
        </div>
      </div>

      {/* Daily sequential counter bar */}
      {nextVisitInfo && (
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
          <div className="text-xs text-slate-600">
            Jadwal Kunjungan:{' '}
            <strong className="text-slate-900">{formatIndonesianDayDate(tanggalKunjungan)}</strong>
          </div>
          <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
            {tab === 'baru' && (
              <>
                <span>
                  No. RM Otomatis Berikutnya:{' '}
                  <strong className="font-mono tabular-nums text-sm text-slate-900">
                    {nextVisitInfo.noRm}
                  </strong>
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
              </>
            )}
            <span>
              No. Urut Kunjungan Berikutnya:{' '}
              <strong className="font-mono tabular-nums text-sm text-teal-800">
                {nextVisitInfo.code}
              </strong>
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="tabular-nums text-slate-700">Urutan ke-{nextVisitInfo.urutan}</span>
          </div>
        </div>
      )}

      {/* Receipt Confirmation Banner */}
      {receipt && (
        <div className="bg-white border border-emerald-300 rounded-xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-start gap-4">
            <ClinicLogo className="w-12 h-12 border border-slate-200 hidden sm:block" />
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>Pendaftaran Berhasil Disimpan</span>
              </div>
              <div className="text-lg font-display font-bold text-slate-900">
                {receipt.nama_pasien}
              </div>
            <div className="text-sm text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>
                No. RM: <strong className="font-mono text-slate-900">{receipt.no_rm}</strong>
              </span>
              {receipt.no_kunjungan && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span>
                    No. Urut Harian:{' '}
                    <strong className="font-mono tabular-nums text-slate-900">
                      {receipt.no_kunjungan}
                    </strong>
                    {receipt.urutan_harian ? ` (Ke-${receipt.urutan_harian})` : ''}
                  </span>
                </>
              )}
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span>
                Penjamin:{' '}
                <strong className={receipt.jenis_penjamin === 'bpjs' ? 'text-teal-700' : 'text-slate-900'}>
                  {receipt.jenis_penjamin === 'bpjs' ? 'BPJS' : 'Umum'}
                </strong>
              </span>
              {receipt.jenis_penjamin === 'bpjs' && receipt.no_bpjs && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span>
                    No. BPJS: <strong className="font-mono text-slate-900">{receipt.no_bpjs}</strong>
                  </span>
                </>
              )}
              {receipt.jenis_penjamin === 'bpjs' && receipt.no_rujukan && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span>
                    Rujukan: <strong className="font-mono text-slate-900">{receipt.no_rujukan}</strong>
                  </span>
                </>
              )}
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span>{receipt.poliklinik_nama}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span>{receipt.dokter_nama}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span>{formatIndonesianDayDate(receipt.tanggal_kunjungan)}</span>
            </div>
          </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="text-right">
              <div className="text-xs font-medium text-slate-500">Nomor Antrean Poli</div>
              <div className="font-mono tabular-nums text-4xl font-bold text-teal-700">
                {receipt.nomor_antrean}
              </div>
            </div>
            <button
              type="button"
              onClick={() => exportTiketAntreanPdf(receipt)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg whitespace-nowrap"
            >
              <FileDown className="w-4 h-4" />
              <span>Unduh Bukti Antrean</span>
            </button>
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="px-3.5 py-2.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <span>{error}</span>
          {duplicateNikValue && (
            <button
              type="button"
              onClick={() => {
                setTab('lama');
                setSearchQuery(duplicateNikValue);
                setError('');
                setDuplicateNikValue('');
                onTabChange?.('lama');
              }}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap self-start sm:self-auto"
            >
              Cari Pasien Ini di Tab Pasien Lama
            </button>
          )}
        </div>
      )}

      {tab === 'baru' ? (
        <form
          onSubmit={handleSubmitPasienBaru}
          className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
        >
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 pb-3 border-b border-slate-200">
              Data Identitas Pasien
            </h2>

            {/* Penomoran Rekam Medis Otomatis Berdasarkan Kunjungan Per Hari */}
            <div className="mt-5 p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Pembuatan Nomor Rekam Medis (Otomatis Per Hari Kunjungan)
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Format <span className="font-mono text-slate-800">RM-YYYYMMDD-HARI-NNN</span> mengikuti tanggal, hari, dan urutan kunjungan pada hari tersebut.
                </p>
              </div>
              <div className="sm:text-right shrink-0">
                <div className="text-[11px] font-medium text-slate-500">
                  Pratinjau No. RM ({formatIndonesianDayDate(tanggalKunjungan)})
                </div>
                <div className="font-mono tabular-nums text-base font-bold text-teal-800 mt-0.5">
                  {nextVisitInfo?.noRm ?? 'Memuat...'}
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="nik" className="block text-sm font-medium text-slate-700 mb-1.5">
                  NIK <span className="text-red-600">*</span>
                </label>
                <input
                  id="nik"
                  type="text"
                  required
                  inputMode="numeric"
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                  placeholder="16 digit angka"
                />
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  Panjang saat ini: {nik.trim().length}/16 digit
                </p>
              </div>

              <div>
                <label htmlFor="nama" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Nama Lengkap <span className="text-red-600">*</span>
                </label>
                <input
                  id="nama"
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                  placeholder="Sesuai KTP / identitas resmi"
                />
              </div>

              <div>
                <label htmlFor="tempat_lahir" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Tempat Lahir <span className="text-red-600">*</span>
                </label>
                <input
                  id="tempat_lahir"
                  type="text"
                  required
                  value={tempatLahir}
                  onChange={(e) => setTempatLahir(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                  placeholder="Contoh: Denpasar"
                />
              </div>

              <div>
                <label htmlFor="tanggal_lahir" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Tanggal Lahir <span className="text-red-600">*</span>
                </label>
                <input
                  id="tanggal_lahir"
                  type="date"
                  required
                  value={tanggalLahir}
                  onChange={(e) => setTanggalLahir(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>

              <div>
                <span className="block text-sm font-medium text-slate-700 mb-2">
                  Jenis Kelamin <span className="text-red-600">*</span>
                </span>
                <div className="flex items-center gap-6 py-1.5">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="jenis_kelamin"
                      value="L"
                      checked={jenisKelamin === 'L'}
                      onChange={() => setJenisKelamin('L')}
                      className="text-teal-700 focus:ring-teal-600"
                    />
                    <span>Laki-laki</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="jenis_kelamin"
                      value="P"
                      checked={jenisKelamin === 'P'}
                      onChange={() => setJenisKelamin('P')}
                      className="text-teal-700 focus:ring-teal-600"
                    />
                    <span>Perempuan</span>
                  </label>
                </div>
              </div>

              <div>
                <label htmlFor="no_telepon" className="block text-sm font-medium text-slate-700 mb-1.5">
                  No. Telepon
                </label>
                <input
                  id="no_telepon"
                  type="text"
                  maxLength={15}
                  value={noTelepon}
                  onChange={(e) => setNoTelepon(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                  placeholder="08xxxxxxxxxx"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="alamat" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Alamat <span className="text-red-600">*</span>
                </label>
                <input
                  id="alamat"
                  type="text"
                  required
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                  placeholder="Alamat tempat tinggal lengkap"
                />
              </div>
            </div>
          </div>

          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 pb-3 border-b border-slate-200">
              Jenis Penjamin &amp; Kepesertaan
            </h2>

            <div className="mt-5 space-y-5">
              <div>
                <span className="block text-sm font-medium text-slate-700 mb-2">
                  Jenis Penjamin <span className="text-red-600">*</span>
                </span>
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setJenisPenjamin('umum')}
                    className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      jenisPenjamin === 'umum'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Pasien Umum
                  </button>
                  <button
                    type="button"
                    onClick={() => setJenisPenjamin('bpjs')}
                    className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      jenisPenjamin === 'bpjs'
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Pasien BPJS
                  </button>
                </div>
              </div>

              {jenisPenjamin === 'bpjs' && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                  <div className="text-xs font-semibold uppercase tracking-wide text-teal-800">
                    Data Kepesertaan BPJS Kesehatan
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="no_bpjs_baru" className="block text-sm font-medium text-slate-700 mb-1.5">
                        No. Kartu BPJS <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="no_bpjs_baru"
                        type="text"
                        required
                        inputMode="numeric"
                        maxLength={13}
                        value={noBpjs}
                        onChange={(e) => setNoBpjs(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                        placeholder="13 digit angka"
                      />
                      <p className="mt-1 text-xs text-slate-500 tabular-nums">
                        Panjang saat ini: {noBpjs.trim().length}/13 digit
                      </p>
                    </div>

                    <div>
                      <label htmlFor="no_rujukan_baru" className="block text-sm font-medium text-slate-700 mb-1.5">
                        No. Rujukan / Faskes <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="no_rujukan_baru"
                        type="text"
                        required
                        value={noRujukan}
                        onChange={(e) => setNoRujukan(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                        placeholder="Contoh: RJ-FKTP-2026001 / Faskes I"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 pb-3 border-b border-slate-200">
              Tujuan Poliklinik dan Dokter
            </h2>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label htmlFor="tgl-kunjungan-baru" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Tanggal Kunjungan <span className="text-red-600">*</span>
                </label>
                <input
                  id="tgl-kunjungan-baru"
                  type="date"
                  required
                  value={tanggalKunjungan}
                  onChange={(e) => setTanggalKunjungan(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>

              <div>
                <label htmlFor="poli-baru" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Poliklinik Tujuan <span className="text-red-600">*</span>
                </label>
                <select
                  id="poli-baru"
                  required
                  value={poliklinikId}
                  onChange={(e) => setPoliklinikId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                >
                  <option value="">Pilih poliklinik</option>
                  {polikliniks.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.kode} - {p.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="dokter-baru" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Dokter {hariPraktik ? `(Jadwal ${HARI_MAP[hariPraktik]})` : ''} <span className="text-red-600">*</span>
                </label>
                <select
                  id="dokter-baru"
                  required
                  disabled={!poliklinikId || loadingDokter}
                  value={dokterId}
                  onChange={(e) => setDokterId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600 disabled:bg-slate-100"
                >
                  {!poliklinikId ? (
                    <option value="">Pilih poliklinik terlebih dahulu</option>
                  ) : loadingDokter ? (
                    <option value="">Memuat jadwal dokter...</option>
                  ) : dokterList.length === 0 ? (
                    <option value="">Tidak ada dokter berpraktik pada hari ini</option>
                  ) : (
                    dokterList.map((d) => (
                      <option key={`${d.id}-${d.jam_mulai}`} value={d.id}>
                        {d.nama} ({d.jam_mulai}–{d.jam_selesai})
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200">
            <button
              type="button"
              onClick={resetNewPatientForm}
              className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || !dokterId}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors"
            >
              {submitting ? 'Menyimpan...' : 'Simpan dan Buat Antrean'}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-6">
          {/* Visit registration form appears immediately at top when a returning patient is selected */}
          {selectedPasien && (
            <form
              onSubmit={handleSubmitPasienLama}
              className="bg-white border-2 border-teal-600 rounded-xl p-6 sm:p-8 space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-700 mb-1">
                    <UserCheck className="w-4 h-4" />
                    <span>Pasien Lama Terpilih</span>
                  </div>
                  <div className="font-display text-lg font-bold text-slate-900">
                    {selectedPasien.nama}
                  </div>
                  <div className="text-sm text-slate-600 mt-0.5 flex flex-wrap items-center gap-x-2">
                    <span>
                      No. RM: <span className="font-mono font-semibold text-slate-900">{selectedPasien.no_rm}</span>
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span>
                      NIK: <span className="font-mono">{selectedPasien.nik}</span>
                    </span>
                    {selectedPasien.no_bpjs && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span>
                          No. BPJS: <span className="font-mono text-teal-800 font-medium">{selectedPasien.no_bpjs}</span>
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPasien(null);
                    setJenisPenjamin('umum');
                    setNoBpjs('');
                    setNoRujukan('');
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg self-start whitespace-nowrap"
                >
                  Ganti Pasien
                </button>
              </div>

              <div className="space-y-5">
                <div>
                  <span className="block text-sm font-medium text-slate-700 mb-2">
                    Jenis Penjamin Kunjungan <span className="text-red-600">*</span>
                  </span>
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setJenisPenjamin('umum')}
                      className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        jenisPenjamin === 'umum'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Pasien Umum
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setJenisPenjamin('bpjs');
                        if (!noBpjs && selectedPasien.no_bpjs) {
                          setNoBpjs(selectedPasien.no_bpjs);
                        }
                      }}
                      className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        jenisPenjamin === 'bpjs'
                          ? 'bg-teal-700 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Pasien BPJS
                    </button>
                  </div>
                </div>

                {jenisPenjamin === 'bpjs' && (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                    <div className="text-xs font-semibold uppercase tracking-wide text-teal-800">
                      Data Kepesertaan BPJS Kesehatan
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label htmlFor="no_bpjs_lama" className="block text-sm font-medium text-slate-700 mb-1.5">
                          No. Kartu BPJS <span className="text-red-600">*</span>
                        </label>
                        <input
                          id="no_bpjs_lama"
                          type="text"
                          required
                          inputMode="numeric"
                          maxLength={13}
                          value={noBpjs}
                          onChange={(e) => setNoBpjs(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                          placeholder="13 digit angka"
                        />
                        <p className="mt-1 text-xs text-slate-500 tabular-nums">
                          Panjang saat ini: {noBpjs.trim().length}/13 digit
                        </p>
                      </div>

                      <div>
                        <label htmlFor="no_rujukan_lama" className="block text-sm font-medium text-slate-700 mb-1.5">
                          No. Rujukan / Faskes <span className="text-red-600">*</span>
                        </label>
                        <input
                          id="no_rujukan_lama"
                          type="text"
                          required
                          value={noRujukan}
                          onChange={(e) => setNoRujukan(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                          placeholder="Contoh: RJ-FKTP-2026001 / Faskes I"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label htmlFor="tgl-kunjungan-lama" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Tanggal Kunjungan <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="tgl-kunjungan-lama"
                    type="date"
                    required
                    value={tanggalKunjungan}
                    onChange={(e) => setTanggalKunjungan(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                  />
                </div>

                <div>
                  <label htmlFor="poli-lama" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Poliklinik Tujuan <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="poli-lama"
                    required
                    value={poliklinikId}
                    onChange={(e) => setPoliklinikId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                  >
                    <option value="">Pilih poliklinik</option>
                    {polikliniks.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.kode} - {p.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="dokter-lama" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Dokter {hariPraktik ? `(Jadwal ${HARI_MAP[hariPraktik]})` : ''} <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="dokter-lama"
                    required
                    disabled={!poliklinikId || loadingDokter}
                    value={dokterId}
                    onChange={(e) => setDokterId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600 disabled:bg-slate-100"
                  >
                    {!poliklinikId ? (
                      <option value="">Pilih poliklinik terlebih dahulu</option>
                    ) : loadingDokter ? (
                      <option value="">Memuat jadwal dokter...</option>
                    ) : dokterList.length === 0 ? (
                      <option value="">Tidak ada dokter berpraktik pada hari ini</option>
                    ) : (
                      dokterList.map((d) => (
                        <option key={`${d.id}-${d.jam_mulai}`} value={d.id}>
                          {d.nama} ({d.jam_mulai}–{d.jam_selesai})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-slate-200">
                <p className="text-xs text-slate-500">
                  {!poliklinikId
                    ? 'Pilih poliklinik tujuan untuk menampilkan dokter yang berpraktik dan mengaktifkan tombol simpan.'
                    : !dokterId
                      ? 'Tidak ada dokter berpraktik pada poliklinik dan tanggal yang dipilih.'
                      : 'Nomor antrean akan dibuat otomatis sesuai poliklinik tujuan.'}
                </p>
                <button
                  type="submit"
                  disabled={submitting || !dokterId}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap self-end sm:self-auto"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan dan Buat Antrean'}
                </button>
              </div>
            </form>
          )}

          {/* Search & Select Pasien Lama */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Cari &amp; Pilih Data Pasien Lama
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ketik No. RM, NIK, No. BPJS, atau nama pasien, lalu klik salah satu baris pasien untuk mendaftarkan kunjungan.
                </p>
              </div>
            </div>

            <form onSubmit={handleSearchPasienLama} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                  placeholder="Cari berdasarkan No. RM (contoh: RM-20261128-SAB-010 atau RM000001), NIK, No. BPJS, atau Nama..."
                />
              </div>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  Reset
                </button>
              )}
              <button
                type="submit"
                disabled={searching}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                {searching ? 'Mencari...' : 'Cari Pasien'}
              </button>
            </form>

            {hasSearched && (
              <div className="border-t border-slate-200 pt-4">
                {searchResults.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">
                    Data pasien tidak ditemukan. Periksa kata kunci atau daftarkan sebagai Pasien Baru.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                          <th className="px-4 py-2.5">No. RM</th>
                          <th className="px-4 py-2.5">NIK</th>
                          <th className="px-4 py-2.5">No. BPJS</th>
                          <th className="px-4 py-2.5">Nama Pasien</th>
                          <th className="px-4 py-2.5">Tgl. Lahir</th>
                          <th className="px-4 py-2.5">Alamat</th>
                          <th className="px-4 py-2.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {searchResults.map((p) => {
                          const isSelected = selectedPasien?.id === p.id;
                          return (
                            <tr
                              key={p.id}
                              onClick={() => handleSelectPasienLama(p)}
                              className={`cursor-pointer transition-colors ${
                                isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                              }`}
                            >
                              <td className="px-4 py-2.5 font-mono font-semibold text-slate-900 whitespace-nowrap">
                                {p.no_rm}
                              </td>
                              <td className="px-4 py-2.5 font-mono text-slate-600">{p.nik}</td>
                              <td className="px-4 py-2.5 font-mono text-slate-600">
                                {p.no_bpjs || '-'}
                              </td>
                              <td className="px-4 py-2.5 font-medium text-slate-900">{p.nama}</td>
                              <td className="px-4 py-2.5 tabular-nums text-slate-600">
                                {formatIndonesianDate(p.tanggal_lahir)}
                              </td>
                              <td className="px-4 py-2.5 text-slate-600 max-w-xs truncate">
                                {p.alamat}
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSelectPasienLama(p);
                                  }}
                                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                                    isSelected
                                      ? 'bg-teal-700 text-white'
                                      : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                                  }`}
                                >
                                  {isSelected ? 'Terpilih' : 'Pilih Pasien'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Kunjungan Terdaftar Hari Ini */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Kunjungan Terdaftar ({formatIndonesianDayDate(tanggalKunjungan)})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Total terdaftar: {todayRegistrations.length} kunjungan · Urutan harian dimulai dari 001 per tanggal
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadTodayRegistrations(tanggalKunjungan)}
            disabled={loadingToday}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{loadingToday ? 'Memuat...' : 'Segarkan Daftar'}</span>
          </button>
        </div>

        {todayRegistrations.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Belum ada pendaftaran kunjungan pada {formatIndonesianDayDate(tanggalKunjungan)}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">No. Urut Harian</th>
                  <th className="px-5 py-3">No. Antrean</th>
                  <th className="px-5 py-3">No. RM</th>
                  <th className="px-5 py-3">Nama Pasien</th>
                  <th className="px-5 py-3">Jenis</th>
                  <th className="px-5 py-3">Penjamin</th>
                  <th className="px-5 py-3">Poliklinik</th>
                  <th className="px-5 py-3">Dokter</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Bukti</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {todayRegistrations.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3 whitespace-nowrap">
                      <div className="font-mono tabular-nums font-semibold text-slate-900">
                        {row.no_kunjungan ?? '-'}
                      </div>
                      {row.urutan_harian && (
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          Urutan ke-{row.urutan_harian}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3 font-mono tabular-nums font-semibold text-teal-700">
                      {row.nomor_antrean}
                    </td>
                    <td className="px-5 py-3 font-mono text-slate-600 whitespace-nowrap">{row.no_rm}</td>
                    <td className="px-5 py-3 font-medium text-slate-900">{row.nama_pasien}</td>
                    <td className="px-5 py-3 text-slate-600">
                      {row.jenis_pasien === 'baru' ? 'Baru' : 'Lama'}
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
                    <td className="px-6 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => exportTiketAntreanPdf(row)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>Cetak Bukti</span>
                      </button>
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
