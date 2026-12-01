// The Warden: walks, sprints, rolls, swings what they hold, builds, eats and tends the hearth.
import { PLAYER, TILE, LIGHT } from '../config.js';
import { isHeld, wasPressed } from '../core/input.js';
import { screenToWorld } from '../core/camera.js';
import { moveBody, terrainSpeedAt, occupantAt, addStructure, circleFree, tileBlocked } from '../world/map.js';
import { ITEMS, BARE_HANDS, itemName } from '../world/items.js';
import { createStructure, feedHearth, STRUCTURE_KINDS } from '../world/structures.js';
import { strikePower } from '../world/resources.js';
import { createInventory, selectedItem, consumeSelected, countItem, removeItem, addItem } from '../systems/inventory.js';
import { damageCreature, strikeResource } from '../systems/combat.js';
import { logEvent, floatText, sparks, burst } from '../systems/feedback.js';
import { tallyAdd } from '../systems/quests.js';

export function createPlayer(x, y) {
  return {
    x, y, radius: PLAYER.radius, alive: true,
    health: PLAYER.maxHealth, hunger: 80, warmth: PLAYER.maxWarmth, stamina: PLAYER.staminaMax,
    facingX: 1, facingY: 0, aim: 0, step: 0, moving: false,
    swing: 0, swingCooldown: 0, swingAngle: 0,
    roll: 0, rollX: 0, rollY: 0,
    invulnerable: 0, hurtFlash: 0, knockX: 0, knockY: 0,
    torchLit: false, torchBurn: LIGHT.torchSeconds,
    inventory: createInventory(),
    wearing: null,
    target: null, // what the cursor points at: {kind, thing, tx, ty, valid}
  };
}

/** The tool profile of what is in hand. */
export function heldTool(p) {
  const slot = selectedItem(p.inventory);
  if (!slot) return BARE_HANDS;
  const item = ITEMS[slot.id];
  if (item.kind === 'tool' || item.kind === 'weapon' || item.kind === 'light') return { ...BARE_HANDS, ...item };
  return BARE_HANDS;
}

export function updatePlayer(game, input, dt, sound) {
  const p = game.player;
  if (!p.alive) return;
  p.invulnerable = Math.max(0, p.invulnerable - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt * 3);
  p.swingCooldown = Math.max(0, p.swingCooldown - dt);
  p.swing = Math.max(0, p.swing - dt * 5);

  // Hotbar selection by number keys and wheel.
  for (let i = 0; i < 10; i += 1) if (wasPressed(input, String((i + 1) % 10))) p.inventory.selected = i;
  if (input.wheel) p.inventory.selected = (p.inventory.selected + input.wheel + 10) % 10;

  // Aim toward the cursor.
  const mouseWorld = screenToWorld(game.camera, input.mouse.x, input.mouse.y);
  const ax = mouseWorld.x - p.x;
  const ay = mouseWorld.y - p.y;
  p.aim = Math.atan2(ay, ax);
  p.facingX = Math.cos(p.aim);
  p.facingY = Math.sin(p.aim);

  // Movement: WASD or arrows, Shift to sprint, Space to roll.
  let mx = (isHeld(input, 'd', 'arrowright') ? 1 : 0) - (isHeld(input, 'a', 'arrowleft') ? 1 : 0);
  let my = (isHeld(input, 's', 'arrowdown') ? 1 : 0) - (isHeld(input, 'w', 'arrowup') ? 1 : 0);
  const len = Math.hypot(mx, my);
  if (len > 0) { mx /= len; my /= len; }
  p.moving = len > 0;
  const sprinting = isHeld(input, 'shift') && p.moving && p.stamina > 5;
  if (wasPressed(input, ' ') && p.roll <= 0 && p.stamina >= 25 && p.moving) {
    p.roll = 0.28; p.rollX = mx; p.rollY = my; p.stamina -= 25; p.invulnerable = Math.max(p.invulnerable, 0.3);
    sound('roll');
  }
  let speed = sprinting ? PLAYER.sprintSpeed : PLAYER.speed;
  if (p.hunger <= 0) speed *= 0.8;
  speed *= terrainSpeedAt(game.map, p.x, p.y);
  let vx = mx * speed;
  let vy = my * speed;
  if (p.roll > 0) {
    p.roll -= dt;
    vx = p.rollX * 420; vy = p.rollY * 420;
  }
  vx += p.knockX; vy += p.knockY;
  p.knockX *= 1 - Math.min(1, dt * 9);
  p.knockY *= 1 - Math.min(1, dt * 9);
  moveBody(game.map, p, vx * dt, vy * dt);
  if (p.moving) {
    const before = Math.floor(p.step);
    p.step += dt * speed * 0.055;
    if (Math.floor(p.step) !== before && Math.floor(p.step) % 2 === 0) sound('step');
  }
  p.stamina = Math.min(PLAYER.staminaMax, Math.max(0, p.stamina + (sprinting ? -22 : 14) * dt));

  // The torch burns while held.
  const slot = selectedItem(p.inventory);
  p.torchLit = !!slot && slot.id === 'torch';
  if (p.torchLit) {
    p.torchBurn -= dt * (game.weather.rain > 0.5 ? 1.6 : 1);
    if (Math.random() < dt * 8) sparks(game.feedback, p.x + p.facingX * 12, p.y - 22, 1);
    if (p.torchBurn <= 0) {
      consumeSelected(p.inventory);
      p.torchBurn = LIGHT.torchSeconds;
      logEvent(game.feedback, 'Your torch gutters out', '#ffb27a');
      sound('fizzle');
    }
  }

  p.target = findTarget(game, mouseWorld);

  if (input.mouse.left && !input.mouse.overUi && p.swingCooldown <= 0) useHeld(game, mouseWorld, sound);
  if (wasPressed(input, 'e') || input.mouse.rightPressed) interact(game, sound);
  if (wasPressed(input, 'q')) dropOne(game);
}

