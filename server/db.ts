import Database from "better-sqlite3";

const db = new Database(":memory:");

db.exec(`
  CREATE TABLE IF NOT EXISTS artworks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prompt TEXT NOT NULL,
    art TEXT NOT NULL,
    x INTEGER NOT NULL,
    y INTEGER NOT NULL,
    createdAt TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

export interface Artwork {
  id: number;
  prompt: string;
  art: string;
  x: number;
  y: number;
  createdAt: string;
}

export function saveArtwork(
  prompt: string,
  art: string,
  x: number,
  y: number
): Artwork {
  const stmt = db.prepare(
    "INSERT INTO artworks (prompt, art, x, y, createdAt) VALUES (?, ?, ?, ?, datetime('now')) RETURNING *"
  );
  return stmt.get(prompt, art, x, y) as Artwork;
}

export function getArtworks(): Artwork[] {
  const stmt = db.prepare("SELECT * FROM artworks ORDER BY createdAt ASC");
  return stmt.all() as Artwork[];
}

export default db;
