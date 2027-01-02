import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { type PinSessionManager, createPinSessionManager } from './auth/pinSession.js';
import { getLlmStatus } from './llm/provider.js';
import { createProfilesRepo } from './repositories/profilesRepo.js';
import { createProgressRepo } from './repositories/progressRepo.js';
import { createReviewsRepo } from './repositories/reviewsRepo.js';
import { type PinRateLimiter, createProfilesRouter } from './routes/profiles.js';
import { createProgressRouter } from './routes/progress.js';

export interface CreateAppOptions {
  clientDistPath?: string;
  pinRateLimiter?: PinRateLimiter;
  pinSessionManager?: PinSessionManager;
}

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

function isMalformedJsonError(err: unknown): boolean {
  if (!(err instanceof SyntaxError)) return false;
  const status = (err as { status?: unknown }).status;
  return status === 400;
}

export function createApp(db: DatabaseSync, options: CreateAppOptions = {}): Express {
  const app = express();
  const sessions = options.pinSessionManager ?? createPinSessionManager();

  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy', CONTENT_SECURITY_POLICY);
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

  const profilesRepo = createProfilesRepo(db);
  const progressRepo = createProgressRepo(db);
  const reviewsRepo = createReviewsRepo(db);

  app.use(
    '/api/profiles',
    createProfilesRouter(profilesRepo, options.pinRateLimiter, sessions, progressRepo, reviewsRepo)
  );
  app.use(
    '/api/progress',
    createProgressRouter(db, profilesRepo, progressRepo, sessions, reviewsRepo)
  );

  if (options.clientDistPath && fs.existsSync(options.clientDistPath)) {
    const distPath = options.clientDistPath;
    const assetsPath = path.join(distPath, 'assets');
    if (fs.existsSync(assetsPath)) {
      app.use('/assets', express.static(assetsPath, { immutable: true, maxAge: '1y' }));
    }
    app.use(
      express.static(distPath, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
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
