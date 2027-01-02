import path from 'node:path';
import { backupDatabase, createDatabase } from '../db.js';

function formatTimestamp(date: Date): string {
  return date.toISOString().replace(/[:.]/g, '-').slice(0, 19);
}

const dbPath = process.env.DB_PATH || path.join(process.cwd(), 'data', 'learnai.db');
const defaultDest = path.join(
  path.dirname(dbPath),
  `learnai-backup-${formatTimestamp(new Date())}.db`
);
const destPath = process.argv[2] || defaultDest;

const db = createDatabase(dbPath);
try {
  backupDatabase(db, destPath);
  console.log(`WAL-safe SQLite backup written to: ${destPath}`);
} finally {
  db.close();
}
