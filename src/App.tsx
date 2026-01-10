import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";

interface Poem {
  id: number;
  topic: string;
  poem: string;
  createdAt: string;
}

export default function App() {
  const [poem, setPoem] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedPoems, setSavedPoems] = useState<Poem[]>([]);

  useEffect(() => {
    loadPoems();
  }, []);

  async function loadPoems() {
    try {
      const poems = await trpc.getPoems.query();
      setSavedPoems(poems);
    } catch (error) {
      console.error("Failed to load poems:", error);
    }
  }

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

  async function handleSavePoem() {
    if (!poem || !topic.trim()) return;
    setSaving(true);
    try {
      await trpc.savePoem.mutate({ topic, poem });
      await loadPoems();
    } catch (error) {
      console.error("Failed to save poem:", error);
    } finally {
      setSaving(false);
    }
  }

  function selectPoem(savedPoem: Poem) {
    setTopic(savedPoem.topic);
    setPoem(savedPoem.poem);
  }

  return (
    <div className="min-h-screen flex flex-col items-center bg-gradient-to-br from-violet-950 via-slate-900 to-fuchsia-950 py-10">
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
            <div className="mt-6 flex justify-end">
              <Button
                onClick={handleSavePoem}
                disabled={saving || loading}
                className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white px-5 py-2 rounded-lg font-medium shadow-lg shadow-amber-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? "Saving..." : "Save Poem"}
              </Button>
            </div>
          </div>
        )}
      </div>

      {savedPoems.length > 0 && (
        <div className="w-full max-w-4xl px-10 mt-8">
          <h2 className="text-2xl font-semibold text-violet-200 mb-4">
            Poem History
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {savedPoems.map((savedPoem) => (
              <button
                key={savedPoem.id}
                onClick={() => selectPoem(savedPoem)}
                className="text-left p-5 bg-white/5 backdrop-blur-md rounded-xl border border-violet-500/20 hover:border-fuchsia-500/40 hover:bg-white/10 transition-all cursor-pointer"
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-fuchsia-300 font-medium text-sm">
                    {savedPoem.topic}
                  </span>
                  <span className="text-violet-400/50 text-xs">
                    {new Date(savedPoem.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-violet-100/80 text-sm whitespace-pre-line line-clamp-3 font-serif italic">
                  {savedPoem.poem}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
