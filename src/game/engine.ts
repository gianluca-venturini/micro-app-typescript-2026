// Battle engine - handles game logic
import { 
  BattleState, 
  Creature, 
  GameAction, 
  Move, 
  TYPE_CHART, 
  BattleLogEntry,
  STARTER_CREATURES,
  WILD_CREATURES,
  DEFAULT_ITEMS 
} from "./types";

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

export function createInitialBattle(): BattleState {
  const playerCreature = deepClone(STARTER_CREATURES[Math.floor(Math.random() * STARTER_CREATURES.length)]);
  const enemyCreature = deepClone(WILD_CREATURES[Math.floor(Math.random() * WILD_CREATURES.length)]);
  
  return {
    playerCreature,
    enemyCreature,
    turn: 1,
    isPlayerTurn: playerCreature.speed >= enemyCreature.speed,
    battleLog: [
      { message: `A wild ${enemyCreature.name} appeared!`, type: "system" },
      { message: `Go, ${playerCreature.name}!`, type: "system" },
    ],
    status: "ongoing",
    playerItems: deepClone(DEFAULT_ITEMS),
  };
}

export function calculateDamage(attacker: Creature, defender: Creature, move: Move): { damage: number; effectiveness: string; isCritical: boolean } {
  if (move.power === 0) {
    return { damage: 0, effectiveness: "normal", isCritical: false };
  }

  // Base damage calculation
  const baseDamage = ((2 * 50 / 5 + 2) * move.power * (attacker.attack / defender.defense)) / 50 + 2;
  
  // Type effectiveness
  let multiplier = 1;
  let effectiveness = "normal";
  const typeInfo = TYPE_CHART[move.type];
  
  if (typeInfo.strong.includes(defender.type)) {
    multiplier = 2;
    effectiveness = "super effective";
  } else if (typeInfo.weak.includes(defender.type)) {
    multiplier = 0.5;
    effectiveness = "not very effective";
  }
  
  // Critical hit (1/16 chance)
  const isCritical = Math.random() < 0.0625;
  if (isCritical) {
    multiplier *= 1.5;
  }
  
  // Random factor (85-100%)
  const randomFactor = 0.85 + Math.random() * 0.15;
  
  const finalDamage = Math.floor(baseDamage * multiplier * randomFactor);
  
  return { damage: Math.max(1, finalDamage), effectiveness, isCritical };
}

export function executeAction(state: BattleState, action: GameAction): BattleState {
  const newState = deepClone(state);
  
  switch (action.type) {
    case "attack":
      return executeAttack(newState, action.moveName);
    case "defend":
      return executeDefend(newState);
    case "use_item":
      return executeUseItem(newState, action.itemName);
    case "flee":
      return executeFlee(newState);
    case "talk":
      return executeTalk(newState);
    case "unknown":
      newState.battleLog.push({ 
        message: `You mumble something incomprehensible... "${action.originalInput}"`, 
        type: "system" 
      });
      return newState;
  }
}

function executeAttack(state: BattleState, moveName: string): BattleState {
  const move = state.playerCreature.moves.find(
    m => m.name.toLowerCase() === moveName.toLowerCase()
  );
  
  if (!move) {
    // Try to find a similar move
    const availableMoves = state.playerCreature.moves.map(m => m.name).join(", ");
    state.battleLog.push({ 
      message: `${state.playerCreature.name} doesn't know that move! Available: ${availableMoves}`, 
      type: "system" 
    });
    return state;
  }
  
  if (move.pp <= 0) {
    state.battleLog.push({ message: `No PP left for ${move.name}!`, type: "system" });
    return state;
  }
  
  // Player attacks
  move.pp--;
  state.battleLog.push({ 
    message: `${state.playerCreature.name} used ${move.name}!`, 
    type: "action" 
  });
  
  // Check accuracy
  if (Math.random() * 100 > move.accuracy) {
    state.battleLog.push({ message: "But it missed!", type: "system" });
  } else {
    const { damage, effectiveness, isCritical } = calculateDamage(
      state.playerCreature, 
      state.enemyCreature, 
      move
    );
    
    if (damage > 0) {
      state.enemyCreature.hp = Math.max(0, state.enemyCreature.hp - damage);
      
      if (isCritical) {
        state.battleLog.push({ message: "A critical hit!", type: "critical" });
      }
      
      if (effectiveness !== "normal") {
        state.battleLog.push({ message: `It's ${effectiveness}!`, type: "effect" });
      }
      
      state.battleLog.push({ 
        message: `${state.enemyCreature.name} took ${damage} damage!`, 
        type: "damage" 
      });
    }
    
    // Apply effects
    if (move.effect && Math.random() < 0.3) {
      applyEffect(state, move.effect, false);
    }
  }
  
  // Check if enemy fainted
  if (state.enemyCreature.hp <= 0) {
    state.battleLog.push({ 
      message: `${state.enemyCreature.name} fainted!`, 
      type: "system" 
    });
    state.battleLog.push({ message: "You won the battle!", type: "system" });
    state.status = "won";
    return state;
  }
  
  // Enemy turn
  return executeEnemyTurn(state);
}

