import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const AUTH_STORE_PATH = path.join(DATA_DIR, 'auth-store.json');
const SITE_STATE_PATH = path.join(DATA_DIR, 'site-state.json');

// Session signing secret: env override or ephemeral in-memory random bytes (never written to disk).
const SESSION_SECRET: Buffer = process.env.SESSION_SECRET?.trim()
  ? crypto.createHash('sha256').update(process.env.SESSION_SECRET.trim()).digest()
  : crypto.randomBytes(32);

const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const MAX_FAILED_ATTEMPTS = 10;
const RATE_LIMIT_WINDOW_MS = 1000 * 60 * 5; // 5 minutes

interface AuthStoreRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

interface SessionEntry {
  expiresAt: number;
}

const activeSessions = new Map<string, SessionEntry>();
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE ?? '').trim();
}

function readAuthStore(): AuthStoreRecord | null {
  try {
    if (!fs.existsSync(AUTH_STORE_PATH)) return null;
    const raw = fs.readFileSync(AUTH_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AuthStoreRecord>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function getAuthSource(): 'env' | 'claimed' | 'none' {
  if (getEnvPasscode().length > 0) return 'env';
  if (readAuthStore() !== null) return 'claimed';
  return 'none';
}

function hashPasswordScrypt(password: string, saltHex: string): Buffer {
  return crypto.scryptSync(password, saltHex, 64);
}

function constantTimeStringMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyPassword(password: string): boolean {
  const envPass = getEnvPasscode();
  if (envPass.length > 0) {
    return constantTimeStringMatch(password, envPass);
  }
  const store = readAuthStore();
  if (!store) return false;
  try {
    const derived = hashPasswordScrypt(password, store.salt);
    const storedBuf = Buffer.from(store.hash, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

function signToken(jti: string, expiresAt: number): string {
  const payload = Buffer.from(JSON.stringify({ jti, exp: expiresAt }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function issueSession(): { token: string; expiresAt: number } {
  // Prune expired entries occasionally
  const now = Date.now();
  for (const [id, entry] of activeSessions.entries()) {
    if (entry.expiresAt <= now) activeSessions.delete(id);
  }
  const jti = crypto.randomBytes(24).toString('base64url');
  const expiresAt = now + SESSION_TTL_MS;
  activeSessions.set(jti, { expiresAt });
  return { token: signToken(jti, expiresAt), expiresAt };
}

function verifyBearerToken(authHeader: string | undefined): { jti: string } | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  const actualBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      jti?: unknown;
      exp?: unknown;
    };
    if (typeof payload.jti !== 'string' || typeof payload.exp !== 'number') return null;
    if (payload.exp <= Date.now()) {
      activeSessions.delete(payload.jti);
      return null;
    }
    const entry = activeSessions.get(payload.jti);
    if (!entry || entry.expiresAt <= Date.now()) return null;
    return { jti: payload.jti };
  } catch {
    return null;
  }
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const record = failedAttempts.get(ip);
  if (!record || record.resetAt <= now) {
    return { allowed: true };
  }
  if (record.count >= MAX_FAILED_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((record.resetAt - now) / 1000) };
  }
  return { allowed: true };
}

function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const existing = failedAttempts.get(ip);
  if (!existing || existing.resetAt <= now) {
    failedAttempts.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    existing.count += 1;
  }
}

function clearFailedAttempts(ip: string): void {
  failedAttempts.delete(ip);
}

function requireOwner(req: Request, res: Response, next: NextFunction): void {
  const session = verifyBearerToken(req.headers.authorization);
  if (!session) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  next();
}

function sanitizeSiteState(input: unknown): Record<string, unknown> | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const obj = input as Record<string, unknown>;
  if (!Array.isArray(obj.solves)) return null;
  if (!obj.profile || typeof obj.profile !== 'object' || Array.isArray(obj.profile)) return null;
  if (!obj.contact || typeof obj.contact !== 'object' || Array.isArray(obj.contact)) return null;
  if (!obj.settings || typeof obj.settings !== 'object' || Array.isArray(obj.settings)) return null;

  return {
    version: 1,
    solves: obj.solves,
    profile: obj.profile,
    contact: obj.contact,
    aboutSections: Array.isArray(obj.aboutSections) ? obj.aboutSections : [],
    contactSections: Array.isArray(obj.contactSections) ? obj.contactSections : [],
    customPages: Array.isArray(obj.customPages) ? obj.customPages : [],
    settings: obj.settings,
  };
}

function readSiteState(): Record<string, unknown> | null {
  try {
    if (!fs.existsSync(SITE_STATE_PATH)) return null;
    const raw = fs.readFileSync(SITE_STATE_PATH, 'utf8');
    return sanitizeSiteState(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writeSiteStateAtomic(state: Record<string, unknown>): void {
  ensureDataDir();
  const tmpPath = `${SITE_STATE_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, SITE_STATE_PATH);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '15mb' }));

  // Basic security headers for API responses
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // Public auth status check
  app.get('/api/auth/status', (req, res) => {
    const source = getAuthSource();
    const authenticated = verifyBearerToken(req.headers.authorization) !== null;
    res.json({
      configured: source !== 'none',
      source,
      authenticated,
    });
  });

  // One-time first-run owner password claim (locked once env var is set or claimed hash exists)
  app.post('/api/auth/setup', (req, res) => {
    if (getAuthSource() !== 'none') {
      res.status(403).json({ error: 'Owner password is already configured.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 8 || password.length > 200) {
      res.status(400).json({ error: 'Password must be between 8 and 200 characters.' });
      return;
    }

    ensureDataDir();
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasswordScrypt(password, salt).toString('hex');
    const record: AuthStoreRecord = {
      salt,
      hash,
      createdAt: new Date().toISOString(),
    };

    try {
      // Atomic exclusive write prevents race conditions from claiming twice
      fs.writeFileSync(AUTH_STORE_PATH, JSON.stringify(record, null, 2), {
        encoding: 'utf8',
        mode: 0o600,
        flag: 'wx',
      });
    } catch {
      res.status(403).json({ error: 'Owner password was already claimed.' });
      return;
    }

    const session = issueSession();
    res.status(201).json(session);
  });

  // Owner sign-in
  app.post('/api/auth/login', (req, res) => {
    const ip = req.ip || 'unknown';
    const limit = checkRateLimit(ip);
    if (!limit.allowed) {
      res.status(429).json({
        error: `Too many failed attempts. Try again in ${limit.retryAfterSec ?? 60} seconds.`,
      });
      return;
    }

    if (getAuthSource() === 'none') {
      res.status(400).json({ error: 'No owner password configured yet. Please complete first-time setup.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password || !verifyPassword(password)) {
      recordFailedAttempt(ip);
      res.status(401).json({ error: 'Invalid owner password.' });
      return;
    }

    clearFailedAttempts(ip);
    const session = issueSession();
    res.json(session);
  });

  // Owner sign-out (revokes server-side session token)
  app.post('/api/auth/logout', (req, res) => {
    const session = verifyBearerToken(req.headers.authorization);
    if (session) {
      activeSessions.delete(session.jti);
    }
    res.json({ ok: true });
  });

  // Public read-only published site content
  app.get('/api/site', (_req, res) => {
    const saved = readSiteState();
    res.json({ exists: saved !== null, state: saved });
  });

  // Owner-only save endpoint
  app.put('/api/site', requireOwner, (req, res) => {
    const sanitized = sanitizeSiteState(req.body);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid site state payload.' });
      return;
    }
    try {
      writeSiteStateAtomic(sanitized);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to save site state on server.' });
    }
  });

  // Unknown API route handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found.' });
  });

  // Serve Vite in dev, or built static files in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(indexHtml);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CipherLog server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
