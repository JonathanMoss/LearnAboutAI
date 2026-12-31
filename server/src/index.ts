import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { profilesRouter } from './routes/profiles.js';
import { progressRouter } from './routes/progress.js';
import { getLlmStatus } from './llm/provider.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    node: process.version,
    llm: getLlmStatus(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/profiles', profilesRouter);
app.use('/api/progress', progressRouter);

// Serve built React frontend in production
const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      next();
      return;
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`LearnAboutAI server listening on http://0.0.0.0:${PORT}`);
});
