import Database from "better-sqlite3";

const db = new Database(":memory:");

// Create tweets table with all engagement stats, retweet and reply references
db.exec(`
  CREATE TABLE IF NOT EXISTS tweets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    displayName TEXT NOT NULL,
    content TEXT,
    likes INTEGER DEFAULT 0,
    retweets INTEGER DEFAULT 0,
    replies INTEGER DEFAULT 0,
    views INTEGER DEFAULT 0,
    retweetOfId INTEGER DEFAULT NULL,
    replyToId INTEGER DEFAULT NULL,
    createdAt TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (retweetOfId) REFERENCES tweets(id),
    FOREIGN KEY (replyToId) REFERENCES tweets(id)
  )
`);

// Seed realistic tweets with engagement stats
db.exec(`
  INSERT INTO tweets (username, displayName, content, likes, retweets, replies, views, createdAt) VALUES
  ('elonmusk', 'Elon Musk', 'Just mass-produced the 100 millionth Tesla. Wild times. 🚗⚡', 142847, 28453, 8921, 4521000, datetime('now', '-2 hours')),
  ('naval', 'Naval', 'Specific knowledge is found by pursuing your genuine curiosity and passion rather than whatever is hot right now.', 34521, 12453, 1892, 892000, datetime('now', '-4 hours')),
  ('paulg', 'Paul Graham', 'The best founders are those who can hold two contradictory ideas in their head at once and still function.', 28934, 8921, 2341, 672000, datetime('now', '-6 hours')),
  ('levelsio', 'Pieter Levels', 'Just shipped another feature at 3am. Sleep is overrated when you''re building. 🚀', 15432, 3892, 892, 245000, datetime('now', '-8 hours')),
  ('dhh', 'DHH', 'Ruby is still beautiful after all these years. Fight me.', 8745, 1567, 423, 156000, datetime('now', '-12 hours')),
  ('karpathy', 'Andrej Karpathy', 'The most underrated skill in AI: the ability to clearly explain complex concepts to non-technical people.', 52341, 18923, 3421, 1230000, datetime('now', '-1 day')),
  ('sama', 'Sam Altman', 'The future is going to be so different from what we imagine today. Stay curious.', 89234, 24521, 5892, 2340000, datetime('now', '-1 day')),
  ('ID_AA_Carmack', 'John Carmack', 'Spent the weekend optimizing a single function. Got it from 2ms to 0.3ms. This is what makes me happy.', 21456, 6234, 1234, 423000, datetime('now', '-2 days'))
`);

export interface Tweet {
  id: number;
  username: string;
  displayName: string;
  content: string | null;
  likes: number;
  retweets: number;
  replies: number;
  views: number;
  retweetOfId: number | null;
  replyToId: number | null;
  createdAt: string;
}

export interface TweetWithRelations extends Tweet {
  originalTweet?: Tweet | null;  // For retweets
  parentTweet?: Tweet | null;    // For replies
}

export function createTweet(username: string, displayName: string, content: string): Tweet {
  const stmt = db.prepare(
    "INSERT INTO tweets (username, displayName, content, createdAt) VALUES (?, ?, ?, datetime('now')) RETURNING *"
  );
  return stmt.get(username, displayName, content) as Tweet;
}

export function getTweets(): TweetWithRelations[] {
  const tweets = db.prepare("SELECT * FROM tweets ORDER BY createdAt DESC").all() as Tweet[];
  
  // For each tweet, fetch related tweets (retweet original or reply parent)
  return tweets.map(tweet => {
    const result: TweetWithRelations = { ...tweet, originalTweet: null, parentTweet: null };
    
    if (tweet.retweetOfId) {
      const originalTweet = db.prepare("SELECT * FROM tweets WHERE id = ?").get(tweet.retweetOfId) as Tweet | undefined;
      result.originalTweet = originalTweet || null;
    }
    
    if (tweet.replyToId) {
      const parentTweet = db.prepare("SELECT * FROM tweets WHERE id = ?").get(tweet.replyToId) as Tweet | undefined;
      result.parentTweet = parentTweet || null;
    }
    
    return result;
  });
}