/** What the cursor points at within reach: a creature, a node, a structure or a build spot. */
function findTarget(game, mouseWorld) {
  const p = game.player;
  const tx = Math.floor(mouseWorld.x / TILE);
  const ty = Math.floor(mouseWorld.y / TILE);
  const slot = selectedItem(p.inventory);
  const dist = Math.hypot(tx * TILE + TILE / 2 - p.x, ty * TILE + TILE / 2 - p.y);
  if (slot && ITEMS[slot.id].kind === 'place') {
    const free = !occupantAt(game.map, tx, ty) && !tileBlocked(game.map, tx, ty) && dist < 110 && dist > 18;
    return { kind: 'build', tx, ty, valid: free, places: ITEMS[slot.id].places };
  }
  const thing = occupantAt(game.map, tx, ty);
  if (thing && thing.alive) return { kind: STRUCTURE_KINDS[thing.kind] ? 'structure' : 'resource', thing, tx, ty, valid: dist < heldTool(p).reach + 26 };
  return null;
}

function useHeld(game, mouseWorld, sound) {
  const p = game.player;
  const slot = selectedItem(p.inventory);
  const item = slot ? ITEMS[slot.id] : null;
  if (item && item.kind === 'wear') {
    p.wearing = p.wearing === slot.id ? null : slot.id;
    logEvent(game.feedback, p.wearing ? `You wrap the ${item.name.toLowerCase()} about you` : 'You take off the cloak');
    p.swingCooldown = 0.4;
    return;
  }
  if (item && item.kind === 'place') {
    const t = p.target;
    p.swingCooldown = 0.25;
    if (t && t.valid) {
      const s = createStructure(t.places, t.tx, t.ty);
      const cx = t.tx * TILE + TILE / 2;
      const cy = t.ty * TILE + TILE / 2;
      addStructure(game.map, s);
      if (STRUCTURE_KINDS[t.places].solid && !circleFree(game.map, p.x, p.y, p.radius)) {
        // Never wall the player inside a solid tile.
        s.alive = false;
        game.map.occupant[t.ty * game.map.size + t.tx] = null;
        return;
      }
      consumeSelected(p.inventory);
      game.stats.built += 1;
      tallyAdd(game, 'built', t.places);
      burst(game.feedback, cx, cy, '#c9b28a', 10, 120, 0.5, 3, 200);
      logEvent(game.feedback, `Built a ${STRUCTURE_KINDS[t.places].name.toLowerCase()}`, '#ffd9a0');
      sound('build');
    } else sound('deny');
    return;
  }
  swing(game, sound);
}

