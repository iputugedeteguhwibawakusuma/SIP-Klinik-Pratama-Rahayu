import {
  Building2,
  CalendarClock,
  ClipboardList,
  Code2,
  FileBarChart2,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MonitorPlay,
  Stethoscope,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { apiRequest, ApiError } from '../lib/api';
import type { User } from '../types';
import ClinicLogo from './ClinicLogo';

export type AppRoute =
  | 'dashboard'
  | 'pendaftaran'
  | 'pendaftaran-lama'
  | 'pasien'
  | 'riwayat-kunjungan'
  | 'antrean'
  | 'users'
  | 'poliklinik'
  | 'dokter'
  | 'jadwal'
  | 'laporan'
  | 'komponen-html'
  | 'layar-antrean';

interface NavItem {
  id: AppRoute;
  label: string;
  icon: typeof LayoutDashboard;
  roles: Array<'admin' | 'petugas'>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'petugas'] },
  { id: 'pendaftaran', label: 'Daftar Pasien Baru', icon: UserPlus, roles: ['petugas', 'admin'] },
  { id: 'pendaftaran-lama', label: 'Daftar Pasien Lama', icon: UserCheck, roles: ['petugas', 'admin'] },
  { id: 'pasien', label: 'Data Pasien', icon: Users, roles: ['petugas', 'admin'] },
  { id: 'riwayat-kunjungan', label: 'Riwayat & Data Harian', icon: History, roles: ['petugas', 'admin'] },
  { id: 'antrean', label: 'Antrean Poliklinik', icon: ClipboardList, roles: ['petugas', 'admin'] },
  { id: 'users', label: 'Kelola Pengguna', icon: Users, roles: ['admin'] },
  { id: 'poliklinik', label: 'Kelola Poliklinik', icon: Building2, roles: ['admin'] },
  { id: 'dokter', label: 'Kelola Dokter', icon: Stethoscope, roles: ['admin'] },
  { id: 'jadwal', label: 'Jadwal Praktik', icon: CalendarClock, roles: ['admin'] },
  { id: 'laporan', label: 'Laporan Kunjungan', icon: FileBarChart2, roles: ['admin'] },
];

const ROUTE_TITLES: Record<AppRoute, string> = {
  dashboard: 'Dashboard',
  pendaftaran: 'Pendaftaran Pasien Baru',
  'pendaftaran-lama': 'Pendaftaran Pasien Lama',
  pasien: 'Data Pasien',
  'riwayat-kunjungan': 'Riwayat Kunjungan & Data Harian',
  antrean: 'Panel Antrean Poliklinik',
  users: 'Kelola Pengguna',
  poliklinik: 'Kelola Poliklinik',
  dokter: 'Kelola Dokter',
  jadwal: 'Jadwal Praktik Dokter',
  laporan: 'Laporan Kunjungan',
  'komponen-html': 'Komponen HTML5',
  'layar-antrean': 'Layar Antrean Publik',
};

interface LayoutProps {
  token: string;
  user: User;
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onUserUpdated: (user: User) => void;
  onLogout: () => void;
  children: ReactNode;
}

