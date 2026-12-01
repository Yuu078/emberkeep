// EMBERKEEP — tuning constants for the whole game.
// One place for the numbers that shape a run: how long a day lasts, what a
// fire pit costs, how hard the frost pack bites on night three.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const WORLD_W = 2520;
export const WORLD_H = 1680;

// One full day: gather in the light, brace at dusk, hold the dark back.
export const DAY_SECONDS = 78;
export const DUSK_SECONDS = 16;
export const NIGHT_SECONDS = 58;
export const CYCLE_SECONDS = DAY_SECONDS + DUSK_SECONDS + NIGHT_SECONDS;

export const PLAYER_SPEED = 196; // px per second
export const PLAYER_RADIUS = 15;
export const REACH = 64; // how far the keeper's hands stretch

export const MAX_HEALTH = 100;
export const MAX_HUNGER = 100;
export const MAX_WARMTH = 100;

export const HUNGER_PER_SECOND = 100 / 210; // an empty belly in ~3.5 minutes
export const STARVE_HEALTH_PER_SECOND = 3.2;
export const FREEZE_HEALTH_PER_SECOND = 4.4;
export const WARMTH_DRAIN_NIGHT = 100 / 46; // unlit cold bites fast
export const WARMTH_REGEN_LIT = 26; // per second while standing in firelight

export const HEARTH_FUEL_MAX = 100;
export const HEARTH_FUEL_PER_WOOD = 26;
export const HEARTH_BURN_PER_SECOND = 100 / 150; // a full hearth lasts 2.5 min

export const ITEM_DEFS = {
  wood: { label: 'Emberwood', color: '#b4762e' },
  stone: { label: 'Stone', color: '#9aa3ad' },
  berry: { label: 'Frostberries', color: '#d84f6a', food: 16 },
  resin: { label: 'Pine Resin', color: '#e8a33d' },
  meat: { label: 'Raw Hare Meat', color: '#c96f6f' },
  roast: { label: 'Roast Meat', color: '#a5502f', food: 46 },
};

export const RECIPES = {
  firepit: {
    label: 'Fire Pit',
    cost: { wood: 3, stone: 2 },
    blurb: 'A second hearth: light, warmth and a place to roast.',
  },
  trap: {
    label: 'Spike Trap',
    cost: { wood: 2, stone: 1 },
    blurb: 'Felled pine spikes. The first wolf that steps in does not leave.',
  },
  lantern: {
    label: 'Lantern Post',
    cost: { wood: 2, resin: 1 },
    blurb: 'A resin lantern on a post. Small light, never goes out.',
  },
};

export const WOLF = {
  speedBase: 118,
  speedPerNight: 9,
  biteDamage: 9,
  biteCooldown: 0.9,
  health: 30,
  countBase: 3,
  countPerNight: 1,
};

export const COLORS = {
  daySky: '#a8c6d8',
  duskSky: '#e8975a',
  nightSky: '#131c2e',
  snow: '#dde5ea',
  snowShadow: '#c3d2dc',
  grass: '#7d9b6d',
  grassDark: '#5f7f52',
  pond: '#7fb2c9',
  pineTrunk: '#6b4a2f',
  pineDark: '#2e4d3a',
  pineLight: '#3f6b4c',
  ember: '#ff9a3c',
  emberBright: '#ffc46b',
  wolfFur: '#5d6b7d',
  wolfDark: '#3d4856',
  hareFur: '#cbb59a',
  panel: '#2b1d12',
  panelEdge: '#8a6134',
  parchment: '#f3e2bc',
};
