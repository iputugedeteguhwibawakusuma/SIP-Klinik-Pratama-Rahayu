import bcrypt from 'bcryptjs';
import { Router, type Response } from 'express';
import {
  type AuthenticatedRequest,
  clearSessionCookie,
  requireAuth,
  requireRole,
  setSessionCookie,
  signToken,
} from './auth.ts';
import {
  db,
  formatDailyVisitCode,
  generateDailyNoRm,
  getClinicDayOfWeek,
  getClinicNowTimestamp,
  getClinicTodayDate,
  seedSampleVisitsIfEmpty,
} from './db.ts';

function validateNik(rawNik: unknown): { ok: true; nik: string } | { ok: false; message: string } {
  const nik = typeof rawNik === 'string' ? rawNik.trim() : '';
  if (!nik) return { ok: false, message: 'NIK wajib diisi.' };
  if (/[^0-9]/.test(nik)) return { ok: false, message: 'NIK harus berupa angka.' };
  if (nik.length !== 16) return { ok: false, message: 'NIK harus 16 digit.' };
  return { ok: true, nik };
}

function validateNoBpjs(
  rawBpjs: unknown,
  required: boolean
): { ok: true; noBpjs: string | null } | { ok: false; message: string } {
  const noBpjs = typeof rawBpjs === 'string' ? rawBpjs.trim() : '';
  if (!noBpjs) {
    if (required) {
      return { ok: false, message: 'Nomor Kartu BPJS wajib diisi untuk pasien BPJS.' };
    }
    return { ok: true, noBpjs: null };
  }
  if (/[^0-9]/.test(noBpjs)) {
    return { ok: false, message: 'Nomor Kartu BPJS harus berupa angka.' };
  }
  if (noBpjs.length !== 13) {
    return { ok: false, message: 'Nomor Kartu BPJS harus 13 digit.' };
  }
  return { ok: true, noBpjs };
}

function isValidTimeFormat(val: unknown): val is string {
  return typeof val === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(val.trim());
}

function isValidDateFormat(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim());
}

