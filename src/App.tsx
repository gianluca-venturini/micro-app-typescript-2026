import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Brain } from "lucide-react";

type Persona = "5yo" | "teenager" | "masters" | "phd";

export default function App() {
  const [explanation, setExplanation] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [persona, setPersona] = useState<Persona>("teenager");
  const [useThinking, setUseThinking] = useState(false);
  const [loading, setLoading] = useState(false);

  async function explainTopic() {
    if (!topic.trim()) return;
    setLoading(true);
    try {
      const result = await trpc.explainTopic.mutate({
        topic,
        persona,
        useThinking,
      });
      setExplanation(result.explanation);
    } catch (error) {
      console.error("Failed to generate explanation:", error);
      setExplanation("Error generating explanation");
    } finally {
      setLoading(false);
    }
  }

  const personaLabels: Record<Persona, string> = {
    "5yo": "5-Year-Old",
    "teenager": "Teenager",
    "masters": "Master's Degree",
    "phd": "PhD Level",
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-violet-950 via-slate-900 to-fuchsia-950">
      <div className="text-center space-y-8 p-10 max-w-3xl w-full">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-violet-300 via-fuchsia-300 to-amber-200 bg-clip-text text-transparent">
          AI Explainer
        </h1>
        <p className="text-violet-300/70 text-lg">
          Powered by Gemini & Vercel AI SDK
        </p>

        <div className="space-y-4">
          <div className="flex gap-3 justify-center">
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && explainTopic()}
              placeholder="What do you want explained? (e.g. quantum mechanics)"
              className="px-5 py-3 bg-white/5 border border-violet-500/30 rounded-xl text-violet-100 placeholder:text-violet-400/50 focus:outline-none focus:ring-2 focus:ring-fuchsia-500/50 focus:border-fuchsia-500/50 w-full backdrop-blur-sm"
            />
          </div>

          <div className="flex gap-3 justify-center items-center flex-wrap">
            <div className="flex items-center gap-2">
              <label className="text-violet-300/90 text-sm font-medium">
                Explain to a:
              </label>
              <Select value={persona} onValueChange={(value) => setPersona(value as Persona)}>
                <SelectTrigger className="w-48 bg-white/5 border-violet-500/30 text-violet-100 focus:ring-fuchsia-500/50 focus:border-fuchsia-500/50 backdrop-blur-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-violet-500/30 text-violet-100">
                  <SelectItem value="5yo">{personaLabels["5yo"]}</SelectItem>
                  <SelectItem value="teenager">{personaLabels["teenager"]}</SelectItem>
                  <SelectItem value="masters">{personaLabels["masters"]}</SelectItem>
                  <SelectItem value="phd">{personaLabels["phd"]}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              onClick={() => setUseThinking(!useThinking)}
              variant={useThinking ? "default" : "outline"}
              className={`${
                useThinking
                  ? "bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white border-0"
                  : "bg-white/5 border-violet-500/30 text-violet-100 hover:bg-white/10"
              } px-4 py-2 rounded-xl font-medium backdrop-blur-sm`}
            >
              <Brain className="w-4 h-4 mr-2" />
              {useThinking ? "Thinking On" : "Thinking Off"}
            </Button>

            <Button
              onClick={explainTopic}
              disabled={loading || !topic.trim()}
              className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white px-6 py-2 rounded-xl font-medium shadow-lg shadow-fuchsia-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Explaining..." : "Explain"}
            </Button>
          </div>
        </div>

        {explanation && (
          <div className="mt-8 p-8 bg-white/5 backdrop-blur-md rounded-2xl border border-violet-500/20 shadow-2xl">
            <div className="flex items-center gap-2 mb-4 pb-4 border-b border-violet-500/20">
              <span className="text-sm text-violet-300/70">Explained for:</span>
              <span className="text-sm font-semibold text-fuchsia-300">
                {personaLabels[persona]}
              </span>
              {useThinking && (
                <span className="ml-auto flex items-center gap-1 text-xs text-amber-300/80">
                  <Brain className="w-3 h-3" />
                  Extended Thinking
                </span>
              )}
            </div>
            <p className="text-lg text-violet-100 whitespace-pre-line leading-relaxed text-left">
              {explanation}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
