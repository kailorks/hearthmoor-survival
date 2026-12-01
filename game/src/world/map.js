// The world map: terrain plus what stands on each tile, and the circle-vs-tile collision everything moves by.
import { TILE } from '../config.js';
import { makeRandom, hash2, fractalNoise } from '../core/random.js';
import { generateTerrain, tileAt, T, TERRAIN_INFO } from './terrain.js';
import { createResource, RESOURCE_KINDS } from './resources.js';
import { STRUCTURE_KINDS } from './structures.js';

export function createMap(seed) {
  const terrain = generateTerrain(seed);
  const map = {
    seed,
    terrain,
    size: terrain.size,
    resources: [],
    structures: [],
    occupant: new Array(terrain.size * terrain.size).fill(null),
  };
  scatterResources(map, seed);
  return map;
}

/** Place trees, stones, berries and the rest where each one belongs. */
function scatterResources(map, seed) {
  const rng = makeRandom(seed ^ 0x5eed);
  const { size } = map;
  for (let ty = 2; ty < size - 2; ty += 1) {
    for (let tx = 2; tx < size - 2; tx += 1) {
      const tile = tileAt(map.terrain, tx, ty);
      const r = hash2(tx, ty, seed + 31);
      const clump = fractalNoise(tx / 7, ty / 7, seed + 99, 2);
      let kind = null;
      if (tile === T.PINEWOOD) {
        if (r > 0.955) kind = 'glowcap';
        else if (r > 0.92) kind = 'bilberry';
        else if (r > 0.9) kind = 'sedge';
        else if (r < 0.24 + clump * 0.12) kind = 'pine';
      } else if (tile === T.MOOR) {
        if (r < 0.035 * clump * 2) kind = 'pine';
        else if (r < 0.06) kind = 'bilberry';
        else if (r < 0.08) kind = 'pebbles';
        else if (r < 0.12) kind = 'sedge';
      } else if (tile === T.HEATH) {
        if (r < 0.07) kind = 'bilberry';
        else if (r < 0.09) kind = 'pebbles';
        else if (r < 0.1) kind = 'boulder';
        else if (r < 0.12) kind = 'sedge';
      } else if (tile === T.TOR) {
        if (r < 0.07 + clump * 0.05) kind = 'boulder';
        else if (r < 0.15) kind = 'pebbles';
        else if (r < 0.19) kind = 'flintbed';
      } else if (tile === T.BOG) {
        if (r < 0.16) kind = 'sedge';
        else if (r < 0.19) kind = 'glowcap';
      } else if (tile === T.SAND) {
        if (r < 0.05) kind = 'flintbed';
        else if (r < 0.08) kind = 'pebbles';
      }
      if (kind) addResource(map, createResource(kind, tx, ty, rng()));
    }
  }
}

export function addResource(map, resource) {
  map.resources.push(resource);
  map.occupant[resource.ty * map.size + resource.tx] = resource;
}

export function addStructure(map, structure) {
  map.structures.push(structure);
  map.occupant[structure.ty * map.size + structure.tx] = structure;
}

export function clearOccupant(map, thing) {
  const i = thing.ty * map.size + thing.tx;
  if (map.occupant[i] === thing) map.occupant[i] = null;
}

export function occupantAt(map, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= map.size || ty >= map.size) return null;
  return map.occupant[ty * map.size + tx];
}

function occupantSolid(thing) {
  if (!thing || !thing.alive) return false;
  if (STRUCTURE_KINDS[thing.kind]) return STRUCTURE_KINDS[thing.kind].solid;
  return RESOURCE_KINDS[thing.kind] ? RESOURCE_KINDS[thing.kind].solid : false;
}

export function tileBlocked(map, tx, ty, ignoreWalls = false) {
  const tile = tileAt(map.terrain, tx, ty);
  if (!TERRAIN_INFO[tile].walk) return true;
  const thing = occupantAt(map, tx, ty);
  if (ignoreWalls && thing && thing.kind === 'wall') return false;
  return occupantSolid(thing);
}

/** Can a circle of radius r stand at (x, y)? Solid tiles are treated as slightly inset boxes. */
export function circleFree(map, x, y, r, ignoreWalls = false) {
  const minX = Math.floor((x - r) / TILE);
  const maxX = Math.floor((x + r) / TILE);
  const minY = Math.floor((y - r) / TILE);
  const maxY = Math.floor((y + r) / TILE);
  for (let ty = minY; ty <= maxY; ty += 1) {
    for (let tx = minX; tx <= maxX; tx += 1) {
      if (!tileBlocked(map, tx, ty, ignoreWalls)) continue;
      const inset = occupantAt(map, tx, ty) ? 6 : 0;
      const nx = Math.max(tx * TILE + inset, Math.min(x, (tx + 1) * TILE - inset));
      const ny = Math.max(ty * TILE + inset, Math.min(y, (ty + 1) * TILE - inset));
      if ((x - nx) ** 2 + (y - ny) ** 2 < r * r) return false;
    }
  }
  return true;
}

/** Slide a body by (dx, dy), one axis at a time so it glides along walls. Returns true if it was stopped. */
export function moveBody(map, body, dx, dy, ignoreWalls = false) {
  let stopped = false;
  if (circleFree(map, body.x + dx, body.y, body.radius, ignoreWalls)) body.x += dx;
  else stopped = true;
  if (circleFree(map, body.x, body.y + dy, body.radius, ignoreWalls)) body.y += dy;
  else stopped = true;
  return stopped;
}

export function terrainSpeedAt(map, x, y) {
  return TERRAIN_INFO[tileAt(map.terrain, Math.floor(x / TILE), Math.floor(y / TILE))].speed || 1;
}

/** A dry, open tile near the island's middle to start on. */
export function findSpawnPoint(map) {
  const c = Math.floor(map.size / 2);
  for (let ring = 0; ring < map.size / 2; ring += 1) {
    for (let dy = -ring; dy <= ring; dy += 1) {
      for (let dx = -ring; dx <= ring; dx += 1) {
        const tx = c + dx;
        const ty = c + dy;
        const tile = tileAt(map.terrain, tx, ty);
        if ((tile === T.MOOR || tile === T.HEATH) && !occupantAt(map, tx, ty) && countNear(map, tx, ty, 'pine', 6) > 3 && countNear(map, tx, ty, 'boulder', 4) < 3) {
          return { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
        }
      }
    }
  }
  return { x: c * TILE, y: c * TILE };
}

export function countNear(map, tx, ty, kind, radius) {
  let n = 0;
  for (let y = ty - radius; y <= ty + radius; y += 1) {
    for (let x = tx - radius; x <= tx + radius; x += 1) {
      const thing = occupantAt(map, x, y);
      if (thing && thing.kind === kind) n += 1;
    }
  }
  return n;
}
