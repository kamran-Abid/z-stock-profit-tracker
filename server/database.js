import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function openDatabase(filename = process.env.DB_PATH || 'data/scenarios.db') {
  const path = resolve(filename);
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS scenarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      inputs TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
  return db;
}

export function listScenarios(db) {
  return db.prepare('SELECT id, name, inputs, created_at AS createdAt, updated_at AS updatedAt FROM scenarios ORDER BY updated_at DESC, id DESC')
    .all().map(parseScenario);
}

export function getScenario(db, id) {
  const row = db.prepare('SELECT id, name, inputs, created_at AS createdAt, updated_at AS updatedAt FROM scenarios WHERE id = ?').get(id);
  return row ? parseScenario(row) : null;
}

export function createScenario(db, name, inputs) {
  const result = db.prepare('INSERT INTO scenarios (name, inputs) VALUES (?, ?)').run(name.trim(), JSON.stringify(inputs));
  return getScenario(db, Number(result.lastInsertRowid));
}

export function updateScenario(db, id, name, inputs) {
  const result = db.prepare("UPDATE scenarios SET name = ?, inputs = ?, updated_at = datetime('now') WHERE id = ?")
    .run(name.trim(), JSON.stringify(inputs), id);
  return Number(result.changes) ? getScenario(db, id) : null;
}

export function deleteScenario(db, id) {
  return Number(db.prepare('DELETE FROM scenarios WHERE id = ?').run(id).changes) > 0;
}

function parseScenario(row) {
  return { ...row, inputs: JSON.parse(row.inputs) };
}
