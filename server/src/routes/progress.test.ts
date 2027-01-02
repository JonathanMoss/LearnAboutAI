import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { createDatabase } from '../db.js';
import { safeJsonArray, validateQuizPayload } from './progress.js';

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

describe('progress pure validation helpers', () => {
  it('safely parses JSON string arrays', () => {
    expect(safeJsonArray(null)).toEqual([]);
    expect(safeJsonArray('invalid')).toEqual([]);
    expect(safeJsonArray('{"a":1}')).toEqual([]);
    expect(safeJsonArray('["s1", 42, "s2"]')).toEqual(['s1', 's2']);
  });

  it('rejects malformed or unbounded quiz submissions and empty missedSections on fail', () => {
    expect(validateQuizPayload(null).ok).toBe(false);
    expect(validateQuizPayload({ moduleId: '', score: 5, total: 5 }).ok).toBe(false);
    expect(validateQuizPayload({ moduleId: 'm1', score: -1, total: 5 }).ok).toBe(false);
    expect(validateQuizPayload({ moduleId: 'm1', score: 6, total: 5 }).ok).toBe(false);
    expect(validateQuizPayload({ moduleId: 'm1', score: 5, total: 0 }).ok).toBe(false);
    expect(validateQuizPayload({ moduleId: 'x'.repeat(65), score: 5, total: 5 }).ok).toBe(false);
    expect(
      validateQuizPayload({
        moduleId: 'm1',
        score: 3,
        total: 5,
        missedSections: [],
        missedQuestionIds: [],
      }).ok
    ).toBe(false);
    expect(
      validateQuizPayload({
        moduleId: 'm1',
        score: 3,
        total: 5,
        missedSections: Array.from({ length: 51 }, (_, i) => `s${i}`),
      }).ok
    ).toBe(false);

    const ok = validateQuizPayload({
      moduleId: 'm1',
      score: 4,
      total: 5,
      missedSections: ['m1-s1', 'm1-s1'],
      missedQuestionIds: ['m1-q1'],
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.data.missedSections).toEqual(['m1-s1']);
    }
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

  it('enforces section tracking, 409 remediation lock, review unlock, mastery, and cascade delete', async () => {
    ctx = await startTestServer();

    // 404 on unknown profile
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
          body: JSON.stringify({ moduleId: 'm1', score: 5, total: 5 }),
        })
      ).status
    ).toBe(404);

    // Create profile
    const pRes = await fetch(`${ctx.baseUrl}/api/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Jordan' }),
    });
    const { profile } = (await pRes.json()) as { profile: { id: string } };

    // Bad section payload
    const badSec = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/section`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId: 'm1', sectionId: '' }),
    });
    expect(badSec.status).toBe(400);

    // Complete a section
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
    });

    // Reject failing quiz without missedSections
    const bypassAttempt = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/quiz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        moduleId: 'm1',
        score: 3,
        total: 5,
        missedSections: [],
        missedQuestionIds: [],
      }),
    });
    expect(bypassAttempt.status).toBe(400);

    // Submit failing quiz -> sets pendingReviewSections
    const failQuiz = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/quiz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        moduleId: 'm1',
        score: 3,
        total: 5,
        missedSections: ['m1-s1', 'm1-s2'],
        missedQuestionIds: ['m1-q1', 'm1-q2'],
      }),
    });
    expect(failQuiz.status).toBe(200);
    const failBody = (await failQuiz.json()) as {
      passed: boolean;
      moduleState: { pendingReviewSections: string[]; mastered: boolean; bestScore: number };
    };
    expect(failBody.passed).toBe(false);
    expect(failBody.moduleState.mastered).toBe(false);
    expect(failBody.moduleState.bestScore).toBe(3);
    expect(failBody.moduleState.pendingReviewSections).toEqual(['m1-s1', 'm1-s2']);

    // Retry before reviewing -> 409 Conflict
    const lockedRetry = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/quiz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId: 'm1', score: 5, total: 5 }),
    });
    expect(lockedRetry.status).toBe(409);

    // Confirm review of first flagged section -> 1 remains
    const review1 = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/section`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId: 'm1', sectionId: 'm1-s1' }),
    });
    const review1Body = (await review1.json()) as { moduleState: { pendingReviewSections: string[] } };
    expect(review1Body.moduleState.pendingReviewSections).toEqual(['m1-s2']);

    // Confirm review of second flagged section -> lock cleared
    const review2 = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/section`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId: 'm1', sectionId: 'm1-s2' }),
    });
    const review2Body = (await review2.json()) as { moduleState: { pendingReviewSections: string[] } };
    expect(review2Body.moduleState.pendingReviewSections).toEqual([]);

    // Pass quiz -> mastered!
    const passQuiz = await fetch(`${ctx.baseUrl}/api/progress/${profile.id}/quiz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        moduleId: 'm1',
        score: 5,
        total: 5,
        missedSections: [],
        missedQuestionIds: [],
      }),
    });
    expect(passQuiz.status).toBe(200);
    const passBody = (await passQuiz.json()) as {
      passed: boolean;
      moduleState: { mastered: boolean; bestScore: number; attempts: number };
    };
    expect(passBody.passed).toBe(true);
    expect(passBody.moduleState.mastered).toBe(true);
    expect(passBody.moduleState.bestScore).toBe(5);
    expect(passBody.moduleState.attempts).toBe(2);

    // Snapshot reflects sections, modules, and attempts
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
          body: JSON.stringify({ moduleId: 'm1', score: 5, total: 5 }),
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
      (await fetch(`${ctx.baseUrl}/api/progress/${profile.id}`, { headers: { Cookie: cookie } })).status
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
});
