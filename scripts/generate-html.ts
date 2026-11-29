import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(process.cwd(), 'public/html');
fs.mkdirSync(OUT_DIR, { recursive: true });

const LOGO_URL = '/assets/aistudio/Rahayu_Clinic_Emblem_Logo_07f970d3.png';

const SHARED_CSS = `
:root {
  --bg: #f8fafc;
  --surface: #ffffff;
  --surface-muted: #f1f5f9;
  --border: #e2e8f0;
  --border-strong: #cbd5e1;
  --text: #0f172a;
  --text-muted: #475569;
  --text-subtle: #64748b;
  --teal: #0f766e;
  --teal-hover: #115e59;
  --teal-soft: #f0fdfa;
  --teal-border: #99f6e4;
  --emerald: #047857;
  --emerald-soft: #ecfdf5;
  --amber: #b45309;
  --red: #b91c1c;
  --red-soft: #fef2f2;
}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--text);
  font-family: 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
h1, h2, h3, h4, .font-display {
  font-family: 'Plus Jakarta Sans', 'DM Sans', -apple-system, sans-serif;
  margin: 0;
}
.font-mono {
  font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
}
.tabular-nums { font-variant-numeric: tabular-nums; }
a { color: inherit; text-decoration: none; }
.container { max-width: 1200px; margin: 0 auto; padding: 24px 20px; }
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
}
.card-pad { padding: 20px 24px; }
.card-header {
  padding: 16px 24px;
  border-bottom: 1px solid var(--border);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.page-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}
.brand-lockup {
  display: flex;
  align-items: center;
  gap: 14px;
}
.logo-img {
  width: 44px;
  height: 44px;
  object-fit: contain;
  border-radius: 999px;
  background: #ffffff;
  border: 1px solid var(--border);
  flex-shrink: 0;
}
.logo-img-lg { width: 144px; height: 144px; padding: 6px; }
.logo-img-md { width: 48px; height: 48px; }
.logo-img-sm { width: 32px; height: 32px; }
.title-xl { font-size: 24px; font-weight: 700; letter-spacing: -0.02em; }
.title-lg { font-size: 18px; font-weight: 700; }
.title-md { font-size: 16px; font-weight: 600; }
.subtitle { font-size: 14px; color: var(--text-muted); margin-top: 2px; }
.muted { font-size: 12px; color: var(--text-subtle); }
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 9px 16px;
  font-size: 13px;
  font-weight: 600;
  border-radius: 8px;
  border: 1px solid transparent;
  cursor: pointer;
  white-space: nowrap;
  font-family: inherit;
}
.btn-primary { background: var(--teal); color: #fff; }
.btn-primary:hover { background: var(--teal-hover); }
.btn-dark { background: var(--text); color: #fff; }
.btn-outline { background: #fff; color: var(--text); border-color: var(--border-strong); }
.btn-soft { background: var(--teal-soft); color: var(--teal); border-color: var(--teal-border); }
.btn-sm { padding: 6px 12px; font-size: 12px; border-radius: 6px; }
.grid { display: grid; gap: 16px; }
.grid-2 { grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); }
.grid-3 { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
.grid-4 { grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
.kpi-value { font-size: 30px; font-weight: 700; margin-top: 6px; }
.table-wrap { width: 100%; overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
thead tr { background: #f8fafc; border-bottom: 1px solid var(--border); }
th {
  padding: 11px 16px;
  text-align: left;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  white-space: nowrap;
}
td {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border);
  vertical-align: middle;
}
tbody tr:last-child td { border-bottom: 0; }
tbody tr:hover { background: #f8fafc; }
.text-right { text-align: right; }
.text-center { text-align: center; }
.nowrap { white-space: nowrap; }
.form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
.field label { display: block; font-size: 13px; font-weight: 500; color: #334155; margin-bottom: 6px; }
.input, select, textarea {
  width: 100%;
  padding: 9px 12px;
  font-size: 14px;
  font-family: inherit;
  color: var(--text);
  background: #fff;
  border: 1px solid var(--border-strong);
  border-radius: 8px;
}
.segmented {
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  background: var(--surface-muted);
  border: 1px solid var(--border);
  border-radius: 10px;
}
.seg-item {
  padding: 6px 14px;
  font-size: 12px;
  font-weight: 600;
  border-radius: 7px;
  color: var(--text-muted);
}
.seg-item.active {
  background: #fff;
  color: var(--text);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
}
.seg-item.active-teal { background: var(--teal); color: #fff; }
.notice-teal {
  background: var(--teal-soft);
  border: 1px solid var(--teal-border);
  border-radius: 10px;
  padding: 14px 16px;
  font-size: 13px;
}
.notice-emerald {
  background: #fff;
  border: 1px solid #6ee7b7;
  border-radius: 12px;
  padding: 20px 24px;
}
.app-shell {
  display: grid;
  grid-template-columns: 256px 1fr;
  min-height: 640px;
  border: 1px solid var(--border);
  border-radius: 14px;
  overflow: hidden;
  background: var(--bg);
}
.sidebar {
  background: #fff;
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
}
.sidebar-brand {
  padding: 16px 18px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  gap: 12px;
}
.sidebar-nav { padding: 14px 10px; display: flex; flex-direction: column; gap: 4px; flex: 1; }
.nav-link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--text-muted);
  border-radius: 8px;
}
.nav-link.active { background: var(--teal-soft); color: var(--teal); font-weight: 600; }
.topbar {
  height: 60px;
  background: #fff;
  border-bottom: 1px solid var(--border);
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.status-menunggu { color: #334155; }
.status-dipanggil { color: var(--amber); font-weight: 600; }
.status-selesai { color: var(--emerald); font-weight: 500; }
.text-teal { color: var(--teal); font-weight: 600; }
.text-emerald { color: var(--emerald); }
.space-y > * + * { margin-top: 20px; }
@media (max-width: 860px) {
  .app-shell { grid-template-columns: 1fr; }
  .sidebar { border-right: 0; border-bottom: 1px solid var(--border); }
}
`;

function wrapPage(title: string, description: string, bodyHtml: string, includeBackBar = true): string {
  const topBackBar = includeBackBar
    ? `<nav aria-label="Navigasi Direktori HTML" style="background:#ffffff;border-bottom:1px solid #e2e8f0;padding:10px 20px;">
  <div style="max-width:1200px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
    <div style="display:flex;align-items:center;gap:10px;font-size:13px;">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" style="width:28px;height:28px;border-radius:999px;object-fit:contain;border:1px solid #e2e8f0;" />
      <a href="/html/index.html" style="font-weight:600;color:#0f766e;">Indeks Komponen HTML</a>
      <span style="color:#cbd5e1;" aria-hidden="true">/</span>
      <span style="color:#475569;">${title}</span>
    </div>
    <div style="display:flex;align-items:center;gap:8px;">
      <a href="/html/semua-komponen-lengkap.html" class="btn btn-sm btn-outline">Semua Komponen (1 File)</a>
      <a href="/" class="btn btn-sm btn-primary">Buka Aplikasi Live</a>
    </div>
  </div>
</nav>`
    : '';

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} — SIP Klinik Pratama Rahayu (HTML)</title>
  <meta name="description" content="${description}" />
  <link rel="icon" type="image/png" href="${LOGO_URL}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700&display=swap" rel="stylesheet" />
  <style>${SHARED_CSS}</style>
