import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createDatabase } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data', 'learnai.db');
const clientDistPath = path.resolve(__dirname, '../../client/dist');

const db = createDatabase(DB_PATH);
const app = createApp(db, { clientDistPath });

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`LearnAboutAI server listening on http://0.0.0.0:${PORT}`);
});

let shuttingDown = false;
function shutdown(signal: string): void {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}, shutting down LearnAboutAI server...`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
