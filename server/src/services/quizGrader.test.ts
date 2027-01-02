import { getActiveQuizQuestions, MODULE_MAP } from '@learn-about-ai/shared';
import { describe, expect, it } from 'vitest';
import { gradeQuizSubmission, validateQuizSubmission } from './quizGrader.js';

describe('quizGrader service', () => {
  const m1 = MODULE_MAP.m1;

  function buildAnswers(
    variant: 'primary' | 'retry',
    pick: (correctIndex: number, idx: number) => number
  ): Record<string, number> {
    const questions = getActiveQuizQuestions(m1, variant);
    const out: Record<string, number> = {};
    questions.forEach((q, idx) => {
      out[q.id] = pick(q.correctIndex, idx);
    });
    return out;
  }

  it('rejects malformed payloads, unknown modules, missing/extra keys, and out-of-range answers', () => {
    expect(validateQuizSubmission(null).ok).toBe(false);
    expect(validateQuizSubmission({ moduleId: 'unknown', answers: {} }).ok).toBe(false);
    expect(validateQuizSubmission({ moduleId: 'm1', score: 5, total: 5 }).ok).toBe(false);
    expect(validateQuizSubmission({ moduleId: 'm1', answers: { 'm1-q1': 0 } }).ok).toBe(false);

    const extra = { ...buildAnswers('primary', (c) => c), 'extra-q': 0 };
    expect(validateQuizSubmission({ moduleId: 'm1', answers: extra }).ok).toBe(false);

    const wrongKey = buildAnswers('primary', (c) => c);
    delete wrongKey[m1.quiz[0].id];
    wrongKey['m1-fake'] = 0;
    expect(validateQuizSubmission({ moduleId: 'm1', answers: wrongKey }).ok).toBe(false);

    const outOfRange = buildAnswers('primary', (c, idx) => (idx === 0 ? 4 : c));
    expect(validateQuizSubmission({ moduleId: 'm1', answers: outOfRange }).ok).toBe(false);

    const negative = buildAnswers('primary', (c, idx) => (idx === 0 ? -1 : c));
    expect(validateQuizSubmission({ moduleId: 'm1', answers: negative }).ok).toBe(false);

    const ok = validateQuizSubmission({
      moduleId: 'm1',
      answers: buildAnswers('primary', (c) => c),
    });
    expect(ok.ok).toBe(true);
  });

  it('grades primary and retry variants authoritatively with deduplicated missedSections', () => {
    const primaryPass = gradeQuizSubmission(
      m1,
      'primary',
      buildAnswers('primary', (c) => c)
    );
    expect(primaryPass.passed).toBe(true);
    expect(primaryPass.score).toBe(m1.quiz.length);
    expect(primaryPass.missedSections).toEqual([]);
    expect(primaryPass.variant).toBe('primary');

    const retryPartial = gradeQuizSubmission(
      m1,
      'retry',
      buildAnswers('retry', (c, idx) => (idx === 0 ? (c + 1) % 4 : c))
    );
    expect(retryPartial.passed).toBe(false);
    expect(retryPartial.score).toBe(m1.quiz.length - 1);
    expect(retryPartial.variant).toBe('retry');
    expect(retryPartial.missedSections).toEqual([m1.quiz[0].sectionId]);
    expect(retryPartial.missedQuestionIds).toEqual([m1.quiz[0].id]);
    expect(retryPartial.details[0].correct).toBe(false);
  });
});