</head>
<body>
${topBackBar}
${bodyHtml}
</body>
</html>
`;
}

interface ComponentSpec {
  id: string;
  filename: string;
  title: string;
  category: 'Awal & Publik' | 'Operasional Petugas' | 'Administrator' | 'Komponen Bersama';
  description: string;
  html: string;
}

const COMPONENTS: ComponentSpec[] = [
  {
    id: 'halaman-login',
    filename: '01-halaman-login.html',
    title: '01. Tampilan Awal & Halaman Masuk Staf',
    category: 'Awal & Publik',
    description: 'Tampilan pembuka aplikasi dengan logo Klinik Pratama Rahayu, ringkasan fitur, pemilih akun cepat, serta login kata sandi atau PIN.',
    html: `<main class="container" style="padding-top:32px;padding-bottom:40px;">
  <header style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;margin-bottom:28px;">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img" />
      <div>
        <div class="font-display" style="font-size:18px;font-weight:700;">SIP Klinik Pratama Rahayu</div>
        <div class="muted">Sistem Informasi Pendaftaran &amp; Antrean Poliklinik</div>
      </div>
    </div>
    <a href="/html/09-layar-antrean-publik.html" class="btn btn-outline">Layar Antrean Publik</a>
  </header>

  <div class="grid grid-2" style="align-items:center;gap:28px;">
    <section class="card card-pad" style="text-align:center;padding:32px 24px;">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img logo-img-lg" style="margin:0 auto 20px;" />
      <h1 class="title-xl" style="font-size:28px;">Klinik Pratama Rahayu</h1>
      <p class="subtitle" style="max-width:400px;margin:8px auto 24px;">
        Portal terpadu pendaftaran pasien, penomoran rekam medis harian, antrean poliklinik, dan riwayat kunjungan pasien.
      </p>
      <div class="grid grid-2" style="text-align:left;gap:12px;border-top:1px solid var(--border);padding-top:18px;">
        <div style="padding:12px;background:var(--bg);border:1px solid var(--border);border-radius:10px;">
          <div style="font-size:12px;font-weight:700;">Pasien Baru &amp; Lama</div>
          <div class="muted" style="margin-top:2px;">No. RM &amp; urutan kunjungan otomatis per hari</div>
        </div>
        <div style="padding:12px;background:var(--bg);border:1px solid var(--border);border-radius:10px;">
          <div style="font-size:12px;font-weight:700;">Umum &amp; BPJS</div>
          <div class="muted" style="margin-top:2px;">Validasi kartu 13 digit &amp; nomor rujukan faskes</div>
        </div>
        <div style="padding:12px;background:var(--bg);border:1px solid var(--border);border-radius:10px;">
          <div style="font-size:12px;font-weight:700;">Riwayat Harian</div>
          <div class="muted" style="margin-top:2px;">Pantau data pasien harian &amp; riwayat kunjungan</div>
        </div>
        <div style="padding:12px;background:var(--bg);border:1px solid var(--border);border-radius:10px;">
          <div style="font-size:12px;font-weight:700;">Antrean Real-Time</div>
          <div class="muted" style="margin-top:2px;">Panel panggilan petugas &amp; layar ruang tunggu</div>
        </div>
      </div>
    </section>

    <section class="card card-pad" style="padding:28px;">
      <div class="brand-lockup" style="margin-bottom:14px;">
        <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img logo-img-md" />
        <div>
          <div style="font-size:12px;font-weight:600;color:var(--teal);">Portal Staf Klinik</div>
          <h2 class="title-xl" style="font-size:22px;">Masuk ke Sistem</h2>
        </div>
      </div>
      <p class="subtitle" style="margin-bottom:18px;">
        Pilih akun staf atau masukkan username untuk masuk menggunakan kata sandi maupun PIN cepat.
      </p>

      <div style="margin-bottom:16px;">
        <div style="font-size:12px;font-weight:600;color:var(--text-muted);margin-bottom:8px;">Pilih Akun Staf</div>
        <div class="grid" style="gap:8px;">
          <div style="padding:10px 14px;border:1px solid var(--teal);background:var(--teal-soft);border-radius:8px;display:flex;justify-content:space-between;align-items:center;">
            <div>
              <div style="font-size:13.5px;font-weight:600;">Administrator Klinik</div>
              <div class="muted"><span class="font-mono">@admin</span> · Administrator</div>
            </div>
            <span style="font-size:11px;font-weight:600;color:var(--teal);">PIN Aktif</span>
          </div>
          <div style="padding:10px 14px;border:1px solid var(--border);background:#fff;border-radius:8px;display:flex;justify-content:space-between;align-items:center;">
            <div>
              <div style="font-size:13.5px;font-weight:600;">Petugas Loket 1</div>
              <div class="muted"><span class="font-mono">@petugas1</span> · Petugas</div>
            </div>
          </div>
        </div>
      </div>

      <div class="segmented" style="width:100%;display:grid;grid-template-columns:1fr 1fr;margin-bottom:16px;">
        <span class="seg-item active text-center">Kata Sandi</span>
        <span class="seg-item text-center">PIN Cepat</span>
      </div>

      <form class="space-y" style="margin-top:0;">
        <div class="field">
          <label for="html-login-user">Username</label>
          <input id="html-login-user" class="input font-mono" type="text" value="admin" />
        </div>
        <div class="field" style="margin-top:14px;">
          <label for="html-login-pass">Kata Sandi</label>
          <input id="html-login-pass" class="input" type="password" placeholder="Masukkan kata sandi" />
        </div>
        <div style="margin-top:16px;">
          <button type="submit" class="btn btn-primary" style="width:100%;">Masuk</button>
        </div>
      </form>
    </section>
  </div>

  <footer class="muted text-center" style="margin-top:28px;">
    Sistem Informasi Pendaftaran Pasien · Klinik Pratama Rahayu
  </footer>
</main>`,
  },
  {
    id: 'layout-navigasi',
    filename: '02-layout-navigasi.html',
    title: '02. Kerangka Layout & Navigasi Utama',
    category: 'Komponen Bersama',
    description: 'Struktur sidebar navigasi berbasis peran, bilah atas kontekstual, dan modal pengaturan PIN cepat staf.',
    html: `<main class="container">
  <div class="page-head">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img" />
      <div>
        <h1 class="title-xl">Kerangka Layout &amp; Navigasi Aplikasi</h1>
        <p class="subtitle">Sidebar tetap dengan daftar menu sesuai peran Administrator dan Petugas Pendaftaran.</p>
      </div>
    </div>
  </div>

  <div class="app-shell">
    <aside class="sidebar" aria-label="Menu utama">
      <div class="sidebar-brand">
        <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img" />
        <div>
          <div class="font-display" style="font-size:15px;font-weight:700;">SIP Klinik</div>
          <div class="muted">Klinik Pratama Rahayu</div>
        </div>
      </div>
      <nav class="sidebar-nav">
        <a href="#dashboard" class="nav-link active">Dashboard</a>
        <a href="#baru" class="nav-link">Daftar Pasien Baru</a>
        <a href="#lama" class="nav-link">Daftar Pasien Lama</a>
        <a href="#pasien" class="nav-link">Data Pasien</a>
        <a href="#riwayat" class="nav-link">Riwayat &amp; Data Harian</a>
        <a href="#antrean" class="nav-link">Antrean Poliklinik</a>
        <a href="#pengguna" class="nav-link">Kelola Pengguna</a>
        <a href="#poliklinik" class="nav-link">Kelola Poliklinik</a>
        <a href="#dokter" class="nav-link">Kelola Dokter</a>
        <a href="#jadwal" class="nav-link">Jadwal Praktik</a>
        <a href="#laporan" class="nav-link">Laporan Kunjungan</a>
      </nav>
      <div style="padding:12px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:4px;">
        <span class="nav-link">Atur PIN Cepat</span>
        <span class="nav-link">Layar Antrean Publik</span>
        <span class="nav-link" style="color:var(--red);">Keluar / Ganti Akun</span>
      </div>
    </aside>

    <div style="display:flex;flex-direction:column;">
      <header class="topbar">
        <div style="font-size:14px;">
          <span style="color:var(--text-subtle);">Klinik Pratama Rahayu</span>
          <span style="color:var(--border-strong);margin:0 6px;">/</span>
          <strong class="font-display">Dashboard</strong>
        </div>
        <div style="display:flex;align-items:center;gap:14px;">
          <span style="font-size:12.5px;color:var(--text-muted);">
            <strong style="color:var(--text);">Administrator Klinik</strong> · Administrator
          </span>
          <a href="/html/09-layar-antrean-publik.html" class="btn btn-sm btn-primary">Layar Publik</a>
        </div>
      </header>
      <div style="padding:24px;">
        <div class="card card-pad">
          <h2 class="title-md">Area Konten Utama</h2>
          <p class="subtitle" style="margin-top:6px;">
            Seluruh halaman operasional (Dashboard, Pendaftaran, Data Pasien, Riwayat Harian, Antrean, dan Data Master) dirender di area ini.
          </p>
        </div>
      </div>
    </div>
  </div>
