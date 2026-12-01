// Ember Isle tuning: every number the game balances on lives here, so a
// balance change is one edit and the rest of the game just reads it.

export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1800;
export const ISLAND_CX = 1200;
export const ISLAND_CY = 900;
export const ISLAND_RX = 1020;
export const ISLAND_RY = 740;
export const BEACH_WIDTH = 52;

export const DAY_LENGTH = 150;
export const DAY_END = 95;
export const DUSK_END = 105;
export const RESCUE_DAY = 4;

export const PLAYER_SPEED = 205;
export const PLAYER_RADIUS = 16;
export const GATHER_RANGE = 72;
export const ATTACK_RANGE = 82;
export const ATTACK_ARC = 1.9;

export const HUNGER_MAX = 100;
export const HEALTH_MAX = 100;
export const HUNGER_DRAIN_PER_SECOND = 100 / 165;
export const STARVE_DAMAGE_PER_SECOND = 2;
export const REGEN_NEAR_FIRE_PER_SECOND = 1.6;
export const REGEN_IN_SHELTER_PER_SECOND = 2.6;
export const BERRY_FOOD = 30;
export const BERRY_HEAL = 5;

export const WOLF_SPEED = 138;
export const WOLF_DAMAGE = 12;
export const WOLF_HEALTH = 2;
export const WOLF_ATTACK_RANGE = 30;
export const WOLF_ATTACK_COOLDOWN = 1.0;
export const WOLF_WARN_RANGE = 320;

export const LIGHT_FIRE = 235;
export const LIGHT_TORCH = 155;
export const LIGHT_SHELTER = 130;
export const LIGHT_PLAYER_NIGHT = 105;
export const NIGHT_DARKNESS = 0.82;

export const RECIPES = {
  campfire: { name: 'Campfire', key: '1', wood: 5, stone: 3, fiber: 0, note: 'Light keeps wolves away. Restores health nearby.' },
  shelter: { name: 'Shelter', key: '2', wood: 8, stone: 0, fiber: 4, note: 'A safe roof. Wolves will not enter its ring.' },
  torch: { name: 'Torch', key: '3', wood: 2, stone: 0, fiber: 1, note: 'Carry light with you. Press T to light it.' },
  spear: { name: 'Spear', key: '4', wood: 3, stone: 2, fiber: 0, note: 'Press Space to strike. Two hits drive a wolf off.' },
};

export const PALETTE = {
  waterDeep: '#14606e',
  waterShallow: '#2e8b9a',
  foam: '#cfeef0',
  sand: '#e3c98f',
  sandDark: '#cbb070',
  grass: '#5d9b4a',
  grassDark: '#4a7f3c',
  grassLight: '#77b25e',
  pine: '#2f6b3a',
  pineDark: '#245430',
  palm: '#3f8f4f',
  rock: '#8d8d94',
  rockDark: '#6e6e75',
  berry: '#c0392b',
  wood: '#8a5a33',
  hudPanel: 'rgba(20, 26, 22, 0.72)',
  hudEdge: '#d8c690',
  hudText: '#f4ead0',
  hudDim: '#9a917c',
  fire: '#ff9a2e',
  fireCore: '#ffd76a',
};
