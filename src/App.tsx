import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import {
  Home,
  Search,
  Bell,
  Mail,
  User,
  MoreHorizontal,
  Heart,
  MessageCircle,
  Repeat2,
  Share,
  ImageIcon,
  Smile,
  CalendarDays,
  MapPin,
  X,
  BarChart2,
} from "lucide-react";

interface Tweet {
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
  originalTweet?: Tweet | null;
  parentTweet?: Tweet | null;
}

interface UserSession {
  username: string;
  displayName: string;
}

function getCookie(name: string): string | null {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return decodeURIComponent(parts.pop()!.split(";").shift()!);
  return null;
}

function setCookie(name: string, value: string, days: number = 30) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/`;
}

function deleteCookie(name: string) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString + "Z");
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatNumber(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + "M";
  if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + "K";
  return num.toString();
}

// Generate avatar gradient based on username
function getAvatarGradient(username: string): string {
  const gradients = [
    "from-orange-400 to-pink-600",
    "from-sky-400 to-indigo-600",
    "from-emerald-400 to-cyan-600",
    "from-violet-400 to-purple-600",
    "from-rose-400 to-red-600",
    "from-amber-400 to-orange-600",
    "from-teal-400 to-emerald-600",
    "from-fuchsia-400 to-pink-600",
  ];
  const index = username.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0) % gradients.length;
  return gradients[index];
}

export default function App() {
  const [user, setUser] = useState<UserSession | null>(null);
  const [tweets, setTweets] = useState<Tweet[]>([]);
  const [tweetContent, setTweetContent] = useState("");
  const [isPosting, setIsPosting] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginUsername, setLoginUsername] = useState("");
  const [loginDisplayName, setLoginDisplayName] = useState("");
  const [likedTweets, setLikedTweets] = useState<Set<number>>(new Set());
  const [userRetweetedOriginalIds, setUserRetweetedOriginalIds] = useState<Set<number>>(new Set());
  
  // Reply modal state
  const [showReplyModal, setShowReplyModal] = useState(false);
  const [replyToTweet, setReplyToTweet] = useState<Tweet | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [isReplying, setIsReplying] = useState(false);

  useEffect(() => {
    const savedUser = getCookie("twitter_user");
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        deleteCookie("twitter_user");
      }
    }
    // Load liked tweets from cookies
    const savedLikes = getCookie("twitter_likes");
    if (savedLikes) {
      try {
        setLikedTweets(new Set(JSON.parse(savedLikes)));
      } catch {
        deleteCookie("twitter_likes");
      }
    }
    loadTweets();
  }, []);

  // Save liked tweets to cookie when changed
  useEffect(() => {
    if (likedTweets.size > 0) {
      setCookie("twitter_likes", JSON.stringify([...likedTweets]));
    }
  }, [likedTweets]);

  // Update retweeted set when tweets load or user changes
  useEffect(() => {
    if (user && tweets.length > 0) {
      const userRetweets = tweets
        .filter(t => t.retweetOfId && t.username === user.username)
        .map(t => t.retweetOfId!);
      setUserRetweetedOriginalIds(new Set(userRetweets));
    }
  }, [tweets, user]);

  async function loadTweets() {
    try {
      const data = await trpc.getTweets.query();
      setTweets(data);
    } catch (error) {
      console.error("Failed to load tweets:", error);
    }
  }

  function handleLogin() {
    if (!loginUsername.trim() || !loginDisplayName.trim()) return;
    const newUser = { username: loginUsername.trim(), displayName: loginDisplayName.trim() };
    setCookie("twitter_user", JSON.stringify(newUser));
    setUser(newUser);
    setShowLoginModal(false);
    setLoginUsername("");
    setLoginDisplayName("");
  }

  function handleLogout() {
    deleteCookie("twitter_user");
    setUser(null);
    setUserRetweetedOriginalIds(new Set());
  }

  async function handlePostTweet() {
    if (!user || !tweetContent.trim() || tweetContent.length > 280) return;
    setIsPosting(true);
    try {
      await trpc.createTweet.mutate({
        username: user.username,
        displayName: user.displayName,
        content: tweetContent.trim(),
      });
      setTweetContent("");
      await loadTweets();
    } catch (error) {
      console.error("Failed to post tweet:", error);
    } finally {
      setIsPosting(false);
    }
  }

  async function handleLike(tweetId: number) {
    const isLiked = likedTweets.has(tweetId);
    try {
      if (isLiked) {
        await trpc.unlikeTweet.mutate({ id: tweetId });
        setLikedTweets((prev) => {
          const next = new Set(prev);
          next.delete(tweetId);
          return next;
        });
        setTweets((prev) =>
          prev.map((t) => (t.id === tweetId ? { ...t, likes: Math.max(0, t.likes - 1) } : t))
        );
      } else {
        await trpc.likeTweet.mutate({ id: tweetId });
        setLikedTweets((prev) => new Set(prev).add(tweetId));
        setTweets((prev) =>
          prev.map((t) => (t.id === tweetId ? { ...t, likes: t.likes + 1 } : t))
        );
      }
    } catch (error) {
      console.error("Failed to toggle like:", error);
    }
  }

  async function handleRetweet(originalTweetId: number) {
    if (!user) {
      setShowLoginModal(true);
      return;
    }

    const hasRetweeted = userRetweetedOriginalIds.has(originalTweetId);
    
    try {
      if (hasRetweeted) {
        // Remove retweet
        await trpc.removeRetweet.mutate({ 
          username: user.username, 
          originalTweetId 
        });
        setUserRetweetedOriginalIds((prev) => {
          const next = new Set(prev);
          next.delete(originalTweetId);
          return next;
        });
      } else {
        // Create retweet
        await trpc.createRetweet.mutate({ 
          username: user.username, 
          displayName: user.displayName,
          originalTweetId 
        });
        setUserRetweetedOriginalIds((prev) => new Set(prev).add(originalTweetId));
      }
      // Reload tweets to get updated data
      await loadTweets();
    } catch (error) {
      console.error("Failed to toggle retweet:", error);
    }
  }

  function openReplyModal(tweet: Tweet) {
    if (!user) {
      setShowLoginModal(true);
      return;
    }
    setReplyToTweet(tweet);
    setReplyContent("");
    setShowReplyModal(true);
  }

  async function handlePostReply() {
    if (!user || !replyToTweet || !replyContent.trim() || replyContent.length > 280) return;
    setIsReplying(true);
    try {
      await trpc.createReply.mutate({
        username: user.username,
        displayName: user.displayName,
        content: replyContent.trim(),
        parentTweetId: replyToTweet.id,
      });
      setReplyContent("");
      setShowReplyModal(false);
      setReplyToTweet(null);
      await loadTweets();
    } catch (error) {
      console.error("Failed to post reply:", error);
    } finally {
      setIsReplying(false);
    }
  }

  const navItems = [
    { icon: Home, label: "Home", active: true },
    { icon: Search, label: "Explore" },
    { icon: Bell, label: "Notifications" },
    { icon: Mail, label: "Messages" },
    { icon: User, label: "Profile" },
    { icon: MoreHorizontal, label: "More" },
  ];

  const trendingTopics = [
    { category: "Technology · Trending", topic: "#AIRevolution", posts: "125K" },
    { category: "Sports · Trending", topic: "Super Bowl", posts: "892K" },
    { category: "Business · Trending", topic: "Bitcoin", posts: "234K" },
    { category: "Entertainment", topic: "#Oscars2026", posts: "567K" },
  ];

  // Get the actual tweet to interact with (original for retweets, the tweet itself otherwise)
  function getInteractableTweet(tweet: Tweet): Tweet {
    if (tweet.retweetOfId && tweet.originalTweet) {
      return tweet.originalTweet;
    }
    return tweet;
  }

  // Render the embedded parent tweet (for replies)
  function EmbeddedParentTweet({ tweet }: { tweet: Tweet }) {
    return (
      <div className="border border-zinc-700 rounded-2xl p-3 mt-2 mb-3 hover:bg-zinc-800/50 transition-colors">
        <div className="flex items-start gap-2">
          <div className={`w-5 h-5 rounded-full bg-gradient-to-br ${getAvatarGradient(tweet.username)} flex-shrink-0 flex items-center justify-center text-white text-[10px] font-bold`}>
            {tweet.displayName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="font-bold text-sm hover:underline truncate">{tweet.displayName}</span>
              <span className="text-zinc-500 text-sm truncate">@{tweet.username}</span>
              <span className="text-zinc-500 text-sm">·</span>
              <span className="text-zinc-500 text-sm">{formatTimeAgo(tweet.createdAt)}</span>
            </div>
            <p className="text-sm text-zinc-300 mt-0.5 line-clamp-2">{tweet.content}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-white/10 backdrop-blur-sm z-50 flex items-center justify-center animate-in fade-in duration-200">
          <div className="bg-black border border-zinc-800 rounded-2xl p-8 w-full max-w-md mx-4 relative animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowLoginModal(false)}
              className="absolute top-4 right-4 p-2 hover:bg-zinc-800 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex justify-center mb-6">
              <svg viewBox="0 0 24 24" className="w-10 h-10 fill-white">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </div>

            <h2 className="text-2xl font-bold text-center mb-6">Sign in to X</h2>

            <div className="space-y-4">
              <div>
                <input
                  type="text"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value.replace(/\s/g, "").toLowerCase())}
                  placeholder="Username (e.g. johndoe)"
                  className="w-full px-4 py-3 bg-transparent border border-zinc-700 rounded-lg text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-colors"
                />
              </div>
              <div>
                <input
                  type="text"
                  value={loginDisplayName}
                  onChange={(e) => setLoginDisplayName(e.target.value)}
                  placeholder="Display Name (e.g. John Doe)"
                  onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                  className="w-full px-4 py-3 bg-transparent border border-zinc-700 rounded-lg text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-colors"
                />
              </div>
              <button
                onClick={handleLogin}
                disabled={!loginUsername.trim() || !loginDisplayName.trim()}
                className="w-full py-3 bg-white text-black font-bold rounded-full hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Sign In
              </button>
            </div>

            <p className="text-zinc-500 text-sm text-center mt-6">
              This is a demo login. Your session is stored in a cookie.
            </p>
          </div>
        </div>
      )}

      {/* Reply Modal */}
      {showReplyModal && replyToTweet && (
        <div className="fixed inset-0 bg-white/10 backdrop-blur-sm z-50 flex items-start justify-center pt-20 animate-in fade-in duration-200">
          <div className="bg-black border border-zinc-800 rounded-2xl w-full max-w-xl mx-4 relative animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-4 border-b border-zinc-800">
              <button
                onClick={() => {
                  setShowReplyModal(false);
                  setReplyToTweet(null);
                  setReplyContent("");
                }}
                className="p-2 hover:bg-zinc-800 rounded-full transition-colors -ml-2"
              >
                <X className="w-5 h-5" />
              </button>
              <button
                onClick={handlePostReply}
                disabled={!replyContent.trim() || replyContent.length > 280 || isReplying}
                className="px-4 py-1.5 bg-sky-500 text-white font-bold rounded-full text-sm hover:bg-sky-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isReplying ? "Replying..." : "Reply"}
              </button>
            </div>
            
            <div className="p-4">
              {/* Original tweet being replied to */}
              <div className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarGradient(replyToTweet.username)} flex-shrink-0 flex items-center justify-center text-white font-bold`}>
                    {replyToTweet.displayName.charAt(0).toUpperCase()}
                  </div>
                  <div className="w-0.5 flex-1 bg-zinc-700 my-2" />
                </div>
                <div className="flex-1 min-w-0 pb-4">
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="font-bold hover:underline truncate">{replyToTweet.displayName}</span>
                    <span className="text-zinc-500 truncate">@{replyToTweet.username}</span>
                    <span className="text-zinc-500">·</span>
                    <span className="text-zinc-500">{formatTimeAgo(replyToTweet.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-[15px] leading-relaxed whitespace-pre-wrap break-words">
                    {replyToTweet.content}
                  </p>
                  <p className="text-zinc-500 text-sm mt-3">
                    Replying to <span className="text-sky-500">@{replyToTweet.username}</span>
                  </p>
                </div>
              </div>
              
              {/* Reply composer */}
              <div className="flex gap-3 mt-2">
                {user && (
                  <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarGradient(user.username)} flex-shrink-0 flex items-center justify-center text-white font-bold`}>
                    {user.displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1">
                  <textarea
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    placeholder="Post your reply"
                    className="w-full bg-transparent text-xl placeholder:text-zinc-500 resize-none focus:outline-none min-h-[100px]"
                    maxLength={280}
                    autoFocus
                  />
                  <div className="flex items-center justify-between pt-3 border-t border-zinc-800 mt-3">
                    <div className="flex gap-1">
                      <button className="p-2 hover:bg-sky-500/10 rounded-full transition-colors group">
                        <ImageIcon className="w-5 h-5 text-sky-500 group-hover:text-sky-400" />
                      </button>
                      <button className="p-2 hover:bg-sky-500/10 rounded-full transition-colors group">
                        <Smile className="w-5 h-5 text-sky-500 group-hover:text-sky-400" />
                      </button>
                    </div>
                    {replyContent.length > 0 && (
                      <span
                        className={`text-sm ${
                          replyContent.length > 260
                            ? replyContent.length > 280
                              ? "text-red-500"
                              : "text-yellow-500"
                            : "text-zinc-500"
                        }`}
                      >
                        {280 - replyContent.length}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-[1300px] mx-auto flex">
        {/* Left Sidebar */}
        <aside className="w-[275px] h-screen sticky top-0 flex flex-col px-3 py-2">
          <div className="p-3">
            <svg viewBox="0 0 24 24" className="w-8 h-8 fill-white">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </div>

          <nav className="flex-1 mt-1">
            {navItems.map((item) => (
              <button
                key={item.label}
                className={`flex items-center gap-5 px-4 py-3 rounded-full hover:bg-zinc-900 transition-colors w-full text-left group ${
                  item.active ? "font-bold" : ""
                }`}
              >
                <item.icon
                  className={`w-7 h-7 ${item.active ? "stroke-[2.5]" : "stroke-[1.5]"}`}
                />
                <span className="text-xl">{item.label}</span>
              </button>
            ))}

            <button
              onClick={() => (user ? handleLogout() : setShowLoginModal(true))}
              className="mt-4 w-full py-3.5 bg-sky-500 text-white font-bold rounded-full hover:bg-sky-600 transition-colors text-lg"
            >
              {user ? "Sign out" : "Sign in"}
            </button>
          </nav>

          {/* User Profile at Bottom */}
          {user && (
            <button className="flex items-center gap-3 p-3 rounded-full hover:bg-zinc-900 transition-colors mt-auto mb-3">
              <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarGradient(user.username)} flex items-center justify-center text-white font-bold`}>
                {user.displayName.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 text-left">
                <div className="font-bold text-sm leading-tight">{user.displayName}</div>
                <div className="text-zinc-500 text-sm">@{user.username}</div>
              </div>
              <MoreHorizontal className="w-5 h-5 text-zinc-500" />
            </button>
          )}
        </aside>

        {/* Main Content */}
        <main className="flex-1 border-x border-zinc-800 min-h-screen max-w-[600px]">
          {/* Header */}
          <header className="sticky top-0 bg-black/80 backdrop-blur-md z-10 border-b border-zinc-800">
            <div className="px-4 py-3">
              <h1 className="text-xl font-bold">Home</h1>
            </div>
            <div className="flex border-b border-zinc-800">
              <button className="flex-1 py-4 hover:bg-zinc-900 transition-colors relative">
                <span className="font-bold">For you</span>
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 bg-sky-500 rounded-full" />
              </button>
              <button className="flex-1 py-4 hover:bg-zinc-900 transition-colors text-zinc-500">
                <span>Following</span>
              </button>
            </div>
          </header>

          {/* Tweet Composer */}
          {user ? (
            <div className="border-b border-zinc-800 p-4">
              <div className="flex gap-3">
                <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarGradient(user.username)} flex-shrink-0 flex items-center justify-center text-white font-bold`}>
                  {user.displayName.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1">
                  <textarea
                    value={tweetContent}
                    onChange={(e) => setTweetContent(e.target.value)}
                    placeholder="What is happening?!"
                    className="w-full bg-transparent text-xl placeholder:text-zinc-500 resize-none focus:outline-none min-h-[80px]"
                    maxLength={280}
                  />
                  <div className="flex items-center justify-between pt-3 border-t border-zinc-800 mt-3">
                    <div className="flex gap-1">
                      <button className="p-2 hover:bg-sky-500/10 rounded-full transition-colors group">
                        <ImageIcon className="w-5 h-5 text-sky-500 group-hover:text-sky-400" />
                      </button>
                      <button className="p-2 hover:bg-sky-500/10 rounded-full transition-colors group">
                        <Smile className="w-5 h-5 text-sky-500 group-hover:text-sky-400" />
                      </button>
                      <button className="p-2 hover:bg-sky-500/10 rounded-full transition-colors group">
                        <CalendarDays className="w-5 h-5 text-sky-500 group-hover:text-sky-400" />
                      </button>
                      <button className="p-2 hover:bg-sky-500/10 rounded-full transition-colors group">
                        <MapPin className="w-5 h-5 text-sky-500 group-hover:text-sky-400" />
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      {tweetContent.length > 0 && (
                        <span
                          className={`text-sm ${
                            tweetContent.length > 260
                              ? tweetContent.length > 280
                                ? "text-red-500"
                                : "text-yellow-500"
                              : "text-zinc-500"
                          }`}
                        >
                          {280 - tweetContent.length}
                        </span>
                      )}
                      <button
                        onClick={handlePostTweet}
                        disabled={!tweetContent.trim() || tweetContent.length > 280 || isPosting}
                        className="px-5 py-2 bg-sky-500 text-white font-bold rounded-full hover:bg-sky-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {isPosting ? "Posting..." : "Post"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="border-b border-zinc-800 p-6 text-center">
              <p className="text-zinc-400 mb-4">Sign in to post tweets</p>
              <button
                onClick={() => setShowLoginModal(true)}
                className="px-6 py-2 bg-sky-500 text-white font-bold rounded-full hover:bg-sky-600 transition-colors"
              >
                Sign in
              </button>
            </div>
          )}

          {/* Tweet Feed */}
          <div>
            {tweets.map((tweet, index) => {
              const isRetweet = tweet.retweetOfId !== null && tweet.originalTweet;
              const isReply = tweet.replyToId !== null && tweet.parentTweet;
              const displayTweet = isRetweet ? tweet.originalTweet! : tweet;
              const originalTweetIdForRetweet = isRetweet ? tweet.retweetOfId! : tweet.id;
              const hasUserRetweeted = userRetweetedOriginalIds.has(originalTweetIdForRetweet);
              
              return (
                <article
                  key={tweet.id}
                  className="border-b border-zinc-800 hover:bg-zinc-900/50 transition-colors cursor-pointer animate-in fade-in slide-in-from-bottom-2 duration-300"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  {/* Retweet header */}
                  {isRetweet && (
                    <div className="flex items-center gap-3 px-4 pt-3 text-zinc-500 text-sm">
                      <div className="w-10 flex justify-end">
                        <Repeat2 className="w-4 h-4" />
                      </div>
                      <span className="font-bold hover:underline">{tweet.displayName} reposted</span>
                    </div>
                  )}
                  
                  <div className="p-4 pt-3">
                    {/* Reply indicator and parent tweet */}
                    {isReply && tweet.parentTweet && (
                      <div className="mb-2">
                        <div className="flex items-center gap-1 text-zinc-500 text-sm mb-2">
                          <MessageCircle className="w-4 h-4" />
                          <span>Replying to <span className="text-sky-500 hover:underline">@{tweet.parentTweet.username}</span></span>
                        </div>
                        <EmbeddedParentTweet tweet={tweet.parentTweet} />
                      </div>
                    )}
                    
                    {/* Main tweet content */}
                    <div className="flex gap-3">
                      <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarGradient(displayTweet.username)} flex-shrink-0 flex items-center justify-center text-white font-bold`}>
                        {displayTweet.displayName.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className="font-bold hover:underline truncate">{displayTweet.displayName}</span>
                          <span className="text-zinc-500 truncate">@{displayTweet.username}</span>
                          <span className="text-zinc-500">·</span>
                          <span className="text-zinc-500 hover:underline">
                            {formatTimeAgo(displayTweet.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-[15px] leading-relaxed whitespace-pre-wrap break-words">
                          {displayTweet.content}
                        </p>
                        
                        {/* Engagement stats */}
                        <div className="flex items-center justify-between mt-3 max-w-md">
                          {/* Replies */}
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              openReplyModal(displayTweet);
                            }}
                            className="flex items-center gap-2 group -ml-2"
                          >
                            <div className="p-2 rounded-full group-hover:bg-sky-500/10 transition-colors">
                              <MessageCircle className="w-5 h-5 text-zinc-500 group-hover:text-sky-500" />
                            </div>
                            <span className="text-sm text-zinc-500 group-hover:text-sky-500">
                              {formatNumber(displayTweet.replies)}
                            </span>
                          </button>
                          
                          {/* Retweets */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRetweet(isRetweet ? tweet.retweetOfId! : displayTweet.id);
                            }}
                            className="flex items-center gap-2 group"
                          >
                            <div className="p-2 rounded-full group-hover:bg-green-500/10 transition-colors">
                              <Repeat2
                                className={`w-5 h-5 transition-colors ${
                                  hasUserRetweeted
                                    ? "text-green-500"
                                    : "text-zinc-500 group-hover:text-green-500"
                                }`}
                              />
                            </div>
                            <span
                              className={`text-sm transition-colors ${
                                hasUserRetweeted
                                  ? "text-green-500"
                                  : "text-zinc-500 group-hover:text-green-500"
                              }`}
                            >
                              {formatNumber(displayTweet.retweets)}
                            </span>
                          </button>
                          
                          {/* Likes */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleLike(displayTweet.id);
                            }}
                            className="flex items-center gap-2 group"
                          >
                            <div className="p-2 rounded-full group-hover:bg-pink-500/10 transition-colors">
                              <Heart
                                className={`w-5 h-5 transition-colors ${
                                  likedTweets.has(displayTweet.id)
                                    ? "text-pink-500 fill-pink-500"
                                    : "text-zinc-500 group-hover:text-pink-500"
                                }`}
                              />
                            </div>
                            <span
                              className={`text-sm transition-colors ${
                                likedTweets.has(displayTweet.id)
                                  ? "text-pink-500"
                                  : "text-zinc-500 group-hover:text-pink-500"
                              }`}
                            >
                              {formatNumber(displayTweet.likes)}
                            </span>
                          </button>
                          
                          {/* Views */}
                          <button className="flex items-center gap-2 group">
                            <div className="p-2 rounded-full group-hover:bg-sky-500/10 transition-colors">
                              <BarChart2 className="w-5 h-5 text-zinc-500 group-hover:text-sky-500" />
                            </div>
                            <span className="text-sm text-zinc-500 group-hover:text-sky-500">
                              {formatNumber(displayTweet.views)}
                            </span>
                          </button>
                          
                          {/* Share */}
                          <button className="flex items-center gap-2 group">
                            <div className="p-2 rounded-full group-hover:bg-sky-500/10 transition-colors">
                              <Share className="w-5 h-5 text-zinc-500 group-hover:text-sky-500" />
                            </div>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </main>

        {/* Right Sidebar */}
        <aside className="w-[350px] h-screen sticky top-0 px-6 py-2 hidden lg:block">
          {/* Search */}
          <div className="sticky top-2">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
              <input
                type="text"
                placeholder="Search"
                className="w-full pl-12 pr-4 py-3 bg-zinc-900 rounded-full text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-black transition-all"
              />
            </div>
          </div>

          {/* Subscribe Card */}
          <div className="mt-4 p-4 bg-zinc-900 rounded-2xl">
            <h2 className="text-xl font-bold mb-2">Subscribe to Premium</h2>
            <p className="text-[15px] text-zinc-300 mb-4">
              Subscribe to unlock new features and if eligible, receive a share of revenue.
            </p>
            <button className="px-5 py-2 bg-sky-500 text-white font-bold rounded-full hover:bg-sky-600 transition-colors">
              Subscribe
            </button>
          </div>

          {/* Trending */}
          <div className="mt-4 bg-zinc-900 rounded-2xl overflow-hidden">
            <h2 className="text-xl font-bold p-4">What's happening</h2>
            {trendingTopics.map((trend, i) => (
              <button
                key={i}
                className="w-full px-4 py-3 hover:bg-zinc-800 transition-colors text-left"
              >
                <div className="text-[13px] text-zinc-500">{trend.category}</div>
                <div className="font-bold">{trend.topic}</div>
                <div className="text-[13px] text-zinc-500">{trend.posts} posts</div>
              </button>
            ))}
            <button className="w-full px-4 py-4 hover:bg-zinc-800 transition-colors text-left text-sky-500">
              Show more
            </button>
          </div>

          {/* Who to follow */}
          <div className="mt-4 bg-zinc-900 rounded-2xl overflow-hidden">
            <h2 className="text-xl font-bold p-4">Who to follow</h2>
            {[
              { name: "OpenAI", handle: "OpenAI", verified: true },
              { name: "Vercel", handle: "vercel", verified: true },
              { name: "TypeScript", handle: "typescript", verified: true },
            ].map((account) => (
              <div
                key={account.handle}
                className="flex items-center gap-3 px-4 py-3 hover:bg-zinc-800 transition-colors"
              >
                <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarGradient(account.handle)} flex items-center justify-center text-white font-bold`}>
                  {account.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="font-bold truncate">{account.name}</span>
                    {account.verified && (
                      <svg viewBox="0 0 22 22" className="w-5 h-5 fill-sky-500">
                        <path d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246z" />
                      </svg>
                    )}
                  </div>
                  <div className="text-zinc-500 text-sm truncate">@{account.handle}</div>
                </div>
                <button className="px-4 py-1.5 bg-white text-black font-bold rounded-full text-sm hover:bg-zinc-200 transition-colors">
                  Follow
                </button>
              </div>
            ))}
            <button className="w-full px-4 py-4 hover:bg-zinc-800 transition-colors text-left text-sky-500">
              Show more
            </button>
          </div>

          {/* Footer Links */}
          <div className="mt-4 px-4 text-[13px] text-zinc-500 flex flex-wrap gap-x-3 gap-y-1">
            <a href="#" className="hover:underline">Terms of Service</a>
            <a href="#" className="hover:underline">Privacy Policy</a>
            <a href="#" className="hover:underline">Cookie Policy</a>
            <a href="#" className="hover:underline">Accessibility</a>
            <a href="#" className="hover:underline">Ads info</a>
            <a href="#" className="hover:underline">More</a>
            <span>© 2026 X Corp.</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