</main>`,
  },
  {
    id: 'dashboard',
    filename: '03-dashboard.html',
    title: '03. Dashboard Ringkasan Layanan Hari Ini',
    category: 'Operasional Petugas',
    description: 'Ringkasan metrik kunjungan harian, status antrean per poliklinik, dan daftar pendaftaran terbaru hari ini.',
    html: `<main class="container space-y">
  <div class="page-head">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img" />
      <div>
        <h1 class="title-xl">Ringkasan Layanan Hari Ini</h1>
        <p class="subtitle">Tanggal operasional: <strong>Sabtu, 28 Nov 2026</strong></p>
      </div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:8px;">
      <button type="button" class="btn btn-outline">Segarkan</button>
      <a href="/html/04-pendaftaran-pasien-baru.html" class="btn btn-primary">Daftar Pasien Baru</a>
      <a href="/html/05-pendaftaran-pasien-lama.html" class="btn btn-soft">Daftar Pasien Lama</a>
      <a href="/html/14-laporan-kunjungan.html" class="btn btn-outline">Buka Laporan</a>
    </div>
  </div>

  <div class="grid grid-4">
    <div class="card card-pad">
      <div class="muted">Kunjungan Hari Ini</div>
      <div class="kpi-value font-mono">10</div>
      <div class="muted" style="margin-top:8px;">Baru: 3 · Lama: 7</div>
      <div class="muted">Umum: 6 · BPJS: 4</div>
    </div>
    <div class="card card-pad">
      <div class="muted">Antrean Menunggu</div>
      <div class="kpi-value font-mono">4</div>
      <div class="muted" style="margin-top:8px;">Sedang dipanggil: 2</div>
    </div>
    <div class="card card-pad">
      <div class="muted">Antrean Selesai</div>
      <div class="kpi-value font-mono text-emerald">4</div>
      <div class="muted" style="margin-top:8px;">Pelayanan selesai hari ini</div>
    </div>
    <div class="card card-pad">
      <div class="muted">Total Pasien Terdaftar</div>
      <div class="kpi-value font-mono">7</div>
      <div class="muted" style="margin-top:8px;">Dokter aktif: 4</div>
    </div>
  </div>

  <section class="card">
    <div class="card-header">
      <h2 class="title-md">Status Antrean per Poliklinik Hari Ini</h2>
      <a href="/html/08-panel-antrean.html" style="font-size:13px;font-weight:600;color:var(--teal);">Buka Panel Antrean</a>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Kode</th>
            <th>Poliklinik</th>
            <th class="text-right">Menunggu</th>
            <th class="text-right">Dipanggil</th>
            <th class="text-right">Selesai</th>
            <th class="text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="font-mono"><strong>A</strong></td>
            <td><strong>Poli Umum</strong></td>
            <td class="text-right font-mono">2</td>
            <td class="text-right font-mono status-dipanggil">1</td>
            <td class="text-right font-mono status-selesai">2</td>
            <td class="text-right font-mono"><strong>5</strong></td>
          </tr>
          <tr>
            <td class="font-mono"><strong>B</strong></td>
            <td><strong>Poli Gigi</strong></td>
            <td class="text-right font-mono">1</td>
            <td class="text-right font-mono status-dipanggil">1</td>
            <td class="text-right font-mono status-selesai">1</td>
            <td class="text-right font-mono"><strong>3</strong></td>
          </tr>
          <tr>
            <td class="font-mono"><strong>C</strong></td>
            <td><strong>Poli KIA</strong></td>
            <td class="text-right font-mono">1</td>
            <td class="text-right font-mono status-dipanggil">0</td>
            <td class="text-right font-mono status-selesai">1</td>
            <td class="text-right font-mono"><strong>2</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>

  <section class="card">
    <div class="card-header">
      <h2 class="title-md">Pendaftaran Terbaru Hari Ini</h2>
      <a href="/html/07-riwayat-data-harian.html" style="font-size:13px;font-weight:600;color:var(--teal);">Lihat Riwayat &amp; Data Harian</a>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>No. Urut Harian</th>
            <th>No. Antrean</th>
            <th>No. RM</th>
            <th>Nama Pasien</th>
            <th>Jenis</th>
            <th>Penjamin</th>
            <th>Poliklinik</th>
            <th>Dokter</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="font-mono nowrap"><strong>20261128-SAB-010</strong></td>
            <td class="font-mono text-teal nowrap">A-005</td>
            <td class="font-mono nowrap">RM-20261128-SAB-010</td>
            <td><strong>Ni Luh Sari</strong></td>
            <td>Pasien Baru</td>
            <td class="text-teal">BPJS</td>
            <td>Poli Umum</td>
            <td>dr. Made Wijaya</td>
            <td class="status-menunggu">Menunggu</td>
          </tr>
          <tr>
            <td class="font-mono nowrap"><strong>20261128-SAB-009</strong></td>
            <td class="font-mono text-teal nowrap">B-003</td>
            <td class="font-mono nowrap">RM000002</td>
            <td><strong>I Ketut Arya</strong></td>
            <td>Pasien Lama</td>
            <td>Umum</td>
            <td>Poli Gigi</td>
            <td>drg. Putu Lestari</td>
            <td class="status-dipanggil">Dipanggil</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</main>`,
  },
  {
    id: 'pendaftaran-pasien-baru',
    filename: '04-pendaftaran-pasien-baru.html',
    title: '04. Pendaftaran Pasien Baru',
    category: 'Operasional Petugas',
    description: 'Formulir pendaftaran pasien baru dengan pembuatan No. RM otomatis per hari kunjungan, penjamin Umum/BPJS, dan bukti antrean.',
    html: `<main class="container space-y">
  <div class="page-head">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img" />
      <div>
        <h1 class="title-xl">Pendaftaran Pasien Baru</h1>
        <p class="subtitle">Nomor rekam medis dan nomor antrean poliklinik dibuat otomatis setelah data disimpan.</p>
      </div>
    </div>
    <div class="segmented">
      <span class="seg-item active">Pasien Baru</span>
      <a href="/html/05-pendaftaran-pasien-lama.html" class="seg-item">Pasien Lama</a>
    </div>
  </div>

  <div class="card card-pad" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
    <div style="font-size:13px;color:var(--text-muted);">
      Jadwal Kunjungan: <strong style="color:var(--text);">Sabtu, 28 Nov 2026</strong>
    </div>
    <div style="font-size:13px;color:var(--text-muted);display:flex;flex-wrap:wrap;gap:12px;">
      <span>No. RM Otomatis Berikutnya: <strong class="font-mono" style="color:var(--text);">RM-20261128-SAB-011</strong></span>
      <span>·</span>
      <span>No. Urut Kunjungan: <strong class="font-mono text-teal">20261128-SAB-011</strong></span>
      <span>·</span>
      <span>Urutan ke-11</span>
    </div>
  </div>

  <div class="notice-emerald" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px;">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img logo-img-md" />
      <div>
        <div style="font-size:13px;font-weight:600;color:var(--emerald);">Pendaftaran Berhasil Disimpan</div>
        <div class="title-lg">Ni Luh Sari</div>
        <div class="muted">
          No. RM: <strong class="font-mono">RM-20261128-SAB-010</strong> ·
          No. Urut Harian: <strong class="font-mono">20261128-SAB-010</strong> ·
          Penjamin: <strong class="text-teal">BPJS</strong> · Poli Umum · dr. Made Wijaya
        </div>
      </div>
    </div>
    <div style="display:flex;align-items:center;gap:16px;">
      <div class="text-right">
        <div class="muted">Nomor Antrean</div>
        <div class="font-mono text-teal" style="font-size:28px;font-weight:700;">A-005</div>
      </div>
      <button type="button" class="btn btn-primary">Cetak Bukti PDF</button>
    </div>
  </div>

  <form class="card card-pad space-y">
    <div class="notice-teal">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
        <div>
          <strong style="color:var(--teal);">Pembuatan Nomor Rekam Medis (Otomatis Per Hari Kunjungan)</strong>
          <div class="muted" style="margin-top:2px;">Format <span class="font-mono">RM-YYYYMMDD-HARI-NNN</span> mengikuti urutan harian terpisah per tanggal kunjungan.</div>
        </div>
        <div style="background:#fff;border:1px solid var(--teal-border);border-radius:8px;padding:8px 12px;">
          <div class="muted">Pratinjau No. RM</div>
          <div class="font-mono text-teal" style="font-size:15px;">RM-20261128-SAB-011</div>
        </div>
      </div>
    </div>

    <h2 class="title-md">Data Identitas Pasien</h2>
    <div class="form-grid">
      <div class="field">
        <label for="nik">NIK (16 Digit) *</label>
        <input id="nik" class="input font-mono" type="text" placeholder="5171012345678901" />
      </div>
      <div class="field">
        <label for="nama">Nama Lengkap *</label>
        <input id="nama" class="input" type="text" placeholder="Nama lengkap sesuai KTP" />
      </div>
      <div class="field">
        <label for="tmplahir">Tempat Lahir *</label>
        <input id="tmplahir" class="input" type="text" placeholder="Denpasar" />
      </div>
      <div class="field">
        <label for="tgllahir">Tanggal Lahir *</label>
        <input id="tgllahir" class="input" type="date" />
      </div>
      <div class="field">
        <label for="jk">Jenis Kelamin *</label>
        <select id="jk"><option>Laki-laki</option><option>Perempuan</option></select>
      </div>
      <div class="field">
        <label for="telp">No. Telepon</label>
        <input id="telp" class="input font-mono" type="text" placeholder="081234567890" />
      </div>
    </div>

    <div class="field">
      <label for="alamat">Alamat Lengkap *</label>
      <textarea id="alamat" rows="2" placeholder="Jalan, Desa/Kelurahan, Kecamatan"></textarea>
    </div>

    <h2 class="title-md" style="padding-top:12px;border-top:1px solid var(--border);">Data Penjamin &amp; Tujuan Poliklinik</h2>
    <div class="form-grid">
      <div class="field">
        <label for="penjamin">Jenis Penjamin *</label>
        <select id="penjamin"><option>Umum (Mandiri)</option><option>BPJS Kesehatan</option></select>
      </div>
      <div class="field">
        <label for="nobpjs">No. Kartu BPJS (13 Digit)</label>
        <input id="nobpjs" class="input font-mono" type="text" placeholder="0001234567890" />
      </div>
      <div class="field">
        <label for="rujukan">No. Rujukan Faskes</label>
        <input id="rujukan" class="input font-mono" type="text" placeholder="123456789012Y000001" />
      </div>
      <div class="field">
        <label for="tglkunjungan">Tanggal Kunjungan *</label>
        <input id="tglkunjungan" class="input" type="date" value="2026-11-28" />
      </div>
      <div class="field">
        <label for="poli">Poliklinik Tujuan *</label>
        <select id="poli"><option>A - Poli Umum</option><option>B - Poli Gigi</option><option>C - Poli KIA</option></select>
      </div>
      <div class="field">
        <label for="dokter">Dokter Praktik *</label>
        <select id="dokter"><option>dr. Made Wijaya (08:00 - 14:00)</option></select>
      </div>
    </div>

    <div style="display:flex;justify-content:flex-end;gap:10px;padding-top:12px;border-top:1px solid var(--border);">
      <button type="reset" class="btn btn-outline">Reset</button>
      <button type="submit" class="btn btn-primary">Simpan &amp; Cetak Nomor Antrean</button>
    </div>
  </form>
