// Tuning for Hearthmoor: every number a designer would want to turn lives here.

export const VIEW = { width: 1280, height: 720 };
/** The world is drawn 1.75x: the camera sees this many world pixels. */
export const ZOOM = 1.75;
export const WORLD_VIEW = { width: VIEW.width / ZOOM, height: VIEW.height / ZOOM };
export const TILE = 32;
export const WORLD_TILES = 144;
export const CHUNK_TILES = 16;

/** One full day in seconds, and the share of it that is night. */
export const DAY = {
  length: 300,
  dawn: 0.2, // time-of-day fraction where night ends
  dusk: 0.72, // time-of-day fraction where night begins
  startAt: 0.28,
};

export const PLAYER = {
  speed: 150,
  sprintSpeed: 225,
  radius: 11,
  maxHealth: 100,
  maxHunger: 100,
  maxWarmth: 100,
  reach: 46,
  hungerPerSecond: 0.32,
  warmthLossNight: 0.9,
  warmthLossRain: 0.7,
  warmthGainFire: 9,
  starveDamage: 2.2,
  coldDamage: 1.8,
  regenWhenFed: 0.6,
  staminaMax: 100,
};

export const HOTBAR_SLOTS = 10;
export const STACK_MAX = 40;

export const LIGHT = {
  torchRadius: 190,
  torchSeconds: 75,
  campfireRadius: 240,
  campfireFuelMax: 120,
  campfireFuelPerWood: 30,
  playerGlow: 70,
};

export const SPAWN = {
  nightHoundsBase: 2,
  nightHoundsPerDay: 1,
  maxHostiles: 14,
  maxBoars: 9,
  maxHares: 10,
  spawnDistanceMin: 520,
  spawnDistanceMax: 760,
};

export const WEATHER = {
  minClear: 50,
  maxClear: 120,
  minRain: 30,
  maxRain: 70,
};

export const COLORS = {
  ink: '#1b1a17',
  parchment: '#efe2c2',
  ember: '#ff9a3c',
  emberDeep: '#d4572a',
  health: '#d6453d',
  hunger: '#d9a441',
  warmth: '#ef7d3a',
  stamina: '#7fb5a0',
  gloam: '#6c4fd1',
};
