import crypto from 'node:crypto';
import { Router } from 'express';
import { db, type ProfileRow } from '../db.js';

export const profilesRouter = Router();

const VALID_LEVELS = new Set(['explorer', 'standard', 'pro']);

function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPinHash(pin: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(pin, salt, 32);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function serializeProfile(row: ProfileRow) {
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

profilesRouter.get('/', (_req, res) => {
  const rows = db.prepare('SELECT * FROM profiles ORDER BY created_at ASC').all() as unknown as ProfileRow[];
  res.json({ profiles: rows.map(serializeProfile) });
});

profilesRouter.post('/', (req, res) => {
  const body = req.body ?? {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 32) {
    res.status(400).json({ error: 'Name must be between 1 and 32 characters.' });
    return;
  }

  const avatar = typeof body.avatar === 'string' && body.avatar.trim() ? body.avatar.trim().slice(0, 24) : 'rocket';
  const color = typeof body.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(body.color) ? body.color : '#6366f1';
  const readingLevel = typeof body.readingLevel === 'string' && VALID_LEVELS.has(body.readingLevel)
    ? body.readingLevel
    : 'standard';
  const includeCorporate = body.includeCorporate === false ? 0 : 1;
  const includeCoding = body.includeCoding === false ? 0 : 1;
  const includeAntigravity = body.includeAntigravity === false ? 0 : 1;

  let pinHash: string | null = null;
  if (typeof body.pin === 'string' && body.pin.trim().length > 0) {
    const cleanPin = body.pin.trim();
    if (!/^\d{4}$/.test(cleanPin)) {
      res.status(400).json({ error: 'PIN must be exactly 4 digits.' });
      return;
    }
    pinHash = hashPin(cleanPin);
  }

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO profiles (id, name, avatar, color, reading_level, include_corporate, include_coding, include_antigravity, pin_hash, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, name, avatar, color, readingLevel, includeCorporate, includeCoding, includeAntigravity, pinHash, createdAt);

  const created = db.prepare('SELECT * FROM profiles WHERE id = ?').get(id) as unknown as ProfileRow;
  res.status(201).json({ profile: serializeProfile(created) });
});

profilesRouter.post('/:id/verify-pin', (req, res) => {
  const row = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.params.id) as unknown as ProfileRow | undefined;
  if (!row) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  if (!row.pin_hash) {
    res.json({ valid: true });
    return;
  }
  const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
  const valid = verifyPinHash(pin, row.pin_hash);
  res.json({ valid });
});

profilesRouter.patch('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.params.id) as unknown as ProfileRow | undefined;
  if (!row) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }

  const body = req.body ?? {};
  const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 32) : row.name;
  const avatar = typeof body.avatar === 'string' && body.avatar.trim() ? body.avatar.trim().slice(0, 24) : row.avatar;
  const color = typeof body.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(body.color) ? body.color : row.color;
  const readingLevel = typeof body.readingLevel === 'string' && VALID_LEVELS.has(body.readingLevel)
    ? body.readingLevel
    : row.reading_level;
  const includeCorporate = typeof body.includeCorporate === 'boolean'
    ? (body.includeCorporate ? 1 : 0)
    : row.include_corporate;
  const includeCoding = typeof body.includeCoding === 'boolean'
    ? (body.includeCoding ? 1 : 0)
    : row.include_coding;
  const includeAntigravity = typeof body.includeAntigravity === 'boolean'
    ? (body.includeAntigravity ? 1 : 0)
    : row.include_antigravity;

  let pinHash = row.pin_hash;
  if (body.clearPin === true) {
    pinHash = null;
  } else if (typeof body.pin === 'string' && body.pin.trim().length > 0) {
    const cleanPin = body.pin.trim();
    if (!/^\d{4}$/.test(cleanPin)) {
      res.status(400).json({ error: 'PIN must be exactly 4 digits.' });
      return;
    }
    pinHash = hashPin(cleanPin);
  }

  db.prepare(`
    UPDATE profiles
    SET name = ?, avatar = ?, color = ?, reading_level = ?, include_corporate = ?, include_coding = ?, include_antigravity = ?, pin_hash = ?
    WHERE id = ?
  `).run(name, avatar, color, readingLevel, includeCorporate, includeCoding, includeAntigravity, pinHash, row.id);

  const updated = db.prepare('SELECT * FROM profiles WHERE id = ?').get(row.id) as unknown as ProfileRow;
  res.json({ profile: serializeProfile(updated) });
});

profilesRouter.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM profiles WHERE id = ?').run(req.params.id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  res.json({ deleted: true });
});
