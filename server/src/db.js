import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import { STATUSES } from './config.js';

export function openDatabase({ dbPath, adminUser, adminPassword }) {
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL');

  const statusList = STATUSES.map((s) => `'${s}'`).join(', ');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY,
      username      TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS equipment (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
      type       TEXT NOT NULL CHECK (length(type) BETWEEN 1 AND 50),
      status     TEXT NOT NULL CHECK (status IN (${statusList})),
      version    INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);

  // Create the first account only if it does not exist yet.
  db.prepare('INSERT OR IGNORE INTO users (username, password_hash) VALUES (?, ?)')
    .run(adminUser, bcrypt.hashSync(adminPassword, 10));

  return db;
}
