import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { Router } from 'express';
import {
  parseModuleStateRow,
  parseQuizAttemptRow,
  parseSectionIdRow,
  parseSectionProgressRow,
  runInTransaction,
  type ModuleStateRow,
} from '../db.js';

const MAX_ID_LENGTH = 64;
const MAX_ARRAY_ITEMS = 50;

export function safeJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function serializeModuleState(row: ModuleStateRow) {
  return {
    moduleId: row.module_id,
    mastered: Boolean(row.mastered),
    masteredAt: row.mastered_at,
    bestScore: row.best_score,
    totalQuestions: row.total_questions,
    attempts: row.attempts,
    pendingReviewSections: safeJsonArray(row.pending_review_sections),
    lastMissedQuestionIds: safeJsonArray(row.last_missed_question_ids),
  };
}

function parseBoundedId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_ID_LENGTH) return null;
  return trimmed;
}

function parseBoundedIdList(raw: unknown): string[] | null {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.length > MAX_ARRAY_ITEMS) return null;
  const unique = new Set<string>();
  for (const item of raw) {
    const parsed = parseBoundedId(item);
    if (parsed) unique.add(parsed);
  }
  return Array.from(unique);
}

export interface ValidatedQuizSubmission {
  moduleId: string;
  score: number;
  total: number;
  missedSections: string[];
  missedQuestionIds: string[];
}

export function validateQuizPayload(
  body: unknown
): { ok: true; data: ValidatedQuizSubmission } | { ok: false; error: string } {
  const rec = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  const moduleId = parseBoundedId(rec.moduleId);
  const score = Number(rec.score);
  const total = Number(rec.total);
  const missedSections = parseBoundedIdList(rec.missedSections);
  const missedQuestionIds = parseBoundedIdList(rec.missedQuestionIds);

  if (
    !moduleId ||
    !Number.isInteger(score) ||
    !Number.isInteger(total) ||
    total <= 0 ||
    total > MAX_ARRAY_ITEMS ||
    score < 0 ||
    score > total ||
    missedSections === null ||
    missedQuestionIds === null
  ) {
    return { ok: false, error: 'Invalid quiz submission payload.' };
  }

  if (score < total && missedSections.length === 0) {
    return {
      ok: false,
      error: 'missedSections must include at least one section when score is below total.',
    };
  }

  return {
    ok: true,
    data: { moduleId, score, total, missedSections, missedQuestionIds },
  };
}

function ensureProfileExists(db: DatabaseSync, profileId: string): boolean {
  return Boolean(db.prepare('SELECT id FROM profiles WHERE id = ?').get(profileId));
}

function getModuleState(db: DatabaseSync, profileId: string, moduleId: string): ModuleStateRow | undefined {
  const raw = db
    .prepare('SELECT * FROM module_state WHERE profile_id = ? AND module_id = ?')
    .get(profileId, moduleId);
  return raw ? parseModuleStateRow(raw) : undefined;
}