export function getTweetById(id: number): Tweet | null {
  const stmt = db.prepare("SELECT * FROM tweets WHERE id = ?");
  return stmt.get(id) as Tweet | null;
}

export function likeTweet(id: number): Tweet | null {
  const stmt = db.prepare("UPDATE tweets SET likes = likes + 1 WHERE id = ? RETURNING *");
  return stmt.get(id) as Tweet | null;
}

export function unlikeTweet(id: number): Tweet | null {
  const stmt = db.prepare("UPDATE tweets SET likes = MAX(0, likes - 1) WHERE id = ? RETURNING *");
  return stmt.get(id) as Tweet | null;
}

// Create a retweet - this creates a new tweet entry referencing the original
export function createRetweet(username: string, displayName: string, originalTweetId: number): TweetWithRelations | null {
  // Check if already retweeted by this user
  const existing = db.prepare(
    "SELECT * FROM tweets WHERE username = ? AND retweetOfId = ?"
  ).get(username, originalTweetId) as Tweet | undefined;
  
  if (existing) {
    return null; // Already retweeted
  }
  
  // Increment retweet count on original
  db.prepare("UPDATE tweets SET retweets = retweets + 1 WHERE id = ?").run(originalTweetId);
  
  // Create the retweet entry
  const stmt = db.prepare(
    "INSERT INTO tweets (username, displayName, content, retweetOfId, createdAt) VALUES (?, ?, NULL, ?, datetime('now')) RETURNING *"
  );
  const retweet = stmt.get(username, displayName, originalTweetId) as Tweet;
  
  // Fetch original tweet to return with it
  const originalTweet = getTweetById(originalTweetId);
  
  return { ...retweet, originalTweet, parentTweet: null };
}

// Remove a retweet
export function removeRetweet(username: string, originalTweetId: number): boolean {
  const existing = db.prepare(
    "SELECT id FROM tweets WHERE username = ? AND retweetOfId = ?"
  ).get(username, originalTweetId) as { id: number } | undefined;
  
  if (!existing) {
    return false;
  }
  
  // Delete the retweet
  db.prepare("DELETE FROM tweets WHERE id = ?").run(existing.id);
  
  // Decrement retweet count on original
  db.prepare("UPDATE tweets SET retweets = MAX(0, retweets - 1) WHERE id = ?").run(originalTweetId);
  
  return true;
}

// Check if a user has retweeted a specific tweet
export function hasUserRetweeted(username: string, originalTweetId: number): boolean {
  const existing = db.prepare(
    "SELECT id FROM tweets WHERE username = ? AND retweetOfId = ?"
  ).get(username, originalTweetId);
  return !!existing;
}

// Create a reply to a tweet
export function createReply(username: string, displayName: string, content: string, parentTweetId: number): TweetWithRelations | null {
  // Increment reply count on parent tweet
  db.prepare("UPDATE tweets SET replies = replies + 1 WHERE id = ?").run(parentTweetId);
  
  // Create the reply entry
  const stmt = db.prepare(
    "INSERT INTO tweets (username, displayName, content, replyToId, createdAt) VALUES (?, ?, ?, ?, datetime('now')) RETURNING *"
  );
  const reply = stmt.get(username, displayName, content, parentTweetId) as Tweet;
  
  // Fetch parent tweet to return with it
  const parentTweet = getTweetById(parentTweetId);
  
  return { ...reply, originalTweet: null, parentTweet };
}

// Get replies to a specific tweet
export function getReplies(tweetId: number): TweetWithRelations[] {
  const replies = db.prepare("SELECT * FROM tweets WHERE replyToId = ? ORDER BY createdAt ASC").all(tweetId) as Tweet[];
  return replies.map(reply => ({ ...reply, originalTweet: null, parentTweet: null }));
}

export function incrementViews(id: number): Tweet | null {
  const stmt = db.prepare("UPDATE tweets SET views = views + 1 WHERE id = ? RETURNING *");
  return stmt.get(id) as Tweet | null;
}

export default db;
