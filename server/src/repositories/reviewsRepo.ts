import type { DatabaseSync } from 'node:sqlite';
import {
  type DueConceptReview,
  MODULE_MAP,
  type StrugglingSectionSummary,
  isValidModuleId,
} from '@learn-about-ai/shared';
import { type QuizAttemptRow, parseQuizAttemptRow } from '../db.js';

export const REVIEW_INTERVALS_DAYS = [3, 7, 14, 30] as const;
const DAY_MS = 24 * 60 * 60 * 1000;

interface ConceptReviewRow {
  module_id: string;
  section_id: string;
  next_review_at: string;
  interval_days: number;
  stage: number;
}

export interface ReviewsRepository {
  scheduleConceptReview(
    profileId: string,
    moduleId: string,
    sectionId: string,
    nowMs?: number
  ): void;
  listDueReviews(profileId: string, nowIso?: string): DueConceptReview[];
  advanceConceptReview(
    profileId: string,
    moduleId: string,
    sectionId: string,
    nowMs?: number
  ): boolean;
  listPaginatedAttempts(
    profileId: string,
    limit: number,
    offset: number
  ): { rows: QuizAttemptRow[]; total: number };
  getAttemptStats(profileId: string): { totalAttempts: number; lastActivityAt: string | null };
  getStrugglingSections(profileId: string, maxItems?: number): StrugglingSectionSummary[];
}

function parseJsonStringArray(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function enrichReviewRow(row: ConceptReviewRow): DueConceptReview {
  const mod = isValidModuleId(row.module_id) ? MODULE_MAP[row.module_id] : undefined;
  const sec = mod?.sections.find((s) => s.id === row.section_id);
  return {
    moduleId: row.module_id,
    sectionId: row.section_id,
    moduleTitle: mod?.title ?? row.module_id,
    sectionTitle: sec?.title ?? row.section_id,
    nextReviewAt: row.next_review_at,
    intervalDays: row.interval_days,
    stage: row.stage,
  };
}

export function createReviewsRepo(db: DatabaseSync): ReviewsRepository {
  const upsertReviewStmt = db.prepare(`
    INSERT INTO concept_reviews (profile_id, module_id, section_id, next_review_at, interval_days, stage)
    VALUES (?, ?, ?, ?, ?, 0)
    ON CONFLICT(profile_id, module_id, section_id)
    DO UPDATE SET
      next_review_at = excluded.next_review_at,
      interval_days = excluded.interval_days,
      stage = 0
  `);
  const listDueStmt = db.prepare(`
    SELECT module_id, section_id, next_review_at, interval_days, stage
    FROM concept_reviews
    WHERE profile_id = ? AND next_review_at <= ?
    ORDER BY next_review_at ASC
    LIMIT 20
  `);
  const getOneReviewStmt = db.prepare(`
    SELECT module_id, section_id, next_review_at, interval_days, stage
    FROM concept_reviews
    WHERE profile_id = ? AND module_id = ? AND section_id = ?
  `);
  const advanceReviewStmt = db.prepare(`
    UPDATE concept_reviews
    SET stage = ?, interval_days = ?, next_review_at = ?, last_reviewed_at = ?
    WHERE profile_id = ? AND module_id = ? AND section_id = ?
  `);
  const countAttemptsStmt = db.prepare(
    'SELECT COUNT(*) as total, MAX(created_at) as last_at FROM quiz_attempts WHERE profile_id = ?'
  );
  const paginatedAttemptsStmt = db.prepare(`
    SELECT id, module_id, score, total, passed, missed_sections, created_at
    FROM quiz_attempts
    WHERE profile_id = ?
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `);
  const allMissedStmt = db.prepare(
    'SELECT module_id, missed_sections FROM quiz_attempts WHERE profile_id = ? AND passed = 0'
  );

  return {
    scheduleConceptReview(profileId, moduleId, sectionId, nowMs = Date.now()) {
      const intervalDays = REVIEW_INTERVALS_DAYS[0];
      const nextReviewAt = new Date(nowMs + intervalDays * DAY_MS).toISOString();
      upsertReviewStmt.run(profileId, moduleId, sectionId, nextReviewAt, intervalDays);
    },
    listDueReviews(profileId, nowIso = new Date().toISOString()) {
      const rows = listDueStmt.all(profileId, nowIso) as unknown as ConceptReviewRow[];
      return rows.map(enrichReviewRow);
    },
    advanceConceptReview(profileId, moduleId, sectionId, nowMs = Date.now()) {
      const existing = getOneReviewStmt.get(profileId, moduleId, sectionId) as
        | ConceptReviewRow
        | undefined;
      if (!existing) return false;
      const nextStage = Math.min(existing.stage + 1, REVIEW_INTERVALS_DAYS.length - 1);
      const intervalDays = REVIEW_INTERVALS_DAYS[nextStage];
      const nextReviewAt = new Date(nowMs + intervalDays * DAY_MS).toISOString();
      advanceReviewStmt.run(
        nextStage,
        intervalDays,
        nextReviewAt,
        new Date(nowMs).toISOString(),
        profileId,
        moduleId,
        sectionId
      );
      return true;
    },
    listPaginatedAttempts(profileId, limit, offset) {
      const stats = countAttemptsStmt.get(profileId) as { total: number; last_at: string | null };
      const rows = paginatedAttemptsStmt.all(profileId, limit, offset).map(parseQuizAttemptRow);
      return { rows, total: Number(stats.total) || 0 };
    },
    getAttemptStats(profileId) {
      const stats = countAttemptsStmt.get(profileId) as { total: number; last_at: string | null };
      return { totalAttempts: Number(stats.total) || 0, lastActivityAt: stats.last_at ?? null };
    },
    getStrugglingSections(profileId, maxItems = 3) {
      const rows = allMissedStmt.all(profileId) as Array<{
        module_id: string;
        missed_sections: string;
      }>;
      const counts = new Map<string, StrugglingSectionSummary>();
      for (const row of rows) {
        const mod = isValidModuleId(row.module_id) ? MODULE_MAP[row.module_id] : undefined;
        for (const secId of parseJsonStringArray(row.missed_sections)) {
          const key = `${row.module_id}:${secId}`;
          const prev = counts.get(key);
          if (prev) {
            prev.missCount += 1;
          } else {
            const sec = mod?.sections.find((s) => s.id === secId);
            counts.set(key, {
              moduleId: row.module_id,
              sectionId: secId,
              sectionTitle: sec?.title ?? secId,
              missCount: 1,
            });
          }
        }
      }
      return Array.from(counts.values())
        .sort((a, b) => b.missCount - a.missCount)
        .slice(0, maxItems);
    },
  };
}
