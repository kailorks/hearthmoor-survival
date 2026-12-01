// Who walks the moor: hares and boars by day, the Gloam by night, more of it each night survived.
import { SPAWN, TILE } from '../config.js';
import { createCreature } from '../entities/creatures.js';
import { circleFree } from '../world/map.js';
import { tileAt, T } from '../world/terrain.js';
import { wardAt } from './lights.js';

export function populateWildlife(game) {
  for (let i = 0; i < 60 && countKind(game, 'boar') < SPAWN.maxBoars; i += 1) trySpawn(game, 'boar', 200, 1800);
  for (let i = 0; i < 60 && countKind(game, 'hare') < SPAWN.maxHares; i += 1) trySpawn(game, 'hare', 160, 1600);
}

export function updateSpawner(game, lights, dt) {
  game.spawnTimer -= dt;
  if (game.spawnTimer > 0) return;
  game.spawnTimer = game.night ? 4 : 9;
  if (game.night) {
    const wanted = Math.min(SPAWN.maxHostiles, SPAWN.nightHoundsBase + SPAWN.nightHoundsPerDay * (game.cycle.day - 1));
    if (countKind(game, 'hound') < wanted) {
      const pack = 1 + Math.floor(Math.random() * 2);
      for (let i = 0; i < pack; i += 1) trySpawn(game, 'hound', SPAWN.spawnDistanceMin, SPAWN.spawnDistanceMax, lights);
    }
    if (game.cycle.day >= 2 && countKind(game, 'maw') < Math.floor(game.cycle.day / 2)) {
      trySpawn(game, 'maw', SPAWN.spawnDistanceMin + 80, SPAWN.spawnDistanceMax, lights);
    }
  } else {
    if (countKind(game, 'boar') < SPAWN.maxBoars) trySpawn(game, 'boar', 700, 1200);
    if (countKind(game, 'hare') < SPAWN.maxHares) trySpawn(game, 'hare', 600, 1100);
  }
}

function countKind(game, kind) {
  let n = 0;
  for (const c of game.creatures) if (c.alive && c.kind === kind) n += 1;
  return n;
}

const HOME = {
  boar: [T.MOOR, T.HEATH, T.PINEWOOD],
  hare: [T.MOOR, T.HEATH, T.BOG],
  hound: [T.MOOR, T.HEATH, T.PINEWOOD, T.BOG, T.TOR, T.SAND],
  maw: [T.MOOR, T.HEATH, T.PINEWOOD, T.BOG, T.TOR],
};

export function trySpawn(game, kind, minD, maxD, lights = []) {
  const p = game.player;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const a = Math.random() * Math.PI * 2;
    const d = minD + Math.random() * (maxD - minD);
    const x = p.x + Math.cos(a) * d;
    const y = p.y + Math.sin(a) * d;
    const tile = tileAt(game.map.terrain, Math.floor(x / TILE), Math.floor(y / TILE));
    if (!HOME[kind].includes(tile)) continue;
    if (!circleFree(game.map, x, y, 20)) continue;
    if (lights.length && wardAt(lights, x, y) > 0) continue;
    const c = createCreature(kind, x, y);
    game.creatures.push(c);
    return c;
  }
  return null;
}
