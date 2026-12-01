// Paints the island ground into cached 512px chunks: soft, wobbling borders between ground types,
// grain in every cell, heather, tufts, pebbles and surf. Water gets a moving shimmer each frame.
import { TILE, CHUNK_TILES } from '../config.js';
import { hash2, valueNoise } from '../core/random.js';
import { T, TERRAIN_INFO, tileAt, isWater } from '../world/terrain.js';

const CELL = 4;
const CHUNK_PX = CHUNK_TILES * TILE;
const cache = new Map();

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const PALETTE = TERRAIN_INFO.map((t) => [hexToRgb(t.base), hexToRgb(t.alt)]);

/** The ground type under a pixel, with the border nudged by noise so edges wander. */
function groundAt(map, px, py) {
  const s = map.seed;
  const jx = (valueNoise(px / 23, py / 23, s + 3) - 0.5) * 22;
  const jy = (valueNoise(px / 23 + 50, py / 23 + 50, s + 4) - 0.5) * 22;
  return tileAt(map.terrain, Math.floor((px + jx) / TILE), Math.floor((py + jy) / TILE));
}

function paintChunk(map, cx, cy) {
  const canvas = document.createElement('canvas');
  canvas.width = CHUNK_PX;
  canvas.height = CHUNK_PX;
  const g = canvas.getContext('2d');
  const ox = cx * CHUNK_PX;
  const oy = cy * CHUNK_PX;
  const s = map.seed;
  for (let y = 0; y < CHUNK_PX; y += CELL) {
    for (let x = 0; x < CHUNK_PX; x += CELL) {
      const px = ox + x;
      const py = oy + y;
      const type = groundAt(map, px, py);
      const [a, b] = PALETTE[type];
      const grain = hash2(px >> 2, py >> 2, s);
      const patch = valueNoise(px / 60, py / 60, s + 11);
      const mix = patch * 0.7 + grain * 0.3;
      let shade = 0.92 + grain * 0.12;
      if (type === T.DEEP || type === T.SHALLOW) {
        // Deeper water darkens away from shore.
        const h = map.terrain.height[Math.min(map.size - 1, Math.floor(py / TILE)) * map.size + Math.min(map.size - 1, Math.floor(px / TILE))];
        shade = 0.75 + h * 1.1;
      }
      const r = (a[0] + (b[0] - a[0]) * mix) * shade;
      const gg = (a[1] + (b[1] - a[1]) * mix) * shade;
      const bb = (a[2] + (b[2] - a[2]) * mix) * shade;
      g.fillStyle = `rgb(${r | 0},${gg | 0},${bb | 0})`;
      g.fillRect(x, y, CELL, CELL);
    }
  }
  decorate(g, map, ox, oy);
  return canvas;
}

/** Small marks that make each ground read at a glance. */
function decorate(g, map, ox, oy) {
  const s = map.seed;
  for (let ty = 0; ty < CHUNK_TILES; ty += 1) {
    for (let tx = 0; tx < CHUNK_TILES; tx += 1) {
      const wx = ox / TILE + tx;
      const wy = oy / TILE + ty;
      const type = tileAt(map.terrain, wx, wy);
      const bx = tx * TILE;
      const by = ty * TILE;
      for (let k = 0; k < 4; k += 1) {
        const r = hash2(wx * 4 + k, wy * 7 - k, s + 21);
        const x = bx + hash2(wx, wy * 3 + k, s + 5) * TILE;
        const y = by + hash2(wx * 5 + k, wy, s + 6) * TILE;
        if (type === T.MOOR && r < 0.55) tuft(g, x, y, '#5a7f39', '#86ad57');
        else if (type === T.HEATH && r < 0.5) heather(g, x, y, r < 0.25 ? '#a86aa8' : '#c98fb6');
        else if (type === T.PINEWOOD && r < 0.45) needles(g, x, y);
        else if (type === T.TOR && r < 0.3) pebble(g, x, y, '#6f6a61', '#a7a196');
        else if (type === T.BOG && r < 0.35) bogPool(g, x, y, r);
        else if (type === T.SAND && r < 0.25) ripple(g, x, y);
      }
      if (!isWater(type)) shoreFoam(g, map, wx, wy, bx, by);
    }
  }
}

function tuft(g, x, y, dark, light) {
  g.fillStyle = dark;
  g.fillRect(x, y, 2, 5);
  g.fillRect(x + 3, y + 1, 2, 4);
  g.fillStyle = light;
  g.fillRect(x + 1, y - 1, 2, 4);
}

