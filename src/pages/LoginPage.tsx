import { Eye, EyeOff, HelpCircle, KeyRound, Lock, MonitorPlay, ShieldCheck, UserCheck } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import ClinicLogo from '../components/ClinicLogo';
import { apiRequest, ApiError } from '../lib/api';
import type { LoginProfile, User } from '../types';

const LAST_USERNAME_KEY = 'sip_last_username';

interface LoginPageProps {
  onLoginSuccess: (token: string, user: User) => void;
  onOpenPublicQueue: () => void;
  onOpenHtmlComponents?: () => void;
}

export default function LoginPage({
  onLoginSuccess,
  onOpenPublicQueue,
  onOpenHtmlComponents,
}: LoginPageProps) {
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [profiles, setProfiles] = useState<LoginProfile[]>([]);

  // Login state
  const [loginMode, setLoginMode] = useState<'password' | 'pin'>('password');
  const [username, setUsername] = useState(() => {
    try {
      return localStorage.getItem(LAST_USERNAME_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showHelp, setShowHelp] = useState(false);

  // First-run setup state
  const [setupName, setSetupName] = useState('Administrator Klinik');
  const [setupUsername, setSetupUsername] = useState('admin');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [setupPin, setSetupPin] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const passwordInputRef = useRef<HTMLInputElement>(null);
  const pinInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<{ needsAdminSetup: boolean }>('/auth/setup-status'),
      apiRequest<{ profiles: LoginProfile[] }>('/auth/profiles').catch(() => ({ profiles: [] })),
    ])
      .then(([statusRes, profilesRes]) => {
        if (!active) return;
        setNeedsSetup(statusRes.needsAdminSetup);
        const list = profilesRes.profiles ?? [];
        setProfiles(list);

        if (!statusRes.needsAdminSetup && list.length > 0) {
          const saved = (() => {
            try {
              return localStorage.getItem(LAST_USERNAME_KEY) ?? '';
            } catch {
              return '';
            }
          })();
          const matched = list.find((p) => p.username === saved) ?? list[0];
          if (matched) {
            setUsername(matched.username);
            if (matched.has_pin) {
              setLoginMode('pin');
            }
          }
        }
      })
      .catch(() => {
        // Fallback to standard login if check fails
      })
      .finally(() => {
        if (active) setCheckingSetup(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const persistLastUsername = (uname: string) => {
    try {
      localStorage.setItem(LAST_USERNAME_KEY, uname.trim().toLowerCase());
    } catch {
      // Ignore storage failures in restricted contexts
    }
  };

  const handleSelectProfile = (profile: LoginProfile) => {
    setUsername(profile.username);
    setError('');
    setPassword('');
    setPin('');
    if (profile.has_pin) {
      setLoginMode('pin');
      setTimeout(() => pinInputRef.current?.focus(), 20);
    } else {
      setLoginMode('password');
      setTimeout(() => passwordInputRef.current?.focus(), 20);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (loginMode === 'pin') {
        const res = await apiRequest<{ token: string; user: User }>('/auth/pin-login', {
          method: 'POST',
          body: { username, pin, rememberMe },
        });
        persistLastUsername(res.user.username);
        onLoginSuccess(res.token, res.user);
      } else {
        const res = await apiRequest<{ token: string; user: User }>('/auth/login', {
          method: 'POST',
          body: { username, password, rememberMe },
        });
        persistLastUsername(res.user.username);
        onLoginSuccess(res.token, res.user);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal masuk ke sistem.');
    } finally {
      setLoading(false);
    }
  };

  const handleSetupAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (setupPassword.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }
    if (setupPassword !== setupConfirm) {
      setError('Konfirmasi kata sandi tidak sesuai.');
      return;
    }
    if (setupPin && !/^\d{4,6}$/.test(setupPin)) {
      setError('PIN cepat harus 4 sampai 6 digit angka.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/auth/setup-admin', {
        method: 'POST',
        body: {
          name: setupName,
          username: setupUsername,
          password: setupPassword,
          ...(setupPin ? { pin: setupPin } : {}),
        },
      });
      persistLastUsername(res.user.username);
      onLoginSuccess(res.token, res.user);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal mengaktifkan akun Administrator.');
    } finally {
      setLoading(false);
    }
  };

  const selectedProfile = profiles.find(
    (p) => p.username.toLowerCase() === username.trim().toLowerCase()
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between px-4 py-6 sm:py-8">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <ClinicLogo className="w-10 h-10 border border-slate-200" />
          <div className="min-w-0">
            <div className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
              SIP Klinik Pratama Rahayu
            </div>
            <div className="text-xs text-slate-500 hidden sm:block">
              Sistem Informasi Pendaftaran &amp; Antrean Poliklinik
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {onOpenHtmlComponents && (
            <button
              type="button"
              onClick={onOpenHtmlComponents}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Komponen HTML</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenPublicQueue}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-teal-800 bg-white border border-slate-200 hover:border-teal-600 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <MonitorPlay className="w-4 h-4 text-teal-700" />
            <span>Layar Antrean Publik</span>
          </button>
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Initial Visual Brand Showcase */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col items-center text-center space-y-6">
          <ClinicLogo className="w-36 h-36 sm:w-44 sm:h-44 border border-slate-200 p-1.5" />

          <div className="space-y-2 max-w-md">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Klinik Pratama Rahayu
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Portal terpadu pendaftaran pasien, penomoran rekam medis harian, antrean poliklinik, dan riwayat kunjungan pasien.
            </p>
          </div>

          <div className="w-full grid grid-cols-2 gap-3 text-left pt-2 border-t border-slate-200">
            <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
              <div className="text-xs font-semibold text-slate-900">Pasien Baru &amp; Lama</div>
              <div className="text-xs text-slate-500 mt-0.5">
                No. RM &amp; urutan kunjungan otomatis per hari
              </div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
              <div className="text-xs font-semibold text-slate-900">Umum &amp; BPJS</div>
              <div className="text-xs text-slate-500 mt-0.5">
                Validasi kartu 13 digit &amp; nomor rujukan faskes
              </div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
              <div className="text-xs font-semibold text-slate-900">Riwayat Harian</div>
              <div className="text-xs text-slate-500 mt-0.5">
                Pantau data pasien harian &amp; riwayat kunjungan
              </div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
              <div className="text-xs font-semibold text-slate-900">Antrean Real-Time</div>
              <div className="text-xs text-slate-500 mt-0.5">
                Panel panggilan petugas &amp; layar ruang tunggu
              </div>
            </div>
          </div>
        </section>

        {/* Login / Initial Setup Panel */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto lg:max-w-none bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          {checkingSetup ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Memeriksa status sistem...
            </div>
          ) : needsSetup ? (
            <>
              <div className="mb-6">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-700 mb-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Pengaturan Awal Sistem</span>
                </div>
                <h1 className="font-display text-2xl font-bold text-slate-900">
                  Aktivasi Akun Administrator
                </h1>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  Tentukan kata sandi akun Administrator pertama untuk mulai mengelola data master
                  klinik dan membuat akun Petugas Pendaftaran.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSetupAdmin} className="space-y-4">
                <div>
                  <label htmlFor="setup-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Nama Lengkap
                  </label>
                  <input
                    id="setup-name"
                    type="text"
                    required
                    value={setupName}
                    onChange={(e) => setSetupName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                    placeholder="Contoh: Administrator Klinik"
                  />
                </div>

                <div>
                  <label htmlFor="setup-username" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Username Administrator
                  </label>
                  <input
                    id="setup-username"
                    type="text"
                    required
                    value={setupUsername}
                    onChange={(e) => setSetupUsername(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                    placeholder="admin"
                  />
                </div>

                <div>
                  <label htmlFor="setup-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Kata Sandi Baru
                  </label>
                  <input
                    id="setup-password"
                    type="password"
                    required
                    minLength={6}
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                    placeholder="Minimal 6 karakter"
                  />
                </div>

                <div>
                  <label htmlFor="setup-confirm" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Konfirmasi Kata Sandi
                  </label>
                  <input
                    id="setup-confirm"
                    type="password"
                    required
                    minLength={6}
                    value={setupConfirm}
                    onChange={(e) => setSetupConfirm(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                    placeholder="Ulangi kata sandi"
                  />
                </div>

                <div>
                  <label htmlFor="setup-pin" className="block text-sm font-medium text-slate-700 mb-1.5">
                    PIN Cepat (Opsional, 4–6 digit)
                  </label>
                  <input
                    id="setup-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={setupPin}
                    onChange={(e) => setSetupPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono tracking-widest bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                    placeholder="Untuk login cepat berikutnya"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {loading ? 'Mengaktifkan Akun...' : 'Aktifkan dan Masuk'}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="mb-5 flex items-center gap-3.5">
                <ClinicLogo className="w-12 h-12 border border-slate-200" />
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Portal Staf Klinik</span>
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                    Masuk ke Sistem
                  </h2>
                </div>
              </div>
              <p className="text-sm text-slate-600 mb-5">
                Pilih akun staf atau masukkan username untuk masuk menggunakan kata sandi maupun PIN cepat.
              </p>

              {/* Quick Staff Profile Selector */}
              {profiles.length > 0 && (
                <div className="mb-5">
                  <div className="text-xs font-semibold text-slate-600 mb-2">
                    Pilih Akun Staf ({profiles.length})
                  </div>
                  <div className="grid grid-cols-1 gap-2 max-h-44 overflow-y-auto pr-0.5">
                    {profiles.map((p) => {
                      const isSelected = username.trim().toLowerCase() === p.username.toLowerCase();
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectProfile(p)}
                          className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-3 ${
                            isSelected
                              ? 'border-teal-600 bg-teal-50/70'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900 truncate flex items-center gap-1.5">
                              {isSelected && <UserCheck className="w-3.5 h-3.5 text-teal-700 shrink-0" />}
                              <span className="truncate">{p.name}</span>
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                              <span className="font-mono">@{p.username}</span>
                              <span aria-hidden="true">·</span>
                              <span>{p.role === 'admin' ? 'Administrator' : 'Petugas'}</span>
                            </div>
                          </div>
                          {p.has_pin && (
                            <span className="text-[11px] font-medium text-teal-700 shrink-0">
                              PIN Aktif
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Login Mode Switch */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg mb-4">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode('password');
                    setError('');
                    setTimeout(() => passwordInputRef.current?.focus(), 20);
                  }}
                  className={`py-1.5 px-3 text-xs font-semibold rounded-md transition-colors inline-flex items-center justify-center gap-1.5 ${
                    loginMode === 'password'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Kata Sandi</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode('pin');
                    setError('');
                    setTimeout(() => pinInputRef.current?.focus(), 20);
                  }}
                  className={`py-1.5 px-3 text-xs font-semibold rounded-md transition-colors inline-flex items-center justify-center gap-1.5 ${
                    loginMode === 'pin'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>PIN Cepat</span>
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-4 p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="login-username" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Username
                  </label>
                  <input
                    id="login-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                    placeholder="Masukkan username"
                  />
                </div>

                {loginMode === 'password' ? (
                  <div>
                    <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Kata Sandi
                    </label>
                    <div className="relative">
                      <input
                        ref={passwordInputRef}
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 pr-10 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                        placeholder="Masukkan kata sandi"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="login-pin" className="block text-sm font-medium text-slate-700 mb-1.5">
                      PIN Cepat (4–6 digit angka)
                    </label>
                    <input
                      ref={pinInputRef}
                      id="login-pin"
                      type="password"
                      inputMode="numeric"
                      required
                      minLength={4}
                      maxLength={6}
                      pattern="\d{4,6}"
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="w-full px-3.5 py-2.5 text-base font-mono tracking-widest bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                      placeholder="••••"
                    />
                    {selectedProfile && !selectedProfile.has_pin && (
                      <p className="mt-1.5 text-xs text-amber-700">
                        Akun ini belum mengaktifkan PIN cepat. Masuk dengan kata sandi lalu atur PIN cepat dari menu samping.
                      </p>
                    )}
                  </div>
                )}

                <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  <span>Tetap masuk di peramban ini saat halaman dimuat ulang</span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {loading ? 'Memverifikasi...' : loginMode === 'pin' ? 'Masuk dengan PIN' : 'Masuk'}
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowHelp((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-teal-700"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{showHelp ? 'Tutup panduan masuk' : 'Butuh bantuan masuk / lupa kata sandi?'}</span>
                </button>

                {showHelp && (
                  <div className="mt-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 space-y-2 leading-relaxed">
                    <p>
                      <strong className="text-slate-800">Petugas Pendaftaran:</strong> Jika lupa kata sandi atau PIN,
                      Administrator dapat mengatur ulang melalui menu <em>Kelola Pengguna</em>.
                    </p>
                    <p>
                      <strong className="text-slate-800">Administrator:</strong> Jika lupa kata sandi akun{' '}
                      <span className="font-mono text-slate-800">admin</span>, atur variabel{' '}
                      <span className="font-mono text-slate-800">ADMIN_INITIAL_PASSWORD</span> pada pengaturan{' '}
                      <em>Secrets</em> lalu muat ulang aplikasi.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center text-xs text-slate-500">
        Sistem Informasi Pendaftaran Pasien · Klinik Pratama Rahayu
      </footer>
    </div>
  );
}
