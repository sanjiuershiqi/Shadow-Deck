export const MAX_ENERGY = 3;
export const HAND_SIZE = 5;
export const MAX_HAND_SIZE = 10;

export const STARTING_DECK = [
  { id: "strike", type: "ATTACK", cost: 1, value: 6, rarity: "COMMON" },
  { id: "strike", type: "ATTACK", cost: 1, value: 6, rarity: "COMMON" },
  { id: "strike", type: "ATTACK", cost: 1, value: 6, rarity: "COMMON" },
  { id: "strike", type: "ATTACK", cost: 1, value: 6, rarity: "COMMON" },
  { id: "defend", type: "SKILL", cost: 1, value: 5, rarity: "COMMON" },
  { id: "defend", type: "SKILL", cost: 1, value: 5, rarity: "COMMON" },
  { id: "defend", type: "SKILL", cost: 1, value: 5, rarity: "COMMON" },
  { id: "defend", type: "SKILL", cost: 1, value: 5, rarity: "COMMON" },
  { id: "bash", type: "ATTACK", cost: 2, value: 8, rarity: "COMMON" },
];

export const CARD_POOL = [
  { id: "heavy-blade", type: "ATTACK", cost: 2, value: 14, rarity: "COMMON" },
  { id: "iron-wave", type: "ATTACK", cost: 1, value: 5, rarity: "COMMON" },
  { id: "pommel", type: "ATTACK", cost: 1, value: 9, rarity: "COMMON" },
  { id: "shrug", type: "SKILL", cost: 1, value: 8, rarity: "COMMON" },
  { id: "impervious", type: "SKILL", cost: 2, value: 30, rarity: "RARE", exhaust: true },
  { id: "bludgeon", type: "ATTACK", cost: 3, value: 32, rarity: "RARE" },
  { id: "ritual", type: "ATTACK", cost: 0, value: 15, rarity: "LEGENDARY", exhaust: true },
  { id: "feed", type: "ATTACK", cost: 1, value: 10, rarity: "RARE", exhaust: true },
];

export const ENEMIES = [
  { id: "cultist", maxHp: 120, imageEmoji: "🧙", minDmg: 6, maxDmg: 8 },
  { id: "jaw_worm", maxHp: 150, imageEmoji: "🐛", minDmg: 8, maxDmg: 12 },
  { id: "slaver", maxHp: 180, imageEmoji: "👹", minDmg: 10, maxDmg: 14 },
  { id: "dark_knight", maxHp: 250, imageEmoji: "💀", minDmg: 12, maxDmg: 16 },
  { id: "the_maw", maxHp: 400, imageEmoji: "🦷", minDmg: 15, maxDmg: 20 },
];

export const EVENT_POOL = [
  {
    id: "divine_fountain",
    effectType: "HEAL",
    value: 20,
  },
  {
    id: "hidden_trap",
    effectType: "DAMAGE",
    value: 8,
  },
  {
    id: "lost_coin_purse",
    effectType: "GOLD",
    value: 50,
  },
  {
    id: "bandit_ambush",
    effectType: "GOLD",
    value: -20,
  },
  {
    id: "cursed_idol",
    effectType: "DAMAGE",
    value: 12,
  },
  {
    id: "old_cleric",
    effectType: "HEAL",
    value: 15,
  }
];

export const shuffle = (array) => {
  let currentIndex = array.length, randomIndex;
  const newArray = [...array];
  while (currentIndex !== 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [newArray[currentIndex], newArray[randomIndex]] = [newArray[randomIndex], newArray[currentIndex]];
  }
  return newArray;
};

export const generateUUID = () => Math.random().toString(36).substring(2, 9);
