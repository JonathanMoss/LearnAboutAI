import { describe, expect, it } from 'vitest';
import { validateProgressImport } from './progressImporter.js';

describe('progressImporter validator', () => {
  it('accepts direct payloads and ResourcesHub export envelopes', () => {
    const envelope = {
      exportedAt: '2026-12-15T00:00:00Z',
      progress: {
        completedSections: { m1: ['m1-s1', 'm1-s1', 'm1-s2'] },
        modules: {
          m1: {
            mastered: true,
            masteredAt: '2026-12-15T00:00:00Z',
            bestScore: 5,
            totalQuestions: 5,
            attempts: 1,
            pendingReviewSections: [],
            lastMissedQuestionIds: ['m1-q1'],
          },
        },
      },
    };
    const res = validateProgressImport(envelope);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.completedSections.m1).toEqual(['m1-s1', 'm1-s2']);
      expect(res.data.modules[0].mastered).toBe(true);
      expect(res.data.modules[0].lastMissedQuestionIds).toEqual(['m1-q1']);
    }
  });

  it('rejects malformed envelopes, unknown IDs, and out-of-range scores', () => {
    expect(validateProgressImport(null).ok).toBe(false);
    expect(validateProgressImport({ completedSections: [] }).ok).toBe(false);
    expect(validateProgressImport({ completedSections: { bogus: ['x'] }, modules: {} }).ok).toBe(
      false
    );
    expect(
      validateProgressImport({ completedSections: { m1: ['not-real'] }, modules: {} }).ok
    ).toBe(false);
    expect(
      validateProgressImport({
        completedSections: {},
        modules: { m1: { bestScore: 6, totalQuestions: 5 } },
      }).ok
    ).toBe(false);
    expect(
      validateProgressImport({
        completedSections: {},
        modules: { unknown: { mastered: true } },
      }).ok
    ).toBe(false);
  });
});
