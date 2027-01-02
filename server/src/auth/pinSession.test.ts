import { describe, expect, it } from 'vitest';
import { PIN_SESSION_COOKIE, createPinSessionManager } from './pinSession.js';

describe('pinSessionManager', () => {
  it('issues and verifies HMAC-signed session cookies bound to profileId and TTL', () => {
    const manager = createPinSessionManager({ secret: 'test-secret-key', ttlMs: 60_000 });
    const now = 1_700_000_000_000;
    const cookieHeader = manager.issueCookie('profile-1', now);

    expect(cookieHeader).toContain(`${PIN_SESSION_COOKIE}=`);
    expect(cookieHeader).toContain('HttpOnly');
    expect(cookieHeader).toContain('SameSite=Lax');
    expect(cookieHeader).toContain('Path=/api');
    expect(cookieHeader).toContain('Max-Age=60');

    const pair = cookieHeader.split(';')[0];
    const token = manager.parseCookieHeader(`other=1; ${pair}; foo=bar`);
    expect(token).not.toBeNull();
    expect(manager.verifyToken(token, 'profile-1', now + 1000)).toBe(true);
    expect(manager.verifyToken(token, 'profile-2', now + 1000)).toBe(false);
    expect(manager.verifyToken(token, 'profile-1', now + 60_001)).toBe(false);
  });

  it('rejects tampered, malformed, or missing tokens and clears cookie safely', () => {
    const manager = createPinSessionManager({ secret: 'test-secret-key' });
    const otherManager = createPinSessionManager({ secret: 'different-secret' });
    const now = 1_700_000_000_000;
    const token = manager.parseCookieHeader(manager.issueCookie('p1', now).split(';')[0])!;

    expect(manager.verifyToken(null, 'p1', now)).toBe(false);
    expect(manager.verifyToken('', 'p1', now)).toBe(false);
    expect(manager.verifyToken('no-dot-here', 'p1', now)).toBe(false);
    expect(manager.verifyToken(`${token}x`, 'p1', now)).toBe(false);
    expect(otherManager.verifyToken(token, 'p1', now)).toBe(false);
    expect(manager.parseCookieHeader(undefined)).toBeNull();
    expect(manager.parseCookieHeader('foo=bar')).toBeNull();

    const cleared = manager.clearCookie();
    expect(cleared).toContain(`${PIN_SESSION_COOKIE}=;`);
    expect(cleared).toContain('Max-Age=0');
  });
});
