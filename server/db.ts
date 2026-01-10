import Database from "better-sqlite3";

const db = new Database(":memory:");

// Create poems table
db.exec(`
  CREATE TABLE IF NOT EXISTS poems (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    topic TEXT NOT NULL,
    poem TEXT NOT NULL,
    createdAt TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

export interface Poem {
  id: number;
  topic: string;
  poem: string;
  createdAt: string;
}

export function savePoem(topic: string, poem: string): Poem {
  const stmt = db.prepare(
    "INSERT INTO poems (topic, poem, createdAt) VALUES (?, ?, datetime('now')) RETURNING *"
  );
  return stmt.get(topic, poem) as Poem;
}

export function getPoems(): Poem[] {
  const stmt = db.prepare("SELECT * FROM poems ORDER BY createdAt DESC");
  return stmt.all() as Poem[];
}

export default db;
