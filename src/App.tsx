import { useState, useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { BattleState, BattleLogEntry, GameAction } from "@/game/types";
import { createInitialBattle, executeAction } from "@/game/engine";

export default function App() {
  const [gameState, setGameState] = useState<BattleState | null>(null);
  const [userInput, setUserInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [displayedLogs, setDisplayedLogs] = useState<BattleLogEntry[]>([]);
  const [currentLogIndex, setCurrentLogIndex] = useState(0);
  const logContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Initialize game
  useEffect(() => {
    startNewBattle();
  }, []);

  // Typewriter effect for battle log
  useEffect(() => {
    if (!gameState) return;
    
    if (currentLogIndex < gameState.battleLog.length) {
      const timer = setTimeout(() => {
        setDisplayedLogs(prev => [...prev, gameState.battleLog[currentLogIndex]]);
        setCurrentLogIndex(prev => prev + 1);
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [gameState, currentLogIndex]);

  // Auto-scroll log
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [displayedLogs]);

  function startNewBattle() {
    const newBattle = createInitialBattle();
    setGameState(newBattle);
    setDisplayedLogs([]);
    setCurrentLogIndex(0);
    setUserInput("");
    setTimeout(() => inputRef.current?.focus(), 100);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!userInput.trim() || !gameState || isProcessing || gameState.status !== "ongoing") return;

    setIsProcessing(true);
    
    try {
      // Get available moves and items for context
      const availableMoves = gameState.playerCreature.moves.map(m => m.name);
      const availableItems = gameState.playerItems
        .filter(i => i.quantity > 0)
        .map(i => i.name);

      // Parse natural language with AI
      const action = await trpc.parseAction.mutate({
        userInput: userInput.trim(),
        availableMoves,
        availableItems,
      }) as GameAction;

      // Execute the action
      const newState = executeAction(gameState, action);
      
      // Update state and reset log display to show new entries
      setDisplayedLogs(gameState.battleLog);
      setCurrentLogIndex(gameState.battleLog.length);
      setGameState(newState);
      setUserInput("");
      
    } catch (error) {
      console.error("Error processing action:", error);
    } finally {
      setIsProcessing(false);
    }
  }

  if (!gameState) {
    return (
      <div className="gameboy-container">
        <div className="gameboy-screen">
          <div className="loading-text">Loading...</div>
        </div>
      </div>
    );
  }

  const { playerCreature, enemyCreature, playerItems, status } = gameState;
  const playerHpPercent = (playerCreature.hp / playerCreature.maxHp) * 100;
  const enemyHpPercent = (enemyCreature.hp / enemyCreature.maxHp) * 100;

  return (
    <div className="game-wrapper">
      {/* Game Boy Device */}
      <div className="gameboy-device">
        {/* Screen bezel */}
        <div className="screen-bezel">
          <div className="power-indicator">
            <div className="power-led" />
            <span>POWER</span>
          </div>
          
          {/* Main screen */}
          <div className="gameboy-screen">
            {/* Battle scene */}
            <div className="battle-scene">
              {/* Enemy side */}
              <div className="enemy-side">
                <div className="creature-info enemy-info">
                  <div className="creature-name">{enemyCreature.name}</div>
                  <div className="hp-bar-container">
                    <span className="hp-label">HP</span>
                    <div className="hp-bar">
                      <div 
                        className="hp-fill" 
                        style={{ 
                          width: `${enemyHpPercent}%`,
                          backgroundColor: enemyHpPercent > 50 ? 'var(--gb-dark)' : 
                                         enemyHpPercent > 20 ? '#9a8c00' : '#8a2200'
                        }} 
                      />
                    </div>
                  </div>
                  <div className="hp-numbers">
                    {enemyCreature.hp}/{enemyCreature.maxHp}
                  </div>
                </div>
                <div className="creature-sprite enemy-sprite">
                  <span className="sprite-emoji">{enemyCreature.sprite}</span>
                </div>
              </div>

              {/* Player side */}
              <div className="player-side">
                <div className="creature-sprite player-sprite">
                  <span className="sprite-emoji">{playerCreature.sprite}</span>
                </div>
                <div className="creature-info player-info">
                  <div className="creature-name">{playerCreature.name}</div>
                  <div className="hp-bar-container">
                    <span className="hp-label">HP</span>
                    <div className="hp-bar">
                      <div 
                        className="hp-fill" 
                        style={{ 
                          width: `${playerHpPercent}%`,
                          backgroundColor: playerHpPercent > 50 ? 'var(--gb-dark)' : 
                                         playerHpPercent > 20 ? '#9a8c00' : '#8a2200'
                        }} 
                      />
                    </div>
                  </div>
                  <div className="hp-numbers">
                    {playerCreature.hp}/{playerCreature.maxHp}
                  </div>
                </div>
              </div>
            </div>

            {/* Battle log / Text box */}
            <div className="text-box" ref={logContainerRef}>
              {displayedLogs.map((entry, i) => (
                <div key={i} className={`log-entry log-${entry.type}`}>
                  {entry.message}
                </div>
              ))}
              {isProcessing && (
                <div className="log-entry log-system thinking">
                  <span className="thinking-dots">...</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Brand name */}
        <div className="brand-name">
          <span className="brand-text">POCKET BATTLES</span>
        </div>

        {/* Controls area */}
        <div className="controls-area">
          {/* D-Pad placeholder */}
          <div className="dpad">
            <div className="dpad-vertical" />
            <div className="dpad-horizontal" />
            <div className="dpad-center" />
          </div>

          {/* Input area (replaces A/B buttons conceptually) */}
          <div className="input-area">
            {status === "ongoing" ? (
              <form onSubmit={handleSubmit} className="command-form">
                <input
                  ref={inputRef}
                  type="text"
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  placeholder="What do you do?"
                  className="command-input"
                  disabled={isProcessing}
                  autoComplete="off"
                />
                <button 
                  type="submit" 
                  className="action-btn"
                  disabled={isProcessing || !userInput.trim()}
                >
                  GO
                </button>
              </form>
            ) : (
              <button onClick={startNewBattle} className="new-game-btn">
                {status === "won" ? "🎉 " : "💀 "}
                NEW BATTLE
              </button>
            )}
          </div>
        </div>

        {/* Start/Select buttons */}
        <div className="system-buttons">
          <button className="sys-btn" onClick={startNewBattle}>RESTART</button>
          <button className="sys-btn" onClick={() => {
            const hints = [
              "Try: 'use ember' or 'attack with water gun'",
              "Try: 'heal' or 'use potion'",
              "Try: 'defend' or 'brace yourself'",
              "Try: 'run away' or 'flee'",
              "Try: 'talk to enemy'",
            ];
            alert(hints[Math.floor(Math.random() * hints.length)]);
          }}>HELP</button>
        </div>

        {/* Speaker grille */}
        <div className="speaker-grille">
          <div className="grille-line" />
          <div className="grille-line" />
          <div className="grille-line" />
          <div className="grille-line" />
          <div className="grille-line" />
          <div className="grille-line" />
        </div>
      </div>

      {/* Side panel - Game info */}
      <div className="info-panel">
        <h2 className="panel-title">📋 Quick Reference</h2>
        
        <div className="panel-section">
          <h3>Your Moves</h3>
          <ul className="moves-list">
            {playerCreature.moves.map((move, i) => (
              <li key={i} className={`move-item type-${move.type}`}>
                <span className="move-name">{move.name}</span>
                <span className="move-stats">
                  {move.power > 0 ? `PWR ${move.power}` : "Status"} | PP {move.pp}/{move.maxPp}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel-section">
          <h3>Your Items</h3>
          <ul className="items-list">
            {playerItems.map((item, i) => (
              <li key={i} className={`item-entry ${item.quantity === 0 ? 'empty' : ''}`}>
                {item.name} × {item.quantity}
              </li>
            ))}
          </ul>
        </div>

        <div className="panel-section">
          <h3>How to Play</h3>
          <p className="help-text">
            Type naturally what you want to do! The AI will interpret your commands.
          </p>
          <ul className="examples-list">
            <li>"Use ember on the enemy"</li>
            <li>"Heal my creature"</li>
            <li>"Defend!"</li>
            <li>"Try to run away"</li>
            <li>"Say hello"</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
