import type { AddressInfo } from 'node:net';
import { MODULE_MAP, getActiveQuizQuestions } from '@learn-about-ai/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { createDatabase } from '../db.js';
import { safeJsonArray } from './progress.js';

async function startTestServer() {
  const db = createDatabase(':memory:');
  const app = createApp(db);
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = (server.address() as AddressInfo).port;
  return {
    db,
    baseUrl: `http://127.0.0.1:${port}`,
    close: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      db.close();
    },
  };
}

function buildModuleAnswers(
  moduleId: string,
  variant: 'primary' | 'retry',
  wrongIndices: number[] = []
): Record<string, number> {
  const mod = MODULE_MAP[moduleId];
  const questions = getActiveQuizQuestions(mod, variant);
  const answers: Record<string, number> = {};
  questions.forEach((q, idx) => {
    answers[q.id] = wrongIndices.includes(idx) ? (q.correctIndex + 1) % 4 : q.correctIndex;
  });
  return answers;
}

describe('progress pure helper', () => {
  it('safely parses JSON string arrays', () => {
    expect(safeJsonArray(null)).toEqual([]);
    expect(safeJsonArray('invalid')).toEqual([]);
    expect(safeJsonArray('{"a":1}')).toEqual([]);
    expect(safeJsonArray('["s1", 42, "s2"]')).toEqual(['s1', 's2']);
  });
});