function formatWeekKey(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-M${String(weekNo).padStart(2, '0')}`;
}

export const apiRouter = Router();

// ==========================================
// AUTHENTICATION & FIRST-RUN ADMIN SETUP
// ==========================================

const loginAttemptMap = new Map<string, { count: number; resetAt: number }>();
const MAX_LOGIN_ATTEMPTS = 8;
const LOGIN_WINDOW_MS = 5 * 60 * 1000;

function getLoginAttemptKey(ip: string | undefined, username: string): string {
  return `${ip || 'unknown'}:${username.toLowerCase()}`;
}

function isRateLimited(key: string): boolean {
  const entry = loginAttemptMap.get(key);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    loginAttemptMap.delete(key);
    return false;
  }
  return entry.count >= MAX_LOGIN_ATTEMPTS;
}

function recordFailedLogin(key: string): void {
  const now = Date.now();
  const entry = loginAttemptMap.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttemptMap.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearFailedLogin(key: string): void {
  loginAttemptMap.delete(key);
}

apiRouter.get('/auth/setup-status', (_req, res: Response) => {
  const userCount = (db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number }).cnt;
  const envConfigured = Boolean(process.env.ADMIN_INITIAL_PASSWORD?.trim());
  res.json({
    needsAdminSetup: userCount === 0 && !envConfigured,
    envPasswordConfigured: envConfigured,
  });
});

apiRouter.get('/auth/profiles', (_req, res: Response) => {
  const rows = db
    .prepare(`
      SELECT id, name, username, role, CASE WHEN pin_hash IS NOT NULL THEN 1 ELSE 0 END as has_pin
      FROM users
      WHERE aktif = 1
      ORDER BY CASE WHEN role = 'admin' THEN 0 ELSE 1 END ASC, id ASC
    `)
    .all() as Array<{ id: number; name: string; username: string; role: 'admin' | 'petugas'; has_pin: number }>;

  res.json({
    profiles: rows.map((r) => ({
      id: r.id,
      name: r.name,
      username: r.username,
      role: r.role,
      has_pin: r.has_pin === 1,
    })),
  });
});

apiRouter.post('/auth/setup-admin', (req, res: Response) => {
  if (process.env.ADMIN_INITIAL_PASSWORD?.trim()) {
    res.status(403).json({
      message: 'Akun Administrator sudah dikonfigurasi melalui variabel lingkungan.',
    });
    return;
  }

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';

  if (!name || !username || !password) {
    res.status(422).json({ message: 'Nama lengkap, username, dan kata sandi wajib diisi.' });
    return;
  }
  if (!/^[a-z0-9_.-]{3,50}$/.test(username)) {
    res.status(422).json({ message: 'Username harus 3–50 karakter huruf kecil, angka, titik, atau garis bawah.' });
    return;
  }
  if (password.length < 6) {
    res.status(422).json({ message: 'Kata sandi minimal 6 karakter.' });
    return;
  }
  if (pin && !/^\d{4,6}$/.test(pin)) {
    res.status(422).json({ message: 'PIN cepat harus 4 sampai 6 digit angka.' });
    return;
  }

  try {
    const created = db.transaction(() => {
      const count = (db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number }).cnt;
      if (count > 0) {
        throw new Error('ALREADY_CLAIMED');
      }
      const hash = bcrypt.hashSync(password, 10);
      const pinHash = pin ? bcrypt.hashSync(pin, 10) : null;
      const info = db
        .prepare("INSERT INTO users (name, username, password, pin_hash, role, aktif) VALUES (?, ?, ?, ?, 'admin', 1)")
        .run(name, username, hash, pinHash);
      const newId = info.lastInsertRowid as number;
      seedSampleVisitsIfEmpty(newId);
      const row = db
        .prepare('SELECT id, name, username, role, aktif, pin_hash FROM users WHERE id = ?')
        .get(newId) as { id: number; name: string; username: string; role: 'admin' | 'petugas'; aktif: number; pin_hash: string | null };
      return {
        id: row.id,
        name: row.name,
        username: row.username,
        role: row.role,
        aktif: row.aktif,
        has_pin: Boolean(row.pin_hash),
      };
    }).immediate();

    const token = signToken(created);
    setSessionCookie(res, token);
    res.status(201).json({ token, user: created });
  } catch (err) {
    if (err instanceof Error && err.message === 'ALREADY_CLAIMED') {
      res.status(409).json({ message: 'Akun Administrator awal sudah diaktifkan sebelumnya.' });
      return;
    }
    res.status(500).json({ message: 'Gagal mengaktifkan akun Administrator.' });
  }
});

apiRouter.post('/auth/login', (req, res: Response) => {
  const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const rememberMe = req.body?.rememberMe !== false;

  if (!username || !password) {
    res.status(422).json({ message: 'Username dan kata sandi wajib diisi.' });
    return;
  }

  const rateKey = getLoginAttemptKey(req.ip, username);
  if (isRateLimited(rateKey)) {
    res.status(429).json({
      message: 'Terlalu banyak percobaan masuk gagal. Silakan tunggu beberapa menit sebelum mencoba lagi.',
    });
    return;
  }

  const user = db
    .prepare('SELECT id, name, username, password, pin_hash, role, aktif FROM users WHERE LOWER(username) = ?')
    .get(username) as
    | { id: number; name: string; username: string; password: string; pin_hash: string | null; role: 'admin' | 'petugas'; aktif: number }
    | undefined;

  if (!user || !bcrypt.compareSync(password, user.password)) {
    recordFailedLogin(rateKey);
    res.status(401).json({ message: 'Username atau kata sandi salah.' });
    return;
  }

  if (user.aktif !== 1) {
    res.status(403).json({ message: 'Akun pengguna dinonaktifkan. Hubungi Administrator.' });
    return;
  }

  clearFailedLogin(rateKey);
  const safeUser = {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    aktif: user.aktif,
    has_pin: Boolean(user.pin_hash),
  };
  const token = signToken(safeUser);
  if (rememberMe) {
    setSessionCookie(res, token);
  } else {
    clearSessionCookie(res);
  }
  res.json({ token, user: safeUser });
});

apiRouter.post('/auth/pin-login', (req, res: Response) => {
  const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
  const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
  const rememberMe = req.body?.rememberMe !== false;

  if (!username || !pin) {
    res.status(422).json({ message: 'Username dan PIN cepat wajib diisi.' });
    return;
  }
  if (!/^\d{4,6}$/.test(pin)) {
    res.status(422).json({ message: 'PIN cepat harus berupa 4 sampai 6 digit angka.' });
    return;
  }

  const rateKey = getLoginAttemptKey(req.ip, username);
  if (isRateLimited(rateKey)) {
    res.status(429).json({
      message: 'Terlalu banyak percobaan masuk gagal. Silakan tunggu beberapa menit sebelum mencoba lagi.',
    });
    return;
  }

  const user = db
    .prepare('SELECT id, name, username, pin_hash, role, aktif FROM users WHERE LOWER(username) = ?')
    .get(username) as
    | { id: number; name: string; username: string; pin_hash: string | null; role: 'admin' | 'petugas'; aktif: number }
    | undefined;

  if (!user || !user.pin_hash || !bcrypt.compareSync(pin, user.pin_hash)) {
    recordFailedLogin(rateKey);
    res.status(401).json({
      message: user && !user.pin_hash
        ? 'Akun ini belum mengatur PIN cepat. Silakan masuk menggunakan kata sandi.'
        : 'Username atau PIN cepat salah.',
    });
    return;
  }

  if (user.aktif !== 1) {
    res.status(403).json({ message: 'Akun pengguna dinonaktifkan. Hubungi Administrator.' });
    return;
  }

  clearFailedLogin(rateKey);
  const safeUser = {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    aktif: user.aktif,
    has_pin: true,
  };
  const token = signToken(safeUser);
  if (rememberMe) {
    setSessionCookie(res, token);
  } else {
    clearSessionCookie(res);
  }
  res.json({ token, user: safeUser });
});

apiRouter.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const token = signToken(req.user!);
  res.json({ user: req.user, token });
});

apiRouter.put('/auth/me/pin', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const rawPin = req.body?.pin;
  if (rawPin === null || rawPin === '') {
    db.prepare('UPDATE users SET pin_hash = NULL WHERE id = ?').run(req.user!.id);
    res.json({ user: { ...req.user!, has_pin: false } });
    return;
  }

  const pin = typeof rawPin === 'string' ? rawPin.trim() : '';
  if (!/^\d{4,6}$/.test(pin)) {
    res.status(422).json({ message: 'PIN cepat harus 4 sampai 6 digit angka.' });
    return;
  }

  const pinHash = bcrypt.hashSync(pin, 10);
  db.prepare('UPDATE users SET pin_hash = ? WHERE id = ?').run(pinHash, req.user!.id);
  res.json({ user: { ...req.user!, has_pin: true } });
});

apiRouter.post('/auth/logout', (_req, res: Response) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

// ==========================================
// PUBLIC QUEUE MONITOR (NO LOGIN, NO PII)
// ==========================================

apiRouter.get('/public/antrean', (_req, res: Response) => {
  const today = getClinicTodayDate();
  const polis = db
    .prepare('SELECT id, kode, nama FROM poliklinik WHERE aktif = 1 ORDER BY kode ASC')
    .all() as Array<{ id: number; kode: string; nama: string }>;

  const stmtDipanggil = db.prepare(`
    SELECT nomor_antrean
    FROM pendaftaran
    WHERE poliklinik_id = ? AND tanggal_kunjungan = ? AND status = 'dipanggil'
    ORDER BY waktu_dipanggil DESC, nomor_urut DESC
    LIMIT 1
  `);

  const stmtMenunggu = db.prepare(`
    SELECT COUNT(*) as cnt
    FROM pendaftaran
    WHERE poliklinik_id = ? AND tanggal_kunjungan = ? AND status = 'menunggu'
  `);

  const poliklinik = polis.map((p) => {
    const called = stmtDipanggil.get(p.id, today) as { nomor_antrean: string } | undefined;
    const waiting = stmtMenunggu.get(p.id, today) as { cnt: number };
    return {
      id: p.id,
      kode: p.kode,
      nama: p.nama,
      sedang_dipanggil: called?.nomor_antrean ?? null,
      jumlah_menunggu: waiting.cnt,
    };
  });

  res.json({
    tanggal: today,
    updated_at: getClinicNowTimestamp(),
    poliklinik,
  });
});

// ==========================================
// DASHBOARD & SHARED MASTER LOOKUPS
// ==========================================

apiRouter.get('/dashboard', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
  const today = getClinicTodayDate();

  const statsToday = db
    .prepare(`
      SELECT
        COUNT(*) as total_hari_ini,
        SUM(CASE WHEN jenis_pasien = 'baru' THEN 1 ELSE 0 END) as baru_hari_ini,
        SUM(CASE WHEN jenis_pasien = 'lama' THEN 1 ELSE 0 END) as lama_hari_ini,
        SUM(CASE WHEN jenis_penjamin = 'umum' THEN 1 ELSE 0 END) as umum_hari_ini,
        SUM(CASE WHEN jenis_penjamin = 'bpjs' THEN 1 ELSE 0 END) as bpjs_hari_ini,
        SUM(CASE WHEN status = 'menunggu' THEN 1 ELSE 0 END) as antrean_menunggu,
        SUM(CASE WHEN status = 'dipanggil' THEN 1 ELSE 0 END) as antrean_dipanggil,
        SUM(CASE WHEN status = 'selesai' THEN 1 ELSE 0 END) as antrean_selesai
      FROM pendaftaran
      WHERE tanggal_kunjungan = ?
    `)
    .get(today) as {
    total_hari_ini: number;
    baru_hari_ini: number | null;
    lama_hari_ini: number | null;
    umum_hari_ini: number | null;
    bpjs_hari_ini: number | null;
    antrean_menunggu: number | null;
    antrean_dipanggil: number | null;
    antrean_selesai: number | null;
  };

  const totalPasien = (db.prepare('SELECT COUNT(*) as cnt FROM pasien').get() as { cnt: number }).cnt;
  const totalDokter = (db.prepare('SELECT COUNT(*) as cnt FROM dokter WHERE aktif = 1').get() as { cnt: number }).cnt;
  const totalPetugas = (
    db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'petugas' AND aktif = 1").get() as { cnt: number }
  ).cnt;

  const perPoliklinik = db
    .prepare(`
      SELECT
        p.id, p.kode, p.nama,
        COUNT(r.id) as total,
        SUM(CASE WHEN r.status = 'menunggu' THEN 1 ELSE 0 END) as menunggu,
        SUM(CASE WHEN r.status = 'dipanggil' THEN 1 ELSE 0 END) as dipanggil,
        SUM(CASE WHEN r.status = 'selesai' THEN 1 ELSE 0 END) as selesai
      FROM poliklinik p
      LEFT JOIN pendaftaran r ON r.poliklinik_id = p.id AND r.tanggal_kunjungan = ?
      WHERE p.aktif = 1
      GROUP BY p.id
      ORDER BY p.kode ASC
    `)
    .all(today);

  const recentRegistrations = db
    .prepare(`
      SELECT
        r.id, r.nomor_antrean, r.urutan_harian, r.no_kunjungan, r.jenis_pasien, r.jenis_penjamin, r.no_rujukan, r.status, r.created_at,
        ps.no_rm, ps.no_bpjs, ps.nama as nama_pasien,
        pl.nama as poliklinik_nama,
        d.nama as dokter_nama
      FROM pendaftaran r
      JOIN pasien ps ON ps.id = r.pasien_id
      JOIN poliklinik pl ON pl.id = r.poliklinik_id
      JOIN dokter d ON d.id = r.dokter_id
      WHERE r.tanggal_kunjungan = ?
      ORDER BY r.id DESC
      LIMIT 8
    `)
    .all(today);

  res.json({
    tanggal: today,
    kpi: {
      total_hari_ini: statsToday.total_hari_ini ?? 0,
      baru_hari_ini: statsToday.baru_hari_ini ?? 0,
      lama_hari_ini: statsToday.lama_hari_ini ?? 0,
      umum_hari_ini: statsToday.umum_hari_ini ?? 0,
      bpjs_hari_ini: statsToday.bpjs_hari_ini ?? 0,
      antrean_menunggu: statsToday.antrean_menunggu ?? 0,
      antrean_dipanggil: statsToday.antrean_dipanggil ?? 0,
      antrean_selesai: statsToday.antrean_selesai ?? 0,
      total_pasien: totalPasien,
      total_dokter: totalDokter,
      total_petugas: totalPetugas,
    },
    per_poliklinik: perPoliklinik,
    recent_registrations: recentRegistrations,
  });
});

apiRouter.get('/master/poliklinik', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
  const rows = db.prepare('SELECT id, kode, nama, aktif FROM poliklinik WHERE aktif = 1 ORDER BY kode ASC').all();
  res.json({ poliklinik: rows });
});

apiRouter.get('/master/dokter-praktik', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const poliklinikId = Number(req.query.poliklinik_id);
  const tanggal = isValidDateFormat(req.query.tanggal) ? req.query.tanggal.trim() : getClinicTodayDate();

  if (!poliklinikId) {
    res.status(422).json({ message: 'Poliklinik harus dipilih.' });
    return;
  }

  const hari = getClinicDayOfWeek(tanggal);
  const rows = db
    .prepare(`
      SELECT
        d.id, d.nama, d.no_telepon, d.poliklinik_id,
        j.hari, j.jam_mulai, j.jam_selesai
      FROM dokter d
      JOIN jadwal_praktik j ON j.dokter_id = d.id
      WHERE d.poliklinik_id = ? AND d.aktif = 1 AND j.hari = ?
      ORDER BY j.jam_mulai ASC, d.nama ASC
    `)
    .all(poliklinikId, hari);

  res.json({ tanggal, hari, dokter: rows });
});

// ==========================================
// ADMIN: DATA MASTER (USERS, POLIKLINIK, DOKTER, JADWAL)
// ==========================================

apiRouter.get('/users', requireAuth, requireRole('admin'), (_req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare(`
      SELECT id, name, username, role, aktif, created_at,
        CASE WHEN pin_hash IS NOT NULL THEN 1 ELSE 0 END as has_pin
      FROM users
      ORDER BY id ASC
    `)
    .all() as Array<{ id: number; name: string; username: string; role: string; aktif: number; created_at: string; has_pin: number }>;
  res.json({ users: rows.map((r) => ({ ...r, has_pin: r.has_pin === 1 })) });
});

apiRouter.post('/users', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
  const role = req.body?.role;

  if (!name || !username || !password) {
    res.status(422).json({ message: 'Nama lengkap, username, dan kata sandi wajib diisi.' });
    return;
  }
  if (!/^[a-z0-9_.-]{3,50}$/.test(username)) {
    res.status(422).json({ message: 'Username harus 3–50 karakter huruf kecil, angka, titik, atau garis bawah.' });
    return;
  }
  if (password.length < 6) {
    res.status(422).json({ message: 'Kata sandi minimal 6 karakter.' });
    return;
  }
  if (pin && !/^\d{4,6}$/.test(pin)) {
    res.status(422).json({ message: 'PIN cepat harus 4 sampai 6 digit angka.' });
    return;
  }
  if (role !== 'admin' && role !== 'petugas') {
    res.status(422).json({ message: 'Peran pengguna harus admin atau petugas.' });
    return;
  }

  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (exists) {
    res.status(422).json({ message: 'Username sudah digunakan.' });
    return;
  }

  const hash = bcrypt.hashSync(password, 10);
  const pinHash = pin ? bcrypt.hashSync(pin, 10) : null;
  const info = db
    .prepare('INSERT INTO users (name, username, password, pin_hash, role, aktif) VALUES (?, ?, ?, ?, ?, 1)')
    .run(name, username, hash, pinHash, role);

  const row = db
    .prepare('SELECT id, name, username, role, aktif, created_at, CASE WHEN pin_hash IS NOT NULL THEN 1 ELSE 0 END as has_pin FROM users WHERE id = ?')
    .get(info.lastInsertRowid) as { id: number; name: string; username: string; role: string; aktif: number; created_at: string; has_pin: number };
  res.status(201).json({ user: { ...row, has_pin: row.has_pin === 1 } });
});

apiRouter.put('/users/:id', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id, role, aktif FROM users WHERE id = ?').get(id) as
    | { id: number; role: string; aktif: number }
    | undefined;
  if (!existing) {
    res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    return;
  }

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const username = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
  const role = req.body?.role;
  const aktif = req.body?.aktif === false || req.body?.aktif === 0 ? 0 : 1;
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const pinProvided = req.body?.pin !== undefined;
  const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';

  if (!name || !username) {
    res.status(422).json({ message: 'Nama lengkap dan username wajib diisi.' });
    return;
  }
  if (!/^[a-z0-9_.-]{3,50}$/.test(username)) {
    res.status(422).json({ message: 'Format username tidak valid.' });
    return;
  }
  if (role !== 'admin' && role !== 'petugas') {
    res.status(422).json({ message: 'Peran pengguna harus admin atau petugas.' });
    return;
  }
  if (password && password.length < 6) {
    res.status(422).json({ message: 'Kata sandi baru minimal 6 karakter.' });
    return;
  }
  if (pinProvided && pin && !/^\d{4,6}$/.test(pin)) {
    res.status(422).json({ message: 'PIN cepat harus 4 sampai 6 digit angka.' });
    return;
  }

  if (req.user?.id === id && (aktif === 0 || role !== 'admin')) {
    res.status(422).json({ message: 'Anda tidak dapat menonaktifkan atau menurunkan peran akun yang sedang login.' });
    return;
  }

  const dup = db.prepare('SELECT id FROM users WHERE username = ? AND id != ?').get(username, id);
  if (dup) {
    res.status(422).json({ message: 'Username sudah digunakan oleh pengguna lain.' });
    return;
  }

  if (password) {
    const hash = bcrypt.hashSync(password, 10);
    db.prepare('UPDATE users SET name = ?, username = ?, role = ?, aktif = ?, password = ? WHERE id = ?').run(
      name,
      username,
      role,
      aktif,
      hash,
      id
    );
  } else {
    db.prepare('UPDATE users SET name = ?, username = ?, role = ?, aktif = ? WHERE id = ?').run(
      name,
      username,
      role,
      aktif,
      id
    );
  }

  if (pinProvided && pin) {
    const pinHash = bcrypt.hashSync(pin, 10);
    db.prepare('UPDATE users SET pin_hash = ? WHERE id = ?').run(pinHash, id);
  }

  const row = db
    .prepare('SELECT id, name, username, role, aktif, created_at, CASE WHEN pin_hash IS NOT NULL THEN 1 ELSE 0 END as has_pin FROM users WHERE id = ?')
    .get(id) as { id: number; name: string; username: string; role: string; aktif: number; created_at: string; has_pin: number };
  res.json({ user: { ...row, has_pin: row.has_pin === 1 } });
});

// Poliklinik CRUD
apiRouter.get('/poliklinik', requireAuth, requireRole('admin'), (_req: AuthenticatedRequest, res: Response) => {
  const rows = db.prepare('SELECT id, kode, nama, aktif FROM poliklinik ORDER BY kode ASC').all();
  res.json({ poliklinik: rows });
});

apiRouter.post('/poliklinik', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const kode = typeof req.body?.kode === 'string' ? req.body.kode.trim().toUpperCase() : '';
  const nama = typeof req.body?.nama === 'string' ? req.body.nama.trim() : '';
  const aktif = req.body?.aktif === false || req.body?.aktif === 0 ? 0 : 1;

  if (!kode || !nama) {
    res.status(422).json({ message: 'Kode antrean dan nama poliklinik wajib diisi.' });
    return;
  }
  if (!/^[A-Z0-9]{1,5}$/.test(kode)) {
    res.status(422).json({ message: 'Kode poliklinik maksimal 5 karakter huruf atau angka.' });
    return;
  }

  const dup = db.prepare('SELECT id FROM poliklinik WHERE UPPER(kode) = ?').get(kode);
  if (dup) {
    res.status(422).json({ message: 'Kode poliklinik sudah digunakan.' });
    return;
  }

  const info = db.prepare('INSERT INTO poliklinik (kode, nama, aktif) VALUES (?, ?, ?)').run(kode, nama, aktif);
  const created = db.prepare('SELECT id, kode, nama, aktif FROM poliklinik WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ poliklinik: created });
});

apiRouter.put('/poliklinik/:id', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id FROM poliklinik WHERE id = ?').get(id);
  if (!existing) {
    res.status(404).json({ message: 'Poliklinik tidak ditemukan.' });
    return;
  }

  const kode = typeof req.body?.kode === 'string' ? req.body.kode.trim().toUpperCase() : '';
  const nama = typeof req.body?.nama === 'string' ? req.body.nama.trim() : '';
  const aktif = req.body?.aktif === false || req.body?.aktif === 0 ? 0 : 1;

  if (!kode || !nama) {
    res.status(422).json({ message: 'Kode antrean dan nama poliklinik wajib diisi.' });
    return;
  }
  if (!/^[A-Z0-9]{1,5}$/.test(kode)) {
    res.status(422).json({ message: 'Kode poliklinik maksimal 5 karakter huruf atau angka.' });
    return;
  }

  const dup = db.prepare('SELECT id FROM poliklinik WHERE UPPER(kode) = ? AND id != ?').get(kode, id);
  if (dup) {
    res.status(422).json({ message: 'Kode poliklinik sudah digunakan.' });
    return;
  }

  db.prepare('UPDATE poliklinik SET kode = ?, nama = ?, aktif = ? WHERE id = ?').run(kode, nama, aktif, id);
  const updated = db.prepare('SELECT id, kode, nama, aktif FROM poliklinik WHERE id = ?').get(id);
  res.json({ poliklinik: updated });
});

// Dokter CRUD
apiRouter.get('/dokter', requireAuth, requireRole('admin'), (_req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare(`
      SELECT d.id, d.poliklinik_id, d.nama, d.no_telepon, d.aktif, p.kode as poliklinik_kode, p.nama as poliklinik_nama
      FROM dokter d
      JOIN poliklinik p ON p.id = d.poliklinik_id
      ORDER BY p.kode ASC, d.nama ASC
    `)
    .all();
  res.json({ dokter: rows });
});

apiRouter.post('/dokter', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const poliklinikId = Number(req.body?.poliklinik_id);
  const nama = typeof req.body?.nama === 'string' ? req.body.nama.trim() : '';
  const noTelepon = typeof req.body?.no_telepon === 'string' ? req.body.no_telepon.trim() : '';
  const aktif = req.body?.aktif === false || req.body?.aktif === 0 ? 0 : 1;

  if (!poliklinikId || !nama || !noTelepon) {
    res.status(422).json({ message: 'Poliklinik, nama dokter, dan nomor telepon wajib diisi.' });
    return;
  }
  if (noTelepon.length > 15) {
    res.status(422).json({ message: 'Nomor telepon maksimal 15 karakter.' });
    return;
  }
  const poli = db.prepare('SELECT id FROM poliklinik WHERE id = ?').get(poliklinikId);
  if (!poli) {
    res.status(422).json({ message: 'Poliklinik tidak ditemukan.' });
    return;
  }

  const info = db
    .prepare('INSERT INTO dokter (poliklinik_id, nama, no_telepon, aktif) VALUES (?, ?, ?, ?)')
    .run(poliklinikId, nama, noTelepon, aktif);

  const created = db
    .prepare(`
      SELECT d.id, d.poliklinik_id, d.nama, d.no_telepon, d.aktif, p.kode as poliklinik_kode, p.nama as poliklinik_nama
      FROM dokter d
      JOIN poliklinik p ON p.id = d.poliklinik_id
      WHERE d.id = ?
    `)
    .get(info.lastInsertRowid);
  res.status(201).json({ dokter: created });
});

apiRouter.put('/dokter/:id', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id FROM dokter WHERE id = ?').get(id);
  if (!existing) {
    res.status(404).json({ message: 'Data dokter tidak ditemukan.' });
    return;
  }

  const poliklinikId = Number(req.body?.poliklinik_id);
  const nama = typeof req.body?.nama === 'string' ? req.body.nama.trim() : '';
  const noTelepon = typeof req.body?.no_telepon === 'string' ? req.body.no_telepon.trim() : '';
  const aktif = req.body?.aktif === false || req.body?.aktif === 0 ? 0 : 1;

  if (!poliklinikId || !nama || !noTelepon) {
    res.status(422).json({ message: 'Poliklinik, nama dokter, dan nomor telepon wajib diisi.' });
    return;
  }
  if (noTelepon.length > 15) {
    res.status(422).json({ message: 'Nomor telepon maksimal 15 karakter.' });
    return;
  }
  const poli = db.prepare('SELECT id FROM poliklinik WHERE id = ?').get(poliklinikId);
  if (!poli) {
    res.status(422).json({ message: 'Poliklinik tidak ditemukan.' });
    return;
  }

  db.prepare('UPDATE dokter SET poliklinik_id = ?, nama = ?, no_telepon = ?, aktif = ? WHERE id = ?').run(
    poliklinikId,
    nama,
    noTelepon,
    aktif,
    id
  );

  const updated = db
    .prepare(`
      SELECT d.id, d.poliklinik_id, d.nama, d.no_telepon, d.aktif, p.kode as poliklinik_kode, p.nama as poliklinik_nama
      FROM dokter d
      JOIN poliklinik p ON p.id = d.poliklinik_id
      WHERE d.id = ?
    `)
    .get(id);
  res.json({ dokter: updated });
});

// Jadwal Praktik CRUD
apiRouter.get('/jadwal', requireAuth, requireRole('admin'), (_req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare(`
      SELECT
        j.id, j.dokter_id, j.hari, j.jam_mulai, j.jam_selesai,
        d.nama as dokter_nama,
        p.id as poliklinik_id, p.kode as poliklinik_kode, p.nama as poliklinik_nama
      FROM jadwal_praktik j
      JOIN dokter d ON d.id = j.dokter_id
      JOIN poliklinik p ON p.id = d.poliklinik_id
      ORDER BY j.hari ASC, j.jam_mulai ASC, d.nama ASC
    `)
    .all();
  res.json({ jadwal: rows });
});

apiRouter.post('/jadwal', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const dokterId = Number(req.body?.dokter_id);
  const hari = Number(req.body?.hari);
  const jamMulai = typeof req.body?.jam_mulai === 'string' ? req.body.jam_mulai.trim() : '';
  const jamSelesai = typeof req.body?.jam_selesai === 'string' ? req.body.jam_selesai.trim() : '';

  if (!dokterId || !hari || !jamMulai || !jamSelesai) {
    res.status(422).json({ message: 'Dokter, hari, jam mulai, dan jam selesai wajib diisi.' });
    return;
  }
  if (!Number.isInteger(hari) || hari < 1 || hari > 7) {
    res.status(422).json({ message: 'Hari praktik harus bernilai 1 (Senin) sampai 7 (Minggu).' });
    return;
  }
  if (!isValidTimeFormat(jamMulai) || !isValidTimeFormat(jamSelesai)) {
    res.status(422).json({ message: 'Format jam harus JJ:MM.' });
    return;
  }
  if (jamSelesai <= jamMulai) {
    res.status(422).json({ message: 'Jam selesai harus lebih akhir daripada jam mulai.' });
    return;
  }
  const dokter = db.prepare('SELECT id FROM dokter WHERE id = ?').get(dokterId);
  if (!dokter) {
    res.status(422).json({ message: 'Dokter tidak ditemukan.' });
    return;
  }

  const info = db
    .prepare('INSERT INTO jadwal_praktik (dokter_id, hari, jam_mulai, jam_selesai) VALUES (?, ?, ?, ?)')
    .run(dokterId, hari, jamMulai, jamSelesai);

  const created = db
    .prepare(`
      SELECT
        j.id, j.dokter_id, j.hari, j.jam_mulai, j.jam_selesai,
        d.nama as dokter_nama,
        p.id as poliklinik_id, p.kode as poliklinik_kode, p.nama as poliklinik_nama
      FROM jadwal_praktik j
      JOIN dokter d ON d.id = j.dokter_id
      JOIN poliklinik p ON p.id = d.poliklinik_id
      WHERE j.id = ?
    `)
    .get(info.lastInsertRowid);
  res.status(201).json({ jadwal: created });
});

apiRouter.put('/jadwal/:id', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id FROM jadwal_praktik WHERE id = ?').get(id);
  if (!existing) {
    res.status(404).json({ message: 'Jadwal praktik tidak ditemukan.' });
    return;
  }

  const dokterId = Number(req.body?.dokter_id);
  const hari = Number(req.body?.hari);
  const jamMulai = typeof req.body?.jam_mulai === 'string' ? req.body.jam_mulai.trim() : '';
  const jamSelesai = typeof req.body?.jam_selesai === 'string' ? req.body.jam_selesai.trim() : '';

  if (!dokterId || !hari || !jamMulai || !jamSelesai) {
    res.status(422).json({ message: 'Dokter, hari, jam mulai, dan jam selesai wajib diisi.' });
    return;
  }
  if (!Number.isInteger(hari) || hari < 1 || hari > 7) {
    res.status(422).json({ message: 'Hari praktik harus bernilai 1 (Senin) sampai 7 (Minggu).' });
    return;
  }
  if (!isValidTimeFormat(jamMulai) || !isValidTimeFormat(jamSelesai)) {
    res.status(422).json({ message: 'Format jam harus JJ:MM.' });
    return;
  }
  if (jamSelesai <= jamMulai) {
    res.status(422).json({ message: 'Jam selesai harus lebih akhir daripada jam mulai.' });
    return;
  }

  db.prepare('UPDATE jadwal_praktik SET dokter_id = ?, hari = ?, jam_mulai = ?, jam_selesai = ? WHERE id = ?').run(
    dokterId,
    hari,
    jamMulai,
    jamSelesai,
    id
  );

  const updated = db
    .prepare(`
      SELECT
        j.id, j.dokter_id, j.hari, j.jam_mulai, j.jam_selesai,
        d.nama as dokter_nama,
        p.id as poliklinik_id, p.kode as poliklinik_kode, p.nama as poliklinik_nama
      FROM jadwal_praktik j
      JOIN dokter d ON d.id = j.dokter_id
      JOIN poliklinik p ON p.id = d.poliklinik_id
      WHERE j.id = ?
    `)
    .get(id);
  res.json({ jadwal: updated });
});

apiRouter.delete('/jadwal/:id', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM jadwal_praktik WHERE id = ?').run(id);
  if (info.changes === 0) {
    res.status(404).json({ message: 'Jadwal praktik tidak ditemukan.' });
    return;
  }
  res.json({ ok: true });
});

// ==========================================
// PETUGAS: PASIEN & PENDAFTARAN & ANTREAN
// ==========================================

apiRouter.get('/pasien', requireAuth, requireRole('petugas', 'admin'), (req: AuthenticatedRequest, res: Response) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!q) {
    const rows = db.prepare('SELECT * FROM pasien ORDER BY id DESC LIMIT 50').all();
    res.json({ pasien: rows });
    return;
  }

  const pattern = `%${q}%`;
  const rows = db
    .prepare(`
      SELECT *
      FROM pasien
      WHERE no_rm LIKE ? OR nik LIKE ? OR nama LIKE ? OR COALESCE(no_bpjs, '') LIKE ?
      ORDER BY id DESC
      LIMIT 50
    `)
    .all(pattern, pattern, pattern, pattern);

  res.json({ pasien: rows });
});

apiRouter.put('/pasien/:id', requireAuth, requireRole('petugas', 'admin'), (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM pasien WHERE id = ?').get(id);
  if (!existing) {
    res.status(404).json({ message: 'Data pasien tidak ditemukan.' });
    return;
  }

  const nikCheck = validateNik(req.body?.nik);
  if (!nikCheck.ok) {
    res.status(422).json({ message: nikCheck.message });
    return;
  }

  const bpjsCheck = validateNoBpjs(req.body?.no_bpjs, false);
  if (!bpjsCheck.ok) {
    res.status(422).json({ message: bpjsCheck.message });
    return;
  }

  const nama = typeof req.body?.nama === 'string' ? req.body.nama.trim() : '';
  const tempatLahir = typeof req.body?.tempat_lahir === 'string' ? req.body.tempat_lahir.trim() : '';
  const tanggalLahir = typeof req.body?.tanggal_lahir === 'string' ? req.body.tanggal_lahir.trim() : '';
  const jenisKelamin = req.body?.jenis_kelamin;
  const alamat = typeof req.body?.alamat === 'string' ? req.body.alamat.trim() : '';
  const noTelepon = typeof req.body?.no_telepon === 'string' ? req.body.no_telepon.trim() : '';

  if (!nama || !tempatLahir || !isValidDateFormat(tanggalLahir) || !alamat) {
    res.status(422).json({ message: 'Nama lengkap, tempat lahir, tanggal lahir, dan alamat wajib diisi.' });
    return;
  }
  if (jenisKelamin !== 'L' && jenisKelamin !== 'P') {
    res.status(422).json({ message: 'Jenis kelamin harus L atau P.' });
    return;
  }
  if (noTelepon.length > 15) {
    res.status(422).json({ message: 'Nomor telepon maksimal 15 karakter.' });
    return;
  }

  const dupNik = db.prepare('SELECT id FROM pasien WHERE nik = ? AND id != ?').get(nikCheck.nik, id);
  if (dupNik) {
    res.status(422).json({ message: 'NIK sudah terdaftar.' });
    return;
  }

  if (bpjsCheck.noBpjs) {
    const dupBpjs = db.prepare('SELECT id FROM pasien WHERE no_bpjs = ? AND id != ?').get(bpjsCheck.noBpjs, id);
    if (dupBpjs) {
      res.status(422).json({ message: 'Nomor Kartu BPJS sudah terdaftar pada pasien lain.' });
      return;
    }
  }

  db.prepare(`
    UPDATE pasien
    SET nik = ?, no_bpjs = ?, nama = ?, tempat_lahir = ?, tanggal_lahir = ?, jenis_kelamin = ?, alamat = ?, no_telepon = ?
    WHERE id = ?
  `).run(nikCheck.nik, bpjsCheck.noBpjs, nama, tempatLahir, tanggalLahir, jenisKelamin, alamat, noTelepon, id);

  const updated = db.prepare('SELECT * FROM pasien WHERE id = ?').get(id);
  res.json({ pasien: updated });
});

apiRouter.post(
  '/pendaftaran/pasien-baru',
  requireAuth,
  requireRole('petugas', 'admin'),
  (req: AuthenticatedRequest, res: Response) => {
    const nikCheck = validateNik(req.body?.nik);
    if (!nikCheck.ok) {
      res.status(422).json({ message: nikCheck.message });
      return;
    }

    const jenisPenjaminRaw = req.body?.jenis_penjamin ?? 'umum';
    if (jenisPenjaminRaw !== 'umum' && jenisPenjaminRaw !== 'bpjs') {
      res.status(422).json({ message: 'Jenis penjamin harus umum atau bpjs.' });
      return;
    }
    const jenisPenjamin: 'umum' | 'bpjs' = jenisPenjaminRaw;

    const bpjsCheck = validateNoBpjs(req.body?.no_bpjs, jenisPenjamin === 'bpjs');
    if (!bpjsCheck.ok) {
      res.status(422).json({ message: bpjsCheck.message });
      return;
    }

    const noRujukanRaw = typeof req.body?.no_rujukan === 'string' ? req.body.no_rujukan.trim() : '';
    if (jenisPenjamin === 'bpjs' && !noRujukanRaw) {
      res.status(422).json({ message: 'Nomor Rujukan / Faskes wajib diisi untuk pasien BPJS.' });
      return;
    }
    const noRujukan = jenisPenjamin === 'bpjs' ? noRujukanRaw : null;

    const nama = typeof req.body?.nama === 'string' ? req.body.nama.trim() : '';
    const tempatLahir = typeof req.body?.tempat_lahir === 'string' ? req.body.tempat_lahir.trim() : '';
    const tanggalLahir = typeof req.body?.tanggal_lahir === 'string' ? req.body.tanggal_lahir.trim() : '';
    const jenisKelamin = req.body?.jenis_kelamin;
    const alamat = typeof req.body?.alamat === 'string' ? req.body.alamat.trim() : '';
    const noTelepon = typeof req.body?.no_telepon === 'string' ? req.body.no_telepon.trim() : '';
    const poliklinikId = Number(req.body?.poliklinik_id);
    const dokterId = Number(req.body?.dokter_id);
    const tanggalKunjungan = isValidDateFormat(req.body?.tanggal_kunjungan)
      ? req.body.tanggal_kunjungan.trim()
      : getClinicTodayDate();

    if (!nama || !tempatLahir || !isValidDateFormat(tanggalLahir) || !alamat) {
      res.status(422).json({ message: 'Nama lengkap, tempat lahir, tanggal lahir, dan alamat wajib diisi.' });
      return;
    }
    if (jenisKelamin !== 'L' && jenisKelamin !== 'P') {
      res.status(422).json({ message: 'Jenis kelamin wajib dipilih (Laki-laki atau Perempuan).' });
      return;
    }
    if (noTelepon.length > 15) {
      res.status(422).json({ message: 'Nomor telepon maksimal 15 karakter.' });
      return;
    }
    if (!poliklinikId || !dokterId) {
      res.status(422).json({ message: 'Poliklinik tujuan dan dokter wajib dipilih.' });
      return;
    }

    const poli = db
      .prepare('SELECT id, kode, nama FROM poliklinik WHERE id = ? AND aktif = 1')
      .get(poliklinikId) as { id: number; kode: string; nama: string } | undefined;
    if (!poli) {
      res.status(422).json({ message: 'Poliklinik tujuan tidak aktif atau tidak ditemukan.' });
      return;
    }

    const hari = getClinicDayOfWeek(tanggalKunjungan);
    const dokterValid = db
      .prepare(`
        SELECT d.id, d.nama
        FROM dokter d
        JOIN jadwal_praktik j ON j.dokter_id = d.id
        WHERE d.id = ? AND d.poliklinik_id = ? AND d.aktif = 1 AND j.hari = ?
        LIMIT 1
      `)
      .get(dokterId, poliklinikId, hari) as { id: number; nama: string } | undefined;

    if (!dokterValid) {
      res.status(422).json({
        message: 'Dokter yang dipilih tidak berpraktik pada poliklinik dan hari kunjungan tersebut.',
      });
      return;
    }

    try {
      const result = db
        .transaction(() => {
          const dupNik = db.prepare('SELECT id FROM pasien WHERE nik = ?').get(nikCheck.nik);
          if (dupNik) {
            throw new Error('NIK_DUPLICATE');
          }

          if (bpjsCheck.noBpjs) {
            const dupBpjs = db.prepare('SELECT id FROM pasien WHERE no_bpjs = ?').get(bpjsCheck.noBpjs);
            if (dupBpjs) {
              throw new Error('BPJS_DUPLICATE');
            }
          }

          const maxHarianRow = db
            .prepare(
              'SELECT COALESCE(MAX(urutan_harian), 0) as max_harian FROM pendaftaran WHERE tanggal_kunjungan = ?'
            )
            .get(tanggalKunjungan) as { max_harian: number };

          const urutanHarian = maxHarianRow.max_harian + 1;
          const noKunjungan = formatDailyVisitCode(tanggalKunjungan, urutanHarian);
          const noRm = generateDailyNoRm(tanggalKunjungan, urutanHarian);

          const pasienInfo = db
            .prepare(`
              INSERT INTO pasien (no_rm, nik, no_bpjs, nama, tempat_lahir, tanggal_lahir, jenis_kelamin, alamat, no_telepon)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `)
            .run(noRm, nikCheck.nik, bpjsCheck.noBpjs, nama, tempatLahir, tanggalLahir, jenisKelamin, alamat, noTelepon);

          const pasienId = pasienInfo.lastInsertRowid as number;

          const maxUrutRow = db
            .prepare(
              'SELECT COALESCE(MAX(nomor_urut), 0) as max_urut FROM pendaftaran WHERE poliklinik_id = ? AND tanggal_kunjungan = ?'
            )
            .get(poliklinikId, tanggalKunjungan) as { max_urut: number };

          const nomorUrut = maxUrutRow.max_urut + 1;
          const nomorAntrean = `${poli.kode}-${String(nomorUrut).padStart(3, '0')}`;

          const regInfo = db
            .prepare(`
              INSERT INTO pendaftaran
                (pasien_id, poliklinik_id, dokter_id, user_id, tanggal_kunjungan, jenis_pasien, jenis_penjamin, no_rujukan, nomor_urut, nomor_antrean, urutan_harian, no_kunjungan, status)
              VALUES (?, ?, ?, ?, ?, 'baru', ?, ?, ?, ?, ?, ?, 'menunggu')
            `)
            .run(
              pasienId,
              poliklinikId,
              dokterId,
              req.user!.id,
              tanggalKunjungan,
              jenisPenjamin,
              noRujukan,
              nomorUrut,
              nomorAntrean,
              urutanHarian,
              noKunjungan
            );

          const pasien = db.prepare('SELECT * FROM pasien WHERE id = ?').get(pasienId);
          const pendaftaran = db
            .prepare(`
              SELECT r.*, ps.no_rm, ps.nik, ps.no_bpjs, ps.nama as nama_pasien, pl.kode as poliklinik_kode, pl.nama as poliklinik_nama, d.nama as dokter_nama
              FROM pendaftaran r
              JOIN pasien ps ON ps.id = r.pasien_id
              JOIN poliklinik pl ON pl.id = r.poliklinik_id
              JOIN dokter d ON d.id = r.dokter_id
              WHERE r.id = ?
            `)
            .get(regInfo.lastInsertRowid);

          return { pasien, pendaftaran };
        })
        .immediate();

      res.status(201).json(result);
    } catch (err) {
      if (err instanceof Error && err.message === 'NIK_DUPLICATE') {
        res.status(422).json({ message: 'NIK sudah terdaftar.' });
        return;
      }
      if (err instanceof Error && err.message === 'BPJS_DUPLICATE') {
        res.status(422).json({ message: 'Nomor Kartu BPJS sudah terdaftar pada pasien lain.' });
        return;
      }
      res.status(500).json({ message: 'Gagal menyimpan pendaftaran pasien baru.' });
    }
  }
);

apiRouter.post(
  '/pendaftaran/pasien-lama',
  requireAuth,
  requireRole('petugas', 'admin'),
  (req: AuthenticatedRequest, res: Response) => {
    const pasienId = Number(req.body?.pasien_id);
    const poliklinikId = Number(req.body?.poliklinik_id);
    const dokterId = Number(req.body?.dokter_id);
    const tanggalKunjungan = isValidDateFormat(req.body?.tanggal_kunjungan)
      ? req.body.tanggal_kunjungan.trim()
      : getClinicTodayDate();

    const jenisPenjaminRaw = req.body?.jenis_penjamin ?? 'umum';
    if (jenisPenjaminRaw !== 'umum' && jenisPenjaminRaw !== 'bpjs') {
      res.status(422).json({ message: 'Jenis penjamin harus umum atau bpjs.' });
      return;
    }
    const jenisPenjamin: 'umum' | 'bpjs' = jenisPenjaminRaw;

    if (!pasienId || !poliklinikId || !dokterId) {
      res.status(422).json({ message: 'Pasien, poliklinik tujuan, dan dokter wajib dipilih.' });
      return;
    }

    const pasien = db.prepare('SELECT * FROM pasien WHERE id = ?').get(pasienId) as
      | { id: number; no_bpjs: string | null }
      | undefined;
    if (!pasien) {
      res.status(404).json({ message: 'Data pasien tidak ditemukan.' });
      return;
    }

    const bpjsInput = req.body?.no_bpjs !== undefined ? req.body.no_bpjs : pasien.no_bpjs;
    const bpjsCheck = validateNoBpjs(bpjsInput, jenisPenjamin === 'bpjs');
    if (!bpjsCheck.ok) {
      res.status(422).json({ message: bpjsCheck.message });
      return;
    }

    const noRujukanRaw = typeof req.body?.no_rujukan === 'string' ? req.body.no_rujukan.trim() : '';
    if (jenisPenjamin === 'bpjs' && !noRujukanRaw) {
      res.status(422).json({ message: 'Nomor Rujukan / Faskes wajib diisi untuk pasien BPJS.' });
      return;
    }
    const noRujukan = jenisPenjamin === 'bpjs' ? noRujukanRaw : null;

    const poli = db
      .prepare('SELECT id, kode, nama FROM poliklinik WHERE id = ? AND aktif = 1')
      .get(poliklinikId) as { id: number; kode: string; nama: string } | undefined;
    if (!poli) {
      res.status(422).json({ message: 'Poliklinik tujuan tidak aktif atau tidak ditemukan.' });
      return;
    }

    const hari = getClinicDayOfWeek(tanggalKunjungan);
    const dokterValid = db
      .prepare(`
        SELECT d.id, d.nama
        FROM dokter d
        JOIN jadwal_praktik j ON j.dokter_id = d.id
        WHERE d.id = ? AND d.poliklinik_id = ? AND d.aktif = 1 AND j.hari = ?
        LIMIT 1
      `)
      .get(dokterId, poliklinikId, hari) as { id: number; nama: string } | undefined;

    if (!dokterValid) {
      res.status(422).json({
        message: 'Dokter yang dipilih tidak berpraktik pada poliklinik dan hari kunjungan tersebut.',
      });
      return;
    }

    try {
      const pendaftaran = db
        .transaction(() => {
          if (jenisPenjamin === 'bpjs' && bpjsCheck.noBpjs) {
            const dupBpjs = db
              .prepare('SELECT id FROM pasien WHERE no_bpjs = ? AND id != ?')
              .get(bpjsCheck.noBpjs, pasienId);
            if (dupBpjs) {
              throw new Error('BPJS_DUPLICATE');
            }
            if (bpjsCheck.noBpjs !== pasien.no_bpjs) {
              db.prepare('UPDATE pasien SET no_bpjs = ? WHERE id = ?').run(bpjsCheck.noBpjs, pasienId);
            }
          }

          const maxUrutRow = db
            .prepare(
              'SELECT COALESCE(MAX(nomor_urut), 0) as max_urut FROM pendaftaran WHERE poliklinik_id = ? AND tanggal_kunjungan = ?'
            )
            .get(poliklinikId, tanggalKunjungan) as { max_urut: number };

          const nomorUrut = maxUrutRow.max_urut + 1;
          const nomorAntrean = `${poli.kode}-${String(nomorUrut).padStart(3, '0')}`;

          const maxHarianRow = db
            .prepare(
              'SELECT COALESCE(MAX(urutan_harian), 0) as max_harian FROM pendaftaran WHERE tanggal_kunjungan = ?'
            )
            .get(tanggalKunjungan) as { max_harian: number };

          const urutanHarian = maxHarianRow.max_harian + 1;
          const noKunjungan = formatDailyVisitCode(tanggalKunjungan, urutanHarian);

          const regInfo = db
            .prepare(`
              INSERT INTO pendaftaran
                (pasien_id, poliklinik_id, dokter_id, user_id, tanggal_kunjungan, jenis_pasien, jenis_penjamin, no_rujukan, nomor_urut, nomor_antrean, urutan_harian, no_kunjungan, status)
              VALUES (?, ?, ?, ?, ?, 'lama', ?, ?, ?, ?, ?, ?, 'menunggu')
            `)
            .run(
              pasienId,
              poliklinikId,
              dokterId,
              req.user!.id,
              tanggalKunjungan,
              jenisPenjamin,
              noRujukan,
              nomorUrut,
              nomorAntrean,
              urutanHarian,
              noKunjungan
            );

          return db
            .prepare(`
              SELECT r.*, ps.no_rm, ps.nik, ps.no_bpjs, ps.nama as nama_pasien, pl.kode as poliklinik_kode, pl.nama as poliklinik_nama, d.nama as dokter_nama
              FROM pendaftaran r
              JOIN pasien ps ON ps.id = r.pasien_id
              JOIN poliklinik pl ON pl.id = r.poliklinik_id
              JOIN dokter d ON d.id = r.dokter_id
              WHERE r.id = ?
            `)
            .get(regInfo.lastInsertRowid);
        })
        .immediate();

      res.status(201).json({ pendaftaran });
    } catch (err) {
      if (err instanceof Error && err.message === 'BPJS_DUPLICATE') {
        res.status(422).json({ message: 'Nomor Kartu BPJS sudah terdaftar pada pasien lain.' });
        return;
      }
      res.status(500).json({ message: 'Gagal menyimpan pendaftaran kunjungan pasien lama.' });
    }
  }
);

apiRouter.get(
  '/pendaftaran/hari-ini',
  requireAuth,
  requireRole('petugas', 'admin'),
  (req: AuthenticatedRequest, res: Response) => {
    const tanggal = isValidDateFormat(req.query.tanggal) ? req.query.tanggal.trim() : getClinicTodayDate();
    const maxHarianRow = db
      .prepare(
        'SELECT COALESCE(MAX(urutan_harian), 0) as max_harian FROM pendaftaran WHERE tanggal_kunjungan = ?'
      )
      .get(tanggal) as { max_harian: number };
    const nextUrutan = maxHarianRow.max_harian + 1;
    const nextNoKunjungan = formatDailyVisitCode(tanggal, nextUrutan);
    const nextNoRm = generateDailyNoRm(tanggal, nextUrutan);

    const rows = db
      .prepare(`
        SELECT
          r.*,
          ps.no_rm,
          ps.nik,
          ps.no_bpjs,
          ps.nama as nama_pasien,
          pl.kode as poliklinik_kode,
          pl.nama as poliklinik_nama,
          d.nama as dokter_nama
        FROM pendaftaran r
        JOIN pasien ps ON ps.id = r.pasien_id
        JOIN poliklinik pl ON pl.id = r.poliklinik_id
        JOIN dokter d ON d.id = r.dokter_id
        WHERE r.tanggal_kunjungan = ?
        ORDER BY COALESCE(r.urutan_harian, r.id) DESC
      `)
      .all(tanggal);

    res.json({
      tanggal,
      next_urutan_harian: nextUrutan,
      next_no_kunjungan: nextNoKunjungan,
      next_no_rm: nextNoRm,
      pendaftaran: rows,
    });
  }
);

// Panel Antrean Petugas
apiRouter.get('/antrean', requireAuth, requireRole('petugas', 'admin'), (req: AuthenticatedRequest, res: Response) => {
  const poliklinikId = Number(req.query.poliklinik_id);
  const tanggal = isValidDateFormat(req.query.tanggal) ? req.query.tanggal.trim() : getClinicTodayDate();

  if (!poliklinikId) {
    res.status(422).json({ message: 'Poliklinik harus dipilih.' });
    return;
  }

  const poli = db.prepare('SELECT id, kode, nama FROM poliklinik WHERE id = ?').get(poliklinikId);
  if (!poli) {
    res.status(404).json({ message: 'Poliklinik tidak ditemukan.' });
    return;
  }

  const rows = db
    .prepare(`
      SELECT
        r.id, r.nomor_urut, r.nomor_antrean, r.urutan_harian, r.no_kunjungan, r.jenis_pasien, r.jenis_penjamin, r.no_rujukan, r.status,
        r.waktu_dipanggil, r.waktu_selesai, r.tanggal_kunjungan,
        ps.no_rm, ps.no_bpjs, ps.nama as nama_pasien,
        d.nama as dokter_nama
      FROM pendaftaran r
      JOIN pasien ps ON ps.id = r.pasien_id
      JOIN dokter d ON d.id = r.dokter_id
      WHERE r.poliklinik_id = ? AND r.tanggal_kunjungan = ?
      ORDER BY r.nomor_urut ASC
    `)
    .all(poliklinikId, tanggal) as Array<{
    id: number;
    nomor_urut: number;
    nomor_antrean: string;
    jenis_pasien: string;
    jenis_penjamin: 'umum' | 'bpjs';
    no_rujukan: string | null;
    status: 'menunggu' | 'dipanggil' | 'selesai';
    waktu_dipanggil: string | null;
    waktu_selesai: string | null;
    tanggal_kunjungan: string;
    no_rm: string;
    no_bpjs: string | null;
    nama_pasien: string;
    dokter_nama: string;
  }>;

  const dipanggilList = rows.filter((r) => r.status === 'dipanggil');
  const sedangDipanggil = dipanggilList.length > 0 ? dipanggilList[dipanggilList.length - 1] : null;
  const jumlahMenunggu = rows.filter((r) => r.status === 'menunggu').length;
  const jumlahSelesai = rows.filter((r) => r.status === 'selesai').length;

  res.json({
    tanggal,
    poliklinik: poli,
    sedang_dipanggil: sedangDipanggil,
    jumlah_menunggu: jumlahMenunggu,
    jumlah_selesai: jumlahSelesai,
    daftar_antrean: rows,
  });
});

apiRouter.post('/antrean/panggil', requireAuth, requireRole('petugas', 'admin'), (req: AuthenticatedRequest, res: Response) => {
  const poliklinikId = Number(req.body?.poliklinik_id);
  const tanggal = isValidDateFormat(req.body?.tanggal) ? req.body.tanggal.trim() : getClinicTodayDate();

  if (!poliklinikId) {
    res.status(422).json({ message: 'Poliklinik harus dipilih.' });
    return;
  }

  try {
    const called = db
      .transaction(() => {
        const nextRow = db
          .prepare(`
            SELECT id, nomor_antrean
            FROM pendaftaran
            WHERE poliklinik_id = ? AND tanggal_kunjungan = ? AND status = 'menunggu'
            ORDER BY nomor_urut ASC
            LIMIT 1
          `)
          .get(poliklinikId, tanggal) as { id: number; nomor_antrean: string } | undefined;

        if (!nextRow) {
          return null;
        }

        const nowTs = getClinicNowTimestamp();
        db.prepare("UPDATE pendaftaran SET status = 'dipanggil', waktu_dipanggil = ? WHERE id = ?").run(
          nowTs,
          nextRow.id
        );

        return db
          .prepare(`
            SELECT r.*, ps.no_rm, ps.nama as nama_pasien, d.nama as dokter_nama
            FROM pendaftaran r
            JOIN pasien ps ON ps.id = r.pasien_id
            JOIN dokter d ON d.id = r.dokter_id
            WHERE r.id = ?
          `)
          .get(nextRow.id);
      })
      .immediate();

    if (!called) {
      res.status(404).json({ message: 'Antrean kosong. Tidak ada pasien yang sedang menunggu.' });
      return;
    }

    res.json({ antrean: called });
  } catch {
    res.status(500).json({ message: 'Gagal memanggil antrean berikutnya.' });
  }
});

apiRouter.post('/antrean/:id/selesai', requireAuth, requireRole('petugas', 'admin'), (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id, status FROM pendaftaran WHERE id = ?').get(id) as
    | { id: number; status: string }
    | undefined;

  if (!existing) {
    res.status(404).json({ message: 'Data antrean tidak ditemukan.' });
    return;
  }
  if (existing.status !== 'dipanggil') {
    res.status(422).json({ message: 'Hanya antrean berstatus dipanggil yang dapat ditandai selesai.' });
    return;
  }

  const nowTs = getClinicNowTimestamp();
  db.prepare("UPDATE pendaftaran SET status = 'selesai', waktu_selesai = ? WHERE id = ?").run(nowTs, id);

  const updated = db
    .prepare(`
      SELECT r.*, ps.no_rm, ps.nama as nama_pasien, d.nama as dokter_nama
      FROM pendaftaran r
      JOIN pasien ps ON ps.id = r.pasien_id
      JOIN dokter d ON d.id = r.dokter_id
      WHERE r.id = ?
    `)
    .get(id);

  res.json({ antrean: updated });
});

// ==========================================
// PETUGAS & ADMIN: RIWAYAT KUNJUNGAN & DATA PASIEN HARIAN
// ==========================================

apiRouter.get(
  '/kunjungan/harian',
  requireAuth,
  requireRole('petugas', 'admin'),
  (req: AuthenticatedRequest, res: Response) => {
    const today = getClinicTodayDate();
    const mode = req.query.mode === 'rentang' ? 'rentang' : 'harian';
    const tanggal = isValidDateFormat(req.query.tanggal) ? req.query.tanggal.trim() : today;
    const tanggalAwal =
      mode === 'harian'
        ? tanggal
        : isValidDateFormat(req.query.tanggal_awal)
          ? req.query.tanggal_awal.trim()
          : today;
    const tanggalAkhir =
      mode === 'harian'
        ? tanggal
        : isValidDateFormat(req.query.tanggal_akhir)
          ? req.query.tanggal_akhir.trim()
          : today;

    if (tanggalAkhir < tanggalAwal) {
      res.status(422).json({ message: 'Tanggal akhir tidak boleh lebih awal dari tanggal awal.' });
      return;
    }

    const poliklinikIdRaw = req.query.poliklinik_id ? Number(req.query.poliklinik_id) : null;
    const poliklinikId = poliklinikIdRaw && Number.isInteger(poliklinikIdRaw) && poliklinikIdRaw > 0 ? poliklinikIdRaw : null;
    const jenisPasien =
      req.query.jenis_pasien === 'baru' || req.query.jenis_pasien === 'lama' ? req.query.jenis_pasien : null;
    const jenisPenjamin =
      req.query.jenis_penjamin === 'umum' || req.query.jenis_penjamin === 'bpjs'
        ? req.query.jenis_penjamin
        : null;
    const status =
      req.query.status === 'menunggu' || req.query.status === 'dipanggil' || req.query.status === 'selesai'
        ? req.query.status
        : null;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const conditions: string[] = ['r.tanggal_kunjungan BETWEEN ? AND ?'];
    const params: Array<string | number> = [tanggalAwal, tanggalAkhir];

    if (poliklinikId) {
      conditions.push('r.poliklinik_id = ?');
      params.push(poliklinikId);
    }
    if (jenisPasien) {
      conditions.push('r.jenis_pasien = ?');
      params.push(jenisPasien);
    }
    if (jenisPenjamin) {
      conditions.push('r.jenis_penjamin = ?');
      params.push(jenisPenjamin);
    }
    if (status) {
      conditions.push('r.status = ?');
      params.push(status);
    }
    if (q) {
      const pattern = `%${q}%`;
      conditions.push(
        "(ps.nama LIKE ? OR ps.no_rm LIKE ? OR ps.nik LIKE ? OR COALESCE(ps.no_bpjs, '') LIKE ? OR r.nomor_antrean LIKE ? OR COALESCE(r.no_kunjungan, '') LIKE ?)"
      );
      params.push(pattern, pattern, pattern, pattern, pattern, pattern);
    }

    const whereClause = conditions.join(' AND ');

    const kunjungan = db
      .prepare(`
        SELECT
          r.id, r.pasien_id, r.poliklinik_id, r.dokter_id, r.user_id,
          r.tanggal_kunjungan, r.nomor_urut, r.nomor_antrean, r.urutan_harian, r.no_kunjungan,
          r.jenis_pasien, r.jenis_penjamin, r.no_rujukan, r.status,
          r.waktu_dipanggil, r.waktu_selesai, r.created_at,
          ps.no_rm, ps.nik, ps.no_bpjs, ps.nama as nama_pasien,
          ps.tempat_lahir, ps.tanggal_lahir, ps.jenis_kelamin, ps.alamat, ps.no_telepon,
          pl.kode as poliklinik_kode, pl.nama as poliklinik_nama,
          d.nama as dokter_nama,
          u.name as petugas_nama
        FROM pendaftaran r
        JOIN pasien ps ON ps.id = r.pasien_id
        JOIN poliklinik pl ON pl.id = r.poliklinik_id
        JOIN dokter d ON d.id = r.dokter_id
        JOIN users u ON u.id = r.user_id
        WHERE ${whereClause}
        ORDER BY r.tanggal_kunjungan DESC, COALESCE(r.urutan_harian, r.id) ASC
      `)
      .all(...params) as Array<{
      id: number;
      pasien_id: number;
      poliklinik_id: number;
      dokter_id: number;
      user_id: number;
      tanggal_kunjungan: string;
      nomor_urut: number;
      nomor_antrean: string;
      urutan_harian: number | null;
      no_kunjungan: string | null;
      jenis_pasien: 'baru' | 'lama';
      jenis_penjamin: 'umum' | 'bpjs';
      no_rujukan: string | null;
      status: 'menunggu' | 'dipanggil' | 'selesai';
      waktu_dipanggil: string | null;
      waktu_selesai: string | null;
      created_at: string;
      no_rm: string;
      nik: string;
      no_bpjs: string | null;
      nama_pasien: string;
      tempat_lahir: string;
      tanggal_lahir: string;
      jenis_kelamin: 'L' | 'P';
      alamat: string;
      no_telepon: string;
      poliklinik_kode: string;
      poliklinik_nama: string;
      dokter_nama: string;
      petugas_nama: string;
    }>;

    const uniquePatients = new Set<number>();
    let pasienBaru = 0;
    let pasienLama = 0;
    let penjaminUmum = 0;
    let penjaminBpjs = 0;
    let menunggu = 0;
    let dipanggil = 0;
    let selesai = 0;

    const dailyMap = new Map<
      string,
      { tanggal: string; total: number; baru: number; lama: number; umum: number; bpjs: number; selesai: number }
    >();

    for (const row of kunjungan) {
      uniquePatients.add(row.pasien_id);
      if (row.jenis_pasien === 'baru') pasienBaru++;
      else pasienLama++;

      if (row.jenis_penjamin === 'bpjs') penjaminBpjs++;
      else penjaminUmum++;

      if (row.status === 'menunggu') menunggu++;
      else if (row.status === 'dipanggil') dipanggil++;
      else if (row.status === 'selesai') selesai++;

      const dEntry = dailyMap.get(row.tanggal_kunjungan) ?? {
        tanggal: row.tanggal_kunjungan,
        total: 0,
        baru: 0,
        lama: 0,
        umum: 0,
        bpjs: 0,
        selesai: 0,
      };
      dEntry.total++;
      if (row.jenis_pasien === 'baru') dEntry.baru++;
      else dEntry.lama++;
      if (row.jenis_penjamin === 'bpjs') dEntry.bpjs++;
      else dEntry.umum++;
      if (row.status === 'selesai') dEntry.selesai++;
      dailyMap.set(row.tanggal_kunjungan, dEntry);
    }

    const tanggalTersedia = db
      .prepare(`
        SELECT
          tanggal_kunjungan as tanggal,
          COUNT(*) as total,
          SUM(CASE WHEN jenis_pasien = 'baru' THEN 1 ELSE 0 END) as baru,
          SUM(CASE WHEN jenis_pasien = 'lama' THEN 1 ELSE 0 END) as lama
        FROM pendaftaran
        GROUP BY tanggal_kunjungan
        ORDER BY tanggal_kunjungan DESC
        LIMIT 14
      `)
      .all() as Array<{ tanggal: string; total: number; baru: number; lama: number }>;

    res.json({
      filter: {
        mode,
        tanggal,
        tanggal_awal: tanggalAwal,
        tanggal_akhir: tanggalAkhir,
        poliklinik_id: poliklinikId,
        jenis_pasien: jenisPasien,
        jenis_penjamin: jenisPenjamin,
        status,
        q,
      },
      summary: {
        total_kunjungan: kunjungan.length,
        pasien_unik: uniquePatients.size,
        pasien_baru: pasienBaru,
        pasien_lama: pasienLama,
        penjamin_umum: penjaminUmum,
        penjamin_bpjs: penjaminBpjs,
        menunggu,
        dipanggil,
        selesai,
      },
      rekap_harian: Array.from(dailyMap.values()).sort((a, b) => b.tanggal.localeCompare(a.tanggal)),
      tanggal_tersedia: tanggalTersedia,
      kunjungan,
    });
  }
);

apiRouter.get(
  '/pasien/:id/riwayat',
  requireAuth,
  requireRole('petugas', 'admin'),
  (req: AuthenticatedRequest, res: Response) => {
    const pasienId = Number(req.params.id);
    if (!Number.isInteger(pasienId) || pasienId <= 0) {
      res.status(422).json({ message: 'ID pasien tidak valid.' });
      return;
    }

    const pasien = db.prepare('SELECT * FROM pasien WHERE id = ?').get(pasienId);
    if (!pasien) {
      res.status(404).json({ message: 'Data pasien tidak ditemukan.' });
      return;
    }

    const kunjungan = db
      .prepare(`
        SELECT
          r.id, r.pasien_id, r.poliklinik_id, r.dokter_id, r.user_id,
          r.tanggal_kunjungan, r.nomor_urut, r.nomor_antrean, r.urutan_harian, r.no_kunjungan,
          r.jenis_pasien, r.jenis_penjamin, r.no_rujukan, r.status,
          r.waktu_dipanggil, r.waktu_selesai, r.created_at,
          ps.no_rm, ps.nik, ps.no_bpjs, ps.nama as nama_pasien,
          pl.kode as poliklinik_kode, pl.nama as poliklinik_nama,
          d.nama as dokter_nama,
          u.name as petugas_nama
        FROM pendaftaran r
        JOIN pasien ps ON ps.id = r.pasien_id
        JOIN poliklinik pl ON pl.id = r.poliklinik_id
        JOIN dokter d ON d.id = r.dokter_id
        JOIN users u ON u.id = r.user_id
        WHERE r.pasien_id = ?
        ORDER BY r.tanggal_kunjungan DESC, COALESCE(r.urutan_harian, r.id) DESC
      `)
      .all(pasienId);

    res.json({
      pasien,
      total_kunjungan: kunjungan.length,
      kunjungan,
    });
  }
);

// ==========================================
// ADMIN: LAPORAN KUNJUNGAN (KF-06, KF-07)
// ==========================================

apiRouter.get('/laporan', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
  const today = getClinicTodayDate();
  const tanggalAwal = isValidDateFormat(req.query.tanggal_awal) ? req.query.tanggal_awal.trim() : today;
  const tanggalAkhir = isValidDateFormat(req.query.tanggal_akhir) ? req.query.tanggal_akhir.trim() : today;
  const poliklinikId = req.query.poliklinik_id ? Number(req.query.poliklinik_id) : null;
  const jenisPasien =
    req.query.jenis_pasien === 'baru' || req.query.jenis_pasien === 'lama' ? req.query.jenis_pasien : null;
  const jenisPenjamin =
    req.query.jenis_penjamin === 'umum' || req.query.jenis_penjamin === 'bpjs'
      ? req.query.jenis_penjamin
      : null;
  const periode =
    req.query.periode === 'mingguan' || req.query.periode === 'bulanan' ? req.query.periode : 'harian';

  if (tanggalAkhir < tanggalAwal) {
    res.status(422).json({ message: 'Tanggal akhir tidak boleh lebih awal dari tanggal awal.' });
    return;
  }

  const conditions: string[] = ['r.tanggal_kunjungan BETWEEN ? AND ?'];
  const params: Array<string | number> = [tanggalAwal, tanggalAkhir];

  if (poliklinikId) {
    conditions.push('r.poliklinik_id = ?');
    params.push(poliklinikId);
  }
  if (jenisPasien) {
    conditions.push('r.jenis_pasien = ?');
    params.push(jenisPasien);
  }
  if (jenisPenjamin) {
    conditions.push('r.jenis_penjamin = ?');
    params.push(jenisPenjamin);
  }

  const whereClause = conditions.join(' AND ');

  const riwayat = db
    .prepare(`
      SELECT
        r.id, r.tanggal_kunjungan, r.nomor_antrean, r.urutan_harian, r.no_kunjungan, r.jenis_pasien, r.jenis_penjamin, r.no_rujukan, r.status,
        r.waktu_dipanggil, r.waktu_selesai,
        ps.no_rm, ps.nik, ps.no_bpjs, ps.nama as nama_pasien, ps.jenis_kelamin,
        pl.id as poliklinik_id, pl.kode as poliklinik_kode, pl.nama as poliklinik_nama,
        d.nama as dokter_nama,
        u.name as petugas_nama
      FROM pendaftaran r
      JOIN pasien ps ON ps.id = r.pasien_id
      JOIN poliklinik pl ON pl.id = r.poliklinik_id
      JOIN dokter d ON d.id = r.dokter_id
      JOIN users u ON u.id = r.user_id
      WHERE ${whereClause}
      ORDER BY r.tanggal_kunjungan DESC, COALESCE(r.urutan_harian, r.id) ASC
    `)
    .all(...params) as Array<{
    id: number;
    tanggal_kunjungan: string;
    nomor_antrean: string;
    urutan_harian: number | null;
    no_kunjungan: string | null;
    jenis_pasien: 'baru' | 'lama';
    jenis_penjamin: 'umum' | 'bpjs';
    no_rujukan: string | null;
    status: 'menunggu' | 'dipanggil' | 'selesai';
    waktu_dipanggil: string | null;
    waktu_selesai: string | null;
    no_rm: string;
    nik: string;
    no_bpjs: string | null;
    nama_pasien: string;
    jenis_kelamin: string;
    poliklinik_id: number;
    poliklinik_kode: string;
    poliklinik_nama: string;
    dokter_nama: string;
    petugas_nama: string;
  }>;

  let pasienBaru = 0;
  let pasienLama = 0;
  let penjaminUmum = 0;
  let penjaminBpjs = 0;
  let menunggu = 0;
  let dipanggil = 0;
  let selesai = 0;

  const poliMap = new Map<
    number,
    { poliklinik_id: number; kode: string; nama: string; total: number; baru: number; lama: number; umum: number; bpjs: number }
  >();
  const periodeMap = new Map<
    string,
    { label: string; total: number; baru: number; lama: number; umum: number; bpjs: number }
  >();

  for (const row of riwayat) {
    if (row.jenis_pasien === 'baru') pasienBaru++;
    else pasienLama++;

    if (row.jenis_penjamin === 'bpjs') penjaminBpjs++;
    else penjaminUmum++;

    if (row.status === 'menunggu') menunggu++;
    else if (row.status === 'dipanggil') dipanggil++;
    else if (row.status === 'selesai') selesai++;

    const pEntry = poliMap.get(row.poliklinik_id) ?? {
      poliklinik_id: row.poliklinik_id,
      kode: row.poliklinik_kode,
      nama: row.poliklinik_nama,
      total: 0,
      baru: 0,
      lama: 0,
      umum: 0,
      bpjs: 0,
    };
    pEntry.total++;
    if (row.jenis_pasien === 'baru') pEntry.baru++;
    else pEntry.lama++;
    if (row.jenis_penjamin === 'bpjs') pEntry.bpjs++;
    else pEntry.umum++;
    poliMap.set(row.poliklinik_id, pEntry);

    let key = row.tanggal_kunjungan;
    if (periode === 'mingguan') key = formatWeekKey(row.tanggal_kunjungan);
    else if (periode === 'bulanan') key = row.tanggal_kunjungan.slice(0, 7);

    const tEntry = periodeMap.get(key) ?? { label: key, total: 0, baru: 0, lama: 0, umum: 0, bpjs: 0 };
    tEntry.total++;
    if (row.jenis_pasien === 'baru') tEntry.baru++;
    else tEntry.lama++;
    if (row.jenis_penjamin === 'bpjs') tEntry.bpjs++;
    else tEntry.umum++;
    periodeMap.set(key, tEntry);
  }

  const rekapPoliklinik = Array.from(poliMap.values()).sort((a, b) => a.kode.localeCompare(b.kode));
  const rekapPeriode = Array.from(periodeMap.values()).sort((a, b) => b.label.localeCompare(a.label));

  res.json({
    filter: {
      tanggal_awal: tanggalAwal,
      tanggal_akhir: tanggalAkhir,
      poliklinik_id: poliklinikId,
      jenis_pasien: jenisPasien,
      jenis_penjamin: jenisPenjamin,
      periode,
    },
    summary: {
      total_kunjungan: riwayat.length,
      pasien_baru: pasienBaru,
      pasien_lama: pasienLama,
      penjamin_umum: penjaminUmum,
      penjamin_bpjs: penjaminBpjs,
      menunggu,
      dipanggil,
      selesai,
    },
    rekap_poliklinik: rekapPoliklinik,
    rekap_periode: rekapPeriode,
    riwayat,
  });
});
