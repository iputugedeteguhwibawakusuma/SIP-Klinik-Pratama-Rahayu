import { ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import ClinicLogo from './components/ClinicLogo';
import Layout, { type AppRoute } from './components/Layout';
import { apiRequest } from './lib/api';
import DashboardPage from './pages/DashboardPage';
import DokterPage from './pages/DokterPage';
import HtmlComponentsPage from './pages/HtmlComponentsPage';
import JadwalPage from './pages/JadwalPage';
import LoginPage from './pages/LoginPage';
import PatientsPage from './pages/PatientsPage';
import PoliklinikPage from './pages/PoliklinikPage';
import PublicQueuePage from './pages/PublicQueuePage';
import QueuePanelPage from './pages/QueuePanelPage';
import RegistrationPage from './pages/RegistrationPage';
import ReportsPage from './pages/ReportsPage';
import UsersPage from './pages/UsersPage';
import VisitHistoryPage from './pages/VisitHistoryPage';
import type { Pasien, User } from './types';

const PATH_TO_ROUTE: Record<string, AppRoute> = {
  '/': 'dashboard',
  '/dashboard': 'dashboard',
  '/pendaftaran': 'pendaftaran',
  '/pendaftaran/pasien-baru': 'pendaftaran',
  '/pendaftaran/pasien-lama': 'pendaftaran-lama',
  '/pasien': 'pasien',
  '/riwayat-kunjungan': 'riwayat-kunjungan',
  '/antrean': 'antrean',
  '/pengguna': 'users',
  '/poliklinik': 'poliklinik',
  '/dokter': 'dokter',
  '/jadwal': 'jadwal',
  '/laporan': 'laporan',
  '/komponen-html': 'komponen-html',
  '/layar-antrean': 'layar-antrean',
};

const ROUTE_TO_PATH: Record<AppRoute, string> = {
  dashboard: '/dashboard',
  pendaftaran: '/pendaftaran',
  'pendaftaran-lama': '/pendaftaran/pasien-lama',
  pasien: '/pasien',
  'riwayat-kunjungan': '/riwayat-kunjungan',
  antrean: '/antrean',
  users: '/pengguna',
  poliklinik: '/poliklinik',
  dokter: '/dokter',
  jadwal: '/jadwal',
  laporan: '/laporan',
  'komponen-html': '/komponen-html',
  'layar-antrean': '/layar-antrean',
};

const ADMIN_ROUTES: AppRoute[] = ['users', 'poliklinik', 'dokter', 'jadwal', 'laporan'];
const PETUGAS_ROUTES: AppRoute[] = ['pendaftaran', 'pendaftaran-lama', 'pasien', 'riwayat-kunjungan', 'antrean'];

function resolveRouteFromPath(pathname: string): AppRoute {
  return PATH_TO_ROUTE[pathname] ?? 'dashboard';
}

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [restoringSession, setRestoringSession] = useState(true);
  const [preselectedPatient, setPreselectedPatient] = useState<Pasien | null>(null);
  const [route, setRoute] = useState<AppRoute>(() =>
    resolveRouteFromPath(window.location.pathname)
  );

  useEffect(() => {
    let active = true;
    apiRequest<{ user: User; token: string }>('/auth/me')
      .then((res) => {
        if (active && res.user && res.token) {
          setToken(res.token);
          setUser(res.user);
        }
      })
      .catch(() => {
        // No active session cookie; show login screen
      })
      .finally(() => {
        if (active) setRestoringSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRouteFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((target: AppRoute) => {
    setRoute(target);
    const nextPath = ROUTE_TO_PATH[target];
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  }, []);

  const handleLoginSuccess = (newToken: string, loggedInUser: User) => {
    setToken(newToken);
    setUser(loggedInUser);
    navigate('dashboard');
  };

  const handleLogout = async () => {
    if (token) {
      await apiRequest('/auth/logout', { method: 'POST', token }).catch(() => {});
    }
    setToken(null);
    setUser(null);
    navigate('dashboard');
    window.history.replaceState({}, '', '/');
  };

  // Public queue display requires NO login (KF-12, UJ-19)
  if (route === 'layar-antrean') {
    return (
      <PublicQueuePage
        isAuthenticated={Boolean(token && user)}
        onBackToPortal={() => {
          if (token && user) {
            navigate('dashboard');
          } else {
            setRoute('dashboard');
            window.history.pushState({}, '', '/');
          }
        }}
      />
    );
  }

  if (restoringSession) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 gap-4">
        <ClinicLogo className="w-24 h-24 border border-slate-200 p-1" />
        <div className="text-center">
          <div className="font-display text-base font-bold text-slate-900">
            Klinik Pratama Rahayu
          </div>
          <div className="text-xs text-slate-500 mt-1">Memeriksa sesi masuk...</div>
        </div>
      </div>
    );
  }

  // Require login for all operational routes (KNF-01)
  if (!token || !user) {
    if (route === 'komponen-html') {
      return (
        <div className="min-h-screen bg-slate-50 px-4 sm:px-8 py-8 max-w-7xl mx-auto">
          <HtmlComponentsPage
            onBack={() => {
              setRoute('dashboard');
              window.history.pushState({}, '', '/');
            }}
          />
        </div>
      );
    }
    return (
      <LoginPage
        onLoginSuccess={handleLoginSuccess}
        onOpenPublicQueue={() => navigate('layar-antrean')}
        onOpenHtmlComponents={() => navigate('komponen-html')}
      />
    );
  }

  // Client-side RBAC guard matching server middleware (UJ-03)
  const renderDenied = (requiredRoleLabel: string) => (
    <div className="bg-white border border-red-200 rounded-xl p-8 max-w-lg mx-auto my-12 text-center space-y-3">
      <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-red-50 text-red-700 mx-auto">
        <ShieldAlert className="w-5 h-5" />
      </div>
      <h1 className="font-display text-lg font-bold text-slate-900">Akses Ditolak</h1>
      <p className="text-sm text-slate-600">
        Halaman ini hanya dapat diakses oleh pengguna dengan peran {requiredRoleLabel}.
      </p>
      <button
        type="button"
        onClick={() => navigate('dashboard')}
        className="mt-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
      >
        Kembali ke Dashboard
      </button>
    </div>
  );

  const renderContent = () => {
    if (ADMIN_ROUTES.includes(route) && user.role !== 'admin') {
      return renderDenied('Administrator');
    }
    if (PETUGAS_ROUTES.includes(route) && user.role !== 'petugas' && user.role !== 'admin') {
      return renderDenied('Petugas Pendaftaran atau Administrator');
    }

    switch (route) {
      case 'dashboard':
        return <DashboardPage token={token} user={user} onNavigate={navigate} />;
      case 'pendaftaran':
      case 'pendaftaran-lama':
        return (
          <RegistrationPage
            token={token}
            initialTab={route === 'pendaftaran-lama' ? 'lama' : 'baru'}
            preselectedPatient={preselectedPatient}
            onClearPreselectedPatient={() => setPreselectedPatient(null)}
            onTabChange={(nextTab) =>
              navigate(nextTab === 'lama' ? 'pendaftaran-lama' : 'pendaftaran')
            }
          />
        );
      case 'pasien':
        return (
          <PatientsPage
            token={token}
            onRegisterVisit={(pasien) => {
              setPreselectedPatient(pasien);
              navigate('pendaftaran-lama');
            }}
          />
        );
      case 'riwayat-kunjungan':
        return (
          <VisitHistoryPage
            token={token}
            onRegisterVisit={(pasien) => {
              setPreselectedPatient(pasien);
              navigate('pendaftaran-lama');
            }}
          />
        );
      case 'antrean':
        return <QueuePanelPage token={token} />;
      case 'users':
        return <UsersPage token={token} currentUserId={user.id} />;
      case 'poliklinik':
        return <PoliklinikPage token={token} />;
      case 'dokter':
        return <DokterPage token={token} />;
      case 'jadwal':
        return <JadwalPage token={token} />;
      case 'laporan':
        return <ReportsPage token={token} />;
      case 'komponen-html':
        return <HtmlComponentsPage />;
      default:
        return <DashboardPage token={token} user={user} onNavigate={navigate} />;
    }
  };

  return (
    <Layout
      token={token}
      user={user}
      activeRoute={route}
      onNavigate={navigate}
      onUserUpdated={setUser}
      onLogout={handleLogout}
    >
      {renderContent()}
    </Layout>
  );
}