export function createProgressRouter(db: DatabaseSync): Router {
  const router = Router();

  router.get('/:profileId', (req, res) => {
    const { profileId } = req.params;
    if (!ensureProfileExists(db, profileId)) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const sectionRows = db
      .prepare('SELECT module_id, section_id FROM section_progress WHERE profile_id = ? AND completed = 1')
      .all(profileId)
      .map(parseSectionProgressRow);

    const completedSections: Record<string, string[]> = {};
    for (const row of sectionRows) {
      if (!completedSections[row.module_id]) {
        completedSections[row.module_id] = [];
      }
      completedSections[row.module_id].push(row.section_id);
    }

    const stateRows = db
      .prepare('SELECT * FROM module_state WHERE profile_id = ?')
      .all(profileId)
      .map(parseModuleStateRow);

    const modules: Record<string, ReturnType<typeof serializeModuleState>> = {};
    for (const row of stateRows) {
      modules[row.module_id] = serializeModuleState(row);
    }

    const recentAttempts = db
      .prepare(`
        SELECT id, module_id, score, total, passed, missed_sections, created_at
        FROM quiz_attempts
        WHERE profile_id = ?
        ORDER BY created_at DESC
        LIMIT 15
      `)
      .all(profileId)
      .map(parseQuizAttemptRow);

    res.json({
      completedSections,
      modules,
      recentAttempts: recentAttempts.map((a) => ({
        id: a.id,
        moduleId: a.module_id,
        score: a.score,
        total: a.total,
        passed: Boolean(a.passed),
        missedSections: safeJsonArray(a.missed_sections),
        createdAt: a.created_at,
      })),
    });
  });

  router.post('/:profileId/section', (req, res) => {
    const { profileId } = req.params;
    if (!ensureProfileExists(db, profileId)) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const moduleId = parseBoundedId(req.body?.moduleId);
    const sectionId = parseBoundedId(req.body?.sectionId);
    if (!moduleId || !sectionId) {
      res.status(400).json({ error: 'moduleId and sectionId are required (max 64 chars).' });
      return;
    }

    const result = runInTransaction(db, () => {
      const now = new Date().toISOString();
      db.prepare(`
        INSERT INTO section_progress (profile_id, module_id, section_id, completed, reviewed_at)
        VALUES (?, ?, ?, 1, ?)
        ON CONFLICT(profile_id, module_id, section_id)
        DO UPDATE SET completed = 1, reviewed_at = excluded.reviewed_at
      `).run(profileId, moduleId, sectionId, now);

      let updatedModuleState = getModuleState(db, profileId, moduleId);
      if (updatedModuleState) {
        const pending = safeJsonArray(updatedModuleState.pending_review_sections);
        if (pending.includes(sectionId)) {
          const remaining = pending.filter((s) => s !== sectionId);
          db.prepare(`
            UPDATE module_state
            SET pending_review_sections = ?
            WHERE profile_id = ? AND module_id = ?
          `).run(JSON.stringify(remaining), profileId, moduleId);
          updatedModuleState = getModuleState(db, profileId, moduleId);
        }
      }

      const completedSections = db
        .prepare('SELECT section_id FROM section_progress WHERE profile_id = ? AND module_id = ? AND completed = 1')
        .all(profileId, moduleId)
        .map(parseSectionIdRow);

      return {
        completedSections,
        moduleState: updatedModuleState ? serializeModuleState(updatedModuleState) : null,
      };
    });

    res.json({ moduleId, ...result });
  });

  router.post('/:profileId/quiz', (req, res) => {
    const { profileId } = req.params;
    if (!ensureProfileExists(db, profileId)) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const validated = validateQuizPayload(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    const { moduleId, score, total, missedSections, missedQuestionIds } = validated.data;

    const existing = getModuleState(db, profileId, moduleId);
    if (existing) {
      const pending = safeJsonArray(existing.pending_review_sections);
      if (pending.length > 0) {
        res.status(409).json({
          error: 'You must review the flagged learning sections before retrying this quiz.',
          pendingReviewSections: pending,
        });
        return;
      }
    }

    const passed = score === total;
    const updated = runInTransaction(db, () => {
      const now = new Date().toISOString();
      const newAttempts = (existing?.attempts ?? 0) + 1;
      const newBestScore = Math.max(existing?.best_score ?? 0, score);
      const newMastered = passed || Boolean(existing?.mastered) ? 1 : 0;
      const newMasteredAt = passed ? (existing?.mastered_at ?? now) : (existing?.mastered_at ?? null);

      db.prepare(`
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
      `).run(
        profileId,
        moduleId,
        newMastered,
        newMasteredAt,
        newBestScore,
        total,
        newAttempts,
        JSON.stringify(passed ? [] : missedSections),
        JSON.stringify(passed ? [] : missedQuestionIds)
      );

      db.prepare(`
        INSERT INTO quiz_attempts (id, profile_id, module_id, score, total, passed, missed_sections, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(crypto.randomUUID(), profileId, moduleId, score, total, passed ? 1 : 0, JSON.stringify(missedSections), now);

      const saved = getModuleState(db, profileId, moduleId);
      if (!saved) {
        throw new Error('Failed to load saved module_state');
      }
      return saved;
    });

    res.json({ passed, moduleState: serializeModuleState(updated) });
  });

  return router;
}
