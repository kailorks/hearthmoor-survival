// The body's ledger: hunger always falls, warmth falls at night and in rain, and either at zero bleeds health.
import { PLAYER, TILE } from '../config.js';
import { STRUCTURE_KINDS } from '../world/structures.js';
import { damagePlayer } from './combat.js';
import { logEvent } from './feedback.js';

export function updateSurvival(game, dt, sound) {
  const p = game.player;
  if (!p.alive) return;
  p.hunger = Math.max(0, p.hunger - PLAYER.hungerPerSecond * dt * (p.roll > 0 ? 2 : 1));

  const nearFire = warmthFromHearths(game);
  let chill = 0;
  if (game.night) chill += PLAYER.warmthLossNight;
  if (game.weather.rain > 0.3) chill += PLAYER.warmthLossRain * game.weather.rain;
  if (p.wearing === 'cloak') chill *= 0.5;
  if (p.torchLit) chill *= 0.75;
  p.warmth = Math.min(PLAYER.maxWarmth, Math.max(0, p.warmth - chill * dt + nearFire * PLAYER.warmthGainFire * dt + (!game.night && game.weather.rain < 0.3 ? 1.2 * dt : 0)));
  p.nearFire = nearFire > 0;

  let drain = 0;
  if (p.hunger <= 0) drain += PLAYER.starveDamage;
  if (p.warmth <= 0) drain += PLAYER.coldDamage;
  if (drain > 0) {
    p.health -= drain * dt;
    p.hurtFlash = Math.max(p.hurtFlash, 0.25);
    p.warnTimer = (p.warnTimer || 0) - dt;
    if (p.warnTimer <= 0) {
      logEvent(game.feedback, p.hunger <= 0 ? 'You are starving' : 'The cold bites deep', '#ff8a7a');
      p.warnTimer = 8;
    }
  } else if (p.hunger > 60 && p.warmth > 40) {
    p.health = Math.min(PLAYER.maxHealth, p.health + PLAYER.regenWhenFed * dt);
  }

  if (p.health <= 0) killPlayer(game, sound);
}

/** 0..1: how strongly the nearest lit hearth warms the player. */
function warmthFromHearths(game) {
  const p = game.player;
  let best = 0;
  for (const s of game.map.structures) {
    if (!s.alive || s.kind !== 'campfire' || s.fuel <= 0) continue;
    const range = STRUCTURE_KINDS.campfire.warms;
    const d = Math.hypot(s.tx * TILE + 16 - p.x, s.ty * TILE + 16 - p.y);
    if (d < range) best = Math.max(best, 1 - d / range);
  }
  return best;
}

export function killPlayer(game, sound) {
  const p = game.player;
  if (!p.alive) return;
  p.alive = false;
  p.health = 0;
  game.deathTimer = 0;
  logEvent(game.feedback, 'The Gloam takes you', '#b9a6ff');
  sound('death');
}

/** Hand back damage from creatures' strikes (kept here so survival owns the player's health). */
export function applyCreatureStrike(game, event, sound) {
  damagePlayer(game, event.damage, event.from, sound);
  if (game.player.health <= 0) killPlayer(game, sound);
}