function heather(g, x, y, colour) {
  g.fillStyle = '#6d6a3a';
  g.fillRect(x, y + 2, 4, 2);
  g.fillStyle = colour;
  g.fillRect(x, y, 2, 2);
  g.fillRect(x + 2, y - 1, 2, 2);
}

function needles(g, x, y) {
  g.fillStyle = '#7a5a34';
  g.fillRect(x, y, 4, 1);
  g.fillRect(x + 1, y + 2, 3, 1);
}

function pebble(g, x, y, dark, light) {
  g.fillStyle = dark;
  g.fillRect(x, y + 1, 5, 3);
  g.fillStyle = light;
  g.fillRect(x + 1, y, 3, 2);
}

function bogPool(g, x, y, r) {
  g.fillStyle = 'rgba(40, 70, 70, 0.75)';
  g.beginPath();
  g.ellipse(x, y, 6 + r * 10, 3 + r * 5, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(160, 200, 190, 0.35)';
  g.fillRect(x - 3, y - 1, 4, 1);
}

function ripple(g, x, y) {
  g.fillStyle = 'rgba(150, 125, 80, 0.5)';
  g.fillRect(x, y, 7, 1);
  g.fillRect(x + 2, y + 3, 6, 1);
}

/** A pale lip of surf where land meets water. */
function shoreFoam(g, map, wx, wy, bx, by) {
  g.fillStyle = 'rgba(235, 240, 225, 0.55)';
  if (isWater(tileAt(map.terrain, wx, wy + 1))) g.fillRect(bx, by + TILE - 3, TILE, 2);
  if (isWater(tileAt(map.terrain, wx, wy - 1))) g.fillRect(bx, by, TILE, 2);
  if (isWater(tileAt(map.terrain, wx - 1, wy))) g.fillRect(bx, by, 2, TILE);
  if (isWater(tileAt(map.terrain, wx + 1, wy))) g.fillRect(bx + TILE - 2, by, 2, TILE);
}

export function drawGround(ctx, map, origin, view) {
  const x0 = Math.floor(origin.x / CHUNK_PX);
  const y0 = Math.floor(origin.y / CHUNK_PX);
  const x1 = Math.floor((origin.x + view.width) / CHUNK_PX);
  const y1 = Math.floor((origin.y + view.height) / CHUNK_PX);
  for (let cy = y0; cy <= y1; cy += 1) {
    for (let cx = x0; cx <= x1; cx += 1) {
      if (cx < 0 || cy < 0 || cx * CHUNK_TILES >= map.size || cy * CHUNK_TILES >= map.size) continue;
      const key = `${map.seed}:${cx}:${cy}`;
      let chunk = cache.get(key);
      if (!chunk) {
        chunk = paintChunk(map, cx, cy);
        cache.set(key, chunk);
      }
      // One pixel of overlap hides the seam that scaling leaves between chunks.
      ctx.drawImage(chunk, cx * CHUNK_PX - origin.x, cy * CHUNK_PX - origin.y, CHUNK_PX + 1, CHUNK_PX + 1);
    }
  }
}

/** Glints that drift across visible water. */
export function drawWaterShimmer(ctx, map, origin, view, time, wind) {
  const tx0 = Math.max(0, Math.floor(origin.x / TILE));
  const ty0 = Math.max(0, Math.floor(origin.y / TILE));
  const tx1 = Math.min(map.size - 1, Math.floor((origin.x + view.width) / TILE));
  const ty1 = Math.min(map.size - 1, Math.floor((origin.y + view.height) / TILE));
  ctx.fillStyle = 'rgba(200, 235, 240, 0.32)';
  for (let ty = ty0; ty <= ty1; ty += 1) {
    for (let tx = tx0; tx <= tx1; tx += 1) {
      if (!isWater(tileAt(map.terrain, tx, ty))) continue;
      const r = hash2(tx, ty, map.seed + 77);
      const phase = (time * (0.4 + wind * 0.6) + r * 10) % 3;
      if (phase > 1.4) continue;
      const x = tx * TILE + r * 20 - origin.x + phase * 6;
      const y = ty * TILE + ((r * 97) % 1) * 26 - origin.y;
      ctx.fillRect(x, y, 6 + Math.sin(phase * 2) * 3, 1.5);
    }
  }
}

export function clearTerrainCache() {
  cache.clear();
}