</main>`,
  },
  {
    id: 'pendaftaran-pasien-lama',
    filename: '05-pendaftaran-pasien-lama.html',
    title: '05. Pendaftaran Kunjungan Pasien Lama',
    category: 'Operasional Petugas',
    description: 'Pencarian cepat pasien lama berdasarkan No. RM, NIK, No. BPJS, atau nama untuk didaftarkan kunjungan baru.',
    html: `<main class="container space-y">
  <div class="page-head">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img" />
      <div>
        <h1 class="title-xl">Pendaftaran Kunjungan Pasien Lama</h1>
        <p class="subtitle">Cari pasien berdasarkan No. RM, NIK, No. BPJS, atau nama, lalu pilih penjamin, poliklinik, dan dokter tujuan.</p>
      </div>
    </div>
    <div class="segmented">
      <a href="/html/04-pendaftaran-pasien-baru.html" class="seg-item">Pasien Baru</a>
      <span class="seg-item active-teal">Pasien Lama</span>
    </div>
  </div>

  <section class="card card-pad space-y">
    <div class="notice-teal" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
      <div>
        <div class="muted">Pasien Terpilih</div>
        <div class="title-md">I Ketut Arya <span class="font-mono" style="font-size:13px;color:var(--teal);">(RM000002)</span></div>
        <div class="muted">NIK 5171021208890002 · BPJS 0001122334456</div>
      </div>
      <span class="btn btn-sm btn-outline">Ganti Pasien</span>
    </div>

    <div class="form-grid">
      <div class="field">
        <label for="lama-penjamin">Jenis Penjamin *</label>
        <select id="lama-penjamin"><option>BPJS Kesehatan</option><option>Umum (Mandiri)</option></select>
      </div>
      <div class="field">
        <label for="lama-bpjs">No. Kartu BPJS (13 Digit)</label>
        <input id="lama-bpjs" class="input font-mono" type="text" value="0001122334456" />
      </div>
      <div class="field">
        <label for="lama-rujukan">No. Rujukan / Faskes *</label>
        <input id="lama-rujukan" class="input font-mono" type="text" placeholder="Masukkan nomor rujukan" />
      </div>
      <div class="field">
        <label for="lama-tgl">Tanggal Kunjungan *</label>
        <input id="lama-tgl" class="input" type="date" value="2026-11-28" />
      </div>
      <div class="field">
        <label for="lama-poli">Poliklinik Tujuan *</label>
        <select id="lama-poli"><option>B - Poli Gigi</option><option>A - Poli Umum</option></select>
      </div>
      <div class="field">
        <label for="lama-dokter">Dokter Praktik *</label>
        <select id="lama-dokter"><option>drg. Putu Lestari (08:00 - 13:00)</option></select>
      </div>
    </div>

    <div style="display:flex;justify-content:flex-end;">
      <button type="button" class="btn btn-primary">Daftarkan Kunjungan Pasien Lama</button>
    </div>
  </section>

  <section class="card">
    <div class="card-header">
      <h2 class="title-md">Cari Data Pasien Terdaftar</h2>
      <div style="display:flex;gap:8px;min-width:280px;">
        <input class="input" type="search" placeholder="Ketik No. RM, NIK, No. BPJS, atau Nama..." />
        <button type="button" class="btn btn-dark">Cari</button>
      </div>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>No. RM</th>
            <th>Nama Pasien</th>
            <th>NIK</th>
            <th>No. BPJS</th>
            <th>JK</th>
            <th class="text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="font-mono nowrap"><strong>RM000001</strong></td>
            <td><strong>Ni Wayan Sari</strong></td>
            <td class="font-mono">5171014506920001</td>
            <td class="font-mono">0001122334455</td>
            <td>P</td>
            <td class="text-right"><button type="button" class="btn btn-sm btn-soft">Pilih Pasien</button></td>
          </tr>
          <tr>
            <td class="font-mono nowrap"><strong>RM000002</strong></td>
            <td><strong>I Ketut Arya</strong></td>
            <td class="font-mono">5171021208890002</td>
            <td class="font-mono">0001122334456</td>
            <td>L</td>
            <td class="text-right"><button type="button" class="btn btn-sm btn-primary">Terpilih</button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</main>`,
  },
  {
    id: 'data-pasien',
    filename: '06-data-pasien.html',
    title: '06. Data Induk Pasien',
    category: 'Operasional Petugas',
    description: 'Direktori seluruh pasien terdaftar dengan fitur pencarian, riwayat kunjungan pasien, pendaftaran ulang, dan ubah identitas.',
    html: `<main class="container space-y">
  <div class="page-head">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img" />
      <div>
        <h1 class="title-xl">Data Induk Pasien</h1>
        <p class="subtitle">Cari pasien berdasarkan nomor rekam medis, NIK, nomor BPJS, atau nama untuk melihat dan memperbarui data identitas.</p>
      </div>
    </div>
  </div>

  <section class="card">
    <div class="card-header">
      <div style="display:flex;flex:1;gap:10px;max-width:600px;">
        <input class="input" type="search" placeholder="Cari No. RM, NIK, No. BPJS, atau Nama Pasien..." />
        <button type="button" class="btn btn-dark">Cari</button>
      </div>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>No. RM</th>
            <th>NIK</th>
            <th>No. BPJS</th>
            <th>Nama Pasien</th>
            <th>TTL</th>
            <th>JK</th>
            <th>No. Telepon</th>
            <th class="text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="font-mono nowrap"><strong>RM-20261128-SAB-010</strong></td>
            <td class="font-mono">5171012345678901</td>
            <td class="font-mono">0009988776655</td>
            <td><strong>Ni Luh Sari</strong></td>
            <td class="nowrap">Denpasar, 14 Mei 1995</td>
            <td>P</td>
            <td class="font-mono">081234567890</td>
            <td class="text-right nowrap">
              <a href="/html/15-modal-riwayat-pasien.html" class="btn btn-sm btn-soft">Riwayat</a>
              <a href="/html/05-pendaftaran-pasien-lama.html" class="btn btn-sm btn-primary">Daftarkan Kunjungan</a>
              <button type="button" class="btn btn-sm btn-outline">Ubah</button>
            </td>
          </tr>
          <tr>
            <td class="font-mono nowrap"><strong>RM000001</strong></td>
            <td class="font-mono">5171014506920001</td>
            <td class="font-mono">0001122334455</td>
            <td><strong>Ni Wayan Sari</strong></td>
            <td class="nowrap">Gianyar, 05 Jun 1992</td>
            <td>P</td>
            <td class="font-mono">081338001122</td>
            <td class="text-right nowrap">
              <a href="/html/15-modal-riwayat-pasien.html" class="btn btn-sm btn-soft">Riwayat</a>
              <a href="/html/05-pendaftaran-pasien-lama.html" class="btn btn-sm btn-primary">Daftarkan Kunjungan</a>
              <button type="button" class="btn btn-sm btn-outline">Ubah</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</main>`,
  },
  {
    id: 'riwayat-data-harian',
    filename: '07-riwayat-data-harian.html',
    title: '07. Riwayat Kunjungan & Data Pasien Harian',
    category: 'Operasional Petugas',
    description: 'Tampilan daftar pasien harian dan riwayat kunjungan terdaftar dengan filter tanggal harian/rentang, pintasan tanggal aktif, dan ekspor PDF.',
    html: `<main class="container space-y">
  <div class="page-head">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img" />
      <div>
        <h1 class="title-xl">Riwayat Kunjungan &amp; Data Pasien Harian</h1>
        <p class="subtitle">Pantau daftar pasien harian dan riwayat kunjungan lengkap berdasarkan seluruh pendaftaran yang telah dicatat.</p>
      </div>
    </div>
    <div style="display:flex;gap:8px;">
      <button type="button" class="btn btn-outline">Segarkan</button>
      <button type="button" class="btn btn-primary">Unduh PDF</button>
    </div>
  </div>

  <section class="card card-pad space-y">
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;padding-bottom:14px;border-bottom:1px solid var(--border);">
      <div class="segmented">
        <span class="seg-item active">Per Tanggal (Harian)</span>
        <span class="seg-item">Rentang Tanggal</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        <button type="button" class="btn btn-sm btn-outline">Hari Ini</button>
        <button type="button" class="btn btn-sm btn-outline">Kemarin</button>
        <button type="button" class="btn btn-sm btn-outline">7 Hari Terakhir</button>
      </div>
    </div>

    <div>
      <div class="muted" style="margin-bottom:8px;">Tanggal yang memiliki data pendaftaran:</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        <button type="button" class="btn btn-sm btn-primary">Sabtu, 28 Nov 2026 (10)</button>
        <button type="button" class="btn btn-sm btn-outline">Jumat, 27 Nov 2026 (2)</button>
        <button type="button" class="btn btn-sm btn-outline">Rabu, 25 Nov 2026 (2)</button>
      </div>
    </div>

    <div class="form-grid">
      <div class="field"><label>Tanggal Kunjungan</label><input class="input" type="date" value="2026-11-28" /></div>
      <div class="field"><label>Poliklinik</label><select><option>Semua Poliklinik</option></select></div>
      <div class="field"><label>Status Antrean</label><select><option>Semua Status</option></select></div>
      <div class="field"><label>Cari Pasien / No. RM</label><input class="input" type="search" placeholder="Nama, No. RM, NIK..." /></div>
    </div>
  </section>

  <div class="grid grid-4">
    <div class="card card-pad"><div class="muted">Total Kunjungan</div><div class="kpi-value font-mono">10</div><div class="muted">Baru: 3 · Lama: 7</div></div>
    <div class="card card-pad"><div class="muted">Pasien Unik Terdaftar</div><div class="kpi-value font-mono text-teal">7</div><div class="muted">Sabtu, 28 Nov 2026</div></div>
    <div class="card card-pad"><div class="muted">Rekap Penjamin</div><div class="kpi-value font-mono">4 BPJS</div><div class="muted">Pasien Umum: 6</div></div>
    <div class="card card-pad"><div class="muted">Kunjungan Selesai</div><div class="kpi-value font-mono text-emerald">4</div><div class="muted">Menunggu: 4 · Dipanggil: 2</div></div>
  </div>

  <section class="card">
    <div class="card-header">
      <h2 class="title-md">Data Pasien &amp; Kunjungan (Sabtu, 28 Nov 2026)</h2>
      <span class="muted tabular-nums">Menampilkan 10 entri</span>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>No. Urut Harian</th>
            <th>No. Antrean</th>
            <th>No. RM</th>
            <th>Data Pasien</th>
            <th>Jenis</th>
            <th>Penjamin</th>
            <th>Poliklinik &amp; Dokter</th>
            <th>Status</th>
            <th class="text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="font-mono nowrap"><strong>20261128-SAB-001</strong></td>
            <td class="font-mono text-teal nowrap">A-001</td>
            <td class="font-mono nowrap">RM000001</td>
            <td><strong>Ni Wayan Sari</strong><div class="muted font-mono">NIK 5171014506920001 · P</div></td>
            <td>Lama</td>
            <td class="text-teal">BPJS</td>
            <td>Poli Umum<div class="muted">dr. Made Wijaya</div></td>
            <td class="status-selesai">Selesai</td>
            <td class="text-right nowrap">
              <a href="/html/15-modal-riwayat-pasien.html" class="btn btn-sm btn-soft">Riwayat Pasien</a>
              <button type="button" class="btn btn-sm btn-outline">Tiket</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</main>`,
  },
  {
    id: 'panel-antrean',
    filename: '08-panel-antrean.html',
    title: '08. Panel Antrean Poliklinik (Petugas)',
    category: 'Operasional Petugas',
    description: 'Panel pemanggilan antrean FIFO per poliklinik, status sedang dipanggil, menunggu, selesai, dan daftar antrean harian.',
    html: `<main class="container space-y">
  <div class="page-head">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img" />
      <div>
        <h1 class="title-xl">Panel Antrean Poliklinik</h1>
        <p class="subtitle">Panggil antrean berdasarkan urutan kedatangan (FIFO) dan perbarui status layanan.</p>
      </div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:end;">
      <div class="field"><label>Poliklinik</label><select><option>A - Poli Umum</option><option>B - Poli Gigi</option></select></div>
      <div class="field"><label>Tanggal</label><input class="input" type="date" value="2026-11-28" /></div>
      <button type="button" class="btn btn-outline">Segarkan</button>
    </div>
  </div>

  <div class="grid grid-3">
    <div class="card card-pad text-center">
      <div class="muted" style="font-weight:600;">Sedang Dipanggil</div>
      <div class="font-mono text-teal" style="font-size:38px;font-weight:700;margin-top:8px;">A-003</div>
      <div class="muted" style="margin-top:6px;">I Gede Putra · Umum</div>
    </div>
    <div class="card card-pad text-center">
      <div class="muted" style="font-weight:600;">Menunggu</div>
      <div class="font-mono" style="font-size:38px;font-weight:700;margin-top:8px;">2</div>
      <div class="muted" style="margin-top:6px;">Tanggal 28 Nov 2026</div>
    </div>
    <div class="card card-pad text-center">
      <div class="muted" style="font-weight:600;">Selesai</div>
      <div class="font-mono text-emerald" style="font-size:38px;font-weight:700;margin-top:8px;">2</div>
      <div class="muted" style="margin-top:6px;">Pasien telah dilayani</div>
    </div>
  </div>

  <div style="display:flex;gap:12px;">
    <button type="button" class="btn btn-primary">Panggil Antrean Berikutnya</button>
    <button type="button" class="btn btn-outline">Tandai Selesai (A-003)</button>
  </div>

  <section class="card">
    <div class="card-header"><h2 class="title-md">Daftar Antrean Poli Umum</h2></div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr><th>No. Urut Harian</th><th>Antrean</th><th>No. RM</th><th>Nama Pasien</th><th>Penjamin</th><th>Status</th><th class="text-right">Aksi</th></tr>
        </thead>
        <tbody>
          <tr><td class="font-mono">20261128-SAB-001</td><td class="font-mono text-teal">A-001</td><td class="font-mono">RM000001</td><td>Ni Wayan Sari</td><td class="text-teal">BPJS</td><td class="status-selesai">Selesai</td><td class="text-right muted">—</td></tr>
          <tr><td class="font-mono">20261128-SAB-005</td><td class="font-mono text-teal">A-003</td><td class="font-mono">RM000004</td><td>I Gede Putra</td><td>Umum</td><td class="status-dipanggil">Dipanggil</td><td class="text-right"><button class="btn btn-sm btn-primary">Tandai Selesai</button></td></tr>
          <tr><td class="font-mono">20261128-SAB-008</td><td class="font-mono text-teal">A-004</td><td class="font-mono">RM000006</td><td>Kadek Ayu</td><td>Umum</td><td class="status-menunggu">Menunggu</td><td class="text-right muted">Menunggu panggilan</td></tr>
        </tbody>
      </table>
    </div>
  </section>
