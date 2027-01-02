import type { DatabaseSync } from 'node:sqlite';
import {
  type ModuleStateRow,
  parseModuleStateRow,
  parseQuizAttemptRow,
  parseSectionIdRow,
  parseSectionProgressRow,
  type QuizAttemptRow,
} from '../db.js';
import type { ValidatedProgressImport } from '../services/progressImporter.js';

export interface UpsertModuleStateRecord {
  profileId: string;
  moduleId: string;
  mastered: boolean;
  masteredAt: string | null;
  bestScore: number;
  totalQuestions: number;
  attempts: number;
  pendingReviewSections: string[];
  lastMissedQuestionIds: string[];
}

export interface RecordQuizAttemptRecord {
  id: string;
  profileId: string;
  moduleId: string;
  score: number;
  total: number;
  passed: boolean;
  missedSections: string[];
  createdAt: string;
}

export interface ProgressRepository {
  getCompletedSections(profileId: string): Record<string, string[]>;
  getCompletedSectionsForModule(profileId: string, moduleId: string): string[];
  getModuleStates(profileId: string): ModuleStateRow[];
  getModuleState(profileId: string, moduleId: string): ModuleStateRow | undefined;
  getRecentAttempts(profileId: string, limit?: number): QuizAttemptRow[];
  markSectionComplete(profileId: string, moduleId: string, sectionId: string, nowIso: string): void;
  updatePendingReviews(profileId: string, moduleId: string, remaining: string[]): void;
  upsertModuleState(record: UpsertModuleStateRecord): ModuleStateRow;
  recordQuizAttempt(record: RecordQuizAttemptRecord): void;
  replaceProgress(profileId: string, imported: ValidatedProgressImport, nowIso: string): void;
}

export function createProgressRepo(db: DatabaseSync): ProgressRepository {
  const completedAllStmt = db.prepare(
    'SELECT module_id, section_id FROM section_progress WHERE profile_id = ? AND completed = 1'
  );
  const completedForModuleStmt = db.prepare(
    'SELECT section_id FROM section_progress WHERE profile_id = ? AND module_id = ? AND completed = 1'
  );
  const statesAllStmt = db.prepare('SELECT * FROM module_state WHERE profile_id = ?');
  const stateOneStmt = db.prepare(
    'SELECT * FROM module_state WHERE profile_id = ? AND module_id = ?'
  );
  const recentAttemptsStmt = db.prepare(`
    SELECT id, module_id, score, total, passed, missed_sections, created_at
    FROM quiz_attempts
    WHERE profile_id = ?
    ORDER BY created_at DESC
    LIMIT ?
  `);
  const upsertSectionStmt = db.prepare(`
    INSERT INTO section_progress (profile_id, module_id, section_id, completed, reviewed_at)
    VALUES (?, ?, ?, 1, ?)
    ON CONFLICT(profile_id, module_id, section_id)
    DO UPDATE SET completed = 1, reviewed_at = excluded.reviewed_at
  `);
  const updatePendingStmt = db.prepare(`
    UPDATE module_state
    SET pending_review_sections = ?
    WHERE profile_id = ? AND module_id = ?
  `);
  const upsertModuleStateStmt = db.prepare(`
    INSERT INTO module_state (
      profile_id, module_id, mastered, mastered_at, best_score, total_questions,
      attempts, pending_review_sections, last_missed_question_ids
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(profile_id, module_id)
    DO UPDATE SET
      mastered = excluded.mastered,
      mastered_at = excluded.mastered_at,
      best_score = excluded.best_score,
      total_questions = excluded.total_questions,
      attempts = excluded.attempts,
      pending_review_sections = excluded.pending_review_sections,
      last_missed_question_ids = excluded.last_missed_question_ids
  `);
  const insertAttemptStmt = db.prepare(`
    INSERT INTO quiz_attempts (id, profile_id, module_id, score, total, passed, missed_sections, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const deleteSectionsStmt = db.prepare('DELETE FROM section_progress WHERE profile_id = ?');
  const deleteModuleStatesStmt = db.prepare('DELETE FROM module_state WHERE profile_id = ?');

  return {
    getCompletedSections(profileId) {
      const rows = completedAllStmt.all(profileId).map(parseSectionProgressRow);
      const map: Record<string, string[]> = {};
      for (const row of rows) {
        if (!map[row.module_id]) {
          map[row.module_id] = [];
        }
        map[row.module_id].push(row.section_id);
      }
      return map;
    },
    getCompletedSectionsForModule(profileId, moduleId) {
      return completedForModuleStmt.all(profileId, moduleId).map(parseSectionIdRow);
    },
    getModuleStates(profileId) {
      return statesAllStmt.all(profileId).map(parseModuleStateRow);
    },
    getModuleState(profileId, moduleId) {
      const raw = stateOneStmt.get(profileId, moduleId);
      return raw ? parseModuleStateRow(raw) : undefined;
    },
    getRecentAttempts(profileId, limit = 15) {
      return recentAttemptsStmt.all(profileId, limit).map(parseQuizAttemptRow);
    },
    markSectionComplete(profileId, moduleId, sectionId, nowIso) {
      upsertSectionStmt.run(profileId, moduleId, sectionId, nowIso);
    },
    updatePendingReviews(profileId, moduleId, remaining) {
      updatePendingStmt.run(JSON.stringify(remaining), profileId, moduleId);
    },
    upsertModuleState(record) {
      upsertModuleStateStmt.run(
        record.profileId,
        record.moduleId,
        record.mastered ? 1 : 0,
        record.masteredAt,
        record.bestScore,
        record.totalQuestions,
        record.attempts,
        JSON.stringify(record.pendingReviewSections),
        JSON.stringify(record.lastMissedQuestionIds)
      );
      const saved = stateOneStmt.get(record.profileId, record.moduleId);
      if (!saved) {
        throw new Error('Failed to load saved module_state');
      }
      return parseModuleStateRow(saved);
    },
    recordQuizAttempt(record) {
      insertAttemptStmt.run(
        record.id,
        record.profileId,
        record.moduleId,
        record.score,
        record.total,
        record.passed ? 1 : 0,
        JSON.stringify(record.missedSections),
        record.createdAt
      );
    },
    replaceProgress(profileId, imported, nowIso) {
      deleteSectionsStmt.run(profileId);
      deleteModuleStatesStmt.run(profileId);
      for (const [moduleId, sectionIds] of Object.entries(imported.completedSections)) {
        for (const sectionId of sectionIds) {
          upsertSectionStmt.run(profileId, moduleId, sectionId, nowIso);
        }
      }
      for (const mod of imported.modules) {
        upsertModuleStateStmt.run(
          profileId,
          mod.moduleId,
          mod.mastered ? 1 : 0,
          mod.masteredAt,
          mod.bestScore,
          mod.totalQuestions,
          mod.attempts,
          JSON.stringify(mod.pendingReviewSections),
          JSON.stringify(mod.lastMissedQuestionIds)
        );
      }
    },
  };
}
