import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dbPath = process.env.DB_PATH || path.join(process.cwd(), 'data', 'learnai.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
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

// Safe additive migration for existing SQLite databases created before Module 12
const profileCols = db.prepare('PRAGMA table_info(profiles)').all() as unknown as Array<{ name: string }>;
if (!profileCols.some((c) => c.name === 'include_antigravity')) {
  db.exec('ALTER TABLE profiles ADD COLUMN include_antigravity INTEGER NOT NULL DEFAULT 1;');
}

export interface ProfileRow {
  id: string;
  name: string;
  avatar: string;
  color: string;
  reading_level: 'explorer' | 'standard' | 'pro';
  include_corporate: number;
  include_coding: number;
  include_antigravity: number;
  pin_hash: string | null;
  created_at: string;
}

export interface ModuleStateRow {
  profile_id: string;
  module_id: string;
  mastered: number;
  mastered_at: string | null;
  best_score: number;
  total_questions: number;
  attempts: number;
  pending_review_sections: string;
  last_missed_question_ids: string;
}
