import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  type ModuleProgressState,
  type ProgressSnapshot,
  type QuizSubmissionResponse,
  getQuizVariantForAttempt,
  isValidSectionId,
} from '@learn-about-ai/shared';
import { Router } from 'express';
import {
  type PinSessionManager,
  checkProfilePinAccess,
  createPinSessionManager,
} from '../auth/pinSession.js';
import { type ModuleStateRow, runInTransaction } from '../db.js';
import type { ProfilesRepository } from '../repositories/profilesRepo.js';
import type { ProgressRepository } from '../repositories/progressRepo.js';
import type { ReviewsRepository } from '../repositories/reviewsRepo.js';
import { validateProgressImport } from '../services/progressImporter.js';
import { gradeQuizSubmission, validateQuizSubmission } from '../services/quizGrader.js';

class RemediationLockedError extends Error {
  readonly pendingReviewSections: string[];
  constructor(pendingReviewSections: string[]) {
    super('You must review the flagged learning sections before retrying this quiz.');
    this.pendingReviewSections = pendingReviewSections;
  }
}

export function safeJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function serializeModuleState(row: ModuleStateRow): ModuleProgressState {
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

function buildSnapshot(
  progressRepo: ProgressRepository,
  profileId: string,
  reviewsRepo?: ReviewsRepository
): ProgressSnapshot {
  const completedSections = progressRepo.getCompletedSections(profileId);
  const modules: Record<string, ModuleProgressState> = {};
  for (const row of progressRepo.getModuleStates(profileId)) {
    modules[row.module_id] = serializeModuleState(row);
  }
  const recentAttempts = progressRepo.getRecentAttempts(profileId, 15).map((a) => ({
    id: a.id,
    moduleId: a.module_id,
    score: a.score,
    total: a.total,
    passed: Boolean(a.passed),
    missedSections: safeJsonArray(a.missed_sections),
    createdAt: a.created_at,
  }));
  const dueReviews = reviewsRepo ? reviewsRepo.listDueReviews(profileId) : [];
  return { completedSections, modules, recentAttempts, dueReviews };
}

export function createProgressRouter(
  db: DatabaseSync,
  profilesRepo: ProfilesRepository,
  progressRepo: ProgressRepository,
  sessions: PinSessionManager = createPinSessionManager(),
  reviewsRepo?: ReviewsRepository
): Router {
  const router = Router();
  const findPin = (id: string) => profilesRepo.findPinHash(id);

  router.get('/:profileId', (req, res) => {
    const { profileId } = req.params;
    if (checkProfilePinAccess(findPin, sessions, profileId, req, res) !== 'ok') return;
    res.json(buildSnapshot(progressRepo, profileId, reviewsRepo));
  });

  router.get('/:profileId/attempts', (req, res) => {
    const { profileId } = req.params;
    if (checkProfilePinAccess(findPin, sessions, profileId, req, res) !== 'ok') return;

    const rawLimit = Number(req.query.limit ?? 25);
    const rawOffset = Number(req.query.offset ?? 0);
    const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(100, Math.floor(rawLimit))) : 25;
    const offset = Number.isFinite(rawOffset) ? Math.max(0, Math.floor(rawOffset)) : 0;

    if (!reviewsRepo) {
      res.json({ attempts: [], total: 0, limit, offset });
      return;
    }
    const { rows, total } = reviewsRepo.listPaginatedAttempts(profileId, limit, offset);
    res.json({
      attempts: rows.map((a) => ({
        id: a.id,
        moduleId: a.module_id,
        score: a.score,
        total: a.total,
        passed: Boolean(a.passed),
        missedSections: safeJsonArray(a.missed_sections),
        createdAt: a.created_at,
      })),
      total,
      limit,
      offset,
    });
  });

  router.post('/:profileId/reviews/complete', (req, res) => {
    const { profileId } = req.params;
    if (checkProfilePinAccess(findPin, sessions, profileId, req, res) !== 'ok') return;

    const moduleId = typeof req.body?.moduleId === 'string' ? req.body.moduleId.trim() : '';
    const sectionId = typeof req.body?.sectionId === 'string' ? req.body.sectionId.trim() : '';
    if (!isValidSectionId(moduleId, sectionId)) {
      res.status(400).json({ error: 'Unknown moduleId or sectionId.' });
      return;
    }
    reviewsRepo?.advanceConceptReview(profileId, moduleId, sectionId);
    res.json({ dueReviews: reviewsRepo ? reviewsRepo.listDueReviews(profileId) : [] });
  });

  router.post('/:profileId/section', (req, res) => {
    const { profileId } = req.params;
    if (checkProfilePinAccess(findPin, sessions, profileId, req, res) !== 'ok') return;

    const moduleId = typeof req.body?.moduleId === 'string' ? req.body.moduleId.trim() : '';
    const sectionId = typeof req.body?.sectionId === 'string' ? req.body.sectionId.trim() : '';
    if (!isValidSectionId(moduleId, sectionId)) {
      res.status(400).json({ error: 'Unknown moduleId or sectionId.' });
      return;
    }

    const result = runInTransaction(db, () => {
      progressRepo.markSectionComplete(profileId, moduleId, sectionId, new Date().toISOString());

      let updatedState = progressRepo.getModuleState(profileId, moduleId);
      if (updatedState) {
        const pending = safeJsonArray(updatedState.pending_review_sections);
        if (pending.includes(sectionId)) {
          const remaining = pending.filter((s) => s !== sectionId);
          progressRepo.updatePendingReviews(profileId, moduleId, remaining);
          updatedState = progressRepo.getModuleState(profileId, moduleId);
        }
      }
      reviewsRepo?.advanceConceptReview(profileId, moduleId, sectionId);

      return {
        completedSections: progressRepo.getCompletedSectionsForModule(profileId, moduleId),
        moduleState: updatedState ? serializeModuleState(updatedState) : null,
        dueReviews: reviewsRepo ? reviewsRepo.listDueReviews(profileId) : [],
      };
    });

    res.json({ moduleId, ...result });
  });

  router.post('/:profileId/import', (req, res) => {
    const { profileId } = req.params;
    if (checkProfilePinAccess(findPin, sessions, profileId, req, res) !== 'ok') return;

    const validated = validateProgressImport(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    runInTransaction(db, () => {
      progressRepo.replaceProgress(profileId, validated.data, new Date().toISOString());
    });
    res.json({ imported: true, progress: buildSnapshot(progressRepo, profileId, reviewsRepo) });
  });

  router.post('/:profileId/quiz', (req, res) => {
    const { profileId } = req.params;
    if (checkProfilePinAccess(findPin, sessions, profileId, req, res) !== 'ok') return;

    const validated = validateQuizSubmission(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }
    const { moduleId, module, answers } = validated.data;

    try {
      const response: QuizSubmissionResponse = runInTransaction(db, () => {
        const existing = progressRepo.getModuleState(profileId, moduleId);
        if (existing) {
          const pending = safeJsonArray(existing.pending_review_sections);
          if (pending.length > 0) {
            throw new RemediationLockedError(pending);
          }
        }

        const attempts = existing?.attempts ?? 0;
        const variant = getQuizVariantForAttempt(attempts);
        const graded = gradeQuizSubmission(module, variant, answers);
        const now = new Date().toISOString();

        const saved = progressRepo.upsertModuleState({
          profileId,
          moduleId,
          mastered: graded.passed || Boolean(existing?.mastered),
          masteredAt: graded.passed
            ? (existing?.mastered_at ?? now)
            : (existing?.mastered_at ?? null),
          bestScore: Math.max(existing?.best_score ?? 0, graded.score),
          totalQuestions: graded.total,
          attempts: attempts + 1,
          pendingReviewSections: graded.passed ? [] : graded.missedSections,
          lastMissedQuestionIds: graded.passed ? [] : graded.missedQuestionIds,
        });

        progressRepo.recordQuizAttempt({
          id: crypto.randomUUID(),
          profileId,
          moduleId,
          score: graded.score,
          total: graded.total,
          passed: graded.passed,
          missedSections: graded.missedSections,
          createdAt: now,
        });

        if (!graded.passed && reviewsRepo) {
          for (const secId of graded.missedSections) {
            reviewsRepo.scheduleConceptReview(profileId, moduleId, secId);
          }
        }

        return {
          passed: graded.passed,
          score: graded.score,
          total: graded.total,
          variant: graded.variant,
          details: graded.details,
          moduleState: serializeModuleState(saved),
        };
      });

      res.json(response);
    } catch (err) {
      if (err instanceof RemediationLockedError) {
        res.status(409).json({
          error: err.message,
          pendingReviewSections: err.pendingReviewSections,
        });
        return;
      }
      throw err;
    }
  });

  return router;
}