export default function Layout({
  token,
  user,
  activeRoute,
  onNavigate,
  onUserUpdated,
  onLogout,
  children,
}: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [pinError, setPinError] = useState('');
  const [pinNotice, setPinNotice] = useState('');

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const roleLabel = user.role === 'admin' ? 'Administrator' : 'Petugas Pendaftaran';

  const handleSelect = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  const openPinModal = () => {
    setMobileOpen(false);
    setNewPin('');
    setPinError('');
    setPinModalOpen(true);
  };

  const handleSavePin = async (e: FormEvent) => {
    e.preventDefault();
    setPinError('');
    setSavingPin(true);
    try {
      const res = await apiRequest<{ user: User }>('/auth/me/pin', {
        method: 'PUT',
        token,
        body: { pin: newPin },
      });
      onUserUpdated(res.user);
      setPinModalOpen(false);
      setPinNotice('PIN cepat berhasil disimpan. Anda dapat masuk berikutnya menggunakan PIN.');
    } catch (err) {
      setPinError(err instanceof ApiError ? err.message : 'Gagal menyimpan PIN cepat.');
    } finally {
      setSavingPin(false);
    }
  };

  const handleClearPin = async () => {
    setPinError('');
    setSavingPin(true);
    try {
      const res = await apiRequest<{ user: User }>('/auth/me/pin', {
        method: 'PUT',
        token,
        body: { pin: null },
      });
      onUserUpdated(res.user);
      setPinModalOpen(false);
      setPinNotice('PIN cepat dinonaktifkan untuk akun Anda.');
    } catch (err) {
      setPinError(err instanceof ApiError ? err.message : 'Gagal menghapus PIN cepat.');
    } finally {
      setSavingPin(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-3">
          <ClinicLogo className="w-11 h-11 border border-slate-200" />
          <div className="min-w-0">
            <div className="font-display text-base font-bold tracking-tight text-slate-900 truncate">
              SIP Klinik
            </div>
            <div className="text-xs text-slate-500 truncate">Klinik Pratama Rahayu</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Menu utama">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 text-left ${
                  isActive
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-teal-700' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-1">
          <button
            type="button"
            onClick={openPinModal}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0 text-left"
          >
            <span className="inline-flex items-center gap-3">
              <KeyRound className="w-4 h-4 text-slate-400 shrink-0" />
              <span>{user.has_pin ? 'Ubah PIN Cepat' : 'Atur PIN Cepat'}</span>
            </span>
            {user.has_pin && (
              <span className="text-[11px] font-medium text-teal-700">Aktif</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => handleSelect('komponen-html')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 text-left ${
              activeRoute === 'komponen-html'
                ? 'bg-teal-50 text-teal-800'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Code2 className={`w-4 h-4 shrink-0 ${activeRoute === 'komponen-html' ? 'text-teal-700' : 'text-slate-400'}`} />
            <span>Komponen HTML</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelect('layar-antrean')}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0 text-left"
          >
            <MonitorPlay className="w-4 h-4 text-slate-400 shrink-0" />
            <span>Layar Antrean Publik</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0 text-left"
          >
            <LogOut className="w-4 h-4 text-red-600 shrink-0" />
            <span>Keluar / Ganti Akun</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <ClinicLogo className="w-10 h-10 border border-slate-200" />
                <div className="min-w-0">
                  <div className="font-display text-base font-bold text-slate-900 truncate">SIP Klinik</div>
                  <div className="text-xs text-slate-500 truncate">Klinik Pratama Rahayu</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const isActive = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap text-left ${
                      isActive
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200 space-y-1">
              <button
                type="button"
                onClick={openPinModal}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg text-left"
              >
                <KeyRound className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{user.has_pin ? 'Ubah PIN Cepat' : 'Atur PIN Cepat'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelect('komponen-html')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg text-left ${
                  activeRoute === 'komponen-html'
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Code2 className="w-4 h-4 shrink-0" />
                <span>Komponen HTML</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelect('layar-antrean')}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg text-left"
              >
                <MonitorPlay className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Layar Antrean Publik</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg text-left"
              >
                <LogOut className="w-4 h-4 text-red-600 shrink-0" />
                <span>Keluar / Ganti Akun</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5 text-sm min-w-0 truncate">
              <ClinicLogo className="w-7 h-7 border border-slate-200 lg:hidden" />
              <span className="hidden sm:inline text-slate-400 whitespace-nowrap">
                Klinik Pratama Rahayu
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-slate-900 truncate">
                {ROUTE_TITLES[activeRoute]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 whitespace-nowrap">
              <span className="font-medium text-slate-900">{user.name}</span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span>{roleLabel}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('layar-antrean')}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <MonitorPlay className="w-3.5 h-3.5" />
              <span>Layar Publik</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {pinNotice && (
            <div className="mb-5 p-3.5 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
              <span>{pinNotice}</span>
              <button type="button" onClick={() => setPinNotice('')} className="text-xs underline">
                Tutup
              </button>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Quick PIN Setup Modal */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {user.has_pin ? 'Ubah PIN Cepat' : 'Atur PIN Cepat'}
              </h2>
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label="Tutup modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Buat PIN 4 sampai 6 digit angka untuk masuk lebih cepat dari halaman login tanpa mengetik kata sandi panjang.
            </p>

            {pinError && (
              <div className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
                {pinError}
              </div>
            )}

            <form onSubmit={handleSavePin} className="space-y-4">
              <div>
                <label htmlFor="self-pin" className="block text-sm font-medium text-slate-700 mb-1">
                  PIN Cepat (4–6 digit angka)
                </label>
                <input
                  id="self-pin"
                  type="password"
                  inputMode="numeric"
                  required
                  minLength={4}
                  maxLength={6}
                  pattern="\d{4,6}"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full px-3.5 py-2.5 text-base font-mono tracking-widest border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  placeholder="••••"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                {user.has_pin ? (
                  <button
                    type="button"
                    disabled={savingPin}
                    onClick={handleClearPin}
                    className="px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg"
                  >
                    Nonaktifkan PIN
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPinModalOpen(false)}
                    className="px-3.5 py-2 text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingPin}
                    className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg disabled:opacity-50"
                  >
                    {savingPin ? 'Menyimpan...' : 'Simpan PIN'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
