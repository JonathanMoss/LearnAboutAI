import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { getLlmStatus } from './llm/provider.js';
import { createProfilesRouter, type PinRateLimiter } from './routes/profiles.js';
import { createProgressRouter } from './routes/progress.js';

export interface CreateAppOptions {
  clientDistPath?: string;
  pinRateLimiter?: PinRateLimiter;
}

function isMalformedJsonError(err: unknown): boolean {
  if (!(err instanceof SyntaxError)) return false;
  const status = (err as { status?: unknown }).status;
  return status === 400;
}

export function createApp(db: DatabaseSync, options: CreateAppOptions = {}): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      node: process.version,
      llm: getLlmStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/profiles', createProfilesRouter(db, options.pinRateLimiter));
  app.use('/api/progress', createProgressRouter(db));

  if (options.clientDistPath && fs.existsSync(options.clientDistPath)) {
    const distPath = options.clientDistPath;
    app.use(express.static(distPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found.' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (isMalformedJsonError(err)) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
