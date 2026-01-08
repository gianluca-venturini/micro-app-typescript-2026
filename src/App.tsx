import { useState, useEffect, useCallback, useRef } from "react";

const GRID_SIZE = 20;
const CELL_SIZE = 24;
const INITIAL_SPEED = 150;

type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";
type Position = { x: number; y: number };

function getRandomPosition(snake: Position[]): Position {
  let position: Position;
  do {
    position = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
  } while (snake.some((s) => s.x === position.x && s.y === position.y));
  return position;
}

export default function App() {
  const [snake, setSnake] = useState<Position[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Position>({ x: 15, y: 10 });
  const [direction, setDirection] = useState<Direction>("RIGHT");
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [highScore, setHighScore] = useState(0);

  const directionRef = useRef(direction);
  const gameLoopRef = useRef<number | null>(null);

  // Update direction ref when direction changes
  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  const resetGame = useCallback(() => {
    setSnake([{ x: 10, y: 10 }]);
    setFood({ x: 15, y: 10 });
    setDirection("RIGHT");
    setGameOver(false);
    setScore(0);
    setIsPaused(false);
    setGameStarted(true);
  }, []);

  const moveSnake = useCallback(() => {
    if (gameOver || isPaused || !gameStarted) return;

    setSnake((prevSnake) => {
      const head = prevSnake[0];
      let newHead: Position;

      switch (directionRef.current) {
        case "UP":
          newHead = { x: head.x, y: head.y - 1 };
          break;
        case "DOWN":
          newHead = { x: head.x, y: head.y + 1 };
          break;
        case "LEFT":
          newHead = { x: head.x - 1, y: head.y };
          break;
        case "RIGHT":
          newHead = { x: head.x + 1, y: head.y };
          break;
      }

      // Wrap around walls
      if (newHead.x < 0) newHead.x = GRID_SIZE - 1;
      if (newHead.x >= GRID_SIZE) newHead.x = 0;
      if (newHead.y < 0) newHead.y = GRID_SIZE - 1;
      if (newHead.y >= GRID_SIZE) newHead.y = 0;

      // Check self collision
      if (prevSnake.some((s) => s.x === newHead.x && s.y === newHead.y)) {
        setGameOver(true);
        setHighScore((prev) => Math.max(prev, score));
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check if food eaten
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore((prev) => prev + 10);
        setFood(getRandomPosition(newSnake));
        return newSnake;
      }

      // Remove tail if no food eaten
      newSnake.pop();
      return newSnake;
    });
  }, [gameOver, isPaused, gameStarted, food, score]);

  // Game loop
  useEffect(() => {
    if (gameStarted && !gameOver && !isPaused) {
      gameLoopRef.current = window.setInterval(moveSnake, INITIAL_SPEED);
    }

    return () => {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
      }
    };
  }, [moveSnake, gameStarted, gameOver, isPaused]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameOver) {
        if (e.key === " " || e.key === "Enter") {
          resetGame();
        }
        return;
      }

      if (!gameStarted) {
        if (e.key === " " || e.key === "Enter") {
          setGameStarted(true);
        }
        return;
      }

      const key = e.key.toLowerCase();

      // Pause toggle
      if (key === "p" || key === "escape") {
        setIsPaused((prev) => !prev);
        return;
      }

      // Direction change with WASD
      if (key === "w" && directionRef.current !== "DOWN") {
        setDirection("UP");
      } else if (key === "s" && directionRef.current !== "UP") {
        setDirection("DOWN");
      } else if (key === "a" && directionRef.current !== "RIGHT") {
        setDirection("LEFT");
      } else if (key === "d" && directionRef.current !== "LEFT") {
        setDirection("RIGHT");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [gameOver, gameStarted, resetGame]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0a0a0f] overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-lime-500/5 rounded-full blur-3xl" />
      </div>

      {/* Grid pattern overlay */}
      <div 
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
          backgroundSize: '20px 20px'
        }}
      />

      <div className="relative z-10 flex flex-col items-center gap-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 
            className="text-5xl font-black tracking-tighter"
            style={{
              fontFamily: "'Courier New', monospace",
              background: "linear-gradient(135deg, #22c55e 0%, #06b6d4 50%, #84cc16 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              textShadow: "0 0 40px rgba(34, 197, 94, 0.3)"
            }}
          >
            SNAKE
          </h1>
          <p className="text-emerald-400/60 text-sm font-mono tracking-widest">
            [ USE WASD TO MOVE ]
          </p>
        </div>

        {/* Score display */}
        <div className="flex gap-8 font-mono">
          <div className="flex flex-col items-center">
            <span className="text-emerald-400/50 text-xs tracking-wider">SCORE</span>
            <span className="text-3xl font-bold text-emerald-300" style={{ textShadow: "0 0 20px rgba(52, 211, 153, 0.5)" }}>
              {score.toString().padStart(4, "0")}
            </span>
          </div>
          <div className="w-px bg-gradient-to-b from-transparent via-emerald-500/30 to-transparent" />
          <div className="flex flex-col items-center">
            <span className="text-cyan-400/50 text-xs tracking-wider">HIGH SCORE</span>
            <span className="text-3xl font-bold text-cyan-300" style={{ textShadow: "0 0 20px rgba(34, 211, 238, 0.5)" }}>
              {highScore.toString().padStart(4, "0")}
            </span>
          </div>
        </div>

        {/* Game board */}
        <div 
          className="relative rounded-2xl p-1"
          style={{
            background: "linear-gradient(135deg, rgba(34, 197, 94, 0.3), rgba(6, 182, 212, 0.3))",
            boxShadow: "0 0 60px rgba(34, 197, 94, 0.15), inset 0 0 30px rgba(0,0,0,0.5)"
          }}
        >
          <div
            className="relative rounded-xl overflow-hidden"
            style={{
              width: GRID_SIZE * CELL_SIZE,
              height: GRID_SIZE * CELL_SIZE,
              background: "linear-gradient(180deg, #0d1117 0%, #0a0a0f 100%)",
              boxShadow: "inset 0 0 100px rgba(0,0,0,0.8)"
            }}
          >
            {/* Grid lines */}
            <div 
              className="absolute inset-0 opacity-10"
              style={{
                backgroundImage: `linear-gradient(rgba(34, 197, 94, 0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(34, 197, 94, 0.3) 1px, transparent 1px)`,
                backgroundSize: `${CELL_SIZE}px ${CELL_SIZE}px`
              }}
            />

            {/* Snake */}
            {snake.map((segment, index) => {
              const isHead = index === 0;
              const progress = index / snake.length;
              
              return (
                <div
                  key={index}
                  className="absolute transition-all duration-75 ease-linear"
                  style={{
                    width: CELL_SIZE - 2,
                    height: CELL_SIZE - 2,
                    left: segment.x * CELL_SIZE + 1,
                    top: segment.y * CELL_SIZE + 1,
                    background: isHead 
                      ? "linear-gradient(135deg, #4ade80, #22c55e)"
                      : `linear-gradient(135deg, rgba(34, 197, 94, ${1 - progress * 0.6}), rgba(16, 185, 129, ${1 - progress * 0.6}))`,
                    borderRadius: isHead ? "6px" : "4px",
                    boxShadow: isHead 
                      ? "0 0 20px rgba(74, 222, 128, 0.6), inset 0 0 10px rgba(255,255,255,0.2)" 
                      : `0 0 ${10 - progress * 8}px rgba(34, 197, 94, ${0.4 - progress * 0.3})`,
                    transform: isHead ? "scale(1.05)" : "scale(1)",
                  }}
                >
                  {/* Snake head eyes */}
                  {isHead && (
                    <>
                      <div
                        className="absolute w-2 h-2 bg-white rounded-full"
                        style={{
                          top: direction === "DOWN" ? "auto" : direction === "UP" ? "3px" : "4px",
                          bottom: direction === "DOWN" ? "3px" : "auto",
                          left: direction === "LEFT" ? "3px" : direction === "RIGHT" ? "auto" : "4px",
                          right: direction === "RIGHT" ? "3px" : "auto",
                          boxShadow: "inset 2px 2px 0 #0a0a0f"
                        }}
                      />
                      <div
                        className="absolute w-2 h-2 bg-white rounded-full"
                        style={{
                          top: direction === "DOWN" ? "auto" : direction === "UP" ? "3px" : "4px",
                          bottom: direction === "DOWN" ? "3px" : "auto",
                          left: direction === "LEFT" ? "3px" : direction === "RIGHT" ? "auto" : "auto",
                          right: direction === "RIGHT" ? "3px" : direction === "LEFT" ? "auto" : "4px",
                          boxShadow: "inset 2px 2px 0 #0a0a0f"
                        }}
                      />
                    </>
                  )}
                </div>
              );
            })}

            {/* Food */}
            <div
              className="absolute animate-pulse"
              style={{
                width: CELL_SIZE - 4,
                height: CELL_SIZE - 4,
                left: food.x * CELL_SIZE + 2,
                top: food.y * CELL_SIZE + 2,
                background: "radial-gradient(circle at 30% 30%, #f87171, #ef4444, #dc2626)",
                borderRadius: "50%",
                boxShadow: "0 0 20px rgba(239, 68, 68, 0.6), 0 0 40px rgba(239, 68, 68, 0.3), inset 0 0 10px rgba(255,255,255,0.3)",
              }}
            >
              {/* Apple shine */}
              <div 
                className="absolute w-1.5 h-1.5 bg-white/60 rounded-full"
                style={{ top: "4px", left: "5px" }}
              />
              {/* Apple stem */}
              <div 
                className="absolute w-1 h-2 bg-green-600 rounded-full"
                style={{ top: "-4px", left: "50%", transform: "translateX(-50%) rotate(15deg)" }}
              />
            </div>

            {/* Game overlays */}
            {!gameStarted && !gameOver && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm">
                <div className="text-center space-y-4">
                  <div className="text-emerald-400 text-2xl font-mono font-bold animate-pulse">
                    PRESS SPACE TO START
                  </div>
                  <div className="text-emerald-400/50 text-sm font-mono space-y-1">
                    <div>W - Up</div>
                    <div>A - Left</div>
                    <div>S - Down</div>
                    <div>D - Right</div>
                    <div className="pt-2 text-cyan-400/50">P / ESC - Pause</div>
                  </div>
                </div>
              </div>
            )}

            {isPaused && !gameOver && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm">
                <div className="text-center space-y-2">
                  <div className="text-yellow-400 text-3xl font-mono font-bold">
                    PAUSED
                  </div>
                  <div className="text-yellow-400/50 text-sm font-mono">
                    Press P or ESC to continue
                  </div>
                </div>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 backdrop-blur-sm">
                <div className="text-center space-y-4">
                  <div className="text-red-500 text-4xl font-mono font-bold" style={{ textShadow: "0 0 30px rgba(239, 68, 68, 0.5)" }}>
                    GAME OVER
                  </div>
                  <div className="text-emerald-400 text-xl font-mono">
                    Score: <span className="text-emerald-300 font-bold">{score}</span>
                  </div>
                  {score >= highScore && score > 0 && (
                    <div className="text-yellow-400 text-lg font-mono animate-pulse">
                      🏆 NEW HIGH SCORE! 🏆
                    </div>
                  )}
                  <div className="text-emerald-400/50 text-sm font-mono pt-2 animate-pulse">
                    Press SPACE or ENTER to play again
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer controls hint */}
        <div className="flex gap-6 font-mono text-xs text-emerald-500/40">
          <span>WASD: Move</span>
          <span>P/ESC: Pause</span>
          <span>SPACE: Start/Restart</span>
        </div>
      </div>
    </div>
  );
}
