import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { createDatabase } from '../db.js';
import { createPinRateLimiter, hashPin, verifyPinHash } from './profiles.js';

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

describe('PIN hashing & rate limiter helpers', () => {
  it('hashes and verifies 4-digit PINs safely', () => {
    const stored = hashPin('4291');
    expect(verifyPinHash('4291', stored)).toBe(true);
    expect(verifyPinHash('0000', stored)).toBe(false);
    expect(verifyPinHash('4291', 'malformed')).toBe(false);
    expect(verifyPinHash('4291', ':nothex')).toBe(false);
    expect(verifyPinHash('4291', 'salt:zzzz')).toBe(false);
  });

  it('enforces bounded sliding-window rate limiting', () => {
    const limiter = createPinRateLimiter(2, 10_000);
    expect(limiter.check('p1', 1000).allowed).toBe(true);
    limiter.recordFailure('p1', 1000);
    limiter.recordFailure('p1', 2000);
    const blocked = limiter.check('p1', 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(8);

    // Window expires after 10s
    expect(limiter.check('p1', 12_000).allowed).toBe(true);

    // Reset clears failures
    limiter.recordFailure('p1', 12_000);
    limiter.reset('p1');
    expect(limiter.check('p1', 12_001).allowed).toBe(true);

    // Evicts oldest key when exceeding cap
    for (let i = 0; i < 260; i++) {
      limiter.recordFailure(`k-${i}`, 20_000);
    }
    expect(limiter.check('k-0', 20_001).allowed).toBe(true);
  });
});

describe('/api/profiles integration', () => {
  let ctx: Awaited<ReturnType<typeof startTestServer>> | null = null;

  afterEach(async () => {
    if (ctx) {
      await ctx.close();
      ctx = null;
    }
  });

  it('handles full profile CRUD, validation, PIN verification, rate limits, and never leaks pin_hash', async () => {
    ctx = await startTestServer();

    // Empty list
    const emptyRes = await fetch(`${ctx.baseUrl}/api/profiles`);
    expect(emptyRes.status).toBe(200);
    expect(await emptyRes.json()).toEqual({ profiles: [] });

    // Validation errors
    const badName = await fetch(`${ctx.baseUrl}/api/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '   ' }),
    });
    expect(badName.status).toBe(400);

    const badPin = await fetch(`${ctx.baseUrl}/api/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Alex', pin: '12a4' }),
    });
    expect(badPin.status).toBe(400);

    // Create profile with PIN & custom fields
    const createRes = await fetch(`${ctx.baseUrl}/api/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alex',
        avatar: 'fox',
        color: '#10b981',
        readingLevel: 'explorer',
        includeCorporate: false,
        includeCoding: true,
        includeAntigravity: false,
        pin: '1357',
      }),
    });
    expect(createRes.status).toBe(201);
    const { profile } = (await createRes.json()) as { profile: Record<string, unknown> };
    expect(profile.name).toBe('Alex');
    expect(profile.hasPin).toBe(true);
    expect(profile.includeCorporate).toBe(false);
    expect(profile.includeAntigravity).toBe(false);
    expect('pin_hash' in profile).toBe(false);

    // Verify PIN success & failure + rate limit
    const okPin = await fetch(`${ctx.baseUrl}/api/profiles/${profile.id}/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '1357' }),
    });
    expect(await okPin.json()).toEqual({ valid: true });

    for (let i = 0; i < 5; i++) {
      const failPin = await fetch(`${ctx.baseUrl}/api/profiles/${profile.id}/verify-pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: '9999' }),
      });
      expect(failPin.status).toBe(200);
      expect(await failPin.json()).toEqual({ valid: false });
    }

    const throttled = await fetch(`${ctx.baseUrl}/api/profiles/${profile.id}/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '1357' }),
    });
    expect(throttled.status).toBe(429);

    // Patch invalid PIN rejected
    const badPatchPin = await fetch(`${ctx.baseUrl}/api/profiles/${profile.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '12' }),
    });
    expect(badPatchPin.status).toBe(400);

    // Patch profile & clear PIN
    const patchRes = await fetch(`${ctx.baseUrl}/api/profiles/${profile.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alex Updated',
        readingLevel: 'pro',
        includeCorporate: true,
        includeCoding: false,
        includeAntigravity: true,
        clearPin: true,
      }),
    });
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as { profile: Record<string, unknown> };
    expect(patched.profile.name).toBe('Alex Updated');
    expect(patched.profile.hasPin).toBe(false);
    expect(patched.profile.readingLevel).toBe('pro');

    // PIN-less verify returns valid: true
    const pinlessVerify = await fetch(`${ctx.baseUrl}/api/profiles/${profile.id}/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '' }),
    });
    expect(await pinlessVerify.json()).toEqual({ valid: true });

    // Patch new PIN
    const setNewPin = await fetch(`${ctx.baseUrl}/api/profiles/${profile.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '2468' }),
    });
    expect(setNewPin.status).toBe(200);

    // Delete & 404 checks
    const delRes = await fetch(`${ctx.baseUrl}/api/profiles/${profile.id}`, { method: 'DELETE' });
    expect(delRes.status).toBe(200);
    expect(await delRes.json()).toEqual({ deleted: true });

    const missingGet = await fetch(`${ctx.baseUrl}/api/profiles/${profile.id}/verify-pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '2468' }),
    });
    expect(missingGet.status).toBe(404);

    const missingPatch = await fetch(`${ctx.baseUrl}/api/profiles/missing`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'X' }),
    });
    expect(missingPatch.status).toBe(404);

    const missingDel = await fetch(`${ctx.baseUrl}/api/profiles/missing`, { method: 'DELETE' });
    expect(missingDel.status).toBe(404);
  });
});