</main>`,
  },
  {
    id: 'layar-antrean-publik',
    filename: '09-layar-antrean-publik.html',
    title: '09. Layar Antrean Publik (Ruang Tunggu)',
    category: 'Awal & Publik',
    description: 'Tampilan layar monitor ruang tunggu publik tanpa data pribadi pasien yang menampilkan nomor antrean dipanggil per poliklinik.',
    html: `<div style="min-height:85vh;display:flex;flex-direction:column;justify-content:space-between;">
  <header style="background:#fff;border-bottom:1px solid var(--border);padding:16px 28px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img logo-img-md" />
      <div>
        <h1 class="title-xl">ANTREAN KLINIK PRATAMA RAHAYU</h1>
        <p class="subtitle tabular-nums">Sabtu, 28 November 2026 · 10:30:00 WITA</p>
      </div>
    </div>
    <a href="/html/01-halaman-login.html" class="btn btn-outline">Portal Petugas</a>
  </header>

  <main class="container" style="flex:1;display:flex;align-items:center;">
    <div class="grid grid-3" style="width:100%;gap:24px;">
      <section class="card text-center">
        <div style="background:#0f172a;color:#fff;padding:16px 20px;"><h2 class="title-lg">Poli Umum</h2></div>
        <div style="padding:40px 24px;">
          <div class="subtitle">Sedang Dipanggil</div>
          <div class="font-mono text-teal" style="font-size:54px;font-weight:700;margin-top:8px;">A-003</div>
        </div>
        <div style="border-top:1px solid var(--border);background:#f8fafc;padding:14px 20px;font-size:14px;">
          Menunggu: <strong class="font-mono">2</strong>
        </div>
      </section>
      <section class="card text-center">
        <div style="background:#0f172a;color:#fff;padding:16px 20px;"><h2 class="title-lg">Poli Gigi</h2></div>
        <div style="padding:40px 24px;">
          <div class="subtitle">Sedang Dipanggil</div>
          <div class="font-mono text-teal" style="font-size:54px;font-weight:700;margin-top:8px;">B-002</div>
        </div>
        <div style="border-top:1px solid var(--border);background:#f8fafc;padding:14px 20px;font-size:14px;">
          Menunggu: <strong class="font-mono">1</strong>
        </div>
      </section>
      <section class="card text-center">
        <div style="background:#0f172a;color:#fff;padding:16px 20px;"><h2 class="title-lg">Poli KIA</h2></div>
        <div style="padding:40px 24px;">
          <div class="subtitle">Sedang Dipanggil</div>
          <div class="font-mono" style="font-size:54px;font-weight:700;margin-top:8px;color:#cbd5e1;">---</div>
        </div>
        <div style="border-top:1px solid var(--border);background:#f8fafc;padding:14px 20px;font-size:14px;">
          Menunggu: <strong class="font-mono">1</strong>
        </div>
      </section>
    </div>
  </main>

  <footer style="background:#fff;border-top:1px solid var(--border);padding:14px 24px;text-align:center;" class="muted">
    Diperbarui otomatis setiap 4 detik · Informasi hanya menampilkan nomor antrean tanpa data identitas pasien
  </footer>
