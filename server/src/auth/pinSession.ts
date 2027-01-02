import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { Request, Response } from 'express';

export const PIN_SESSION_COOKIE = 'learnai_pin_session';
const DEFAULT_TTL_MS = 2 * 60 * 60 * 1000;
const MAX_COOKIE_HEADER_LENGTH = 4096;
const MAX_COOKIE_PAIRS = 64;

export interface PinSessionManager {
  issueCookie(profileId: string, nowMs?: number): string;
  clearCookie(): string;
  parseCookieHeader(cookieHeader: string | undefined): string | null;
  verifyToken(token: string | null, expectedProfileId: string, nowMs?: number): boolean;
  hasValidSession(req: Request, profileId: string): boolean;
}

export interface PinSessionOptions {
  secret?: string;
  ttlMs?: number;
}

function signPayload(payloadB64: string, secret: Buffer): string {
  return crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
}

function isValidPayload(raw: unknown): raw is { pid: string; exp: number } {
  if (typeof raw !== 'object' || raw === null) return false;
  const rec = raw as Record<string, unknown>;
  return (
    typeof rec.pid === 'string' &&
    rec.pid.length > 0 &&
    typeof rec.exp === 'number' &&
    Number.isFinite(rec.exp)
  );
}

/**
 * Creates an HMAC-SHA256 cookie session manager bound per profileId (zero dependencies).
 */
export function createPinSessionManager(options: PinSessionOptions = {}): PinSessionManager {
  const secretStr =
    options.secret ?? process.env.SESSION_SECRET ?? crypto.randomBytes(32).toString('hex');
  const secret = Buffer.from(secretStr, 'utf8');
  const ttlMs = options.ttlMs ?? DEFAULT_TTL_MS;
  const maxAgeSec = Math.max(1, Math.floor(ttlMs / 1000));

  const parseCookieHeader = (cookieHeader: string | undefined): string | null => {
    if (!cookieHeader || cookieHeader.length > MAX_COOKIE_HEADER_LENGTH) return null;
    const pairs = cookieHeader.split(';', MAX_COOKIE_PAIRS);
    for (const pair of pairs) {
      const eqIdx = pair.indexOf('=');
      if (eqIdx === -1) continue;
      const key = pair.slice(0, eqIdx).trim();
      if (key === PIN_SESSION_COOKIE) {
        const value = pair.slice(eqIdx + 1).trim();
        return value.length > 0 ? value : null;
      }
    }
    return null;
  };

  const verifyToken = (
    token: string | null,
    expectedProfileId: string,
    nowMs = Date.now()
  ): boolean => {
    if (!token) return false;
    const dotIdx = token.indexOf('.');
    if (dotIdx <= 0 || dotIdx !== token.lastIndexOf('.')) return false;

    const payloadB64 = token.slice(0, dotIdx);
    const sigB64 = token.slice(dotIdx + 1);
    const expectedSigB64 = signPayload(payloadB64, secret);

    const sigBuf = Buffer.from(sigB64, 'utf8');
    const expectedBuf = Buffer.from(expectedSigB64, 'utf8');
    if (sigBuf.length !== expectedBuf.length) return false;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

    try {
      const decoded: unknown = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
      if (!isValidPayload(decoded)) return false;
      return decoded.pid === expectedProfileId && decoded.exp > nowMs;
    } catch {
      return false;
    }
  };

  return {
    issueCookie(profileId: string, nowMs = Date.now()) {
      const payloadB64 = Buffer.from(
        JSON.stringify({ pid: profileId, exp: nowMs + ttlMs }),
        'utf8'
      ).toString('base64url');
      const sigB64 = signPayload(payloadB64, secret);
      return `${PIN_SESSION_COOKIE}=${payloadB64}.${sigB64}; HttpOnly; SameSite=Lax; Path=/api; Max-Age=${maxAgeSec}`;
    },
    clearCookie() {
      return `${PIN_SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/api; Max-Age=0`;
    },
    parseCookieHeader,
    verifyToken,
    hasValidSession(req: Request, profileId: string) {
      const token = parseCookieHeader(req.headers.cookie);
      return verifyToken(token, profileId);
    },
  };
}

export type PinAuthResult = 'ok' | 'not_found' | 'unauthorized';

export function checkProfilePinAccess(
  db: DatabaseSync,
  sessions: PinSessionManager,
  profileId: string,
  req: Request,
  res: Response
): PinAuthResult {
  const row = db
    .prepare('SELECT id, pin_hash FROM profiles WHERE id = ?')
    .get(profileId) as { id: string; pin_hash: string | null } | undefined;

  if (!row) {
    res.status(404).json({ error: 'Profile not found.' });
    return 'not_found';
  }
  if (!row.pin_hash) {
    return 'ok';
  }
  if (sessions.hasValidSession(req, profileId)) {
    return 'ok';
  }
  res.status(401).json({ error: 'PIN verification required for this profile.' });
  return 'unauthorized';
}
