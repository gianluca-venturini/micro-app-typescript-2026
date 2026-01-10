import Database from "better-sqlite3";

const db = new Database(":memory:");

// Create tweets table
db.exec(`
  CREATE TABLE IF NOT EXISTS tweets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    content TEXT NOT NULL,
    replyToId INTEGER,
    replies INTEGER NOT NULL DEFAULT 0,
    retweets INTEGER NOT NULL DEFAULT 0,
    likes INTEGER NOT NULL DEFAULT 0,
    views INTEGER NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (replyToId) REFERENCES tweets(id)
  )
`);

export interface Tweet {
  id: number;
  username: string;
  content: string;
  replyToId: number | null;
  replyToUsername?: string;
  replies: number;
  retweets: number;
  likes: number;
  views: number;
  createdAt: string;
}

export function saveTweet(username: string, content: string, replyToId?: number): Tweet {
  const stmt = db.prepare(
    "INSERT INTO tweets (username, content, replyToId, createdAt) VALUES (?, ?, ?, datetime('now')) RETURNING *"
  );
  const tweet = stmt.get(username, content, replyToId ?? null) as Tweet;
  
  // If this is a reply, increment the reply count on the parent tweet
  if (replyToId) {
    incrementStat(replyToId, "replies");
  }
  
  return tweet;
}

export function getTweets(): Tweet[] {
  // Get tweets with the username of the tweet they're replying to
  const stmt = db.prepare(`
    SELECT t.*, parent.username as replyToUsername
    FROM tweets t
    LEFT JOIN tweets parent ON t.replyToId = parent.id
    ORDER BY t.createdAt DESC
  `);
  return stmt.all() as Tweet[];
}

export function getTweetById(id: number): Tweet | null {
  const stmt = db.prepare(`
    SELECT t.*, parent.username as replyToUsername
    FROM tweets t
    LEFT JOIN tweets parent ON t.replyToId = parent.id
    WHERE t.id = ?
  `);
  return stmt.get(id) as Tweet | null;
}

export function incrementStat(tweetId: number, stat: "replies" | "retweets" | "likes" | "views"): Tweet | null {
  const stmt = db.prepare(`UPDATE tweets SET ${stat} = ${stat} + 1 WHERE id = ? RETURNING *`);
  return stmt.get(tweetId) as Tweet | null;
}

export function incrementViews(tweetIds: number[]): void {
  if (tweetIds.length === 0) return;
  const placeholders = tweetIds.map(() => "?").join(",");
  const stmt = db.prepare(`UPDATE tweets SET views = views + 1 WHERE id IN (${placeholders})`);
  stmt.run(...tweetIds);
}

export default db;