describe('/api/progress integration', () => {
  let ctx: Awaited<ReturnType<typeof startTestServer>> | null = null;

  afterEach(async () => {
    if (ctx) {
      await ctx.close();
      ctx = null;
    }
  });

  // [BDD: Failing a quiz triggers the mandatory remediation lock (HTTP 409)]
  // [BDD: Confirming flagged section reviews unlocks fresh retry variants and mastery badge]
  it('validates curriculum IDs, grades quizzes server-side, enforces 409 lock, and awards mastery', async () => {
    ctx = await startTestServer();

    expect((await fetch(`${ctx.baseUrl}/api/progress/nope`)).status).toBe(404);
    expect(
      (
        await fetch(`${ctx.baseUrl}/api/progress/nope/section`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ moduleId: 'm1', sectionId: 'm1-s1' }),
        })
      ).status
    ).toBe(404);
    expect(
      (
        await fetch(`${ctx.baseUrl}/api/progress/nope/quiz`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ moduleId: 'm1', answers: buildModuleAnswers('m1', 'primary') }),
        })
      ).status
    ).toBe(404);

    const pRes = await fetch(`${ctx.baseUrl}/api/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Jordan' }),
    });
    const { profile } = (await pRes.json()) as { profile: { id: string } };

    // Reject unknown module/section IDs
    const badSec = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/section`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId: 'm1', sectionId: 'not-real' }),
    });
    expect(badSec.status).toBe(400);

    // Complete a valid section
    const sec1 = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/section`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId: 'm1', sectionId: 'm1-s1' }),
    });
    expect(sec1.status).toBe(200);
    expect(await sec1.json()).toEqual({
      moduleId: 'm1',
      completedSections: ['m1-s1'],
      moduleState: null,
      dueReviews: [],
    });

    // Reject client-forged score payload without answers map
    const forged = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/quiz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId: 'm1', score: 5, total: 5 }),
    });
    expect(forged.status).toBe(400);

    // Submit failing primary answers -> server grades and sets pendingReviewSections
    const failQuiz = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/quiz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        moduleId: 'm1',
        answers: buildModuleAnswers('m1', 'primary', [0, 1]),
      }),
    });
    expect(failQuiz.status).toBe(200);
    const failBody = (await failQuiz.json()) as {
      passed: boolean;
      score: number;
      total: number;
      variant: string;
      details: Array<{ correct: boolean }>;
      moduleState: { pendingReviewSections: string[]; mastered: boolean; bestScore: number };
    };
    expect(failBody.passed).toBe(false);
    expect(failBody.score).toBe(3);
    expect(failBody.total).toBe(5);
    expect(failBody.variant).toBe('primary');
    expect(failBody.details.filter((d) => !d.correct)).toHaveLength(2);
    expect(failBody.moduleState.mastered).toBe(false);
    expect(failBody.moduleState.bestScore).toBe(3);
    expect(failBody.moduleState.pendingReviewSections).toEqual(['m1-s1', 'm1-s2']);

    // Retry before reviewing -> 409 Conflict inside transaction
    const lockedRetry = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/quiz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId: 'm1', answers: buildModuleAnswers('m1', 'retry') }),
    });
    expect(lockedRetry.status).toBe(409);

    // Review flagged sections sequentially
    const review1 = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/section`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId: 'm1', sectionId: 'm1-s1' }),
    });
    const review1Body = (await review1.json()) as {
      moduleState: { pendingReviewSections: string[] };
    };
    expect(review1Body.moduleState.pendingReviewSections).toEqual(['m1-s2']);

    const review2 = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/section`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId: 'm1', sectionId: 'm1-s2' }),
    });
    const review2Body = (await review2.json()) as {
      moduleState: { pendingReviewSections: string[] };
    };
    expect(review2Body.moduleState.pendingReviewSections).toEqual([]);

    // Pass retry variant -> server grades and awards mastery
    const passQuiz = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/quiz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId: 'm1', answers: buildModuleAnswers('m1', 'retry') }),
    });
    expect(passQuiz.status).toBe(200);
    const passBody = (await passQuiz.json()) as {
      passed: boolean;
      variant: string;
      moduleState: { mastered: boolean; bestScore: number; attempts: number };
    };
    expect(passBody.passed).toBe(true);
    expect(passBody.variant).toBe('retry');
    expect(passBody.moduleState.mastered).toBe(true);
    expect(passBody.moduleState.bestScore).toBe(5);
    expect(passBody.moduleState.attempts).toBe(2);

    const snapRes = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}`);
    expect(snapRes.status).toBe(200);
    const snap = (await snapRes.json()) as {
      completedSections: Record<string, string[]>;
      modules: Record<string, { mastered: boolean }>;
      recentAttempts: Array<{ score: number }>;
    };
    expect(snap.completedSections.m1).toEqual(['m1-s1', 'm1-s2']);
    expect(snap.modules.m1.mastered).toBe(true);
    expect(snap.recentAttempts).toHaveLength(2);
  });

  it('requires valid PIN session cookie for progress reads and writes on PIN-protected profiles', async () => {
    ctx = await startTestServer();
    const pRes = await fetch(`${ctx.baseUrl}/api/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Locked', pin: '4321' }),
    });
    const { profile } = (await pRes.json()) as { profile: { id: string } };

    expect((await fetch(`${ctx.baseUrl}/api/progress/${profile.id}`)).status).toBe(401);
    expect(
      (
        await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/section`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ moduleId: 'm1', sectionId: 'm1-s1' }),
        })
      ).status
    ).toBe(401);
    expect(
      (
        await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/quiz`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ moduleId: 'm1', answers: buildModuleAnswers('m1', 'primary') }),
        })
      ).status
    ).toBe(401);

    const verify = await fetch(`${ctx.baseUrl}/api/profiles/${profile.id}/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '4321' }),
    });
    const cookie = verify.headers.get('set-cookie')!.split(';')[0];

    expect(
      (await fetch(`${ctx.baseUrl}/api/progress/${profile.id}`, { headers: { Cookie: cookie } }))
        .status
    ).toBe(200);
    expect(
      (
        await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/section`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: cookie },
          body: JSON.stringify({ moduleId: 'm1', sectionId: 'm1-s1' }),
        })
      ).status
    ).toBe(200);
  });

  it('supports paginated attempts, spaced-repetition due reviews, and validated JSON import', async () => {
    ctx = await startTestServer();
    const pRes = await fetch(`${ctx.baseUrl}/api/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Reviewer' }),
    });
    const { profile } = (await pRes.json()) as { profile: { id: string } };

    // Failing quiz schedules concept_reviews rows
    await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/quiz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId: 'm1', answers: buildModuleAnswers('m1', 'primary', [0]) }),
    });

    // Force due date into the past so review appears as due
    ctx.db
      .prepare('UPDATE concept_reviews SET next_review_at = ? WHERE profile_id = ?')
      .run('2020-01-01T00:00:00.000Z', profile.id);

    const snap = (await (await fetch(`${ctx.baseUrl}/api/progress/${profile.id}`)).json()) as {
      dueReviews: Array<{ moduleId: string; sectionId: string; intervalDays: number }>;
    };
    expect(snap.dueReviews).toHaveLength(1);
    expect(snap.dueReviews[0].sectionId).toBe('m1-s1');

    // Invalid review complete rejected
    expect(
      (
        await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/reviews/complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ moduleId: 'm1', sectionId: 'bad' }),
        })
      ).status
    ).toBe(400);

    // Completing the review advances its interval and clears it from due list
    const advRes = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/reviews/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId: 'm1', sectionId: 'm1-s1' }),
    });
    expect(advRes.status).toBe(200);
    expect(((await advRes.json()) as { dueReviews: unknown[] }).dueReviews).toEqual([]);

    // Paginated attempts
    const attemptsRes = await fetch(
      `${ctx.baseUrl}/api/progress/${profile.id}/attempts?limit=1&offset=0`
    );
    expect(attemptsRes.status).toBe(200);
    const attemptsBody = (await attemptsRes.json()) as { total: number; attempts: unknown[] };
    expect(attemptsBody.total).toBe(1);
    expect(attemptsBody.attempts).toHaveLength(1);

    // Invalid import rejected with 400
    expect(
      (
        await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/import`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ completedSections: { fake: [] }, modules: {} }),
        })
      ).status
    ).toBe(400);

    // Valid import restores sections & mastery state
    const importRes = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        progress: {
          completedSections: { m1: ['m1-s1', 'm1-s2'] },
          modules: { m1: { mastered: true, bestScore: 5, totalQuestions: 5, attempts: 1 } },
        },
      }),
    });
    expect(importRes.status).toBe(200);
    const imported = (await importRes.json()) as {
      imported: boolean;
      progress: {
        completedSections: Record<string, string[]>;
        modules: Record<string, { mastered: boolean }>;
      };
    };
    expect(imported.imported).toBe(true);
    expect(imported.progress.completedSections.m1).toEqual(['m1-s1', 'm1-s2']);
    expect(imported.progress.modules.m1.mastered).toBe(true);
  });
});
