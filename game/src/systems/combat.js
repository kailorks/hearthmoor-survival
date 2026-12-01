// Striking things: creatures, the player, resource nodes and structures, with the hit feedback for each.
import { TILE } from '../config.js';
import { shakeCamera } from '../core/camera.js';
import { CREATURE_KINDS } from '../entities/creatures.js';
import { spawnDrop } from '../entities/drops.js';
import { RESOURCE_KINDS, rollYield, createResource } from '../world/resources.js';
import { STRUCTURE_KINDS } from '../world/structures.js';
import { clearOccupant, addResource } from '../world/map.js';
import { burst, floatText, logEvent } from './feedback.js';
import { tallyAdd } from './quests.js';

export function damageCreature(game, c, amount, fromX, fromY, sound) {
  const info = CREATURE_KINDS[c.kind];
  c.hp -= amount;
  c.hitFlash = 1;
  const dx = c.x - fromX;
  const dy = c.y - fromY;
  const d = Math.hypot(dx, dy) || 1;
  const push = c.kind === 'maw' ? 90 : 260;
  c.knockX = (dx / d) * push;
  c.knockY = (dy / d) * push;
  if (c.kind === 'boar') c.angry = true;
  floatText(game.feedback, c.x, c.y - c.radius - 8, String(Math.round(amount)), '#ffe9a8', 17);
  burst(game.feedback, c.x, c.y, c.kind === 'hound' || c.kind === 'maw' ? '#8f6cf0' : '#b4413b', 7, 150, 0.45, 3, 200);
  shakeCamera(game.camera, 3);
  game.hitStop = 0.05;
  sound('hit');
  if (c.hp <= 0) killCreature(game, c, sound);
}

export function killCreature(game, c, sound) {
  if (!c.alive) return;
  const info = CREATURE_KINDS[c.kind];
  c.alive = false;
  for (const [id, lo, hi] of info.drops) {
    const n = lo + Math.floor(Math.random() * (hi - lo + 1));
    if (n > 0) spawnDrop(game, id, n, c.x, c.y);
  }
  burst(game.feedback, c.x, c.y, info.nocturnal ? '#6c4fd1' : '#c9b28a', 16, 200, 0.7, 3.5);
  game.stats.slain += 1;
  tallyAdd(game, 'slain', c.kind);
  if (info.nocturnal) logEvent(game.feedback, `${info.name} unmade`, '#b9a6ff');
  else logEvent(game.feedback, `Hunted a ${info.name}`, '#f0c890');
  sound(info.nocturnal ? 'banish' : 'thud');
}

export function damagePlayer(game, amount, from, sound) {
  const p = game.player;
  if (!p.alive || p.invulnerable > 0) return;
  p.health -= amount;
  p.invulnerable = 0.6;
  p.hurtFlash = 1;
  if (from) {
    const dx = p.x - from.x;
    const dy = p.y - from.y;
    const d = Math.hypot(dx, dy) || 1;
    p.knockX = (dx / d) * 300;
    p.knockY = (dy / d) * 300;
  }
  game.feedback.vignette = 1;
  floatText(game.feedback, p.x, p.y - 30, `-${Math.round(amount)}`, '#ff6b5e', 18);
  burst(game.feedback, p.x, p.y, '#b4413b', 8, 140, 0.4, 3, 200);
  shakeCamera(game.camera, 7);
  sound('hurt');
}

/** Work a resource node with a strike of `power`; break it and scatter its yield when spent. */
export function strikeResource(game, res, power, sound) {
  const info = RESOURCE_KINDS[res.kind];
  res.hp -= power;
  res.shake = 1;
  const cx = res.tx * TILE + TILE / 2;
  const cy = res.ty * TILE + TILE / 2;
  const chip = res.kind === 'pine' || res.kind === 'stump' ? '#a77945' : res.kind === 'boulder' ? '#a8a296' : '#9fc46a';
  burst(game.feedback, cx, cy - 8, chip, 5, 110, 0.45, 2.6, 260);
  sound(res.kind === 'boulder' ? 'mine' : res.kind === 'pine' || res.kind === 'stump' ? 'chop' : 'pluck');
  if (res.hp > 0) return;
  for (const [id, n] of rollYield(res.kind, game.rng)) spawnDrop(game, id, n, cx, cy - 6);
  res.alive = false;
  clearOccupant(game.map, res);
  if (info.becomes) {
    const next = createResource(info.becomes, res.tx, res.ty, res.variant);
    addResource(game.map, next);
  }
  if (res.kind === 'pine') sound('fall');
}

export function damageStructure(game, s, amount, sound) {
  s.hp -= amount;
  s.flash = 1;
  const cx = s.tx * TILE + TILE / 2;
  const cy = s.ty * TILE + TILE / 2;
  burst(game.feedback, cx, cy, '#86603a', 8, 140, 0.5, 3, 220);
  shakeCamera(game.camera, 4);
  sound('smash');
  if (s.hp <= 0) {
    s.alive = false;
    clearOccupant(game.map, s);
    logEvent(game.feedback, `Your ${STRUCTURE_KINDS[s.kind].name.toLowerCase()} was smashed!`, '#ff8a7a');
  }
}
