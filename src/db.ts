import Database from "better-sqlite3";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = join(__dirname, "..", "translations.db");

const db = new Database(dbPath);

db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS translations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source_channel_id TEXT NOT NULL,
    target_channel_id TEXT NOT NULL,
    target_language TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

db.exec(`
  CREATE UNIQUE INDEX IF NOT EXISTS idx_source_channel
  ON translations (source_channel_id)
`);

export interface Translation {
  id: number;
  source_channel_id: string;
  target_channel_id: string;
  target_language: string;
  created_at: string;
}

const insertStmt = db.prepare(
  `INSERT OR REPLACE INTO translations (source_channel_id, target_channel_id, target_language)
   VALUES (?, ?, ?)`
);

const deleteStmt = db.prepare(
  `DELETE FROM translations WHERE source_channel_id = ?`
);

const findBySourceStmt = db.prepare(
  `SELECT * FROM translations WHERE source_channel_id = ?`
);

const listStmt = db.prepare(`SELECT * FROM translations ORDER BY created_at`);

export function addTranslation(
  sourceChannelId: string,
  targetChannelId: string,
  targetLanguage: string
): void {
  insertStmt.run(sourceChannelId, targetChannelId, targetLanguage);
}

export function removeTranslation(sourceChannelId: string): boolean {
  const result = deleteStmt.run(sourceChannelId);
  return result.changes > 0;
}

export function findTranslationBySource(
  sourceChannelId: string
): Translation | undefined {
  return findBySourceStmt.get(sourceChannelId) as Translation | undefined;
}

export function listTranslations(): Translation[] {
  return listStmt.all() as Translation[];
}

export function closeDb(): void {
  db.close();
}
