import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { Router } from 'express';
import { parseProfileRow, type ProfileRow, type ReadingLevel } from '../db.js';

const VALID_LEVELS = new Set<string>(['explorer', 'standard', 'pro']);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const PIN_RE = /^\d{4}$/;
const SCRYPT_HEX_RE = /^[0-9a-f]{64}$/i;

const PIN_RATE_WINDOW_MS = 60_000;
const PIN_RATE_MAX_FAILURES = 5;
const PIN_RATE_MAX_KEYS = 256;

export interface PinRateLimiter {
  check(key: string, nowMs?: number): { allowed: boolean; retryAfterSeconds: number };
  recordFailure(key: string, nowMs?: number): void;
  reset(key: string): void;
}

export function createPinRateLimiter(
  maxFailures = PIN_RATE_MAX_FAILURES,
  windowMs = PIN_RATE_WINDOW_MS
): PinRateLimiter {
  const attempts = new Map<string, number[]>();

  const prune = (key: string, nowMs: number): number[] => {
    const list = attempts.get(key) ?? [];
    const recent = list.filter((ts) => nowMs - ts < windowMs);
    if (recent.length === 0) {
      attempts.delete(key);
    } else {
      attempts.set(key, recent);
    }
    return recent;
  };

  return {
    check(key: string, nowMs = Date.now()) {
      const recent = prune(key, nowMs);
      if (recent.length < maxFailures) {
        return { allowed: true, retryAfterSeconds: 0 };
      }
      const oldest = recent[0];
      const remainingMs = Math.max(1000, windowMs - (nowMs - oldest));
      return { allowed: false, retryAfterSeconds: Math.ceil(remainingMs / 1000) };
    },
    recordFailure(key: string, nowMs = Date.now()) {
      if (!attempts.has(key) && attempts.size >= PIN_RATE_MAX_KEYS) {
        const firstKey = attempts.keys().next().value;
        if (firstKey !== undefined) attempts.delete(firstKey);
      }
      const recent = prune(key, nowMs);
      recent.push(nowMs);
      attempts.set(key, recent);
    },
    reset(key: string) {
      attempts.delete(key);
    },
  };
}

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPinHash(pin: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !SCRYPT_HEX_RE.test(keyHex)) return false;
  const derived = crypto.scryptSync(pin, salt, 32);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function serializeProfile(row: ProfileRow) {
  return {
    id: row.id,
    name: row.name,
    avatar: row.avatar,
    color: row.color,
    readingLevel: row.reading_level,
    includeCorporate: Boolean(row.include_corporate),
    includeCoding: Boolean(row.include_coding),
    includeAntigravity: Boolean(row.include_antigravity),
    hasPin: Boolean(row.pin_hash),
    createdAt: row.created_at,
  };
}

function parsePinOptional(rawPin: unknown): { ok: true; pinHash: string | null } | { ok: false; error: string } {
  if (typeof rawPin !== 'string' || rawPin.trim().length === 0) {
    return { ok: true, pinHash: null };
  }
  const cleanPin = rawPin.trim();
  if (!PIN_RE.test(cleanPin)) {
    return { ok: false, error: 'PIN must be exactly 4 digits.' };
  }
  return { ok: true, pinHash: hashPin(cleanPin) };
}

function parseReadingLevel(raw: unknown, fallback: ReadingLevel): ReadingLevel {
  return typeof raw === 'string' && VALID_LEVELS.has(raw) ? (raw as ReadingLevel) : fallback;
}

