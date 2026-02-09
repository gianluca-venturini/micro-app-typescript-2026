import { useState, useEffect, useRef, useCallback } from "react";
import { trpc } from "@/lib/trpc";

interface Artwork {
  id: number;
  prompt: string;
  art: string;
  x: number;
  y: number;
  createdAt: string;
}

interface PendingSpot {
  x: number;
  y: number;
}

export default function App() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [pendingSpot, setPendingSpot] = useState<PendingSpot | null>(null);
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState<PendingSpot | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadArtworks();
  }, []);

  // Auto-focus input when prompt dialog opens
  useEffect(() => {
    if (pendingSpot && inputRef.current) {
      inputRef.current.focus();
    }
  }, [pendingSpot]);

  async function loadArtworks() {
    try {
      const data = await trpc.getArtworks.query();
      setArtworks(data);
    } catch (error) {
      console.error("Failed to load artworks:", error);
    }
  }

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      // Don't trigger if clicking on an artwork or the dialog
      if ((e.target as HTMLElement).closest("[data-artwork]")) return;
      if ((e.target as HTMLElement).closest("[data-dialog]")) return;
      if (generating) return;

      const rect = canvasRef.current!.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      setPendingSpot({ x, y });
      setPrompt("");
    },
    [generating]
  );

  async function handleGenerate() {
    if (!prompt.trim() || !pendingSpot) return;

    const spot = { ...pendingSpot };
    setPendingSpot(null);
    setGenerating(spot);

    try {
      const art = await trpc.generateArt.mutate({ prompt });
      const saved = await trpc.saveArtwork.mutate({
        prompt,
        art,
        x: spot.x,
        y: spot.y,
      });
      setArtworks((prev) => [...prev, saved]);
    } catch (error) {
      console.error("Failed to generate art:", error);
    } finally {
      setGenerating(null);
    }
  }

  function handleCancel() {
    setPendingSpot(null);
    setPrompt("");
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-gray-950 overflow-hidden">
      {/* Header */}
      <div className="flex-none flex items-center justify-between px-6 py-3 bg-black/80 border-b border-green-500/20 z-20">
        <h1 className="text-xl font-bold bg-gradient-to-r from-green-400 via-emerald-300 to-cyan-400 bg-clip-text text-transparent font-mono">
          ASCII Art Canvas
        </h1>
        <p className="text-green-500/50 text-sm font-mono">
          Click anywhere on the canvas to place art
        </p>
      </div>

      {/* Canvas (fills remaining window space) */}
      <div
        ref={canvasRef}
        onClick={handleCanvasClick}
        className="flex-1 relative overflow-hidden cursor-crosshair"
      >
        {/* Grid dots background */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(34,197,94,0.3) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        {/* Placed artworks */}
        {artworks.map((artwork) => (
          <div
            key={artwork.id}
            data-artwork
            className="absolute group"
            style={{ left: artwork.x, top: artwork.y }}
          >
            <div className="relative">
              {/* Label */}
              <div className="absolute -top-5 left-0 text-[10px] text-cyan-400/70 font-mono opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                {artwork.prompt}
              </div>
              <pre className="text-green-400 font-mono text-[11px] leading-[1.15] whitespace-pre select-none pointer-events-none">
                {artwork.art}
              </pre>
            </div>
          </div>
        ))}

        {/* Generating spinner at spot */}
        {generating && (
          <div
            className="absolute"
            style={{ left: generating.x, top: generating.y }}
          >
            <div className="flex items-center gap-2 px-3 py-2 bg-black/80 border border-green-500/40 rounded-lg backdrop-blur-sm">
              <span className="text-green-400 font-mono text-sm animate-pulse">
                █
              </span>
              <span className="text-green-400 font-mono text-xs">
                Generating...
              </span>
            </div>
          </div>
        )}

        {/* Prompt dialog */}
        {pendingSpot && (
          <div
            data-dialog
            className="absolute z-50 -translate-x-1/2 -translate-y-1/2"
            style={{
              left: pendingSpot.x,
              top: pendingSpot.y,
            }}
          >
            <div className="bg-gray-900/95 border border-green-500/40 rounded-xl p-4 backdrop-blur-md shadow-2xl shadow-green-900/30 w-80">
              <p className="text-green-400 font-mono text-xs mb-3">
                {">"} What should I draw here?
              </p>
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleGenerate();
                    if (e.key === "Escape") handleCancel();
                  }}
                  placeholder="e.g. a dragon, a castle..."
                  className="flex-1 px-3 py-2 bg-black/60 border border-green-500/30 rounded-lg text-green-100 placeholder:text-green-700/50 focus:outline-none focus:ring-1 focus:ring-green-500/50 font-mono text-sm"
                />
                <button
                  onClick={handleGenerate}
                  disabled={!prompt.trim()}
                  className="px-3 py-2 bg-green-600 hover:bg-green-500 disabled:bg-green-800/50 disabled:text-green-600 text-white rounded-lg font-mono text-sm font-medium transition-colors"
                >
                  Go
                </button>
                <button
                  onClick={handleCancel}
                  className="px-3 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg font-mono text-sm transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
