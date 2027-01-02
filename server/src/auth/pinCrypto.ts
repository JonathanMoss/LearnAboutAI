import crypto from 'node:crypto';

const SCRYPT_HEX_RE = /^[0-9a-f]{64}$/i;
const PIN_RATE_WINDOW_MS = 60_000;
const PIN_RATE_MAX_FAILURES = 5;
const PIN_RATE_MAX_KEYS = 256;

export interface PinRateLimiter {
  check(key: string, nowMs?: number): { allowed: boolean; retryAfterSeconds: number };
  recordFailure(key: string, nowMs?: number): void;
  reset(key: string): void;
}

function scryptAsync(pin: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(pin, salt, 32, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(derivedKey);
    });
  });
}

export function createPinRateLimiter(
  maxFailures = PIN_RATE_MAX_FAILURES,
  windowMs = PIN_RATE_WINDOW_MS
): PinRateLimiter {
  const attempts = new Map<string, number[]>();

  const prune = (key: string, nowMs: number): number[] => {
    const list = attempts.get(key) ?? [];
    const recent = list.filter((ts) => nowMs - ts < windowMs);
    if (recent.length === 0) {
      attempts.delete(key);
    } else {
      attempts.set(key, recent);
    }
    return recent;
  };

  return {
    check(key: string, nowMs = Date.now()) {
      const recent = prune(key, nowMs);
      if (recent.length < maxFailures) {
        return { allowed: true, retryAfterSeconds: 0 };
      }
      const oldest = recent[0];
      const remainingMs = Math.max(1000, windowMs - (nowMs - oldest));
      return { allowed: false, retryAfterSeconds: Math.ceil(remainingMs / 1000) };
    },
    recordFailure(key: string, nowMs = Date.now()) {
      if (!attempts.has(key) && attempts.size >= PIN_RATE_MAX_KEYS) {
        const firstKey = attempts.keys().next().value;
        if (firstKey !== undefined) attempts.delete(firstKey);
      }
      const recent = prune(key, nowMs);
      recent.push(nowMs);
      attempts.set(key, recent);
    },
    reset(key: string) {
      attempts.delete(key);
    },
  };
}

export async function hashPin(pin: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scryptAsync(pin, salt);
  return `${salt}:${derived.toString('hex')}`;
}

export async function verifyPinHash(pin: string, stored: string): Promise<boolean> {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !SCRYPT_HEX_RE.test(keyHex)) return false;
  const derived = await scryptAsync(pin, salt);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}
