import { describe, expect, it } from 'vitest';
import { createDatabase } from '../db.js';
import { createProfilesRepo } from './profilesRepo.js';
import { createProgressRepo } from './progressRepo.js';
import { createReviewsRepo } from './reviewsRepo.js';

describe('reviewsRepo', () => {
  it('schedules, advances through intervals, handles missing reviews, and ranks struggling sections', () => {
    const db = createDatabase(':memory:');
    try {
      const profiles = createProfilesRepo(db);
      const progress = createProgressRepo(db);
      const reviews = createReviewsRepo(db);

      const p = profiles.create({
        id: 'p-rev',
        name: 'Sam',
        avatar: 'fox',
        color: '#10b981',
        readingLevel: 'standard',
        includeCorporate: true,
        includeCoding: true,
        includeAntigravity: true,
        pinHash: null,
        createdAt: '2026-01-01T00:00:00Z',
      });

      expect(reviews.advanceConceptReview(p.id, 'm1', 'm1-s1')).toBe(false);
      expect(reviews.getAttemptStats(p.id)).toEqual({ totalAttempts: 0, lastActivityAt: null });
      expect(reviews.listPaginatedAttempts(p.id, 10, 0)).toEqual({ rows: [], total: 0 });

      const t0 = Date.parse('2026-01-01T00:00:00Z');
      reviews.scheduleConceptReview(p.id, 'm1', 'm1-s1', t0);
      reviews.scheduleConceptReview(p.id, 'custom-mod', 'custom-sec', t0);
      expect(reviews.listDueReviews(p.id, new Date(t0 + 2 * 86_400_000).toISOString())).toEqual([]);
      const due = reviews.listDueReviews(p.id, new Date(t0 + 4 * 86_400_000).toISOString());
      expect(due).toHaveLength(2);
      expect(due[0].intervalDays).toBe(3);
      expect(due.some((d) => d.moduleTitle === 'custom-mod')).toBe(true);

      // Advance stage 0 -> 1 -> 2 -> 3 -> 3 (capped at 30d)
      for (let i = 0; i < 4; i += 1) {
        expect(reviews.advanceConceptReview(p.id, 'm1', 'm1-s1', t0 + i * 86_400_000)).toBe(true);
      }

      // Repeated misses increment counts; malformed JSON safely ignored
      progress.recordQuizAttempt({
        id: 'a1',
        profileId: p.id,
        moduleId: 'm1',
        score: 3,
        total: 5,
        passed: false,
        missedSections: ['m1-s1', 'm1-s2'],
        createdAt: '2026-01-01T00:00:00Z',
      });
      progress.recordQuizAttempt({
        id: 'a2',
        profileId: p.id,
        moduleId: 'm1',
        score: 4,
        total: 5,
        passed: false,
        missedSections: ['m1-s1'],
        createdAt: '2026-01-02T00:00:00Z',
      });
      db.prepare(
        "INSERT INTO quiz_attempts (id, profile_id, module_id, score, total, passed, missed_sections, created_at) VALUES ('a3', ?, 'm1', 0, 5, 0, 'not-json', '2026-01-03T00:00:00Z')"
      ).run(p.id);
      db.prepare(
        'INSERT INTO quiz_attempts (id, profile_id, module_id, score, total, passed, missed_sections, created_at) VALUES (\'a4\', ?, \'legacy-mod\', 0, 5, 0, \'["legacy-sec"]\', \'2026-01-04T00:00:00Z\')'
      ).run(p.id);

      const struggling = reviews.getStrugglingSections(p.id);
      expect(struggling[0].sectionId).toBe('m1-s1');
      expect(struggling[0].missCount).toBe(2);
      expect(struggling.some((s) => s.sectionId === 'm1-s2' && s.missCount === 1)).toBe(true);
      expect(struggling.some((s) => s.sectionId === 'legacy-sec' && s.missCount === 1)).toBe(true);
      expect(reviews.getAttemptStats(p.id).totalAttempts).toBe(4);
    } finally {
      db.close();
    }
  });
});
