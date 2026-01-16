import Database from "better-sqlite3";

const db = new Database(":memory:");

// Create game_sessions table for storing battle history
db.exec(`
  CREATE TABLE IF NOT EXISTS game_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    playerCreature TEXT NOT NULL,
    enemyCreature TEXT NOT NULL,
    result TEXT NOT NULL,
    turns INTEGER NOT NULL,
    createdAt TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

export interface GameSession {
  id: number;
  playerCreature: string;
  enemyCreature: string;
  result: "won" | "lost" | "fled";
  turns: number;
  createdAt: string;
}

export function saveGameSession(
  playerCreature: string, 
  enemyCreature: string, 
  result: string, 
  turns: number
): GameSession {
  const stmt = db.prepare(
    "INSERT INTO game_sessions (playerCreature, enemyCreature, result, turns, createdAt) VALUES (?, ?, ?, ?, datetime('now')) RETURNING *"
  );
  return stmt.get(playerCreature, enemyCreature, result, turns) as GameSession;
}

export function getGameSessions(): GameSession[] {
  const stmt = db.prepare("SELECT * FROM game_sessions ORDER BY createdAt DESC LIMIT 10");
  return stmt.all() as GameSession[];
}

export default db;
