export const MAX_ENERGY = 3;
export const HAND_SIZE = 5;
export const MAX_HAND_SIZE = 10;

export const STARTING_DECK = [
  { id: "strike", name: "Strike", type: "ATTACK", cost: 1, value: 6, description: "Deal 6 DMG.", rarity: "COMMON" },
  { id: "strike", name: "Strike", type: "ATTACK", cost: 1, value: 6, description: "Deal 6 DMG.", rarity: "COMMON" },
  { id: "strike", name: "Strike", type: "ATTACK", cost: 1, value: 6, description: "Deal 6 DMG.", rarity: "COMMON" },
  { id: "strike", name: "Strike", type: "ATTACK", cost: 1, value: 6, description: "Deal 6 DMG.", rarity: "COMMON" },
  { id: "defend", name: "Defend", type: "SKILL", cost: 1, value: 5, description: "Gain 5 Block.", rarity: "COMMON" },
  { id: "defend", name: "Defend", type: "SKILL", cost: 1, value: 5, description: "Gain 5 Block.", rarity: "COMMON" },
  { id: "defend", name: "Defend", type: "SKILL", cost: 1, value: 5, description: "Gain 5 Block.", rarity: "COMMON" },
  { id: "defend", name: "Defend", type: "SKILL", cost: 1, value: 5, description: "Gain 5 Block.", rarity: "COMMON" },
  { id: "bash", name: "Bash", type: "ATTACK", cost: 2, value: 8, description: "Deal 8 DMG. Apply 2 Vulnerable.", rarity: "COMMON" },
];

export const CARD_POOL = [
  { id: "heavy-blade", name: "Heavy Blade", type: "ATTACK", cost: 2, value: 14, description: "Deal 14 DMG.", rarity: "COMMON" },
  { id: "iron-wave", name: "Iron Wave", type: "ATTACK", cost: 1, value: 5, description: "5 DMG. 5 Block.", rarity: "COMMON" },
  { id: "pommel", name: "Pommel Strike", type: "ATTACK", cost: 1, value: 9, description: "Deal 9 DMG. Draw 1.", rarity: "COMMON" },
  { id: "shrug", name: "Shrug It Off", type: "SKILL", cost: 1, value: 8, description: "8 Block. Draw 1.", rarity: "COMMON" },
  { id: "impervious", name: "Impervious", type: "SKILL", cost: 2, value: 30, description: "Gain 30 Block. Exhaust.", rarity: "RARE", exhaust: true },
  { id: "bludgeon", name: "Bludgeon", type: "ATTACK", cost: 3, value: 32, description: "Deal 32 DMG.", rarity: "RARE" },
  { id: "ritual", name: "Ritual Dagger", type: "ATTACK", cost: 0, value: 15, description: "Deal 15 DMG. Exhaust.", rarity: "LEGENDARY", exhaust: true },
  { id: "feed", name: "Feed", type: "ATTACK", cost: 1, value: 10, description: "Deal 10 DMG. Heal 3 if fatal. Exhaust.", rarity: "RARE", exhaust: true },
];

export const ENEMIES = [
  { name: "Cultist", maxHp: 120, imageEmoji: "🧙", minDmg: 6, maxDmg: 8 },
  { name: "Jaw Worm", maxHp: 150, imageEmoji: "🐛", minDmg: 8, maxDmg: 12 },
  { name: "Slaver", maxHp: 180, imageEmoji: "👹", minDmg: 10, maxDmg: 14 },
  { name: "Dark Knight", maxHp: 250, imageEmoji: "💀", minDmg: 12, maxDmg: 16 },
  { name: "The Maw", maxHp: 400, imageEmoji: "🦷", minDmg: 15, maxDmg: 20 },
];

export const EVENT_POOL = [
  {
    title: "Divine Fountain",
    description: "You stumble upon a glowing fountain. Drinking its water revitalizes your weary body.",
    effectType: "HEAL",
    value: 20,
    buttonText: "Refreshing!"
  },
  {
    title: "Hidden Trap",
    description: "You step on a loose stone and a dart flies out from the wall!",
    effectType: "DAMAGE",
    value: 8,
    buttonText: "Ouch!"
  },
  {
    title: "Lost Coin Purse",
    description: "You find a heavy leather purse dropped by a previous adventurer. It's filled with gold.",
    effectType: "GOLD",
    value: 50,
    buttonText: "Lucky!"
  },
  {
    title: "Bandit Ambush",
    description: "A bandit jumps you! You manage to escape, but he swipes some of your coins.",
    effectType: "GOLD",
    value: -20,
    buttonText: "Curses!"
  },
  {
    title: "Cursed Idol",
    description: "You touch a strange idol. A shockwave of dark energy courses through you.",
    effectType: "DAMAGE",
    value: 12,
    buttonText: "I feel weak..."
  },
  {
    title: "Old Cleric",
    description: "An old wanderer tends to your wounds.",
    effectType: "HEAL",
    value: 15,
    buttonText: "Thank you"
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
