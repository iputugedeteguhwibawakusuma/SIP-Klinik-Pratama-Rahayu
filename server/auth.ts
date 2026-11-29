import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { db, seedSampleVisitsIfEmpty } from './db.ts';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32);

function getSigningKey(): Buffer {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return crypto.createHash('sha256').update(configured).digest();
  }
  return EPHEMERAL_FALLBACK_SECRET;
}

export interface AuthUser {
  id: number;
  name: string;
  username: string;
  role: 'admin' | 'petugas';
  aktif: number;
  has_pin?: boolean;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

interface TokenPayload {
  id: number;
  role: 'admin' | 'petugas';
  exp: number;
}

export const SESSION_COOKIE_NAME = 'sip_klinik_session';

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function cookieAttrs(res: Response, value: string, maxAge: number): string {
  const attrs = [`${SESSION_COOKIE_NAME}=${value}`, 'Path=/', `Max-Age=${maxAge}`, 'HttpOnly'];
  // HTTPS (mis. AI Studio / Cloud Run): cookie lintas-iframe. HTTP lokal: SameSite=Lax agar tetap tersimpan.
  if (res.req?.secure) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  return attrs.join('; ');
}

export function setSessionCookie(res: Response, token: string): void {
  res.setHeader('Set-Cookie', cookieAttrs(res, encodeURIComponent(token), 43200));
}

export function clearSessionCookie(res: Response): void {
  res.setHeader('Set-Cookie', cookieAttrs(res, '', 0));
}

function isSameOriginOrCustomHeader(req: Request): boolean {
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
    return true;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === host.split(',')[0].trim();
    } catch {
      return false;
    }
  }
  return false;
}

export function signToken(user: AuthUser): string {
  const payload: TokenPayload = {
    id: user.id,
    role: user.role,
    exp: Date.now() + 12 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningKey())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningKey())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed || typeof parsed.id !== 'number' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function syncConfiguredAdminFromEnv(): void {
  const envPass = process.env.ADMIN_INITIAL_PASSWORD?.trim();
  if (!envPass) return;

  const existing = db
    .prepare("SELECT id FROM users WHERE username = 'admin'")
    .get() as { id: number } | undefined;

  // Password awal hanya dipakai saat akun admin belum ada, supaya
  // password yang sudah diganti tidak tertimpa setiap server restart.
  if (existing) {
    seedSampleVisitsIfEmpty(existing.id);
    return;
  }

  const hash = bcrypt.hashSync(envPass, 10);
  const info = db
    .prepare("INSERT INTO users (name, username, password, role, aktif) VALUES (?, 'admin', ?, 'admin', 1)")
    .run('Administrator Klinik', hash);
  seedSampleVisitsIfEmpty(info.lastInsertRowid as number);
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  let token = '';
  let usedCookie = false;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice('Bearer '.length).trim();
  } else {
    const cookies = parseCookies(req.headers.cookie);
    if (cookies[SESSION_COOKIE_NAME]) {
      token = cookies[SESSION_COOKIE_NAME];
      usedCookie = true;
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Silakan login terlebih dahulu.' });
    return;
  }

  if (usedCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) {
    if (!isSameOriginOrCustomHeader(req)) {
      res.status(403).json({ message: 'Permintaan lintas situs tidak diizinkan.' });
      return;
    }
  }

  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ message: 'Sesi telah berakhir atau tidak valid. Silakan login kembali.' });
    return;
  }

  const row = db
    .prepare('SELECT id, name, username, role, aktif, pin_hash FROM users WHERE id = ?')
    .get(payload.id) as
    | (Omit<AuthUser, 'has_pin'> & { pin_hash: string | null })
    | undefined;

  if (!row || row.aktif !== 1) {
    res.status(401).json({ message: 'Akun pengguna tidak aktif atau tidak ditemukan.' });
    return;
  }

  req.user = {
    id: row.id,
    name: row.name,
    username: row.username,
    role: row.role,
    aktif: row.aktif,
    has_pin: Boolean(row.pin_hash),
  };
  next();
}

export function requireRole(...allowedRoles: Array<'admin' | 'petugas'>) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: 'Silakan login terlebih dahulu.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        message: 'Akses ditolak. Menu ini khusus untuk Administrator.',
      });
      return;
    }
    next();
  };
}
