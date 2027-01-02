import type { DatabaseSync } from 'node:sqlite';

interface Migration {
  version: number;
  name: string;
  up(database: DatabaseSync): void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readUserVersion(database: DatabaseSync): number {
  const row = database.prepare('PRAGMA user_version;').get();
  if (isRecord(row) && typeof row.user_version === 'number') {
    return row.user_version;
  }
  return 0;
}

const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: 'baseline_schema_and_antigravity_column',
    up(database) {
      database.exec(`
        CREATE TABLE IF NOT EXISTS profiles (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          avatar TEXT NOT NULL DEFAULT 'rocket',
          color TEXT NOT NULL DEFAULT '#6366f1',
          reading_level TEXT NOT NULL DEFAULT 'standard',
          include_corporate INTEGER NOT NULL DEFAULT 1,
          include_coding INTEGER NOT NULL DEFAULT 1,
          include_antigravity INTEGER NOT NULL DEFAULT 1,
          pin_hash TEXT,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS section_progress (
          profile_id TEXT NOT NULL,
          module_id TEXT NOT NULL,
          section_id TEXT NOT NULL,
          completed INTEGER NOT NULL DEFAULT 1,
          reviewed_at TEXT NOT NULL,
          PRIMARY KEY (profile_id, module_id, section_id),
          FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS module_state (
          profile_id TEXT NOT NULL,
          module_id TEXT NOT NULL,
          mastered INTEGER NOT NULL DEFAULT 0,
          mastered_at TEXT,
          best_score INTEGER NOT NULL DEFAULT 0,
          total_questions INTEGER NOT NULL DEFAULT 5,
          attempts INTEGER NOT NULL DEFAULT 0,
          pending_review_sections TEXT NOT NULL DEFAULT '[]',
          last_missed_question_ids TEXT NOT NULL DEFAULT '[]',
          PRIMARY KEY (profile_id, module_id),
          FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS quiz_attempts (
          id TEXT PRIMARY KEY,
          profile_id TEXT NOT NULL,
          module_id TEXT NOT NULL,
          score INTEGER NOT NULL,
          total INTEGER NOT NULL,
          passed INTEGER NOT NULL,
          missed_sections TEXT NOT NULL DEFAULT '[]',
          created_at TEXT NOT NULL,
          FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
        );
      `);

      // Safe additive upgrade for legacy DBs created before Module 12
      const cols = database.prepare('PRAGMA table_info(profiles)').all();
      const hasAntigravity = cols.some((c) => isRecord(c) && c.name === 'include_antigravity');
      if (!hasAntigravity) {
        database.exec(
          'ALTER TABLE profiles ADD COLUMN include_antigravity INTEGER NOT NULL DEFAULT 1;'
        );
      }
    },
  },
  {
    version: 2,
    name: 'index_quiz_attempts_by_profile_created',
    up(database) {
      database.exec(`
        CREATE INDEX IF NOT EXISTS idx_quiz_attempts_profile_created
        ON quiz_attempts(profile_id, created_at DESC);
      `);
    },
  },
  {
    version: 3,
    name: 'spaced_repetition_concept_reviews',
    up(database) {
      database.exec(`
        CREATE TABLE IF NOT EXISTS concept_reviews (
          profile_id TEXT NOT NULL,
          module_id TEXT NOT NULL,
          section_id TEXT NOT NULL,
          next_review_at TEXT NOT NULL,
          interval_days INTEGER NOT NULL DEFAULT 3,
          stage INTEGER NOT NULL DEFAULT 0,
          last_reviewed_at TEXT,
          PRIMARY KEY (profile_id, module_id, section_id),
          FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_concept_reviews_due
        ON concept_reviews(profile_id, next_review_at);
      `);
    },
  },
];

export const LATEST_SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;

/**
 * Runs pending schema migrations sequentially inside transactions using PRAGMA user_version.
 */
export function runMigrations(
  database: DatabaseSync,
  inTransaction: <T>(db: DatabaseSync, fn: () => T) => T
): number {
  let currentVersion = readUserVersion(database);

  for (const migration of MIGRATIONS) {
    if (migration.version <= currentVersion) continue;
    inTransaction(database, () => {
      migration.up(database);
      database.exec(`PRAGMA user_version = ${migration.version};`);
    });
    currentVersion = migration.version;
  }

  return currentVersion;
}
