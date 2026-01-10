import { useState } from "react";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";

export default function App() {
  const [poem, setPoem] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);

  async function generatePoem() {
    if (!topic.trim()) return;
    setLoading(true);
    setPoem("");
    try {
      const stream = await trpc.writePoem.mutate({ topic });
      for await (const chunk of stream) {
        setPoem((prev) => (prev ?? "") + chunk);
      }
    } catch (error) {
      console.error("Failed to generate poem:", error);
      setPoem("Error generating poem");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-violet-950 via-slate-900 to-fuchsia-950">
      <div className="text-center space-y-8 p-10 max-w-2xl">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-violet-300 via-fuchsia-300 to-amber-200 bg-clip-text text-transparent">
          AI Poem Generator
        </h1>
        <p className="text-violet-300/70 text-lg">
          Powered by Gemini & Vercel AI SDK
        </p>

        <div className="flex gap-3 justify-center">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && generatePoem()}
            placeholder="Enter a topic (e.g. autumn leaves)"
            className="px-5 py-3 bg-white/5 border border-violet-500/30 rounded-xl text-violet-100 placeholder:text-violet-400/50 focus:outline-none focus:ring-2 focus:ring-fuchsia-500/50 focus:border-fuchsia-500/50 w-72 backdrop-blur-sm"
          />
          <Button
            onClick={generatePoem}
            disabled={loading || !topic.trim()}
            className="h-auto bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white px-6 py-3 rounded-xl font-medium shadow-lg shadow-fuchsia-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Writing..." : "Write Poem"}
          </Button>
        </div>

        {poem && (
          <div className="mt-8 p-8 bg-white/5 backdrop-blur-md rounded-2xl border border-violet-500/20 shadow-2xl">
            <p className="text-xl text-violet-100 whitespace-pre-line leading-relaxed font-serif italic">
              {poem}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
