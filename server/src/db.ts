import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { runMigrations } from './migrations.js';

export type ReadingLevel = 'explorer' | 'standard' | 'pro';

export interface ProfileRow {
  id: string;
  name: string;
  avatar: string;
  color: string;
  reading_level: ReadingLevel;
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

export interface QuizAttemptRow {
  id: string;
  module_id: string;
  score: number;
  total: number;
  passed: number;
  missed_sections: string;
  created_at: string;
}

const VALID_LEVELS = new Set<string>(['explorer', 'standard', 'pro']);

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null;
}

function readString(rec: Record<string, unknown>, key: string): string {
  const val = rec[key];
  if (typeof val !== 'string') {
    throw new TypeError(`Expected string column "${key}"`);
  }
  return val;
}

function readNullableString(rec: Record<string, unknown>, key: string): string | null {
  const val = rec[key];
  if (val === null || val === undefined) return null;
  if (typeof val !== 'string') {
    throw new TypeError(`Expected nullable string column "${key}"`);
  }
  return val;
}

function readNumber(rec: Record<string, unknown>, key: string): number {
  const val = rec[key];
  if (typeof val !== 'number') {
    throw new TypeError(`Expected number column "${key}"`);
  }
  return val;
}

export function parseProfileRow(raw: unknown): ProfileRow {
  if (!isRecord(raw)) throw new TypeError('Invalid profile row');
  const level = readString(raw, 'reading_level');
  const readingLevel: ReadingLevel = VALID_LEVELS.has(level) ? (level as ReadingLevel) : 'standard';
  return {
    id: readString(raw, 'id'),
    name: readString(raw, 'name'),
    avatar: readString(raw, 'avatar'),
    color: readString(raw, 'color'),
    reading_level: readingLevel,
    include_corporate: readNumber(raw, 'include_corporate'),
    include_coding: readNumber(raw, 'include_coding'),
    include_antigravity: readNumber(raw, 'include_antigravity'),
    pin_hash: readNullableString(raw, 'pin_hash'),
    created_at: readString(raw, 'created_at'),
  };
}

export function parseModuleStateRow(raw: unknown): ModuleStateRow {
  if (!isRecord(raw)) throw new TypeError('Invalid module_state row');
  return {
    profile_id: readString(raw, 'profile_id'),
    module_id: readString(raw, 'module_id'),
    mastered: readNumber(raw, 'mastered'),
    mastered_at: readNullableString(raw, 'mastered_at'),
    best_score: readNumber(raw, 'best_score'),
    total_questions: readNumber(raw, 'total_questions'),
    attempts: readNumber(raw, 'attempts'),
    pending_review_sections: readString(raw, 'pending_review_sections'),
    last_missed_question_ids: readString(raw, 'last_missed_question_ids'),
  };
}

export function parseQuizAttemptRow(raw: unknown): QuizAttemptRow {
  if (!isRecord(raw)) throw new TypeError('Invalid quiz_attempts row');
  return {
    id: readString(raw, 'id'),
    module_id: readString(raw, 'module_id'),
    score: readNumber(raw, 'score'),
    total: readNumber(raw, 'total'),
    passed: readNumber(raw, 'passed'),
    missed_sections: readString(raw, 'missed_sections'),
    created_at: readString(raw, 'created_at'),
  };
}

export function parseSectionProgressRow(raw: unknown): { module_id: string; section_id: string } {
  if (!isRecord(raw)) throw new TypeError('Invalid section_progress row');
  return {
    module_id: readString(raw, 'module_id'),
    section_id: readString(raw, 'section_id'),
  };
}

export function parseSectionIdRow(raw: unknown): string {
  if (!isRecord(raw)) throw new TypeError('Invalid section_id row');
  return readString(raw, 'section_id');
}

export function createDatabase(dbPath: string): DatabaseSync {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const database = new DatabaseSync(dbPath);
  if (dbPath !== ':memory:') {
    database.exec('PRAGMA journal_mode = WAL;');
  }
  database.exec('PRAGMA foreign_keys = ON;');
  database.exec('PRAGMA busy_timeout = 5000;');
  runMigrations(database, runInTransaction);
  return database;
}

export function runInTransaction<T>(database: DatabaseSync, fn: () => T): T {
  database.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn();
    database.exec('COMMIT;');
    return result;
  } catch (err) {
    database.exec('ROLLBACK;');
    throw err;
  }
}

/**
 * Creates a standalone, WAL-safe snapshot of the database using SQLite VACUUM INTO.
 */
export function backupDatabase(database: DatabaseSync, destPath: string): void {
  const cleanDest = destPath.trim();
  if (!cleanDest) {
    throw new Error('Backup destination path must not be empty.');
  }
  if (fs.existsSync(cleanDest)) {
    throw new Error(`Backup destination already exists: ${cleanDest}`);
  }
  fs.mkdirSync(path.dirname(cleanDest), { recursive: true });
  database.prepare('VACUUM INTO ?').run(cleanDest);
}
