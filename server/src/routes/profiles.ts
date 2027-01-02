import crypto from 'node:crypto';
import {
  type FamilyProfileSummary,
  type Profile,
  type ReadingLevel,
  getVisibleModules,
} from '@learn-about-ai/shared';
import { type NextFunction, type Request, type Response, Router } from 'express';
import {
  type PinRateLimiter,
  createPinRateLimiter,
  hashPin,
  verifyPinHash,
} from '../auth/pinCrypto.js';
import {
  type PinSessionManager,
  checkProfilePinAccess,
  createPinSessionManager,
} from '../auth/pinSession.js';
import type { ProfileRow } from '../db.js';
import type { ProfilesRepository } from '../repositories/profilesRepo.js';
import type { ProgressRepository } from '../repositories/progressRepo.js';
import type { ReviewsRepository } from '../repositories/reviewsRepo.js';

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

export function serializeProfile(row: ProfileRow): Profile {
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
  return typeof raw === 'string' && raw.trim() ? raw.trim().slice(0, MAX_AVATAR_LENGTH) : fallback;
}

function parseReadingLevel(raw: unknown, fallback: ReadingLevel): ReadingLevel {
  return typeof raw === 'string' && VALID_LEVELS.has(raw) ? (raw as ReadingLevel) : fallback;
}

export function createProfilesRouter(
  profilesRepo: ProfilesRepository,
  limiter: PinRateLimiter = createPinRateLimiter(),
  sessions: PinSessionManager = createPinSessionManager(),
  progressRepo?: ProgressRepository,
  reviewsRepo?: ReviewsRepository
): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({ profiles: profilesRepo.listAll().map(serializeProfile) });
  });

  router.get('/summary', (req, res) => {
    const summaries: FamilyProfileSummary[] = profilesRepo.listAll().map((row) => {
      const profile = serializeProfile(row);
      const visible = getVisibleModules(profile);
      const states = progressRepo ? progressRepo.getModuleStates(row.id) : [];
      const masteredCount = states.filter((s) => Boolean(s.mastered)).length;
      const attemptStats = reviewsRepo
        ? reviewsRepo.getAttemptStats(row.id)
        : { totalAttempts: 0, lastActivityAt: null };
      const canViewDetails = !profile.hasPin || sessions.hasValidSession(req, row.id);
      const strugglingSections =
        canViewDetails && reviewsRepo ? reviewsRepo.getStrugglingSections(row.id, 3) : [];
      return {
        profileId: profile.id,
        name: profile.name,
        avatar: profile.avatar,
        color: profile.color,
        readingLevel: profile.readingLevel,
        hasPin: profile.hasPin,
        masteredCount,
        totalVisibleModules: visible.length,
        totalAttempts: attemptStats.totalAttempts,
        lastActivityAt: attemptStats.lastActivityAt,
        strugglingSections,
      };
    });
    res.json({ summaries });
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

      const created = profilesRepo.create({
        id: crypto.randomUUID(),
        name: nameResult.value,
        avatar: parseAvatar(body.avatar, 'rocket'),
        color: colorResult.value,
        readingLevel: parseReadingLevel(body.readingLevel, 'standard'),
        includeCorporate: body.includeCorporate !== false,
        includeCoding: body.includeCoding !== false,
        includeAntigravity: body.includeAntigravity !== false,
        pinHash: pinResult.value,
        createdAt: new Date().toISOString(),
      });
      res.status(201).json({ profile: serializeProfile(created) });
    })
  );

  router.post(
    '/:id/verify-pin',
    asyncHandler(async (req, res) => {
      const row = profilesRepo.findById(req.params.id);
      if (!row) {
        res.status(404).json({ error: 'Profile not found.' });
        return;
      }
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
      const auth = checkProfilePinAccess(
        (id) => profilesRepo.findPinHash(id),
        sessions,
        req.params.id,
        req,
        res
      );
      if (auth !== 'ok') return;

      const row = profilesRepo.findById(req.params.id)!;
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

      const updated = profilesRepo.update({
        id: row.id,
        name,
        avatar: parseAvatar(body.avatar, row.avatar),
        color: colorResult.value,
        readingLevel: parseReadingLevel(body.readingLevel, row.reading_level),
        includeCorporate:
          typeof body.includeCorporate === 'boolean'
            ? body.includeCorporate
            : Boolean(row.include_corporate),
        includeCoding:
          typeof body.includeCoding === 'boolean'
            ? body.includeCoding
            : Boolean(row.include_coding),
        includeAntigravity:
          typeof body.includeAntigravity === 'boolean'
            ? body.includeAntigravity
            : Boolean(row.include_antigravity),
        pinHash,
      });

      if (issuedNewPin) {
        res.setHeader('Set-Cookie', sessions.issueCookie(row.id));
      } else if (body.clearPin === true) {
        res.setHeader('Set-Cookie', sessions.clearCookie());
      }

      res.json({ profile: serializeProfile(updated) });
    })
  );

  router.delete('/:id', (req, res) => {
    const auth = checkProfilePinAccess(
      (id) => profilesRepo.findPinHash(id),
      sessions,
      req.params.id,
      req,
      res
    );
    if (auth !== 'ok') return;

    profilesRepo.remove(req.params.id);
    limiter.reset(req.params.id);
    if (sessions.hasValidSession(req, req.params.id)) {
      res.setHeader('Set-Cookie', sessions.clearCookie());
    }
    res.json({ deleted: true });
  });

  return router;
}
