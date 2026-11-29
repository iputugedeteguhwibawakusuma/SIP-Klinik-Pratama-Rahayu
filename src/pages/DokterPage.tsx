import { Pencil, Plus, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import ClinicLogo from '../components/ClinicLogo';
import { apiRequest, ApiError } from '../lib/api';
import type { Dokter, Poliklinik } from '../types';

interface DokterPageProps {
  token: string;
}

export default function DokterPage({ token }: DokterPageProps) {
  const [rows, setRows] = useState<Dokter[]>([]);
  const [polikliniks, setPolikliniks] = useState<Poliklinik[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Dokter | null>(null);
  const [poliklinikId, setPoliklinikId] = useState('');
  const [nama, setNama] = useState('');
  const [noTelepon, setNoTelepon] = useState('');
  const [aktif, setAktif] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dokRes, poliRes] = await Promise.all([
        apiRequest<{ dokter: Dokter[] }>('/dokter', { token }),
        apiRequest<{ poliklinik: Poliklinik[] }>('/poliklinik', { token }),
      ]);
      setRows(dokRes.dokter);
      setPolikliniks(poliRes.poliklinik);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setPoliklinikId(polikliniks.length > 0 ? String(polikliniks[0].id) : '');
    setNama('');
    setNoTelepon('');
    setAktif(true);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (d: Dokter) => {
    setEditing(d);
    setPoliklinikId(String(d.poliklinik_id));
    setNama(d.nama);
    setNoTelepon(d.no_telepon);
    setAktif(d.aktif === 1);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      if (editing) {
        await apiRequest(`/dokter/${editing.id}`, {
          method: 'PUT',
          token,
          body: { poliklinik_id: Number(poliklinikId), nama, no_telepon: noTelepon, aktif },
        });
        setNotice(`Data dokter "${nama}" berhasil diperbarui.`);
      } else {
        await apiRequest('/dokter', {
          method: 'POST',
          token,
          body: { poliklinik_id: Number(poliklinikId), nama, no_telepon: noTelepon, aktif },
        });
        setNotice(`Dokter "${nama}" berhasil ditambahkan.`);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Gagal menyimpan data dokter.');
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
            <h1 className="font-display text-2xl font-bold text-slate-900">Kelola Dokter</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Kelola data dokter beserta poliklinik tempat dokter berpraktik.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Dokter</span>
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
          <div className="p-8 text-center text-sm text-slate-500">Memuat data dokter...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-semibold text-slate-600">
                  <th className="px-6 py-3">Nama Dokter</th>
                  <th className="px-6 py-3">Poliklinik</th>
                  <th className="px-6 py-3">No. Telepon</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rows.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/80">
                    <td className="px-6 py-3 font-medium text-slate-900">{d.nama}</td>
                    <td className="px-6 py-3 text-slate-700">
                      <span className="font-mono text-xs text-slate-500 mr-1.5">
                        [{d.poliklinik_kode}]
                      </span>
                      {d.poliklinik_nama}
                    </td>
                    <td className="px-6 py-3 font-mono text-slate-600">{d.no_telepon}</td>
                    <td className="px-6 py-3">
                      <span
                        className={
                          d.aktif === 1
                            ? 'text-emerald-700 font-medium'
                            : 'text-red-700 font-medium'
                        }
                      >
                        {d.aktif === 1 ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(d)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-100 rounded-md"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Ubah</span>
                      </button>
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
                {editing ? 'Ubah Data Dokter' : 'Tambah Dokter Baru'}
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
                <label className="block text-sm font-medium text-slate-700 mb-1">Poliklinik *</label>
                <select
                  required
                  value={poliklinikId}
                  onChange={(e) => setPoliklinikId(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {polikliniks.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.kode} - {p.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Nama Dokter *
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  placeholder="Contoh: dr. Kadek Surya Dharma"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Nomor Telepon *
                </label>
                <input
                  type="text"
                  required
                  maxLength={15}
                  value={noTelepon}
                  onChange={(e) => setNoTelepon(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  placeholder="08xxxxxxxxxx"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aktif}
                  onChange={(e) => setAktif(e.target.checked)}
                  className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                <span>Dokter Aktif</span>
              </label>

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
