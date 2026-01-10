import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";

interface Tweet {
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

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
  return match ? decodeURIComponent(match[2]) : null;
}

function setCookie(name: string, value: string, days: number = 365) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/`;
}

export default function App() {
  const [username, setUsername] = useState<string | null>(null);
  const [usernameInput, setUsernameInput] = useState("");
  const [tweetContent, setTweetContent] = useState("");
  const [tweets, setTweets] = useState<Tweet[]>([]);
  const [posting, setPosting] = useState(false);
  const [likedTweets, setLikedTweets] = useState<Set<number>>(new Set());
  const [retweetedTweets, setRetweetedTweets] = useState<Set<number>>(new Set());
  const [replyingTo, setReplyingTo] = useState<Tweet | null>(null);
  const viewedTweetsRef = useRef<Set<number>>(new Set());
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const savedUsername = getCookie("twitter_username");
    if (savedUsername) {
      setUsername(savedUsername);
    }
    loadTweets();

    // Poll for new tweets every 3 seconds
    const interval = setInterval(loadTweets, 3000);
    return () => clearInterval(interval);
  }, []);

  async function loadTweets() {
    try {
      const data = await trpc.getTweets.query();
      setTweets(data);
      
      // Track views for tweets we haven't seen yet
      const newTweetIds = data
        .filter((t) => !viewedTweetsRef.current.has(t.id))
        .map((t) => t.id);
      
      if (newTweetIds.length > 0) {
        newTweetIds.forEach((id) => viewedTweetsRef.current.add(id));
        trpc.trackViews.mutate({ tweetIds: newTweetIds }).catch(console.error);
      }
    } catch (error) {
      console.error("Failed to load tweets:", error);
    }
  }

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!usernameInput.trim()) return;
    const trimmedUsername = usernameInput.trim();
    setCookie("twitter_username", trimmedUsername);
    setUsername(trimmedUsername);
  }

  function handleLogout() {
    document.cookie = "twitter_username=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    setUsername(null);
    setUsernameInput("");
  }

  async function handlePostTweet(e: React.FormEvent) {
    e.preventDefault();
    if (!tweetContent.trim() || !username) return;
    setPosting(true);
    try {
      await trpc.createTweet.mutate({
        username,
        content: tweetContent.trim(),
        replyToId: replyingTo?.id,
      });
      setTweetContent("");
      setReplyingTo(null);
      await loadTweets();
    } catch (error) {
      console.error("Failed to post tweet:", error);
    } finally {
      setPosting(false);
    }
  }

  async function handleLike(tweetId: number) {
    if (likedTweets.has(tweetId)) return;
    setLikedTweets((prev) => new Set(prev).add(tweetId));
    // Optimistic update
    setTweets((prev) =>
      prev.map((t) => (t.id === tweetId ? { ...t, likes: t.likes + 1 } : t))
    );
    try {
      await trpc.likeTweet.mutate({ tweetId });
    } catch (error) {
      console.error("Failed to like tweet:", error);
      // Revert on error
      setLikedTweets((prev) => {
        const next = new Set(prev);
        next.delete(tweetId);
        return next;
      });
      setTweets((prev) =>
        prev.map((t) => (t.id === tweetId ? { ...t, likes: t.likes - 1 } : t))
      );
    }
  }

  async function handleRetweet(tweetId: number) {
    if (retweetedTweets.has(tweetId)) return;
    setRetweetedTweets((prev) => new Set(prev).add(tweetId));
    // Optimistic update
    setTweets((prev) =>
      prev.map((t) => (t.id === tweetId ? { ...t, retweets: t.retweets + 1 } : t))
    );
    try {
      await trpc.retweetTweet.mutate({ tweetId });
    } catch (error) {
      console.error("Failed to retweet:", error);
      // Revert on error
      setRetweetedTweets((prev) => {
        const next = new Set(prev);
        next.delete(tweetId);
        return next;
      });
      setTweets((prev) =>
        prev.map((t) => (t.id === tweetId ? { ...t, retweets: t.retweets - 1 } : t))
      );
    }
  }

  function handleReply(tweet: Tweet) {
    setReplyingTo(tweet);
    // Focus the textarea and scroll to it
    setTimeout(() => {
      textareaRef.current?.focus();
      textareaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  }

  function cancelReply() {
    setReplyingTo(null);
  }

  function formatTime(dateString: string): string {
    const date = new Date(dateString + "Z");
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  function formatCount(count: number): string {
    if (count === 0) return "";
    if (count < 1000) return count.toString();
    if (count < 1000000) return (count / 1000).toFixed(1).replace(/\.0$/, "") + "K";
    return (count / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
  }

  // Generate consistent color based on username
  function getAvatarColor(name: string): string {
    const colors = [
      "from-rose-500 to-pink-600",
      "from-violet-500 to-purple-600",
      "from-blue-500 to-indigo-600",
      "from-cyan-500 to-teal-600",
      "from-emerald-500 to-green-600",
      "from-amber-500 to-orange-600",
      "from-red-500 to-rose-600",
      "from-fuchsia-500 to-pink-600",
    ];
    const index = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[index % colors.length];
  }

  // Check if tweet is a reply to the tweet above it in the feed (for thread visualization)
  function isThreadContinuation(tweet: Tweet, index: number): boolean {
    if (!tweet.replyToId || index === 0) return false;
    const previousTweet = tweets[index - 1];
    return previousTweet && previousTweet.id === tweet.replyToId;
  }

  // Get parent tweet for a reply
  function getParentTweet(replyToId: number | null): Tweet | undefined {
    if (!replyToId) return undefined;
    return tweets.find((t) => t.id === replyToId);
  }

  // Login screen
  if (!username) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-full max-w-md px-8">
          <div className="text-center mb-12">
            <svg viewBox="0 0 24 24" className="w-16 h-16 mx-auto mb-8 fill-current text-sky-500">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            <h1 className="text-3xl font-bold text-white mb-2">Join the conversation</h1>
            <p className="text-zinc-500">Enter your username to get started</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <input
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="Username"
                autoFocus
                className="w-full px-4 py-4 bg-transparent border border-zinc-700 rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 text-lg"
              />
            </div>
            <Button
              type="submit"
              disabled={!usernameInput.trim()}
              className="w-full py-6 bg-white hover:bg-zinc-200 text-black font-bold text-lg rounded-full disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Sign in
            </Button>
          </form>
        </div>
      </div>
    );
  }

  // Main Twitter UI
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-2xl mx-auto border-x border-zinc-800 min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-10 bg-black/80 backdrop-blur-md border-b border-zinc-800">
          <div className="flex items-center justify-between px-4 py-3">
            <h1 className="text-xl font-bold">Home</h1>
            <div className="flex items-center gap-3">
              <span className="text-zinc-400 text-sm">@{username}</span>
              <button
                onClick={handleLogout}
                className="text-zinc-500 hover:text-red-500 text-sm transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        {/* Compose Tweet */}
        <form onSubmit={handlePostTweet} className="border-b border-zinc-800 px-4 py-3">
          {/* Replying to indicator */}
          {replyingTo && (
            <div className="flex items-center gap-2 mb-3 ml-13">
              <span className="text-zinc-500 text-sm">
                Replying to <span className="text-sky-500">@{replyingTo.username}</span>
              </span>
              <button
                type="button"
                onClick={cancelReply}
                className="text-zinc-500 hover:text-white transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                  <path d="M10.59 12L4.54 5.96l1.42-1.42L12 10.59l6.04-6.05 1.42 1.42L13.41 12l6.05 6.04-1.42 1.42L12 13.41l-6.04 6.05-1.42-1.42L10.59 12z" />
                </svg>
              </button>
            </div>
          )}
          <div className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarColor(username)} flex items-center justify-center text-white font-semibold text-sm flex-shrink-0`}>
                {username[0].toUpperCase()}
              </div>
              {replyingTo && (
                <div className="w-0.5 flex-1 bg-zinc-700 mt-2 min-h-[20px]" />
              )}
            </div>
            <div className="flex-1">
              <textarea
                ref={textareaRef}
                value={tweetContent}
                onChange={(e) => setTweetContent(e.target.value)}
                placeholder={replyingTo ? "Post your reply" : "What's happening?!"}
                rows={2}
                maxLength={280}
                className="w-full bg-transparent text-xl placeholder:text-zinc-500 resize-none focus:outline-none py-2"
              />
              <div className="flex items-center justify-between pt-3 border-t border-zinc-800">
                <div className="flex items-center gap-1">
                  <button type="button" className="p-2 rounded-full text-sky-500 hover:bg-sky-500/10 transition-colors">
                    <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
                      <path d="M3 5.5C3 4.119 4.119 3 5.5 3h13C19.881 3 21 4.119 21 5.5v13c0 1.381-1.119 2.5-2.5 2.5h-13C4.119 21 3 19.881 3 18.5v-13zM5.5 5c-.276 0-.5.224-.5.5v9.086l3-3 3 3 5-5 3 3V5.5c0-.276-.224-.5-.5-.5h-13zM19 15.414l-3-3-5 5-3-3-3 3V18.5c0 .276.224.5.5.5h13c.276 0 .5-.224.5-.5v-3.086zM9.75 7C8.784 7 8 7.784 8 8.75s.784 1.75 1.75 1.75 1.75-.784 1.75-1.75S10.716 7 9.75 7z" />
                    </svg>
                  </button>
                  <button type="button" className="p-2 rounded-full text-sky-500 hover:bg-sky-500/10 transition-colors">
                    <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
                      <path d="M3 5.5A2.5 2.5 0 015.5 3h13A2.5 2.5 0 0121 5.5v13a2.5 2.5 0 01-2.5 2.5h-13A2.5 2.5 0 013 18.5v-13zM5.5 5c-.28 0-.5.22-.5.5v13c0 .28.22.5.5.5h13c.28 0 .5-.22.5-.5v-13c0-.28-.22-.5-.5-.5h-13zM18 10.711V9.25h-3.74v5.5h1.44v-1.72h1.94v-1.44h-1.94v-1.87H18zm-5.86 0v-1.46h-3.76v5.5h3.76v-1.46H13.6v-.88h1.54v-1.28H13.6v-.88h1.54v-.04zm-5.58 1.97l1.56-3.43H6.68l-.96 2.3-.96-2.3H3.32l1.56 3.43-1.66 3.5h1.44l1.06-2.5 1.04 2.5h1.44l-1.66-3.5z" />
                    </svg>
                  </button>
                  <button type="button" className="p-2 rounded-full text-sky-500 hover:bg-sky-500/10 transition-colors">
                    <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
                      <path d="M6 5c-1.1 0-2 .895-2 2s.9 2 2 2 2-.895 2-2-.9-2-2-2zM2 7c0-2.209 1.79-4 4-4s4 1.791 4 4-1.79 4-4 4-4-1.791-4-4zm20 1H12V6h10v2zM6 15c-1.1 0-2 .895-2 2s.9 2 2 2 2-.895 2-2-.9-2-2-2zm-4 2c0-2.209 1.79-4 4-4s4 1.791 4 4-1.79 4-4 4-4-1.791-4-4zm20 1H12v-2h10v2zM7 7c0 .552-.45 1-1 1s-1-.448-1-1 .45-1 1-1 1 .448 1 1z" />
                    </svg>
                  </button>
                  <button type="button" className="p-2 rounded-full text-sky-500 hover:bg-sky-500/10 transition-colors">
                    <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
                      <path d="M12 7c-1.93 0-3.5 1.57-3.5 3.5S10.07 14 12 14s3.5-1.57 3.5-3.5S13.93 7 12 7zm0 5c-.827 0-1.5-.673-1.5-1.5S11.173 9 12 9s1.5.673 1.5 1.5S12.827 12 12 12zm0-10c-4.687 0-8.5 3.813-8.5 8.5 0 5.967 7.621 11.116 7.945 11.332l.555.37.555-.37c.324-.216 7.945-5.365 7.945-11.332C20.5 5.813 16.687 2 12 2zm0 17.77c-1.665-1.241-6.5-5.196-6.5-9.27C5.5 6.916 8.416 4 12 4s6.5 2.916 6.5 6.5c0 4.073-4.835 8.028-6.5 9.27z" />
                    </svg>
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  {tweetContent.length > 0 && (
                    <div className="flex items-center gap-2">
                      <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <circle 
                          cx="12" cy="12" r="10" 
                          fill="none" 
                          stroke={tweetContent.length > 260 ? (tweetContent.length > 280 ? "#f43f5e" : "#eab308") : "#3b82f6"} 
                          strokeWidth="2"
                          strokeDasharray={`${(tweetContent.length / 280) * 62.83} 62.83`}
                          transform="rotate(-90 12 12)"
                        />
                      </svg>
                      {tweetContent.length > 260 && (
                        <span className={`text-sm ${tweetContent.length > 280 ? "text-red-500" : "text-yellow-500"}`}>
                          {280 - tweetContent.length}
                        </span>
                      )}
                    </div>
                  )}
                  <Button
                    type="submit"
                    disabled={!tweetContent.trim() || posting || tweetContent.length > 280}
                    className="px-4 py-1.5 bg-sky-500 hover:bg-sky-400 text-white font-bold text-[15px] rounded-full disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {posting ? "Posting..." : replyingTo ? "Reply" : "Post"}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </form>

        {/* Tweet Feed */}
        <div>
          {tweets.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-zinc-500 text-lg">No tweets yet</p>
              <p className="text-zinc-600 text-sm mt-1">Be the first to post!</p>
            </div>
          ) : (
            tweets.map((tweet, index) => {
              const isThread = isThreadContinuation(tweet, index);
              const hasReplies = tweets.some((t, i) => i > index && t.replyToId === tweet.id && tweets[i - 1]?.id === tweet.id);
              const parentTweet = !isThread ? getParentTweet(tweet.replyToId) : undefined;
              
              return (
                <article
                  key={tweet.id}
                  className={`border-b border-zinc-800 px-4 py-3 hover:bg-white/[0.03] transition-colors cursor-pointer ${isThread ? "pt-0" : ""}`}
                >
                  {/* Show parent tweet for replies that aren't thread continuations */}
                  {parentTweet && !isThread && (
                    <div className="mb-0">
                      <div className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarColor(parentTweet.username)} flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 opacity-80`}>
                            {parentTweet.username[0].toUpperCase()}
                          </div>
                          {/* Connecting line */}
                          <div className="w-0.5 flex-1 bg-zinc-700 mt-1 min-h-[12px]" />
                        </div>
                        <div className="flex-1 min-w-0 pb-3">
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className="font-bold text-[14px] text-zinc-400 hover:underline">
                              {parentTweet.username}
                            </span>
                            <span className="text-zinc-600 text-[14px]">@{parentTweet.username}</span>
                            <span className="text-zinc-700 text-[14px]">·</span>
                            <span className="text-zinc-600 text-[14px]">
                              {formatTime(parentTweet.createdAt)}
                            </span>
                          </div>
                          <p className="text-[14px] text-zinc-400 mt-0.5 whitespace-pre-wrap break-words leading-normal line-clamp-2">
                            {parentTweet.content}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex gap-3">
                    <div className="flex flex-col items-center">
                      {/* Thread line coming from above */}
                      {isThread && (
                        <div className="w-0.5 h-3 bg-zinc-700 -mt-3 mb-1" />
                      )}
                      <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarColor(tweet.username)} flex items-center justify-center text-white font-semibold text-sm flex-shrink-0`}>
                        {tweet.username[0].toUpperCase()}
                      </div>
                      {/* Thread line going down */}
                      {hasReplies && (
                        <div className="w-0.5 flex-1 bg-zinc-700 mt-1 min-h-[20px]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className="font-bold text-[15px] text-white hover:underline">
                          {tweet.username}
                        </span>
                        <span className="text-zinc-500 text-[15px]">@{tweet.username}</span>
                        <span className="text-zinc-600 text-[15px]">·</span>
                        <span className="text-zinc-500 text-[15px] hover:underline">
                          {formatTime(tweet.createdAt)}
                        </span>
                      </div>
                      
                      <p className="text-[15px] text-white mt-0.5 whitespace-pre-wrap break-words leading-normal">
                        {tweet.content}
                      </p>
                      
                      {/* Tweet Actions */}
                      <div className="flex items-center justify-between mt-3 max-w-md -ml-2">
                        {/* Reply */}
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleReply(tweet); }}
                          className="group flex items-center gap-1 text-zinc-500 hover:text-sky-500 transition-colors"
                        >
                          <div className="p-2 rounded-full group-hover:bg-sky-500/10 transition-colors">
                            <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current">
                              <path d="M1.751 10c0-4.42 3.584-8 8.005-8h4.366c4.49 0 8.129 3.64 8.129 8.13 0 2.96-1.607 5.68-4.196 7.11l-8.054 4.46v-3.69h-.067c-4.49.1-8.183-3.51-8.183-8.01zm8.005-6c-3.317 0-6.005 2.69-6.005 6 0 3.37 2.77 6.08 6.138 6.01l.351-.01h1.761v2.3l5.087-2.81c1.951-1.08 3.163-3.13 3.163-5.36 0-3.39-2.744-6.13-6.129-6.13H9.756z" />
                            </svg>
                          </div>
                          <span className="text-[13px] group-hover:text-sky-500 min-w-[1ch]">{formatCount(tweet.replies)}</span>
                        </button>
                        
                        {/* Retweet */}
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleRetweet(tweet.id); }}
                          className={`group flex items-center gap-1 transition-colors ${retweetedTweets.has(tweet.id) ? "text-green-500" : "text-zinc-500 hover:text-green-500"}`}
                        >
                          <div className="p-2 rounded-full group-hover:bg-green-500/10 transition-colors">
                            <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current">
                              <path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88zM16.5 6H11V4h5.5c2.209 0 4 1.79 4 4v8.45l2.068-1.93 1.364 1.46-4.432 4.14-4.432-4.14 1.364-1.46 2.068 1.93V8c0-1.1-.896-2-2-2z" />
                            </svg>
                          </div>
                          <span className={`text-[13px] min-w-[1ch] ${retweetedTweets.has(tweet.id) ? "text-green-500" : "group-hover:text-green-500"}`}>{formatCount(tweet.retweets)}</span>
                        </button>
                        
                        {/* Like */}
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleLike(tweet.id); }}
                          className={`group flex items-center gap-1 transition-colors ${likedTweets.has(tweet.id) ? "text-pink-500" : "text-zinc-500 hover:text-pink-500"}`}
                        >
                          <div className="p-2 rounded-full group-hover:bg-pink-500/10 transition-colors">
                            <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current">
                              {likedTweets.has(tweet.id) ? (
                                <path d="M20.884 13.19c-1.351 2.48-4.001 5.12-8.379 7.67l-.503.3-.504-.3c-4.379-2.55-7.029-5.19-8.382-7.67-1.36-2.5-1.41-4.86-.514-6.67.887-1.79 2.647-2.91 4.601-3.01 1.651-.09 3.368.56 4.798 2.01 1.429-1.45 3.146-2.1 4.796-2.01 1.954.1 3.714 1.22 4.601 3.01.896 1.81.846 4.17-.514 6.67z" />
                              ) : (
                                <path d="M16.697 5.5c-1.222-.06-2.679.51-3.89 2.16l-.805 1.09-.806-1.09C9.984 6.01 8.526 5.44 7.304 5.5c-1.243.07-2.349.78-2.91 1.91-.552 1.12-.633 2.78.479 4.82 1.074 1.97 3.257 4.27 7.129 6.61 3.87-2.34 6.052-4.64 7.126-6.61 1.111-2.04 1.03-3.7.477-4.82-.561-1.13-1.666-1.84-2.908-1.91zm4.187 7.69c-1.351 2.48-4.001 5.12-8.379 7.67l-.503.3-.504-.3c-4.379-2.55-7.029-5.19-8.382-7.67-1.36-2.5-1.41-4.86-.514-6.67.887-1.79 2.647-2.91 4.601-3.01 1.651-.09 3.368.56 4.798 2.01 1.429-1.45 3.146-2.1 4.796-2.01 1.954.1 3.714 1.22 4.601 3.01.896 1.81.846 4.17-.514 6.67z" />
                              )}
                            </svg>
                          </div>
                          <span className={`text-[13px] min-w-[1ch] ${likedTweets.has(tweet.id) ? "text-pink-500" : "group-hover:text-pink-500"}`}>{formatCount(tweet.likes)}</span>
                        </button>
                        
                        {/* Views */}
                        <div className="group flex items-center gap-1 text-zinc-500">
                          <div className="p-2 rounded-full">
                            <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current">
                              <path d="M8.75 21V3h2v18h-2zM18 21V8.5h2V21h-2zM4 21l.004-10h2L6 21H4zm9.248 0v-7h2v7h-2z" />
                            </svg>
                          </div>
                          <span className="text-[13px] min-w-[1ch]">{formatCount(tweet.views)}</span>
                        </div>
                        
                        {/* Bookmark & Share */}
                        <div className="flex items-center">
                          <button className="group p-2 rounded-full text-zinc-500 hover:text-sky-500 hover:bg-sky-500/10 transition-colors">
                            <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current">
                              <path d="M4 4.5C4 3.12 5.119 2 6.5 2h11C18.881 2 20 3.12 20 4.5v18.44l-8-5.71-8 5.71V4.5zM6.5 4c-.276 0-.5.22-.5.5v14.56l6-4.29 6 4.29V4.5c0-.28-.224-.5-.5-.5h-11z" />
                            </svg>
                          </button>
                          <button className="group p-2 rounded-full text-zinc-500 hover:text-sky-500 hover:bg-sky-500/10 transition-colors">
                            <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current">
                              <path d="M12 2.59l5.7 5.7-1.41 1.42L13 6.41V16h-2V6.41l-3.3 3.3-1.41-1.42L12 2.59zM21 15l-.02 3.51c0 1.38-1.12 2.49-2.5 2.49H5.5C4.11 21 3 19.88 3 18.5V15h2v3.5c0 .28.22.5.5.5h12.98c.28 0 .5-.22.5-.5L19 15h2z" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