</div>`,
  },
  {
    id: 'kelola-pengguna',
    filename: '10-kelola-pengguna.html',
    title: '10. Kelola Pengguna (Administrator)',
    category: 'Administrator',
    description: 'Manajemen akun Administrator dan Petugas Pendaftaran beserta status aktif dan pengaturan PIN cepat.',
    html: `<main class="container space-y">
  <div class="page-head">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img" />
      <div>
        <h1 class="title-xl">Kelola Pengguna</h1>
        <p class="subtitle">Tambah, ubah, atur peran, atau nonaktifkan akun Administrator dan Petugas Pendaftaran.</p>
      </div>
    </div>
    <button type="button" class="btn btn-primary">+ Tambah Pengguna</button>
  </div>

  <section class="card">
    <div class="table-wrap">
      <table>
        <thead>
          <tr><th>Nama Lengkap</th><th>Username</th><th>Peran</th><th>PIN Cepat</th><th>Status</th><th class="text-right">Aksi</th></tr>
        </thead>
        <tbody>
          <tr><td><strong>Administrator Klinik</strong></td><td class="font-mono">@admin</td><td>Administrator</td><td class="text-teal">Aktif</td><td class="text-emerald">Aktif</td><td class="text-right"><button class="btn btn-sm btn-outline">Ubah</button></td></tr>
          <tr><td><strong>Petugas Loket 1</strong></td><td class="font-mono">@petugas1</td><td>Petugas Pendaftaran</td><td class="muted">Belum diatur</td><td class="text-emerald">Aktif</td><td class="text-right"><button class="btn btn-sm btn-outline">Ubah</button></td></tr>
        </tbody>
      </table>
    </div>
  </section>
