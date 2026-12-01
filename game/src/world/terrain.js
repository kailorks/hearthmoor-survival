// The island: a ring of sea around moor, heath, pine wood, bog and granite tors, made from noise.
import { WORLD_TILES } from '../config.js';
import { fractalNoise, clamp } from '../core/random.js';

export const T = {
  DEEP: 0,
  SHALLOW: 1,
  SAND: 2,
  MOOR: 3, // short grass
  HEATH: 4, // dry, flowering
  PINEWOOD: 5, // dark forest floor
  TOR: 6, // granite ground
  BOG: 7, // wet marsh
};

export const TERRAIN_INFO = [
  { name: 'Deep water', walk: false, speed: 0, base: '#1d4a63', alt: '#1a4058' },
  { name: 'Shallows', walk: true, speed: 0.55, base: '#3a7d8c', alt: '#37748a' },
  { name: 'Shingle', walk: true, speed: 0.95, base: '#cdb98a', alt: '#c2ad7c' },
  { name: 'Moor', walk: true, speed: 1, base: '#6f9548', alt: '#678c42' },
  { name: 'Heath', walk: true, speed: 1, base: '#9a9a4f', alt: '#8f8f47' },
  { name: 'Pinewood', walk: true, speed: 0.95, base: '#3f6a3a', alt: '#3a6236' },
  { name: 'Tor', walk: true, speed: 1, base: '#857f74', alt: '#7a756b' },
  { name: 'Bog', walk: true, speed: 0.7, base: '#55633c', alt: '#4d5a37' },
];

/** Build the tile map: elevation shaped into an island, then moisture picks the cover. */
export function generateTerrain(seed) {
  const size = WORLD_TILES;
  const tiles = new Uint8Array(size * size);
  const height = new Float32Array(size * size);
  const centre = size / 2;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const nx = (x - centre) / centre;
      const ny = (y - centre) / centre;
      const edge = Math.pow(Math.max(Math.abs(nx), Math.abs(ny)) * 0.55 + Math.hypot(nx, ny) * 0.55, 2.2);
      const elevation = clamp(fractalNoise(x / 26, y / 26, seed, 5) * 1.25 - edge * 0.85 + 0.12, 0, 1);
      const moisture = fractalNoise(x / 18 + 400, y / 18 - 300, seed + 7, 4);
      height[y * size + x] = elevation;
      tiles[y * size + x] = classify(elevation, moisture);
    }
  }
  return { size, tiles, height };
}

function classify(elevation, moisture) {
  if (elevation < 0.27) return T.DEEP;
  if (elevation < 0.33) return T.SHALLOW;
  if (elevation < 0.37) return T.SAND;
  if (elevation > 0.7) return T.TOR;
  if (elevation < 0.47 && moisture > 0.58) return T.BOG;
  if (moisture > 0.55) return T.PINEWOOD;
  if (moisture < 0.42) return T.HEATH;
  return T.MOOR;
}

export function tileAt(terrain, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= terrain.size || ty >= terrain.size) return T.DEEP;
  return terrain.tiles[ty * terrain.size + tx];
}

export const isWater = (tile) => tile === T.DEEP || tile === T.SHALLOW;
