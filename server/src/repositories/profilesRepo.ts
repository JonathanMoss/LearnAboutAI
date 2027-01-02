import type { DatabaseSync } from 'node:sqlite';
import { type ProfileRow, type ReadingLevel, parseProfileRow } from '../db.js';

export interface CreateProfileRecord {
  id: string;
  name: string;
  avatar: string;
  color: string;
  readingLevel: ReadingLevel;
  includeCorporate: boolean;
  includeCoding: boolean;
  includeAntigravity: boolean;
  pinHash: string | null;
  createdAt: string;
}

export interface UpdateProfileRecord {
  id: string;
  name: string;
  avatar: string;
  color: string;
  readingLevel: ReadingLevel;
  includeCorporate: boolean;
  includeCoding: boolean;
  includeAntigravity: boolean;
  pinHash: string | null;
}

export interface PinLookupRow {
  id: string;
  pin_hash: string | null;
}

export interface ProfilesRepository {
  listAll(): ProfileRow[];
  findById(id: string): ProfileRow | undefined;
  findPinHash(id: string): PinLookupRow | undefined;
  create(record: CreateProfileRecord): ProfileRow;
  update(record: UpdateProfileRecord): ProfileRow;
  remove(id: string): boolean;
}

export function createProfilesRepo(db: DatabaseSync): ProfilesRepository {
  const listAllStmt = db.prepare('SELECT * FROM profiles ORDER BY created_at ASC');
  const findByIdStmt = db.prepare('SELECT * FROM profiles WHERE id = ?');
  const findPinHashStmt = db.prepare('SELECT id, pin_hash FROM profiles WHERE id = ?');
  const insertStmt = db.prepare(`
    INSERT INTO profiles (
      id, name, avatar, color, reading_level,
      include_corporate, include_coding, include_antigravity, pin_hash, created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const updateStmt = db.prepare(`
    UPDATE profiles
    SET name = ?, avatar = ?, color = ?, reading_level = ?,
        include_corporate = ?, include_coding = ?, include_antigravity = ?, pin_hash = ?
    WHERE id = ?
  `);
  const deleteStmt = db.prepare('DELETE FROM profiles WHERE id = ?');

  return {
    listAll() {
      return listAllStmt.all().map(parseProfileRow);
    },
    findById(id) {
      const raw = findByIdStmt.get(id);
      return raw ? parseProfileRow(raw) : undefined;
    },
    findPinHash(id) {
      const raw = findPinHashStmt.get(id) as PinLookupRow | undefined;
      return raw;
    },
    create(record) {
      insertStmt.run(
        record.id,
        record.name,
        record.avatar,
        record.color,
        record.readingLevel,
        record.includeCorporate ? 1 : 0,
        record.includeCoding ? 1 : 0,
        record.includeAntigravity ? 1 : 0,
        record.pinHash,
        record.createdAt
      );
      return parseProfileRow(findByIdStmt.get(record.id));
    },
    update(record) {
      updateStmt.run(
        record.name,
        record.avatar,
        record.color,
        record.readingLevel,
        record.includeCorporate ? 1 : 0,
        record.includeCoding ? 1 : 0,
        record.includeAntigravity ? 1 : 0,
        record.pinHash,
        record.id
      );
      return parseProfileRow(findByIdStmt.get(record.id));
    },
    remove(id) {
      const result = deleteStmt.run(id);
      return Number(result.changes) > 0;
    },
  };
}
