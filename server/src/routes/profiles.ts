import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { type NextFunction, type Request, type Response, Router } from 'express';
import {
  createPinRateLimiter,
  hashPin,
  type PinRateLimiter,
  verifyPinHash,
} from '../auth/pinCrypto.js';
import {
  checkProfilePinAccess,
  createPinSessionManager,
  type PinSessionManager,
} from '../auth/pinSession.js';
import { parseProfileRow, type ProfileRow, type ReadingLevel } from '../db.js';

export { createPinRateLimiter, hashPin, type PinRateLimiter, verifyPinHash };

const VALID_LEVELS = new Set<string>(['explorer', 'standard', 'pro']);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const PIN_RE = /^\d{4}$/;
const MAX_NAME_LENGTH = 32;
const MAX_AVATAR_LENGTH = 24;

type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    void fn(req, res, next).catch(next);
  };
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

async function parsePinOptional(rawPin: unknown): Promise<ValidationResult<string | null>> {
  if (typeof rawPin !== 'string' || rawPin.trim().length === 0) {
    return { ok: true, value: null };
  }
  const cleanPin = rawPin.trim();
  if (!PIN_RE.test(cleanPin)) {
    return { ok: false, error: 'PIN must be exactly 4 digits.' };
  }
  return { ok: true, value: await hashPin(cleanPin) };
}

function parseName(raw: unknown): ValidationResult<string> {
  const name = typeof raw === 'string' ? raw.trim() : '';
  if (!name || name.length > MAX_NAME_LENGTH) {
    return { ok: false, error: `Name must be between 1 and ${MAX_NAME_LENGTH} characters.` };
  }
  return { ok: true, value: name };
}

function parseColor(raw: unknown, fallback: string): ValidationResult<string> {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: fallback };
  }
  if (typeof raw !== 'string' || !HEX_COLOR_RE.test(raw)) {
    return { ok: false, error: 'Color must be a valid 6-digit hex code (e.g. #6366f1).' };
  }
  return { ok: true, value: raw };
}

function parseAvatar(raw: unknown, fallback: string): string {
  return typeof raw === 'string' && raw.trim()
    ? raw.trim().slice(0, MAX_AVATAR_LENGTH)
    : fallback;
}

function parseReadingLevel(raw: unknown, fallback: ReadingLevel): ReadingLevel {
  return typeof raw === 'string' && VALID_LEVELS.has(raw) ? (raw as ReadingLevel) : fallback;
}

export function createProfilesRouter(
  db: DatabaseSync,
  limiter: PinRateLimiter = createPinRateLimiter(),
  sessions: PinSessionManager = createPinSessionManager()
): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    const rows = db
      .prepare('SELECT * FROM profiles ORDER BY created_at ASC')
      .all()
      .map(parseProfileRow);
    res.json({ profiles: rows.map(serializeProfile) });
  });

  router.post('/logout', (_req, res) => {
    res.setHeader('Set-Cookie', sessions.clearCookie());
    res.json({ ok: true });
  });

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const nameResult = parseName(body.name);
      if (!nameResult.ok) {
        res.status(400).json({ error: nameResult.error });
        return;
      }
      const colorResult = parseColor(body.color, '#6366f1');
      if (!colorResult.ok) {
        res.status(400).json({ error: colorResult.error });
        return;
      }
      const pinResult = await parsePinOptional(body.pin);
      if (!pinResult.ok) {
        res.status(400).json({ error: pinResult.error });
        return;
      }

      const id = crypto.randomUUID();
      const createdAt = new Date().toISOString();
      db.prepare(`
        INSERT INTO profiles (id, name, avatar, color, reading_level, include_corporate, include_coding, include_antigravity, pin_hash, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        nameResult.value,
        parseAvatar(body.avatar, 'rocket'),
        colorResult.value,
        parseReadingLevel(body.readingLevel, 'standard'),
        body.includeCorporate === false ? 0 : 1,
        body.includeCoding === false ? 0 : 1,
        body.includeAntigravity === false ? 0 : 1,
        pinResult.value,
        createdAt
      );

      const created = parseProfileRow(db.prepare('SELECT * FROM profiles WHERE id = ?').get(id));
      res.status(201).json({ profile: serializeProfile(created) });
    })
  );

  router.post(
    '/:id/verify-pin',
    asyncHandler(async (req, res) => {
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
      const valid = await verifyPinHash(pin, row.pin_hash);
      if (valid) {
        limiter.reset(row.id);
        res.setHeader('Set-Cookie', sessions.issueCookie(row.id));
      } else {
        limiter.recordFailure(row.id);
      }
      res.json({ valid });
    })
  );

  router.patch(
    '/:id',
    asyncHandler(async (req, res) => {
      const auth = checkProfilePinAccess(db, sessions, req.params.id, req, res);
      if (auth !== 'ok') return;

      const row = parseProfileRow(db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.params.id));
      const body = (req.body ?? {}) as Record<string, unknown>;

      let name = row.name;
      if (body.name !== undefined) {
        const nameResult = parseName(body.name);
        if (!nameResult.ok) {
          res.status(400).json({ error: nameResult.error });
          return;
        }
        name = nameResult.value;
      }

      const colorResult = parseColor(body.color, row.color);
      if (!colorResult.ok) {
        res.status(400).json({ error: colorResult.error });
        return;
      }

      let pinHash = row.pin_hash;
      let issuedNewPin = false;
      if (body.clearPin === true) {
        pinHash = null;
      } else if (typeof body.pin === 'string' && body.pin.trim().length > 0) {
        const pinResult = await parsePinOptional(body.pin);
        if (!pinResult.ok) {
          res.status(400).json({ error: pinResult.error });
          return;
        }
        pinHash = pinResult.value;
        issuedNewPin = Boolean(pinHash);
      }

      db.prepare(`
        UPDATE profiles
        SET name = ?, avatar = ?, color = ?, reading_level = ?, include_corporate = ?, include_coding = ?, include_antigravity = ?, pin_hash = ?
        WHERE id = ?
      `).run(
        name,
        parseAvatar(body.avatar, row.avatar),
        colorResult.value,
        parseReadingLevel(body.readingLevel, row.reading_level),
        typeof body.includeCorporate === 'boolean' ? (body.includeCorporate ? 1 : 0) : row.include_corporate,
        typeof body.includeCoding === 'boolean' ? (body.includeCoding ? 1 : 0) : row.include_coding,
        typeof body.includeAntigravity === 'boolean' ? (body.includeAntigravity ? 1 : 0) : row.include_antigravity,
        pinHash,
        row.id
      );

      if (issuedNewPin) {
        res.setHeader('Set-Cookie', sessions.issueCookie(row.id));
      } else if (body.clearPin === true) {
        res.setHeader('Set-Cookie', sessions.clearCookie());
      }

      const updated = parseProfileRow(db.prepare('SELECT * FROM profiles WHERE id = ?').get(row.id));
      res.json({ profile: serializeProfile(updated) });
    })
  );

  router.delete('/:id', (req, res) => {
    const auth = checkProfilePinAccess(db, sessions, req.params.id, req, res);
    if (auth !== 'ok') return;

    db.prepare('DELETE FROM profiles WHERE id = ?').run(req.params.id);
    limiter.reset(req.params.id);
    if (sessions.hasValidSession(req, req.params.id)) {
      res.setHeader('Set-Cookie', sessions.clearCookie());
    }
    res.json({ deleted: true });
  });

  return router;
}
