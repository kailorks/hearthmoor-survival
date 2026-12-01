// Screenshot scenes behind ?shot=night|day|dusk|storm|title. Each one builds a real game, sets the clock,
// the weather, the satchel and a camp the way a few days of play leave them, puts creatures where they would
// be, then runs the real systems for a moment so every effect on screen is the game's own.
import { TILE, VIEW } from './config.js';
import { newGame, stepGame } from './game.js';
import { addStructure, occupantAt, tileBlocked, circleFree } from './world/map.js';
import { createStructure } from './world/structures.js';
import { createCreature } from './entities/creatures.js';
import { addItem } from './systems/inventory.js';
import { logEvent, floatText, burst } from './systems/feedback.js';
import { craftLayout } from './render/craftPanel.js';
import { QUESTS } from './systems/quests.js';
import { gatherLights } from './systems/lights.js';
import { revealAround } from './render/minimap.js';
import { spawnDrop } from './entities/drops.js';

const silent = () => {};

function fakeInput(mx, my) {
  return { held: new Set(), pressed: new Set(), mouse: { x: mx, y: my, left: false, right: false, leftPressed: false, rightPressed: false }, wheel: 0 };
}

/** Put a structure on the nearest free tile to an offset (in tiles) from the player. */
function build(game, kind, dx, dy) {
  const p = game.player;
  const ptx = Math.floor(p.x / TILE);
  const pty = Math.floor(p.y / TILE);
  for (let r = 0; r < 4; r += 1) {
    for (let oy = -r; oy <= r; oy += 1) {
      for (let ox = -r; ox <= r; ox += 1) {
        const tx = ptx + dx + ox;
        const ty = pty + dy + oy;
        if (tx === ptx && ty === pty) continue;
        if (occupantAt(game.map, tx, ty) || tileBlocked(game.map, tx, ty)) continue;
        const s = createStructure(kind, tx, ty);
        addStructure(game.map, s);
        return s;
      }
    }
  }
  return null;
}

/** Clear a ring of ground around the player so the camp reads: fell what stands there into stumps. */
function clearCamp(game, radius) {
  const p = game.player;
  const ptx = Math.floor(p.x / TILE);
  const pty = Math.floor(p.y / TILE);
  for (let ty = pty - radius; ty <= pty + radius; ty += 1) {
    for (let tx = ptx - radius; tx <= ptx + radius; tx += 1) {
      const thing = occupantAt(game.map, tx, ty);
      if (thing && thing.kind === 'pine' && (tx - ptx) ** 2 + (ty - pty) ** 2 <= radius * radius) thing.kind = 'stump';
    }
  }
}

function place(game, kind, dx, dy) {
  const p = game.player;
  for (let i = 0; i < 20; i += 1) {
    const x = p.x + dx + (i % 5) * 9 - 18;
    const y = p.y + dy + Math.floor(i / 5) * 9 - 18;
    if (circleFree(game.map, x, y, 14)) {
      const c = createCreature(kind, x, y);
      c.spawnFade = 1;
      game.creatures.push(c);
      return c;
    }
  }
  return null;
}

/** Set what the Warden has done so far and move the objectives past what that already meets. */
function history(game, tally) {
  Object.assign(game.tally, tally);
  let i = 0;
  while (i < QUESTS.length && QUESTS[i].done(game.tally, game)) i += 1;
  game.quests.index = i;
}

function selectItem(game, id) {
  const i = game.player.inventory.slots.findIndex((slot) => slot && slot.id === id);
  if (i >= 0) game.player.inventory.selected = i;
}

function fill(game, items) {
  for (const [id, n] of items) addItem(game.player.inventory, id, n);
}

function run(game, input, seconds) {
  for (let t = 0; t < seconds; t += 1 / 60) stepGame(game, input, 1 / 60, silent);
}

function settleCamera(game, dx = 0, dy = 0) {
  game.camera.x = game.player.x + dx;
  game.camera.y = game.player.y + dy;
}

