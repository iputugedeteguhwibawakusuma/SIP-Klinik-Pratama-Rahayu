import { ClipboardPlus, History, Pencil, Search, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import ClinicLogo from '../components/ClinicLogo';
import PatientHistoryModal from '../components/PatientHistoryModal';
import { apiRequest, ApiError } from '../lib/api';
import { formatIndonesianDate, type Pasien } from '../types';

interface PatientsPageProps {
  token: string;
  onRegisterVisit: (pasien: Pasien) => void;
}

export default function PatientsPage({ token, onRegisterVisit }: PatientsPageProps) {
  const [query, setQuery] = useState('');
  const [patients, setPatients] = useState<Pasien[]>([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<Pasien | null>(null);
  const [editNik, setEditNik] = useState('');
  const [editNoBpjs, setEditNoBpjs] = useState('');
  const [editNama, setEditNama] = useState('');
  const [editTempatLahir, setEditTempatLahir] = useState('');
  const [editTanggalLahir, setEditTanggalLahir] = useState('');
  const [editJenisKelamin, setEditJenisKelamin] = useState<'L' | 'P'>('L');
  const [editNoTelepon, setEditNoTelepon] = useState('');
  const [editAlamat, setEditAlamat] = useState('');
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState('');
  const [notice, setNotice] = useState('');
  const [historyPatientId, setHistoryPatientId] = useState<number | null>(null);

  const loadPatients = useCallback(
    async (qText: string) => {
      setLoading(true);
      try {
        const res = await apiRequest<{ pasien: Pasien[] }>(
          `/pasien?q=${encodeURIComponent(qText.trim())}`,
          { token }
        );
        setPatients(res.pasien);
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    loadPatients('');
  }, [loadPatients]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    loadPatients(query);
  };

  const openEdit = (p: Pasien) => {
    setEditing(p);
    setEditNik(p.nik);
    setEditNoBpjs(p.no_bpjs ?? '');
    setEditNama(p.nama);
    setEditTempatLahir(p.tempat_lahir);
    setEditTanggalLahir(p.tanggal_lahir);
    setEditJenisKelamin(p.jenis_kelamin);
    setEditNoTelepon(p.no_telepon);
    setEditAlamat(p.alamat);
    setEditError('');
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setEditError('');
    setSaving(true);
    try {
      await apiRequest(`/pasien/${editing.id}`, {
        method: 'PUT',
        token,
        body: {
          nik: editNik,
          no_bpjs: editNoBpjs.trim() || null,
          nama: editNama,
          tempat_lahir: editTempatLahir,
          tanggal_lahir: editTanggalLahir,
          jenis_kelamin: editJenisKelamin,
          no_telepon: editNoTelepon,
          alamat: editAlamat,
        },
      });
      setNotice(`Data identitas pasien ${editing.no_rm} berhasil diperbarui.`);
      setEditing(null);
      await loadPatients(query);
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : 'Gagal memperbarui data pasien.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3.5">
        <ClinicLogo className="w-11 h-11 border border-slate-200" />
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Data Induk Pasien</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Cari pasien berdasarkan nomor rekam medis, NIK, nomor BPJS, atau nama untuk melihat dan memperbarui data identitas.
          </p>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="text-xs underline">
            Tutup
          </button>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari No. RM, NIK, No. BPJS, atau Nama Pasien..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap"
            >
              Cari
            </button>
          </form>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat data pasien...</div>
        ) : patients.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Tidak ada data pasien yang sesuai dengan pencarian.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">No. RM</th>
                  <th className="px-5 py-3">NIK</th>
                  <th className="px-5 py-3">No. BPJS</th>
                  <th className="px-5 py-3">Nama Pasien</th>
                  <th className="px-5 py-3">TTL</th>
                  <th className="px-5 py-3">JK</th>
                  <th className="px-5 py-3">No. Telepon</th>
                  <th className="px-5 py-3">Alamat</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {patients.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3 font-mono font-semibold text-slate-900 whitespace-nowrap">{p.no_rm}</td>
                    <td className="px-5 py-3 font-mono text-slate-700">{p.nik}</td>
                    <td className="px-5 py-3 font-mono tabular-nums text-slate-700">
                      {p.no_bpjs || '-'}
                    </td>
                    <td className="px-5 py-3 font-medium text-slate-900">{p.nama}</td>
                    <td className="px-5 py-3 text-slate-600 whitespace-nowrap">
                      {p.tempat_lahir}, {formatIndonesianDate(p.tanggal_lahir)}
                    </td>
                    <td className="px-5 py-3 text-slate-600">{p.jenis_kelamin}</td>
                    <td className="px-5 py-3 font-mono text-slate-600">{p.no_telepon || '-'}</td>
                    <td className="px-5 py-3 text-slate-600 max-w-xs truncate">{p.alamat}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setHistoryPatientId(p.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-md whitespace-nowrap"
                        >
                          <History className="w-3.5 h-3.5" />
                          <span>Riwayat</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRegisterVisit(p)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md whitespace-nowrap"
                        >
                          <ClipboardPlus className="w-3.5 h-3.5" />
                          <span>Daftarkan Kunjungan</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-100 rounded-md whitespace-nowrap"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Ubah</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Identity Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Ubah Data Identitas Pasien
                </h2>
                <p className="text-xs font-mono text-slate-500 mt-0.5">No. RM: {editing.no_rm}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label="Tutup modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editError && (
              <div className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">NIK *</label>
                  <input
                    type="text"
                    required
                    value={editNik}
                    onChange={(e) => setEditNik(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Nama Lengkap *</label>
                  <input
                    type="text"
                    required
                    value={editNama}
                    onChange={(e) => setEditNama(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tempat Lahir *</label>
                  <input
                    type="text"
                    required
                    value={editTempatLahir}
                    onChange={(e) => setEditTempatLahir(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tanggal Lahir *</label>
                  <input
                    type="date"
                    required
                    value={editTanggalLahir}
                    onChange={(e) => setEditTanggalLahir(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Jenis Kelamin *</label>
                  <select
                    value={editJenisKelamin}
                    onChange={(e) => setEditJenisKelamin(e.target.value as 'L' | 'P')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">No. Telepon</label>
                  <input
                    type="text"
                    maxLength={15}
                    value={editNoTelepon}
                    onChange={(e) => setEditNoTelepon(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    No. Kartu BPJS (opsional, 13 digit)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={13}
                    value={editNoBpjs}
                    onChange={(e) => setEditNoBpjs(e.target.value)}
                    placeholder="Kosongkan jika pasien belum terdaftar BPJS"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Alamat *</label>
                <input
                  type="text"
                  required
                  value={editAlamat}
                  onChange={(e) => setEditAlamat(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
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
