import crypto from 'node:crypto';
import { Router } from 'express';
import { db, type ModuleStateRow } from '../db.js';

export const progressRouter = Router();

function safeJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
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

function ensureProfileExists(profileId: string): boolean {
  const row = db.prepare('SELECT id FROM profiles WHERE id = ?').get(profileId);
  return Boolean(row);
}

progressRouter.get('/:profileId', (req, res) => {
  const { profileId } = req.params;
  if (!ensureProfileExists(profileId)) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }

  const sectionRows = db.prepare(
    'SELECT module_id, section_id FROM section_progress WHERE profile_id = ? AND completed = 1'
  ).all(profileId) as unknown as Array<{ module_id: string; section_id: string }>;

  const completedSections: Record<string, string[]> = {};
  for (const row of sectionRows) {
    if (!completedSections[row.module_id]) {
      completedSections[row.module_id] = [];
    }
    completedSections[row.module_id].push(row.section_id);
  }

  const stateRows = db.prepare(
    'SELECT * FROM module_state WHERE profile_id = ?'
  ).all(profileId) as unknown as ModuleStateRow[];

  const modules: Record<string, ReturnType<typeof serializeModuleState>> = {};
  for (const row of stateRows) {
    modules[row.module_id] = serializeModuleState(row);
  }

  const recentAttempts = db.prepare(`
    SELECT id, module_id, score, total, passed, missed_sections, created_at
    FROM quiz_attempts
    WHERE profile_id = ?
    ORDER BY created_at DESC
    LIMIT 15
  `).all(profileId) as unknown as Array<{
    id: string;
    module_id: string;
    score: number;
    total: number;
    passed: number;
    missed_sections: string;
    created_at: string;
  }>;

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

progressRouter.post('/:profileId/section', (req, res) => {
  const { profileId } = req.params;
  if (!ensureProfileExists(profileId)) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }

  const moduleId = typeof req.body?.moduleId === 'string' ? req.body.moduleId.trim() : '';
  const sectionId = typeof req.body?.sectionId === 'string' ? req.body.sectionId.trim() : '';
  if (!moduleId || !sectionId) {
    res.status(400).json({ error: 'moduleId and sectionId are required.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO section_progress (profile_id, module_id, section_id, completed, reviewed_at)
    VALUES (?, ?, ?, 1, ?)
    ON CONFLICT(profile_id, module_id, section_id)
    DO UPDATE SET completed = 1, reviewed_at = excluded.reviewed_at
  `).run(profileId, moduleId, sectionId, now);

  // If this section was flagged for mandatory remediation review, clear it!
  const existingState = db.prepare(
    'SELECT * FROM module_state WHERE profile_id = ? AND module_id = ?'
  ).get(profileId, moduleId) as unknown as ModuleStateRow | undefined;

  let updatedModuleState = existingState ? serializeModuleState(existingState) : null;

  if (existingState) {
    const pending = safeJsonArray(existingState.pending_review_sections);
    if (pending.includes(sectionId)) {
      const remaining = pending.filter((s) => s !== sectionId);
      db.prepare(`
        UPDATE module_state
        SET pending_review_sections = ?
        WHERE profile_id = ? AND module_id = ?
      `).run(JSON.stringify(remaining), profileId, moduleId);

      const refreshed = db.prepare(
        'SELECT * FROM module_state WHERE profile_id = ? AND module_id = ?'
      ).get(profileId, moduleId) as unknown as ModuleStateRow;
      updatedModuleState = serializeModuleState(refreshed);
    }
  }

  const completedRows = db.prepare(
    'SELECT section_id FROM section_progress WHERE profile_id = ? AND module_id = ? AND completed = 1'
  ).all(profileId, moduleId) as unknown as Array<{ section_id: string }>;

  res.json({
    moduleId,
    completedSections: completedRows.map((r) => r.section_id),
    moduleState: updatedModuleState,
  });
});

progressRouter.post('/:profileId/quiz', (req, res) => {
  const { profileId } = req.params;
  if (!ensureProfileExists(profileId)) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }

  const moduleId = typeof req.body?.moduleId === 'string' ? req.body.moduleId.trim() : '';
  const score = Number(req.body?.score);
  const total = Number(req.body?.total);
  const missedSectionsRaw = Array.isArray(req.body?.missedSections) ? req.body.missedSections : [];
  const missedQuestionIdsRaw = Array.isArray(req.body?.missedQuestionIds) ? req.body.missedQuestionIds : [];

  if (!moduleId || !Number.isInteger(score) || !Number.isInteger(total) || total <= 0 || score < 0 || score > total) {
    res.status(400).json({ error: 'Invalid quiz submission payload.' });
    return;
  }

  const existing = db.prepare(
    'SELECT * FROM module_state WHERE profile_id = ? AND module_id = ?'
  ).get(profileId, moduleId) as unknown as ModuleStateRow | undefined;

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

  const missedSections = Array.from(
    new Set(missedSectionsRaw.filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0))
  );
  const missedQuestionIds = Array.from(
    new Set(missedQuestionIdsRaw.filter((q: unknown): q is string => typeof q === 'string' && q.trim().length > 0))
  );

  const passed = score === total;
  const now = new Date().toISOString();

  const newAttempts = (existing?.attempts ?? 0) + 1;
  const newBestScore = Math.max(existing?.best_score ?? 0, score);
  const newMastered = passed || Boolean(existing?.mastered) ? 1 : 0;
  const newMasteredAt = passed ? (existing?.mastered_at ?? now) : (existing?.mastered_at ?? null);
  const newPendingReview = passed ? [] : missedSections;
  const newLastMissedQ = passed ? [] : missedQuestionIds;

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
    JSON.stringify(newPendingReview),
    JSON.stringify(newLastMissedQ)
  );

  const attemptId = crypto.randomUUID();
  db.prepare(`
    INSERT INTO quiz_attempts (id, profile_id, module_id, score, total, passed, missed_sections, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(attemptId, profileId, moduleId, score, total, passed ? 1 : 0, JSON.stringify(missedSections), now);

  const updated = db.prepare(
    'SELECT * FROM module_state WHERE profile_id = ? AND module_id = ?'
  ).get(profileId, moduleId) as unknown as ModuleStateRow;

  res.json({
    passed,
    moduleState: serializeModuleState(updated),
  });
});
