// The Warden's chart: a small map of the island that fills in as it is explored.
import { TILE } from '../config.js';
import { TERRAIN_INFO } from '../world/terrain.js';

let chart = null;
let chartSeed = null;
let revealedCount = -1;

/** Mark the tiles around the player as seen. */
export function revealAround(game) {
  const { map, player } = game;
  const ptx = Math.floor(player.x / TILE);
  const pty = Math.floor(player.y / TILE);
  const r = 13;
  for (let y = pty - r; y <= pty + r; y += 1) {
    for (let x = ptx - r; x <= ptx + r; x += 1) {
      if (x < 0 || y < 0 || x >= map.size || y >= map.size) continue;
      if ((x - ptx) ** 2 + (y - pty) ** 2 > r * r) continue;
      const i = y * map.size + x;
      if (!game.explored[i]) { game.explored[i] = 1; game.exploredCount += 1; }
    }
  }
}

function paintChart(game) {
  const { map } = game;
  if (!chart || chartSeed !== map.seed) {
    chart = document.createElement('canvas');
    chart.width = map.size;
    chart.height = map.size;
    chartSeed = map.seed;
    revealedCount = -1;
  }
  if (revealedCount === game.exploredCount) return chart;
  revealedCount = game.exploredCount;
  const g = chart.getContext('2d');
  const img = g.createImageData(map.size, map.size);
  for (let i = 0; i < map.size * map.size; i += 1) {
    const seen = game.explored[i];
    const hex = TERRAIN_INFO[map.terrain.tiles[i]].base;
    const n = parseInt(hex.slice(1), 16);
    const thing = map.occupant[i];
    let r = (n >> 16) & 255;
    let gg = (n >> 8) & 255;
    let b = n & 255;
    if (thing && thing.kind === 'pine') { r *= 0.6; gg *= 0.75; b *= 0.6; }
    const k = seen ? 1 : 0.18;
    img.data[i * 4] = r * k;
    img.data[i * 4 + 1] = gg * k;
    img.data[i * 4 + 2] = b * k + (seen ? 0 : 12);
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return chart;
}

export function drawMinimap(ctx, game, x, y, size, time) {
  const { map, player } = game;
  const c = paintChart(game);
  ctx.save();
  ctx.fillStyle = '#2a2219';
  ctx.fillRect(x - 5, y - 5, size + 10, size + 10);
  ctx.strokeStyle = '#c9a54a';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 4, y - 4, size + 8, size + 8);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, x, y, size, size);
  const k = size / (map.size * TILE);
  for (const s of map.structures) {
    if (!s.alive) continue;
    ctx.fillStyle = s.kind === 'campfire' ? '#ff9a3c' : s.kind === 'lantern' ? '#9ff0de' : '#c9a06a';
    ctx.fillRect(x + (s.tx * TILE) * k - 1.5, y + (s.ty * TILE) * k - 1.5, 3, 3);
  }
  for (const cr of game.creatures) {
    if (!cr.alive || Math.hypot(cr.x - player.x, cr.y - player.y) > 900) continue;
    const hostile = cr.kind === 'hound' || cr.kind === 'maw';
    ctx.fillStyle = hostile ? '#c06bff' : '#e8d9b0';
    ctx.fillRect(x + cr.x * k - 1, y + cr.y * k - 1, hostile ? 3 : 2, hostile ? 3 : 2);
  }
  const pulse = 2.5 + Math.sin(time * 6);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + player.x * k, y + player.y * k, pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
