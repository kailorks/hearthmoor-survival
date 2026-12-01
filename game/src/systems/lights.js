// Every light on the moor this frame: hearths, lanterns, glowcaps and the player's torch.
// The Gloam hounds will not cross a warding light.
import { TILE, LIGHT } from '../config.js';
import { structureLight } from '../world/structures.js';
import { RESOURCE_KINDS } from '../world/resources.js';

/** Collect the lights near the view. Each is {x, y, radius, colour, wards, flicker}. */
export function gatherLights(game, view) {
  const lights = [];
  const margin = 300;
  const inView = (x, y) => x > view.x - margin && x < view.x + view.w + margin && y > view.y - margin && y < view.y + view.h + margin;
  for (const s of game.map.structures) {
    if (!s.alive) continue;
    const radius = structureLight(s);
    if (radius <= 0) continue;
    const x = s.tx * TILE + TILE / 2;
    const y = s.ty * TILE + TILE / 2;
    lights.push({ x, y, radius, colour: s.kind === 'lantern' ? '110, 235, 205' : s.kind === 'pyre' ? '255, 170, 60' : '255, 120, 40', wards: true, flicker: s.kind !== 'lantern', source: s });
  }
  for (const r of game.map.resources) {
    const info = RESOURCE_KINDS[r.kind];
    if (!r.alive || !info.light) continue;
    const x = r.tx * TILE + TILE / 2;
    const y = r.ty * TILE + TILE / 2;
    if (inView(x, y)) lights.push({ x, y, radius: info.light, colour: '110, 230, 205', wards: false, flicker: false });
  }
  const p = game.player;
  if (p.alive && p.torchLit) {
    lights.push({ x: p.x + p.facingX * 10, y: p.y - 10, radius: LIGHT.torchRadius, colour: '255, 130, 50', wards: true, flicker: true });
  } else if (p.alive) {
    lights.push({ x: p.x, y: p.y, radius: LIGHT.playerGlow, colour: '220, 200, 170', wards: false, flicker: false });
  }
  return lights;
}

/** The strongest warding light at a point, 0..1 (1 at a light's heart). */
export function wardAt(lights, x, y) {
  let best = 0;
  for (const l of lights) {
    if (!l.wards) continue;
    const d = Math.hypot(x - l.x, y - l.y);
    if (d < l.radius * 0.8) best = Math.max(best, 1 - d / (l.radius * 0.8));
  }
  return best;
}

/** The nearest warding light, for creatures that circle its edge. */
export function nearestWard(lights, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const l of lights) {
    if (!l.wards) continue;
    const d = Math.hypot(x - l.x, y - l.y) - l.radius * 0.8;
    if (d < bestD) { bestD = d; best = l; }
  }
  return best;
}