</main>`,
  },
  {
    id: 'kelola-poliklinik',
    filename: '11-kelola-poliklinik.html',
    title: '11. Kelola Poliklinik (Administrator)',
    category: 'Administrator',
    description: 'Pengaturan unit poliklinik beserta kode huruf awalan nomor antrean harian.',
    html: `<main class="container space-y">
  <div class="page-head">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img" />
      <div>
        <h1 class="title-xl">Kelola Poliklinik</h1>
        <p class="subtitle">Atur unit poliklinik beserta kode awalan nomor antrean harian.</p>
      </div>
    </div>
    <button type="button" class="btn btn-primary">+ Tambah Poliklinik</button>
  </div>

  <section class="card">
    <div class="table-wrap">
      <table>
        <thead><tr><th>Kode Antrean</th><th>Nama Poliklinik</th><th>Status</th><th class="text-right">Aksi</th></tr></thead>
        <tbody>
          <tr><td class="font-mono"><strong>A</strong></td><td>Poli Umum</td><td class="text-emerald">Aktif</td><td class="text-right"><button class="btn btn-sm btn-outline">Ubah</button></td></tr>
          <tr><td class="font-mono"><strong>B</strong></td><td>Poli Gigi</td><td class="text-emerald">Aktif</td><td class="text-right"><button class="btn btn-sm btn-outline">Ubah</button></td></tr>
          <tr><td class="font-mono"><strong>C</strong></td><td>Poli KIA</td><td class="text-emerald">Aktif</td><td class="text-right"><button class="btn btn-sm btn-outline">Ubah</button></td></tr>
        </tbody>
      </table>
    </div>
  </section>
</main>`,
  },
  {
    id: 'kelola-dokter',
    filename: '12-kelola-dokter.html',
    title: '12. Kelola Dokter (Administrator)',
    category: 'Administrator',
    description: 'Manajemen data dokter klinik beserta poliklinik penempatan dan nomor telepon.',
    html: `<main class="container space-y">
  <div class="page-head">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img" />
      <div>
        <h1 class="title-xl">Kelola Dokter</h1>
        <p class="subtitle">Kelola data dokter beserta poliklinik tempat dokter berpraktik.</p>
      </div>
    </div>
    <button type="button" class="btn btn-primary">+ Tambah Dokter</button>
  </div>

  <section class="card">
    <div class="table-wrap">
      <table>
        <thead><tr><th>Nama Dokter</th><th>Poliklinik</th><th>No. Telepon</th><th>Status</th><th class="text-right">Aksi</th></tr></thead>
        <tbody>
          <tr><td><strong>dr. Made Wijaya</strong></td><td>[A] Poli Umum</td><td class="font-mono">081236100101</td><td class="text-emerald">Aktif</td><td class="text-right"><button class="btn btn-sm btn-outline">Ubah</button></td></tr>
          <tr><td><strong>drg. Putu Lestari</strong></td><td>[B] Poli Gigi</td><td class="font-mono">081236100202</td><td class="text-emerald">Aktif</td><td class="text-right"><button class="btn btn-sm btn-outline">Ubah</button></td></tr>
          <tr><td><strong>dr. Komang Dewi</strong></td><td>[C] Poli KIA</td><td class="font-mono">081236100303</td><td class="text-emerald">Aktif</td><td class="text-right"><button class="btn btn-sm btn-outline">Ubah</button></td></tr>
        </tbody>
      </table>
    </div>
  </section>
</main>`,
  },
  {
    id: 'jadwal-praktik',
    filename: '13-jadwal-praktik.html',
    title: '13. Jadwal Praktik Dokter (Administrator)',
    category: 'Administrator',
    description: 'Pengaturan hari dan jam praktik setiap dokter sebagai validasi pemilihan dokter pada formulir pendaftaran.',
    html: `<main class="container space-y">
  <div class="page-head">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img" />
      <div>
        <h1 class="title-xl">Jadwal Praktik Dokter</h1>
        <p class="subtitle">Atur hari dan jam praktik setiap dokter sebagai dasar pemilihan dokter saat pendaftaran.</p>
      </div>
    </div>
    <button type="button" class="btn btn-primary">+ Tambah Jadwal</button>
  </div>

  <section class="card">
    <div class="table-wrap">
      <table>
        <thead><tr><th>Hari</th><th>Jam Praktik</th><th>Dokter</th><th>Poliklinik</th><th class="text-right">Aksi</th></tr></thead>
        <tbody>
          <tr><td>Senin – Sabtu</td><td class="font-mono">08:00 - 14:00</td><td><strong>dr. Made Wijaya</strong></td><td>[A] Poli Umum</td><td class="text-right"><button class="btn btn-sm btn-outline">Ubah</button></td></tr>
          <tr><td>Senin – Sabtu</td><td class="font-mono">08:00 - 13:00</td><td><strong>drg. Putu Lestari</strong></td><td>[B] Poli Gigi</td><td class="text-right"><button class="btn btn-sm btn-outline">Ubah</button></td></tr>
          <tr><td>Senin – Sabtu</td><td class="font-mono">09:00 - 15:00</td><td><strong>dr. Komang Dewi</strong></td><td>[C] Poli KIA</td><td class="text-right"><button class="btn btn-sm btn-outline">Ubah</button></td></tr>
        </tbody>
      </table>
    </div>
  </section>
</main>`,
  },
  {
    id: 'laporan-kunjungan',
    filename: '14-laporan-kunjungan.html',
    title: '14. Laporan Riwayat & Kunjungan Pasien (Administrator)',
    category: 'Administrator',
    description: 'Rekapitulasi kunjungan harian, mingguan, dan bulanan beserta filter penjamin Umum/BPJS dan ekspor PDF.',
    html: `<main class="container space-y">
  <div class="page-head">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img" />
      <div>
        <h1 class="title-xl">Laporan Riwayat dan Kunjungan Pasien</h1>
        <p class="subtitle">Rekapitulasi kunjungan harian, mingguan, dan bulanan beserta riwayat pendaftaran.</p>
      </div>
    </div>
    <button type="button" class="btn btn-primary">Unduh Laporan PDF</button>
  </div>

  <div class="grid grid-4">
    <div class="card card-pad"><div class="muted">Total Kunjungan</div><div class="kpi-value font-mono">14</div><div class="muted">Umum: 8 · BPJS: 6</div></div>
    <div class="card card-pad"><div class="muted">Pasien Baru</div><div class="kpi-value font-mono text-teal">5</div></div>
    <div class="card card-pad"><div class="muted">Pasien Lama</div><div class="kpi-value font-mono">9</div></div>
    <div class="card card-pad"><div class="muted">Kunjungan Selesai</div><div class="kpi-value font-mono text-emerald">8</div></div>
  </div>

  <section class="card">
    <div class="card-header"><h2 class="title-md">Rekapitulasi per Poliklinik</h2></div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Poliklinik</th><th class="text-right">Baru</th><th class="text-right">Lama</th><th class="text-right">Umum</th><th class="text-right">BPJS</th><th class="text-right">Total</th></tr></thead>
        <tbody>
          <tr><td>[A] Poli Umum</td><td class="text-right font-mono">3</td><td class="text-right font-mono">5</td><td class="text-right font-mono">4</td><td class="text-right font-mono text-teal">4</td><td class="text-right font-mono"><strong>8</strong></td></tr>
          <tr><td>[B] Poli Gigi</td><td class="text-right font-mono">1</td><td class="text-right font-mono">3</td><td class="text-right font-mono">3</td><td class="text-right font-mono text-teal">1</td><td class="text-right font-mono"><strong>4</strong></td></tr>
          <tr><td>[C] Poli KIA</td><td class="text-right font-mono">1</td><td class="text-right font-mono">1</td><td class="text-right font-mono">1</td><td class="text-right font-mono text-teal">1</td><td class="text-right font-mono"><strong>2</strong></td></tr>
        </tbody>
      </table>
    </div>
  </section>
