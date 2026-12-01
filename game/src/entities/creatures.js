// The moor's creatures and how each one thinks.
//  Fen hare      - timid, bolts from the player. Meat.
//  Mossback boar - grazes, but charges when struck. Meat and hide.
//  Gloam hound   - a shadow that hunts at night in packs and burns in warding light.
//  Barrowmaw     - a hulking night horror from day 2 that smashes palisades and shrugs off light.
import { TILE } from '../config.js';
import { moveBody, terrainSpeedAt, occupantAt } from '../world/map.js';
import { wardAt, nearestWard } from '../systems/lights.js';

export const CREATURE_KINDS = {
  hare: { name: 'Fen hare', radius: 8, hp: 8, speed: 150, damage: 0, drops: [['rawmeat', 1, 1]], nocturnal: false },
  boar: { name: 'Mossback boar', radius: 14, hp: 46, speed: 60, damage: 13, drops: [['rawmeat', 2, 2], ['hide', 1, 1]], nocturnal: false },
  hound: { name: 'Gloam hound', radius: 11, hp: 30, speed: 172, damage: 9, drops: [['glowcap', 0, 1]], nocturnal: true },
  maw: { name: 'Barrowmaw', radius: 19, hp: 120, speed: 62, damage: 24, drops: [['hide', 2, 3], ['flint', 1, 2]], nocturnal: true },
};

export function createCreature(kind, x, y) {
  const info = CREATURE_KINDS[kind];
  return {
    kind, x, y, radius: info.radius, hp: info.hp, maxHp: info.hp,
    vx: 0, vy: 0, facing: 1, state: 'idle', timer: Math.random() * 2,
    wanderX: 0, wanderY: 0, attackCooldown: 0, hitFlash: 0, knockX: 0, knockY: 0,
    angry: false, alive: true, fade: 0, spawnFade: 0, step: Math.random() * 10, orbit: Math.random() < 0.5 ? 1 : -1,
  };
}