function executeEnemyTurn(state: BattleState): BattleState {
  const enemy = state.enemyCreature;
  const availableMoves = enemy.moves.filter(m => m.pp > 0);
  
  if (availableMoves.length === 0) {
    state.battleLog.push({ message: `${enemy.name} has no moves left!`, type: "system" });
    return state;
  }
  
  // AI: Pick a move (weighted towards higher power moves)
  const move = availableMoves[Math.floor(Math.random() * availableMoves.length)];
  move.pp--;
  
  state.battleLog.push({ message: `${enemy.name} used ${move.name}!`, type: "action" });
  
  // Check accuracy
  if (Math.random() * 100 > move.accuracy) {
    state.battleLog.push({ message: "But it missed!", type: "system" });
  } else {
    const { damage, effectiveness, isCritical } = calculateDamage(enemy, state.playerCreature, move);
    
    if (damage > 0) {
      state.playerCreature.hp = Math.max(0, state.playerCreature.hp - damage);
      
      if (isCritical) {
        state.battleLog.push({ message: "A critical hit!", type: "critical" });
      }
      
      if (effectiveness !== "normal") {
        state.battleLog.push({ message: `It's ${effectiveness}!`, type: "effect" });
      }
      
      state.battleLog.push({ 
        message: `${state.playerCreature.name} took ${damage} damage!`, 
        type: "damage" 
      });
    }
  }
  
  // Check if player fainted
  if (state.playerCreature.hp <= 0) {
    state.battleLog.push({ 
      message: `${state.playerCreature.name} fainted!`, 
      type: "system" 
    });
    state.battleLog.push({ message: "You lost the battle...", type: "system" });
    state.status = "lost";
  }
  
  state.turn++;
  return state;
}

function executeDefend(state: BattleState): BattleState {
  state.battleLog.push({ 
    message: `${state.playerCreature.name} braces for impact!`, 
    type: "action" 
  });
  
  // Temporarily boost defense (simulated by reducing incoming damage)
  const originalDefense = state.playerCreature.defense;
  state.playerCreature.defense = Math.floor(originalDefense * 1.5);
  
  state = executeEnemyTurn(state);
  
  // Restore defense
  state.playerCreature.defense = originalDefense;
  
  return state;
}

function executeUseItem(state: BattleState, itemName: string): BattleState {
  const item = state.playerItems.find(
    i => i.name.toLowerCase() === itemName.toLowerCase() && i.quantity > 0
  );
  
  if (!item) {
    const availableItems = state.playerItems
      .filter(i => i.quantity > 0)
      .map(i => `${i.name} (${i.quantity})`)
      .join(", ");
    state.battleLog.push({ 
      message: `You don't have that item! Available: ${availableItems || "None"}`, 
      type: "system" 
    });
    return state;
  }
  
  item.quantity--;
  
  if (item.type === "heal") {
    const healAmount = Math.min(item.value, state.playerCreature.maxHp - state.playerCreature.hp);
    state.playerCreature.hp += healAmount;
    state.battleLog.push({ 
      message: `You used ${item.name}! ${state.playerCreature.name} recovered ${healAmount} HP!`, 
      type: "effect" 
    });
  } else if (item.type === "boost") {
    state.playerCreature.attack += item.value;
    state.battleLog.push({ 
      message: `You used ${item.name}! ${state.playerCreature.name}'s attack rose!`, 
      type: "effect" 
    });
  }
  
  return executeEnemyTurn(state);
}

function executeFlee(state: BattleState): BattleState {
  const escapeChance = (state.playerCreature.speed / state.enemyCreature.speed) * 0.5;
  
  if (Math.random() < escapeChance) {
    state.battleLog.push({ message: "Got away safely!", type: "system" });
    state.status = "won"; // Treat as win for new battle
  } else {
    state.battleLog.push({ message: "Can't escape!", type: "system" });
    state = executeEnemyTurn(state);
  }
  
  return state;
}

function executeTalk(state: BattleState): BattleState {
  const responses = [
    `${state.enemyCreature.name} stares at you blankly...`,
    `${state.enemyCreature.name} seems uninterested in conversation.`,
    `${state.enemyCreature.name} growls menacingly!`,
    `${state.enemyCreature.name} tilts its head curiously.`,
    `"${state.enemyCreature.name}!" it cries out.`,
  ];
  
  state.battleLog.push({ 
    message: responses[Math.floor(Math.random() * responses.length)], 
    type: "system" 
  });
  
  return state;
}

function applyEffect(state: BattleState, effect: string, toPlayer: boolean): void {
  const target = toPlayer ? state.playerCreature : state.enemyCreature;
  
  switch (effect) {
    case "burn":
      state.battleLog.push({ message: `${target.name} was burned!`, type: "effect" });
      break;
    case "paralyze":
      state.battleLog.push({ message: `${target.name} was paralyzed!`, type: "effect" });
      break;
    case "sleep":
      state.battleLog.push({ message: `${target.name} fell asleep!`, type: "effect" });
      break;
  }
}