</main>`,
  },
  {
    id: 'modal-riwayat-pasien',
    filename: '15-modal-riwayat-pasien.html',
    title: '15. Modal Riwayat Kunjungan Pasien',
    category: 'Komponen Bersama',
    description: 'Panel rincian identitas pasien lengkap bersama riwayat kronologis seluruh kunjungan pasien dari awal terdaftar.',
    html: `<main class="container">
  <section class="card" style="max-width:860px;margin:0 auto;">
    <div class="card-header">
      <div class="brand-lockup">
        <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img" />
        <div>
          <h1 class="title-lg">Riwayat Kunjungan Pasien</h1>
          <div class="muted"><span class="font-mono"><strong>RM000001</strong></span> · <strong>Ni Wayan Sari</strong> · Total 3 kunjungan tercatat</div>
        </div>
      </div>
      <a href="/html/07-riwayat-data-harian.html" class="btn btn-sm btn-outline">Kembali</a>
    </div>

    <div class="card-pad space-y">
      <div style="background:#f8fafc;border:1px solid var(--border);border-radius:10px;padding:16px;" class="grid grid-4">
        <div><div class="muted">No. Rekam Medis</div><div class="font-mono"><strong>RM000001</strong></div></div>
        <div><div class="muted">NIK</div><div class="font-mono">5171014506920001</div></div>
        <div><div class="muted">No. Kartu BPJS</div><div class="font-mono">0001122334455</div></div>
        <div><div class="muted">JK · No. Telepon</div><div class="font-mono">Perempuan · 081338001122</div></div>
      </div>

      <div class="card">
        <div class="card-header"><h2 class="title-md">Daftar Kunjungan Terdaftar</h2><span class="muted">3 kunjungan</span></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Hari / Tanggal</th><th>No. Urut Harian</th><th>No. Antrean</th><th>Penjamin</th><th>Poliklinik</th><th>Dokter</th><th>Status</th></tr></thead>
            <tbody>
              <tr><td>Sabtu, 28 Nov 2026</td><td class="font-mono">20261128-SAB-001</td><td class="font-mono text-teal">A-001</td><td class="text-teal">BPJS</td><td>Poli Umum</td><td>dr. Made Wijaya</td><td class="status-selesai">Selesai</td></tr>
              <tr><td>Jumat, 27 Nov 2026</td><td class="font-mono">20261127-JUM-002</td><td class="font-mono text-teal">A-002</td><td class="text-teal">BPJS</td><td>Poli Umum</td><td>dr. Made Wijaya</td><td class="status-selesai">Selesai</td></tr>
              <tr><td>Rabu, 25 Nov 2026</td><td class="font-mono">20261125-RAB-001</td><td class="font-mono text-teal">C-001</td><td>Umum</td><td>Poli KIA</td><td>dr. Komang Dewi</td><td class="status-selesai">Selesai</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>
</main>`,
  },
];

// 1. Write each individual component HTML file
for (const comp of COMPONENTS) {
  const fullHtml = wrapPage(comp.title, comp.description, comp.html, true);
  fs.writeFileSync(path.join(OUT_DIR, comp.filename), fullHtml, 'utf8');
}

// 2. Write all-in-one single standalone HTML file containing ALL 15 components
const allSectionsHtml = `<header style="background:#fff;border-bottom:1px solid var(--border);padding:16px 24px;position:sticky;top:0;z-index:20;">
  <div style="max-width:1200px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img" />
      <div>
        <div class="font-display" style="font-size:17px;font-weight:700;">Klinik Pratama Rahayu — Dokumentasi Lengkap Komponen HTML</div>
        <div class="muted">Seluruh 15 komponen antarmuka aplikasi dalam 1 berkas HTML mandiri</div>
      </div>
    </div>
    <div style="display:flex;gap:8px;">
      <a href="/html/index.html" class="btn btn-sm btn-outline">Indeks File HTML</a>
      <a href="/" class="btn btn-sm btn-primary">Kembali ke Aplikasi</a>
    </div>
  </div>
</header>
<div class="container" style="padding-bottom:64px;">
  <div class="card card-pad" style="margin-bottom:28px;">
    <h2 class="title-md" style="margin-bottom:12px;">Daftar Isi Komponen (15 Bagian)</h2>
    <div class="grid grid-3" style="gap:8px;">
      ${COMPONENTS.map((c) => `<a href="#${c.id}" style="padding:8px 12px;border:1px solid var(--border);border-radius:8px;font-size:13px;font-weight:500;">${c.title}</a>`).join('\n      ')}
    </div>
  </div>
  <div style="display:flex;flex-direction:column;gap:48px;">
    ${COMPONENTS.map(
      (c) => `<section id="${c.id}" style="scroll-margin-top:96px;border-top:2px solid var(--border);padding-top:24px;">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;">
        <div>
          <span class="muted" style="font-weight:600;color:var(--teal);">${c.category}</span>
          <h2 class="title-lg">${c.title}</h2>
        </div>
        <a href="/html/${c.filename}" class="btn btn-sm btn-outline">Buka File Terpisah (${c.filename})</a>
      </div>
      ${c.html}
    </section>`
    ).join('\n    ')}
  </div>
</div>`;

fs.writeFileSync(
  path.join(OUT_DIR, 'semua-komponen-lengkap.html'),
  wrapPage(
    'Semua Komponen Lengkap (15 Halaman HTML)',
    'Gabungan seluruh 15 komponen antarmuka SIP Klinik Pratama Rahayu dalam satu berkas HTML mandiri.',
    allSectionsHtml,
    false
  ),
  'utf8'
);

// 3. Write /public/html/index.html directory page
const indexBody = `<main class="container space-y">
  <header class="card card-pad" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:20px;">
    <div class="brand-lockup">
      <img src="${LOGO_URL}" alt="Logo Klinik Pratama Rahayu" class="logo-img logo-img-md" />
      <div>
        <h1 class="title-xl">Koleksi Komponen HTML — SIP Klinik Pratama Rahayu</h1>
        <p class="subtitle">Seluruh komponen tampilan awal, operasional pendaftaran, riwayat harian, antrean, dan panel admin dalam format HTML5.</p>
      </div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:10px;">
      <a href="/html/semua-komponen-lengkap.html" class="btn btn-primary">Lihat Semua dalam 1 HTML</a>
      <a href="/" class="btn btn-outline">Kembali ke Aplikasi</a>
    </div>
  </header>

  <section class="grid grid-3">
    ${COMPONENTS.map(
      (c) => `<article class="card card-pad" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
      <div>
        <div class="muted" style="font-weight:600;color:var(--teal);">${c.category}</div>
        <h2 class="title-md" style="margin-top:4px;">${c.title}</h2>
        <p class="subtitle" style="font-size:13px;margin-top:6px;">${c.description}</p>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;padding-top:12px;border-top:1px solid var(--border);">
        <a href="/html/${c.filename}" class="btn btn-sm btn-primary">Buka HTML</a>
        <a href="/html/${c.filename}" download="${c.filename}" class="btn btn-sm btn-outline">Unduh</a>
      </div>
    </article>`
    ).join('\n    ')}
  </section>
</main>`;

fs.writeFileSync(
  path.join(OUT_DIR, 'index.html'),
  wrapPage(
    'Indeks Komponen HTML',
    'Daftar lengkap seluruh komponen HTML5 SIP Klinik Pratama Rahayu.',
    indexBody,
    false
  ),
  'utf8'
);

// 4. Write manifest JSON so the React viewer knows all component HTML files cleanly
fs.writeFileSync(
  path.join(OUT_DIR, 'manifest.json'),
  JSON.stringify(
    COMPONENTS.map((c) => ({
      id: c.id,
      filename: c.filename,
      title: c.title,
      category: c.category,
      description: c.description,
    })),
    null,
    2
  ),
  'utf8'
);

console.log(`Generated ${COMPONENTS.length + 2} HTML files in ${OUT_DIR}`);