export function stageShot(name, seed) {
  const game = newGame(seed);
  const p = game.player;
  game.creatures = game.creatures.filter((c) => Math.hypot(c.x - p.x, c.y - p.y) > 900);
  game.feedback.log = [];
  game.time = 999; // past the opening hints
  const centre = { x: VIEW.width / 2, y: VIEW.height / 2 };
  let mouse = { x: centre.x + 120, y: centre.y - 20 };
  let mode = 'play';

  // A few days of exploring.
  for (let i = 0; i < 120; i += 1) {
    const a = (i / 120) * Math.PI * 2 * 3;
    const r = 260 + (i % 11) * 110;
    const keep = { x: p.x, y: p.y };
    p.x = keep.x + Math.cos(a) * r; p.y = keep.y + Math.sin(a) * r;
    revealAround(game);
    p.x = keep.x; p.y = keep.y;
  }

  if (name === 'night' || name === 'storm') {
    clearCamp(game, 4);
    game.cycle.day = name === 'night' ? 3 : 7;
    game.cycle.t = name === 'night' ? 0.8 : 0.9;
    const hearth = build(game, 'campfire', 1, 1);
    hearth.fuel = 100;
    build(game, 'wall', -3, -2); build(game, 'wall', -2, -3); build(game, 'wall', -1, -3); build(game, 'wall', 0, -3); build(game, 'wall', 1, -3);
    build(game, 'spikes', 3, -2);
    build(game, 'lantern', -3, 2);
    if (name === 'storm') build(game, 'pyre', 3, 2);
    fill(game, [['spear', 1], ['torch', 2], ['axe', 1], ['wood', 14], ['stone', 6], ['flint', 3], ['cookedmeat', 2], ['berries', 4], ['fiber', 5]]);
    selectItem(game, 'torch');
    game.stats = { slain: name === 'night' ? 9 : 17, built: 11, crafted: 14, gathered: 132 };
    history(game, { gathered: { wood: 46, stone: 20, fiber: 14, flint: 6 }, crafted: { torch: 3, axe: 1, spear: 1 }, built: { campfire: 1, wall: 5, spikes: 1, lantern: 1 }, slain: { hound: name === 'night' ? 6 : 15, boar: 2, hare: 1, maw: name === 'night' ? 0 : 1 }, nights: name === 'night' ? 2 : 6, pyreDawns: 0 });
    if (name === 'storm') game.tally.built.pyre = 1, history(game, {});
    p.health = name === 'night' ? 71 : 38; p.hunger = 58; p.warmth = 83; p.stamina = 64;
    if (name === 'night') {
      game.weather.kind = 'clear'; game.weather.rain = 0; game.weather.mist = 0.15; game.weather.timer = 200;
      const h1 = place(game, 'hound', 250, -40);
      const h2 = place(game, 'hound', 205, 105);
      const h3 = place(game, 'hound', -300, 60);
      const maw = place(game, 'maw', -300, 120);
      for (const h of [h1, h2, h3]) if (h) h.orbit = 1;
      const far = createCreature('hound', p.x + 600, p.y + 60);
      far.spawnFade = 1;
      game.creatures.push(far);
      run(game, fakeInput(mouse.x, mouse.y), 0.6);
      if (h1) { h1.x = p.x + 205; h1.y = p.y - 40; h1.facing = -1; }
      if (h2) { h2.x = p.x + 175; h2.y = p.y + 95; h2.facing = -1; }
      if (maw) { maw.x = p.x - 30; maw.y = p.y + 108; maw.facing = 1; }
      if (far) { far.x = p.x + 560; far.y = p.y - 200; }
      spawnDrop(game, 'wood', 2, p.x - 50, p.y - 30);
      spawnDrop(game, 'stone', 1, p.x - 70, p.y + 10);
      run(game, fakeInput(mouse.x, mouse.y), 0.1);
      floatText(game.feedback, p.x - 10, p.y - 40, '+2 Pine log', '#fff3c4', 15);
      for (const h of [h1, h2]) if (h) h.facing = -1;
      far.x = p.x + 600; far.y = p.y + 60;
      p.swing = 0.55; p.swingAngle = 0;
      floatText(game.feedback, p.x + 150, p.y - 52, '26', '#ffe9a8', 19);
      burst(game.feedback, p.x + 200, p.y - 45, '#8f6cf0', 10, 120, 0.6, 3);
      logEvent(game.feedback, 'Built a palisade', '#ffd9a0');
      logEvent(game.feedback, 'Gloam hound unmade', '#b9a6ff');
      logEvent(game.feedback, 'Fed the hearth a log', '#ffb36a');
      logEvent(game.feedback, 'A Barrowmaw shoulders into the firelight', '#ff9a6a');
      mouse = { x: centre.x + 200, y: centre.y - 40 };
    } else {
      game.weather.kind = 'storm'; game.weather.rain = 1; game.weather.wind = 1; game.weather.timer = 200;
      const maw = place(game, 'maw', -60, -150);
      const h1 = place(game, 'hound', 140, 30);
      const h2 = place(game, 'hound', 260, -150);
      const h3 = place(game, 'hound', -250, 160);
      const h4 = place(game, 'hound', 300, 140);
      const h5 = place(game, 'hound', -320, -60);
      run(game, fakeInput(mouse.x, mouse.y), 0.5);
      for (const h of [h2, h3, h4, h5]) if (h) h.facing = h.x > p.x ? -1 : 1;
      if (maw) { maw.x = p.x - 20; maw.y = p.y - 128; maw.attackCooldown = 1.5; }
      if (h1) { h1.x = p.x + 120; h1.y = p.y + 20; h1.state = 'burn'; h1.hitFlash = 0.4; h1.hp = 12; }
      game.weather.flash = 0.12;
      p.swing = 0.6; p.swingAngle = -1.4;
      floatText(game.feedback, p.x - 20, p.y - 150, '18', '#ffe9a8', 17);
      floatText(game.feedback, p.x, p.y - 34, '-24', '#ff6b5e', 18);
      game.feedback.vignette = 0.3;
      logEvent(game.feedback, 'The Signal Pyre blazes over the sea', '#ffd27a');
      logEvent(game.feedback, 'Your palisade was smashed!', '#ff8a7a');
      logEvent(game.feedback, 'Applied sedge poultice', '#efe2c2');
      logEvent(game.feedback, 'The squall drowns the torches', '#b8c6d6');
      mouse = { x: centre.x - 30, y: centre.y - 150 };
    }
  } else if (name === 'day') {
    game.cycle.day = 2; game.cycle.t = 0.38;
    game.weather.kind = 'clear'; game.weather.rain = 0; game.weather.mist = 0; game.weather.timer = 200;
    fill(game, [['axe', 1], ['spear', 1], ['wood', 9], ['stone', 4], ['flint', 2], ['fiber', 6], ['berries', 5], ['rawmeat', 2], ['hide', 1]]);
    selectItem(game, 'axe');
    game.stats = { slain: 3, built: 2, crafted: 5, gathered: 61 };
    history(game, { gathered: { wood: 18, stone: 6, fiber: 8 }, crafted: { torch: 1, axe: 1, spear: 1 }, built: { campfire: 1, wall: 2 }, slain: { hare: 1 }, nights: 1, pyreDawns: 0 });
    p.health = 92; p.hunger = 66; p.warmth = 100; p.stamina = 88;
    // Find the nearest pine to chop.
    let pine = null;
    let best = Infinity;
    for (const r of game.map.resources) {
      if (!r.alive || r.kind !== 'pine') continue;
      const d = Math.hypot(r.tx * TILE + 16 - p.x, r.ty * TILE + 16 - p.y);
      if (d < best && d > 40) { best = d; pine = r; }
    }
    if (pine) { p.x = pine.tx * TILE + 16 - 34; p.y = pine.ty * TILE + 22; }
    const hearth = build(game, 'campfire', -4, 3);
    if (hearth) hearth.fuel = 60;
    build(game, 'wall', -6, 1); build(game, 'wall', -6, 2);
    place(game, 'boar', -230, -90);
    place(game, 'boar', 260, 150);
    place(game, 'hare', 150, -140);
    place(game, 'hare', -120, 170);
    run(game, fakeInput(mouse.x, mouse.y), 0.4);
    spawnDrop(game, 'wood', 3, p.x + 40, p.y - 4);
    spawnDrop(game, 'fiber', 2, p.x - 60, p.y + 50);
    run(game, fakeInput(mouse.x, mouse.y), 0.15);
    if (pine) pine.shake = 1;
    p.swing = 0.5; p.swingAngle = 0;
    burst(game.feedback, p.x + 34, p.y - 14, '#a77945', 12, 120, 0.6, 3, 260);
    floatText(game.feedback, p.x, p.y - 40, '+3 Pine log', '#fff3c4', 15);
    logEvent(game.feedback, 'Hunted a Fen hare', '#f0c890');
    logEvent(game.feedback, 'Crafted flint hatchet', '#cfe8a0');
    logEvent(game.feedback, 'Dawn breaks on day 2', '#ffd9a0');
    mouse = { x: centre.x + 34, y: centre.y - 10 };
    settleCamera(game, 60, 10);
  } else if (name === 'dusk') {
    clearCamp(game, 3);
    game.cycle.day = 2; game.cycle.t = 0.675;
    game.weather.kind = 'rain'; game.weather.rain = 0.45; game.weather.wind = 0.5; game.weather.timer = 200;
    const hearth = build(game, 'campfire', 1, 0);
    hearth.fuel = 80;
    fill(game, [['axe', 1], ['wood', 12], ['stone', 5], ['flint', 3], ['fiber', 7], ['berries', 4], ['cookedmeat', 1], ['rawmeat', 1], ['glowcap', 2], ['hide', 2]]);
    selectItem(game, 'axe');
    game.stats = { slain: 5, built: 4, crafted: 8, gathered: 94 };
    history(game, { gathered: { wood: 24, stone: 9, fiber: 10 }, crafted: { torch: 1, axe: 1 }, built: { campfire: 1 }, slain: { boar: 1, hare: 1 }, nights: 1, pyreDawns: 0 });
    p.health = 80; p.hunger = 41; p.warmth = 68; p.stamina = 100;
    game.ui.craftOpen = true;
    place(game, 'boar', -260, 80);
    run(game, fakeInput(mouse.x, mouse.y), 0.5);
    logEvent(game.feedback, 'Roasted a haunch over the hearth', '#ffc07a');
    logEvent(game.feedback, 'Rain sets in', '#b8c6d6');
    const stewRow = craftLayout().rows.find((row) => row.recipe.id === 'stew');
    mouse = { x: stewRow.x + 120, y: stewRow.y + 18 };
  } else if (name === 'title') {
    mode = 'title';
    clearCamp(game, 3);
    game.cycle.t = 0.7;
    const hearth = build(game, 'campfire', 1, 1);
    hearth.fuel = 100;
    build(game, 'wall', -2, -2); build(game, 'wall', -1, -2);
    place(game, 'hound', 330, 40);
    run(game, fakeInput(centre.x, centre.y), 0.3);
  }

  if (name !== 'day') settleCamera(game, name === 'storm' ? 0 : 20, name === 'storm' ? -40 : -10);
  game.lights = gatherLights(game, { x: game.camera.x - 427, y: game.camera.y - 240, w: 854, h: 480 });
  game.player.target = null;
  return { game, mode, mouse, time: 12.3 };
}
