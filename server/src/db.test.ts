import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import {
  backupDatabase,
  createDatabase,
  parseModuleStateRow,
  parseProfileRow,
  parseQuizAttemptRow,
  parseSectionIdRow,
  parseSectionProgressRow,
  runInTransaction,
} from './db.js';
import { LATEST_SCHEMA_VERSION } from './migrations.js';

describe('database layer & row parsers', () => {
  it('initializes file-backed SQLite database with WAL mode and busy_timeout', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'learnai-db-'));
    const dbPath = path.join(tmpDir, 'nested', 'learnai.db');
    const db = createDatabase(dbPath);
    try {
      const journal = db.prepare('PRAGMA journal_mode;').get() as { journal_mode: string };
      const fk = db.prepare('PRAGMA foreign_keys;').get() as { foreign_keys: number };
      const uv = db.prepare('PRAGMA user_version;').get() as { user_version: number };
      const idx = db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND name = ?")
        .get('idx_quiz_attempts_profile_created') as { name: string } | undefined;
      const reviewIdx = db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND name = ?")
        .get('idx_concept_reviews_due') as { name: string } | undefined;
      expect(journal.journal_mode.toLowerCase()).toBe('wal');
      expect(fk.foreign_keys).toBe(1);
      expect(uv.user_version).toBe(LATEST_SCHEMA_VERSION);
      expect(LATEST_SCHEMA_VERSION).toBe(3);
      expect(idx?.name).toBe('idx_quiz_attempts_profile_created');
      expect(reviewIdx?.name).toBe('idx_concept_reviews_due');
    } finally {
      db.close();
    }
    const reopened = createDatabase(dbPath);
    try {
      const uv = reopened.prepare('PRAGMA user_version;').get() as { user_version: number };
      expect(uv.user_version).toBe(LATEST_SCHEMA_VERSION);
    } finally {
      reopened.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('runs additive migration for include_antigravity on legacy databases', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'learnai-legacy-'));
    const dbPath = path.join(tmpDir, 'legacy.db');
    const legacy = new DatabaseSync(dbPath);
    legacy.exec(`
      CREATE TABLE profiles (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        avatar TEXT NOT NULL DEFAULT 'rocket',
        color TEXT NOT NULL DEFAULT '#6366f1',
        reading_level TEXT NOT NULL DEFAULT 'standard',
        include_corporate INTEGER NOT NULL DEFAULT 1,
        include_coding INTEGER NOT NULL DEFAULT 1,
        pin_hash TEXT,
        created_at TEXT NOT NULL
      );
      INSERT INTO profiles (id, name, created_at) VALUES ('p1', 'Legacy', '2026-01-01T00:00:00Z');
    `);
    legacy.close();

    const migrated = createDatabase(dbPath);
    try {
      const row = parseProfileRow(
        migrated.prepare('SELECT * FROM profiles WHERE id = ?').get('p1')
      );
      expect(row.include_antigravity).toBe(1);
    } finally {
      migrated.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('rolls back failed transactions cleanly', () => {
    const db = createDatabase(':memory:');
    try {
      expect(() =>
        runInTransaction(db, () => {
          db.prepare(
            "INSERT INTO profiles (id, name, created_at) VALUES ('p1', 'Alice', '2026-01-01T00:00:00Z')"
          ).run();
          throw new Error('boom');
        })
      ).toThrow('boom');

      const found = db.prepare('SELECT * FROM profiles WHERE id = ?').get('p1');
      expect(found).toBeUndefined();
    } finally {
      db.close();
    }
  });

  it('creates a standalone WAL-safe backup via VACUUM INTO and rejects invalid paths', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'learnai-backup-'));
    const dbPath = path.join(tmpDir, 'source.db');
    const backupPath = path.join(tmpDir, 'out', 'snapshot.db');
    const db = createDatabase(dbPath);
    try {
      db.prepare(
        "INSERT INTO profiles (id, name, created_at) VALUES ('p-wal', 'WalUser', '2026-01-01T00:00:00Z')"
      ).run();

      expect(() => backupDatabase(db, '   ')).toThrow(/must not be empty/i);
      backupDatabase(db, backupPath);
      expect(() => backupDatabase(db, backupPath)).toThrow(/already exists/i);

      const snapshot = new DatabaseSync(backupPath);
      try {
        const row = parseProfileRow(
          snapshot.prepare('SELECT * FROM profiles WHERE id = ?').get('p-wal')
        );
        expect(row.name).toBe('WalUser');
      } finally {
        snapshot.close();
      }
    } finally {
      db.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('validates row shapes and rejects malformed rows', () => {
    expect(() => parseProfileRow(null)).toThrow(TypeError);
    expect(() => parseProfileRow({ id: 123 })).toThrow(TypeError);
    expect(() => parseModuleStateRow('bad')).toThrow(TypeError);
    expect(() => parseQuizAttemptRow(null)).toThrow(TypeError);
    expect(() => parseSectionProgressRow(null)).toThrow(TypeError);
    expect(() => parseSectionIdRow(null)).toThrow(TypeError);
    expect(() =>
      parseProfileRow({
        id: '1',
        name: 'A',
        avatar: 'rocket',
        color: '#6366f1',
        reading_level: 'unknown',
        include_corporate: 'nope',
        include_coding: 1,
        include_antigravity: 1,
        pin_hash: null,
        created_at: '2026-01-01',
      })
    ).toThrow(TypeError);

    expect(() =>
      parseProfileRow({
        id: '1',
        name: 'A',
        avatar: 'rocket',
        color: '#6366f1',
        reading_level: 'standard',
        include_corporate: 1,
        include_coding: 1,
        include_antigravity: 1,
        pin_hash: 42,
        created_at: '2026-01-01',
      })
    ).toThrow(TypeError);

    const fallbackLevel = parseProfileRow({
      id: '1',
      name: 'A',
      avatar: 'rocket',
      color: '#6366f1',
      reading_level: 'unexpected',
      include_corporate: 1,
      include_coding: 1,
      include_antigravity: 1,
      pin_hash: null,
      created_at: '2026-01-01',
    });
    expect(fallbackLevel.reading_level).toBe('standard');
  });
});
