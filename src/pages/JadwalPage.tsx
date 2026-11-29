import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import ClinicLogo from '../components/ClinicLogo';
import { apiRequest, ApiError } from '../lib/api';
import { HARI_MAP, type Dokter, type JadwalPraktik } from '../types';

interface JadwalPageProps {
  token: string;
}

export default function JadwalPage({ token }: JadwalPageProps) {
  const [rows, setRows] = useState<JadwalPraktik[]>([]);
  const [dokters, setDokters] = useState<Dokter[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JadwalPraktik | null>(null);
  const [dokterId, setDokterId] = useState('');
  const [hari, setHari] = useState('1');
  const [jamMulai, setJamMulai] = useState('08:00');
  const [jamSelesai, setJamSelesai] = useState('14:00');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [jadwalRes, dokRes] = await Promise.all([
        apiRequest<{ jadwal: JadwalPraktik[] }>('/jadwal', { token }),
        apiRequest<{ dokter: Dokter[] }>('/dokter', { token }),
      ]);
      setRows(jadwalRes.jadwal);
      setDokters(dokRes.dokter);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setDokterId(dokters.length > 0 ? String(dokters[0].id) : '');
    setHari('1');
    setJamMulai('08:00');
    setJamSelesai('14:00');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (j: JadwalPraktik) => {
    setEditing(j);
    setDokterId(String(j.dokter_id));
    setHari(String(j.hari));
    setJamMulai(j.jam_mulai);
    setJamSelesai(j.jam_selesai);
    setFormError('');
    setModalOpen(true);
  };

  const handleDelete = async (j: JadwalPraktik) => {
    try {
      await apiRequest(`/jadwal/${j.id}`, { method: 'DELETE', token });
      setNotice(`Jadwal ${j.dokter_nama} (${HARI_MAP[j.hari]}) berhasil dihapus.`);
      await loadData();
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : 'Gagal menghapus jadwal.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        dokter_id: Number(dokterId),
        hari: Number(hari),
        jam_mulai: jamMulai,
        jam_selesai: jamSelesai,
      };
      if (editing) {
        await apiRequest(`/jadwal/${editing.id}`, {
          method: 'PUT',
          token,
          body: payload,
        });
        setNotice('Jadwal praktik dokter berhasil diperbarui.');
      } else {
        await apiRequest('/jadwal', {
          method: 'POST',
          token,
          body: payload,
        });
        setNotice('Jadwal praktik dokter berhasil ditambahkan.');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Gagal menyimpan jadwal praktik.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <ClinicLogo className="w-11 h-11 border border-slate-200" />
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">Jadwal Praktik Dokter</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Atur hari dan jam praktik setiap dokter sebagai dasar pemilihan dokter saat pendaftaran.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Jadwal</span>
        </button>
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
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat jadwal praktik...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                  <th className="px-6 py-3">Hari</th>
                  <th className="px-6 py-3">Dokter</th>
                  <th className="px-6 py-3">Poliklinik</th>
                  <th className="px-6 py-3">Jam Mulai</th>
                  <th className="px-6 py-3">Jam Selesai</th>
                  <th className="px-6 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rows.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50/80">
                    <td className="px-6 py-3 font-medium text-slate-900">
                      {HARI_MAP[j.hari] ?? `Hari ${j.hari}`}
                    </td>
                    <td className="px-6 py-3 font-medium text-slate-900">{j.dokter_nama}</td>
                    <td className="px-6 py-3 text-slate-700">
                      <span className="font-mono text-xs text-slate-500 mr-1.5">
                        [{j.poliklinik_kode}]
                      </span>
                      {j.poliklinik_nama}
                    </td>
                    <td className="px-6 py-3 font-mono tabular-nums text-slate-700">
                      {j.jam_mulai}
                    </td>
                    <td className="px-6 py-3 font-mono tabular-nums text-slate-700">
                      {j.jam_selesai}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(j)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-100 rounded-md"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Ubah</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(j)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-md"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {editing ? 'Ubah Jadwal Praktik' : 'Tambah Jadwal Praktik'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label="Tutup modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Dokter *</label>
                <select
                  required
                  value={dokterId}
                  onChange={(e) => setDokterId(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {dokters.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nama} ({d.poliklinik_nama})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Hari Praktik *
                </label>
                <select
                  required
                  value={hari}
                  onChange={(e) => setHari(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {Object.entries(HARI_MAP).map(([num, label]) => (
                    <option key={num} value={num}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Jam Mulai *
                  </label>
                  <input
                    type="time"
                    required
                    value={jamMulai}
                    onChange={(e) => setJamMulai(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Jam Selesai *
                  </label>
                  <input
                    type="time"
                    required
                    value={jamSelesai}
                    onChange={(e) => setJamSelesai(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
