import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, requestJson } from './client';

describe('API client wrapper', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function mockFetch(status: number, body: unknown, ok = status >= 200 && status < 300) {
    return vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok,
      status,
      json: async () => body,
    } as Response);
  }

  it('calls profile and progress endpoints with expected payloads', async () => {
    const profile = {
      id: 'p1',
      name: 'Sam',
      avatar: 'rocket',
      color: '#6366f1',
      readingLevel: 'standard',
      includeCorporate: true,
      includeCoding: true,
      includeAntigravity: true,
      hasPin: false,
      createdAt: '2026-01-01',
    };

    mockFetch(200, { profiles: [profile] });
    expect(await api.listProfiles()).toEqual([profile]);

    mockFetch(201, { profile });
    expect(
      await api.createProfile({
        name: 'Sam',
        avatar: 'rocket',
        color: '#6366f1',
        readingLevel: 'standard',
        includeCorporate: true,
        includeCoding: true,
        includeAntigravity: true,
      })
    ).toEqual(profile);

    mockFetch(200, { valid: true });
    expect(await api.verifyPin('p1', '1234')).toBe(true);

    mockFetch(200, { profile });
    expect(await api.updateProfile('p1', { readingLevel: 'pro' })).toEqual(profile);

    mockFetch(200, { deleted: true });
    await expect(api.deleteProfile('p1')).resolves.toBeUndefined();

    mockFetch(200, { completedSections: {}, modules: {}, recentAttempts: [] });
    expect(await api.getProgress('p1')).toEqual({
      completedSections: {},
      modules: {},
      recentAttempts: [],
    });

    mockFetch(200, { moduleId: 'm1', completedSections: ['m1-s1'], moduleState: null });
    expect(await api.completeSection('p1', 'm1', 'm1-s1')).toEqual({
      moduleId: 'm1',
      completedSections: ['m1-s1'],
      moduleState: null,
    });

    mockFetch(200, {
      passed: true,
      score: 5,
      total: 5,
      variant: 'primary',
      details: [],
      moduleState: { moduleId: 'm1', mastered: true },
    });
    const quizRes = await api.submitQuiz('p1', {
      moduleId: 'm1',
      answers: { 'm1-q1': 0, 'm1-q2': 1, 'm1-q3': 2, 'm1-q4': 3, 'm1-q5': 0 },
    });
    expect(quizRes.passed).toBe(true);

    mockFetch(200, { summaries: [] });
    expect(await api.getFamilySummary()).toEqual([]);

    mockFetch(200, { attempts: [], total: 0, limit: 10, offset: 0 });
    expect(await api.getAttempts('p1', 10, 0)).toEqual({
      attempts: [],
      total: 0,
      limit: 10,
      offset: 0,
    });

    mockFetch(200, { dueReviews: [] });
    expect(await api.completeConceptReview('p1', 'm1', 'm1-s1')).toEqual({ dueReviews: [] });

    mockFetch(200, {
      imported: true,
      progress: { completedSections: {}, modules: {}, recentAttempts: [] },
    });
    expect((await api.importProgress('p1', { completedSections: {}, modules: {} })).imported).toBe(
      true
    );
  });

  it('throws server error messages or generic status fallback on failure', async () => {
    mockFetch(409, { error: 'Review first.' }, false);
    await expect(api.listProfiles()).rejects.toThrow('Review first.');

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => {
        throw new Error('not json');
      },
    } as unknown as Response);
    await expect(api.listProfiles()).rejects.toThrow('Request failed (502)');
  });

  it('encodes profile IDs, preserves Content-Type when merging headers, and attaches timeout signal', async () => {
    const fetchSpy = mockFetch(200, { completedSections: {}, modules: {}, recentAttempts: [] });
    await api.getProgress('prof/1?x=1');
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('/api/progress/prof%2F1%3Fx%3D1');
    expect(init?.credentials).toBe('same-origin');
    expect(init?.signal).toBeDefined();

    mockFetch(200, { ok: true });
    await api.logoutPinSession();

    const mergeSpy = mockFetch(200, { ok: true });
    mergeSpy.mockClear();
    await requestJson('/api/test', { headers: { 'X-Custom': 'yes' } });
    const mergedHeaders = mergeSpy.mock.calls[0][1]?.headers as Record<string, string>;
    expect(mergedHeaders['Content-Type']).toBe('application/json');
    expect(mergedHeaders['X-Custom']).toBe('yes');
  });
});
