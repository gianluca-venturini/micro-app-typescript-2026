// Game Boy-style battle game types

export interface Creature {
  name: string;
  nickname?: string;
  type: CreatureType;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  speed: number;
  moves: Move[];
  sprite: string;
}

export type CreatureType = 
  | "fire" 
  | "water" 
  | "grass" 
  | "electric" 
  | "normal"
  | "ghost"
  | "dragon";

export interface Move {
  name: string;
  type: CreatureType;
  power: number;
  accuracy: number;
  pp: number;
  maxPp: number;
  effect?: MoveEffect;
}

export type MoveEffect = "burn" | "paralyze" | "sleep" | "heal" | "boost_attack" | "boost_defense";

export interface BattleState {
  playerCreature: Creature;
  enemyCreature: Creature;
  turn: number;
  isPlayerTurn: boolean;
  battleLog: BattleLogEntry[];
  status: "ongoing" | "won" | "lost";
  playerItems: Item[];
}

export interface BattleLogEntry {
  message: string;
  type: "action" | "damage" | "effect" | "system" | "critical";
}

export interface Item {
  name: string;
  type: "heal" | "boost" | "capture";
  value: number;
  quantity: number;
}

export type GameAction = 
  | { type: "attack"; moveName: string }
  | { type: "defend" }
  | { type: "use_item"; itemName: string }
  | { type: "flee" }
  | { type: "talk" }
  | { type: "unknown"; originalInput: string };

// Type effectiveness chart
export const TYPE_CHART: Record<CreatureType, { strong: CreatureType[]; weak: CreatureType[] }> = {
  fire: { strong: ["grass"], weak: ["water"] },
  water: { strong: ["fire"], weak: ["grass", "electric"] },
  grass: { strong: ["water"], weak: ["fire"] },
  electric: { strong: ["water"], weak: ["grass"] },
  normal: { strong: [], weak: ["ghost"] },
  ghost: { strong: ["ghost"], weak: ["normal"] },
  dragon: { strong: ["dragon"], weak: [] },
};

// Starter creatures
export const STARTER_CREATURES: Creature[] = [
  {
    name: "Flamepup",
    type: "fire",
    hp: 45,
    maxHp: 45,
    attack: 52,
    defense: 43,
    speed: 65,
    sprite: "🔥🐕",
    moves: [
      { name: "Ember", type: "fire", power: 40, accuracy: 100, pp: 25, maxPp: 25 },
      { name: "Tackle", type: "normal", power: 35, accuracy: 95, pp: 35, maxPp: 35 },
      { name: "Growl", type: "normal", power: 0, accuracy: 100, pp: 40, maxPp: 40, effect: "boost_defense" },
      { name: "Fire Fang", type: "fire", power: 65, accuracy: 95, pp: 15, maxPp: 15, effect: "burn" },
    ],
  },
  {
    name: "Aquaphin",
    type: "water",
    hp: 50,
    maxHp: 50,
    attack: 48,
    defense: 65,
    speed: 43,
    sprite: "💧🐬",
    moves: [
      { name: "Water Gun", type: "water", power: 40, accuracy: 100, pp: 25, maxPp: 25 },
      { name: "Tackle", type: "normal", power: 35, accuracy: 95, pp: 35, maxPp: 35 },
      { name: "Bubble", type: "water", power: 20, accuracy: 100, pp: 30, maxPp: 30 },
      { name: "Aqua Jet", type: "water", power: 55, accuracy: 100, pp: 20, maxPp: 20 },
    ],
  },
];

// Enemy creatures pool
export const WILD_CREATURES: Creature[] = [
  {
    name: "Zaprat",
    type: "electric",
    hp: 35,
    maxHp: 35,
    attack: 55,
    defense: 30,
    speed: 90,
    sprite: "⚡🐀",
    moves: [
      { name: "Thunder Shock", type: "electric", power: 40, accuracy: 100, pp: 30, maxPp: 30, effect: "paralyze" },
      { name: "Quick Attack", type: "normal", power: 40, accuracy: 100, pp: 30, maxPp: 30 },
      { name: "Tail Whip", type: "normal", power: 0, accuracy: 100, pp: 30, maxPp: 30 },
    ],
  },
  {
    name: "Leafox",
    type: "grass",
    hp: 45,
    maxHp: 45,
    attack: 49,
    defense: 49,
    speed: 45,
    sprite: "🌿🦊",
    moves: [
      { name: "Vine Whip", type: "grass", power: 45, accuracy: 100, pp: 25, maxPp: 25 },
      { name: "Tackle", type: "normal", power: 35, accuracy: 95, pp: 35, maxPp: 35 },
      { name: "Leech Seed", type: "grass", power: 0, accuracy: 90, pp: 10, maxPp: 10, effect: "heal" },
    ],
  },
  {
    name: "Spectrail",
    type: "ghost",
    hp: 30,
    maxHp: 30,
    attack: 35,
    defense: 30,
    speed: 80,
    sprite: "👻🌀",
    moves: [
      { name: "Lick", type: "ghost", power: 30, accuracy: 100, pp: 30, maxPp: 30, effect: "paralyze" },
      { name: "Night Shade", type: "ghost", power: 50, accuracy: 100, pp: 15, maxPp: 15 },
      { name: "Hypnosis", type: "ghost", power: 0, accuracy: 60, pp: 20, maxPp: 20, effect: "sleep" },
    ],
  },
  {
    name: "Dragling",
    type: "dragon",
    hp: 55,
    maxHp: 55,
    attack: 60,
    defense: 45,
    speed: 50,
    sprite: "🐲✨",
    moves: [
      { name: "Dragon Breath", type: "dragon", power: 60, accuracy: 100, pp: 20, maxPp: 20 },
      { name: "Scratch", type: "normal", power: 40, accuracy: 100, pp: 35, maxPp: 35 },
      { name: "Leer", type: "normal", power: 0, accuracy: 100, pp: 30, maxPp: 30 },
    ],
  },
];

// Default items
export const DEFAULT_ITEMS: Item[] = [
  { name: "Potion", type: "heal", value: 20, quantity: 3 },
  { name: "Super Potion", type: "heal", value: 50, quantity: 1 },
  { name: "Attack Boost", type: "boost", value: 10, quantity: 2 },
];