/** Swing in the aim direction: creatures in the arc first, else the node or structure under the cursor. */
function swing(game, sound) {
  const p = game.player;
  const tool = heldTool(p);
  p.swing = 1;
  p.swingAngle = p.aim;
  p.swingCooldown = tool.kind === 'weapon' ? 0.5 : 0.38;
  sound('swing');
  let hit = false;
  for (const c of game.creatures) {
    if (!c.alive) continue;
    const dx = c.x - p.x;
    const dy = c.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > tool.reach + c.radius) continue;
    let diff = Math.atan2(dy, dx) - p.aim;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    if (Math.abs(diff) > 1.1) continue;
    let damage = tool.damage;
    if (tool.burn && (c.kind === 'hound' || c.kind === 'maw')) damage *= 2;
    damageCreature(game, c, damage, p.x, p.y, sound);
    hit = true;
  }
  if (hit) return;
  const t = p.target;
  if (!t || !t.valid) return;
  if (t.kind === 'resource') {
    const power = strikePower(t.thing.kind, tool);
    if (power > 0) strikeResource(game, t.thing, power, sound);
    else {
      floatText(game.feedback, t.tx * TILE + 16, t.ty * TILE, t.thing.kind === 'boulder' ? 'Needs a pick' : 'Nothing to take', '#d8cfb8', 13);
      sound('deny');
    }
  }
}

function eat(game, id, sound) {
  const p = game.player;
  const item = ITEMS[id];
  if (item.food) p.hunger = Math.min(PLAYER.maxHunger, p.hunger + item.food);
  if (item.heal) p.health = Math.max(1, Math.min(PLAYER.maxHealth, p.health + item.heal));
  if (item.warmth) p.warmth = Math.min(PLAYER.maxWarmth, p.warmth + item.warmth);
  consumeSelected(p.inventory);
  floatText(game.feedback, p.x, p.y - 30, item.food ? `+${item.food} food` : `+${item.heal} health`, item.food ? '#ffd27a' : '#9ef0a0', 15);
  logEvent(game.feedback, `${item.kind === 'heal' ? 'Applied' : 'Ate'} ${item.name.toLowerCase()}`);
  sound('eat');
}

/** E / right-click: tend a hearth (cook meat or feed it a log), else eat what is held. */
function interact(game, sound) {
  const p = game.player;
  const hearth = nearestHearth(game, 70);
  if (hearth) {
    if (countItem(p.inventory, 'rawmeat') > 0 && hearth.fuel > 0) {
      removeItem(p.inventory, 'rawmeat', 1);
      addItem(p.inventory, 'cookedmeat', 1);
      sparks(game.feedback, hearth.tx * TILE + 16, hearth.ty * TILE + 10, 8);
      logEvent(game.feedback, 'Roasted a haunch over the hearth', '#ffc07a');
      sound('sizzle');
      return;
    }
    if (countItem(p.inventory, 'wood') > 0) {
      removeItem(p.inventory, 'wood', 1);
      feedHearth(hearth);
      sparks(game.feedback, hearth.tx * TILE + 16, hearth.ty * TILE + 10, 14);
      logEvent(game.feedback, 'Fed the hearth a log', '#ffb36a');
      sound('fuel');
      return;
    }
  }
  const slot = selectedItem(p.inventory);
  if (slot && (ITEMS[slot.id].kind === 'food' || ITEMS[slot.id].kind === 'heal')) eat(game, slot.id, sound);
}

export function nearestHearth(game, range) {
  const p = game.player;
  let best = null;
  let bestD = range;
  for (const s of game.map.structures) {
    if (!s.alive || s.kind !== 'campfire') continue;
    const d = Math.hypot(s.tx * TILE + 16 - p.x, s.ty * TILE + 16 - p.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

function dropOne(game) {
  const p = game.player;
  const slot = selectedItem(p.inventory);
  if (!slot) return;
  logEvent(game.feedback, `Dropped ${itemName(slot.id).toLowerCase()}`);
  consumeSelected(p.inventory);
}