export function createProfilesRouter(
  db: DatabaseSync,
  limiter: PinRateLimiter = createPinRateLimiter()
): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    const rows = db.prepare('SELECT * FROM profiles ORDER BY created_at ASC').all().map(parseProfileRow);
    res.json({ profiles: rows.map(serializeProfile) });
  });

  router.post('/', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name || name.length > 32) {
      res.status(400).json({ error: 'Name must be between 1 and 32 characters.' });
      return;
    }

    const pinResult = parsePinOptional(body.pin);
    if (!pinResult.ok) {
      res.status(400).json({ error: pinResult.error });
      return;
    }

    const avatar = typeof body.avatar === 'string' && body.avatar.trim() ? body.avatar.trim().slice(0, 24) : 'rocket';
    const color = typeof body.color === 'string' && HEX_COLOR_RE.test(body.color) ? body.color : '#6366f1';
    const readingLevel = parseReadingLevel(body.readingLevel, 'standard');
    const includeCorporate = body.includeCorporate === false ? 0 : 1;
    const includeCoding = body.includeCoding === false ? 0 : 1;
    const includeAntigravity = body.includeAntigravity === false ? 0 : 1;
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    db.prepare(`
      INSERT INTO profiles (id, name, avatar, color, reading_level, include_corporate, include_coding, include_antigravity, pin_hash, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, name, avatar, color, readingLevel, includeCorporate, includeCoding, includeAntigravity, pinResult.pinHash, createdAt);

    const created = parseProfileRow(db.prepare('SELECT * FROM profiles WHERE id = ?').get(id));
    res.status(201).json({ profile: serializeProfile(created) });
  });

  router.post('/:id/verify-pin', (req, res) => {
    const raw = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.params.id);
    if (!raw) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    const row = parseProfileRow(raw);
    if (!row.pin_hash) {
      res.json({ valid: true });
      return;
    }

    const status = limiter.check(row.id);
    if (!status.allowed) {
      res.status(429).json({
        error: `Too many incorrect PIN attempts. Try again in ${status.retryAfterSeconds}s.`,
        retryAfterSeconds: status.retryAfterSeconds,
      });
      return;
    }

    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    const valid = verifyPinHash(pin, row.pin_hash);
    if (valid) {
      limiter.reset(row.id);
    } else {
      limiter.recordFailure(row.id);
    }
    res.json({ valid });
  });

  router.patch('/:id', (req, res) => {
    const raw = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.params.id);
    if (!raw) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    const row = parseProfileRow(raw);
    const body = (req.body ?? {}) as Record<string, unknown>;

    let pinHash = row.pin_hash;
    if (body.clearPin === true) {
      pinHash = null;
    } else if (typeof body.pin === 'string' && body.pin.trim().length > 0) {
      const pinResult = parsePinOptional(body.pin);
      if (!pinResult.ok) {
        res.status(400).json({ error: pinResult.error });
        return;
      }
      pinHash = pinResult.pinHash;
    }

    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 32) : row.name;
    const avatar = typeof body.avatar === 'string' && body.avatar.trim() ? body.avatar.trim().slice(0, 24) : row.avatar;
    const color = typeof body.color === 'string' && HEX_COLOR_RE.test(body.color) ? body.color : row.color;
    const readingLevel = parseReadingLevel(body.readingLevel, row.reading_level);
    const includeCorporate = typeof body.includeCorporate === 'boolean' ? (body.includeCorporate ? 1 : 0) : row.include_corporate;
    const includeCoding = typeof body.includeCoding === 'boolean' ? (body.includeCoding ? 1 : 0) : row.include_coding;
    const includeAntigravity = typeof body.includeAntigravity === 'boolean' ? (body.includeAntigravity ? 1 : 0) : row.include_antigravity;

    db.prepare(`
      UPDATE profiles
      SET name = ?, avatar = ?, color = ?, reading_level = ?, include_corporate = ?, include_coding = ?, include_antigravity = ?, pin_hash = ?
      WHERE id = ?
    `).run(name, avatar, color, readingLevel, includeCorporate, includeCoding, includeAntigravity, pinHash, row.id);

    const updated = parseProfileRow(db.prepare('SELECT * FROM profiles WHERE id = ?').get(row.id));
    res.json({ profile: serializeProfile(updated) });
  });

  router.delete('/:id', (req, res) => {
    const result = db.prepare('DELETE FROM profiles WHERE id = ?').run(req.params.id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    limiter.reset(req.params.id);
    res.json({ deleted: true });
  });

  return router;
}
