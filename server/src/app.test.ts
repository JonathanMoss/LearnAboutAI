import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { createDatabase } from './db.js';

describe('Express app middleware, security headers & error handling', () => {
  const cleanups: Array<() => Promise<void>> = [];

  afterEach(async () => {
    while (cleanups.length > 0) {
      await cleanups.pop()!();
    }
  });

  async function bootApp(clientDistPath?: string) {
    const db = createDatabase(':memory:');
    const app = createApp(db, { clientDistPath });
    const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const port = (server.address() as AddressInfo).port;
    let closed = false;
    cleanups.push(async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      if (!closed) db.close();
    });
    return {
      baseUrl: `http://127.0.0.1:${port}`,
      closeDb: () => {
        closed = true;
        db.close();
      },
    };
  }

  it('serves /api/health with security headers, handles 404, 400 malformed JSON, and 500 errors cleanly', async () => {
    const { baseUrl, closeDb } = await bootApp();

    const health = await fetch(`${baseUrl}/api/health`);
    expect(health.status).toBe(200);
    expect(health.headers.get('x-content-type-options')).toBe('nosniff');
    expect(health.headers.get('x-frame-options')).toBe('DENY');
    expect(health.headers.get('x-powered-by')).toBeNull();
    const csp = health.headers.get('content-security-policy');
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    const healthJson = (await health.json()) as { status: string };
    expect(healthJson.status).toBe('ok');

    const malformed = await fetch(`${baseUrl}/api/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    });
    expect(malformed.status).toBe(400);
    expect(await malformed.json()).toEqual({ error: 'Invalid JSON request body.' });

    const notFound = await fetch(`${baseUrl}/api/unknown-route`);
    expect(notFound.status).toBe(404);
    expect(await notFound.json()).toEqual({ error: 'Not found.' });

    // Closing DB causes synchronous repository error -> triggers 500 handler
    closeDb();
    const err500 = await fetch(`${baseUrl}/api/profiles`);
    expect(err500.status).toBe(500);
    expect(await err500.json()).toEqual({ error: 'Internal server error.' });
  });

  it('serves static SPA fallback while keeping unknown /api/* routes as JSON 404', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'learnai-spa-'));
    fs.mkdirSync(path.join(tmpDir, 'assets'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'index.html'),
      '<!doctype html><html><body>SPA OK</body></html>'
    );
    fs.writeFileSync(path.join(tmpDir, 'assets', 'app-hash123.js'), 'console.log("ok");');
    cleanups.push(async () => fs.rmSync(tmpDir, { recursive: true, force: true }));

    const { baseUrl } = await bootApp(tmpDir);
    const spa = await fetch(`${baseUrl}/modules/m1`);
    expect(spa.status).toBe(200);
    expect(spa.headers.get('cache-control')).toBe('no-cache');
    expect(await spa.text()).toContain('SPA OK');

    const htmlDirect = await fetch(`${baseUrl}/index.html`);
    expect(htmlDirect.status).toBe(200);
    expect(htmlDirect.headers.get('cache-control')).toBe('no-cache');

    const asset = await fetch(`${baseUrl}/assets/app-hash123.js`);
    expect(asset.status).toBe(200);
    expect(asset.headers.get('cache-control')).toContain('immutable');
    expect(asset.headers.get('cache-control')).toContain('max-age=31536000');

    const apiMissing = await fetch(`${baseUrl}/api/does-not-exist`);
    expect(apiMissing.status).toBe(404);
    expect(await apiMissing.json()).toEqual({ error: 'Not found.' });
  });
});