/** Run one creature's brain and body for a step. Returns an attack event when it strikes something. */
export function updateCreature(c, game, lights, dt) {
  const info = CREATURE_KINDS[c.kind];
  const p = game.player;
  c.hitFlash = Math.max(0, c.hitFlash - dt * 5);
  c.attackCooldown = Math.max(0, c.attackCooldown - dt);
  c.spawnFade = Math.min(1, c.spawnFade + dt * 1.5);
  c.timer -= dt;
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  const dPlayer = Math.hypot(dx, dy) || 1;
  let moveX = 0;
  let moveY = 0;
  let speed = info.speed;
  let event = null;

  if (c.kind === 'hare') {
    if (dPlayer < 150 && p.alive) {
      moveX = -dx / dPlayer; moveY = -dy / dPlayer; c.state = 'flee';
    } else ({ x: moveX, y: moveY } = wander(c, dt));
  } else if (c.kind === 'boar') {
    if (c.angry && p.alive && dPlayer < 420) {
      c.state = 'charge';
      moveX = dx / dPlayer; moveY = dy / dPlayer; speed = 190;
      if (dPlayer < c.radius + p.radius + 6 && c.attackCooldown <= 0) {
        c.attackCooldown = 1.1;
        event = { type: 'bite', target: p, damage: info.damage, from: c };
      }
    } else {
      c.angry = c.angry && dPlayer < 420;
      ({ x: moveX, y: moveY } = wander(c, dt));
      speed *= 0.6;
    }
  } else if (c.kind === 'hound') {
    const ward = wardAt(lights, c.x, c.y);
    if (ward > 0) {
      // Burning in the light: flee outward from the nearest ward.
      const l = nearestWard(lights, c.x, c.y);
      const ax = c.x - l.x;
      const ay = c.y - l.y;
      const d = Math.hypot(ax, ay) || 1;
      moveX = ax / d; moveY = ay / d; speed = 200;
      c.hp -= 14 * ward * dt;
      c.hitFlash = Math.max(c.hitFlash, 0.4);
      c.state = 'burn';
      if (c.hp <= 0) event = { type: 'burned', from: c };
    } else if (p.alive) {
      const l = nearestWard(lights, c.x, c.y);
      // Where the player stands inside light, prowl around its edge instead of crossing it.
      const lightBlocks = l && Math.hypot(p.x - l.x, p.y - l.y) < l.radius * 0.8;
      if (lightBlocks) {
        const ax = c.x - l.x;
        const ay = c.y - l.y;
        const d = Math.hypot(ax, ay) || 1;
        const edge = l.radius * 0.9 + 20;
        const radial = (edge - d) / 40;
        moveX = (ax / d) * radial + (-ay / d) * c.orbit;
        moveY = (ay / d) * radial + (ax / d) * c.orbit;
        speed *= 0.55;
        c.state = 'prowl';
      } else {
        moveX = dx / dPlayer; moveY = dy / dPlayer; c.state = 'hunt';
        if (dPlayer < c.radius + p.radius + 8 && c.attackCooldown <= 0) {
          c.attackCooldown = 0.9;
          event = { type: 'bite', target: p, damage: info.damage, from: c };
        }
      }
    }
  } else if (c.kind === 'maw') {
    const ward = wardAt(lights, c.x, c.y);
    speed *= ward > 0 ? 0.6 : 1;
    if (p.alive) {
      moveX = dx / dPlayer; moveY = dy / dPlayer; c.state = 'hunt';
      if (dPlayer < c.radius + p.radius + 10 && c.attackCooldown <= 0) {
        c.attackCooldown = 1.6;
        event = { type: 'bite', target: p, damage: info.damage, from: c };
      }
    }
  }

  // Night creatures melt away in the morning.
  if (info.nocturnal && !game.night) {
    c.fade += dt * 0.6;
    if (c.fade >= 1) c.alive = false;
  }

  const len = Math.hypot(moveX, moveY);
  if (len > 0) {
    moveX /= len; moveY /= len;
    if (Math.abs(moveX) > 0.1) c.facing = Math.sign(moveX);
  }
  const terrainMul = terrainSpeedAt(game.map, c.x, c.y);
  c.vx = moveX * speed * terrainMul + c.knockX;
  c.vy = moveY * speed * terrainMul + c.knockY;
  c.knockX *= 1 - Math.min(1, dt * 8);
  c.knockY *= 1 - Math.min(1, dt * 8);
  const stopped = moveBody(game.map, c, c.vx * dt, c.vy * dt);
  if (len > 0) c.step += dt * speed * 0.08;

  // The Barrowmaw breaks through palisades in its way.
  if (stopped && c.kind === 'maw' && c.attackCooldown <= 0 && !event) {
    const tx = Math.floor((c.x + moveX * (c.radius + 10)) / TILE);
    const ty = Math.floor((c.y + moveY * (c.radius + 10)) / TILE);
    const thing = occupantAt(game.map, tx, ty);
    if (thing && thing.alive && (thing.kind === 'wall' || thing.kind === 'lantern' || thing.kind === 'campfire')) {
      c.attackCooldown = 1.3;
      event = { type: 'smash', target: thing, damage: 28, from: c };
    }
  }
  if (stopped && c.kind !== 'maw' && c.state !== 'flee') c.timer = Math.min(c.timer, 0.1);
  return event;
}

function wander(c, dt) {
  if (c.timer <= 0) {
    c.timer = 1.5 + Math.random() * 3;
    if (Math.random() < 0.4) { c.wanderX = 0; c.wanderY = 0; c.state = 'idle'; }
    else {
      const a = Math.random() * Math.PI * 2;
      c.wanderX = Math.cos(a); c.wanderY = Math.sin(a); c.state = 'wander';
    }
  }
  return { x: c.wanderX, y: c.wanderY };
}
