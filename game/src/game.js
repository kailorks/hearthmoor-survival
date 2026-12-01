// One watch on the moor: the whole game state, and the step that advances every system in order.
import { TILE, WORLD_VIEW } from './config.js';
import { makeRandom } from './core/random.js';
import { createCamera, updateCamera } from './core/camera.js';
import { wasPressed } from './core/input.js';
import { createMap, findSpawnPoint, occupantAt } from './world/map.js';
import { updateStructure } from './world/structures.js';
import { createResource, RESOURCE_KINDS } from './world/resources.js';
import { createPlayer, updatePlayer } from './entities/player.js';
import { updateCreature, CREATURE_KINDS } from './entities/creatures.js';
import { updateDrops } from './entities/drops.js';
import { createDayCycle, advanceDay, isNight } from './systems/daycycle.js';
import { createWeather, updateWeather } from './systems/weather.js';
import { gatherLights } from './systems/lights.js';
import { updateSurvival, applyCreatureStrike } from './systems/survival.js';
import { populateWildlife, updateSpawner } from './systems/spawner.js';
import { damageCreature, damageStructure, killCreature } from './systems/combat.js';
import { createFeedback, updateFeedback, logEvent, showBanner } from './systems/feedback.js';
import { recipeStatus, craft } from './systems/recipes.js';
import { addItem } from './systems/inventory.js';
import { recipeAt, craftLayout } from './render/craftPanel.js';
import { hotbarLayout } from './render/hud.js';
import { revealAround } from './render/minimap.js';
import { ITEMS } from './world/items.js';
import { createTally, tallyAdd, createQuestLog, updateQuests } from './systems/quests.js';

export function newGame(seed) {
  const map = createMap(seed);
  const spawn = findSpawnPoint(map);
  const game = {
    seed,
    rng: makeRandom(seed * 7 + 1),
    map,
    player: createPlayer(spawn.x, spawn.y),
    creatures: [],
    drops: [],
    camera: createCamera(spawn.x, spawn.y),
    cycle: createDayCycle(),
    weather: null,
    feedback: createFeedback(),
    night: false,
    time: 0,
    spawnTimer: 3,
    revealTimer: 0,
    hitStop: 0,
    deathTimer: 0,
    explored: new Uint8Array(map.size * map.size),
    exploredCount: 0,
    stats: { slain: 0, built: 0, crafted: 0, gathered: 0 },
    tally: createTally(),
    quests: createQuestLog(),
    won: false,
    wonTimer: 0,
    ui: { craftOpen: false, hideHints: false },
    lights: [],
  };
  game.weather = createWeather(game.rng);
  addItem(game.player.inventory, 'berries', 3);
  populateWildlife(game);
  revealAround(game);
  logEvent(game.feedback, 'You wake on Hearthmoor. Gather wood before dusk.', '#ffd9a0');
  return game;
}

export function stepGame(game, input, dt, sound) {
  if (game.hitStop > 0) {
    game.hitStop -= dt;
    dt *= 0.2;
  }
  game.time += dt;
  const p = game.player;

  if (wasPressed(input, 'tab', 'c')) game.ui.craftOpen = !game.ui.craftOpen;
  input.mouse.overUi = pointerOverUi(game, input.mouse);
  if (input.mouse.leftPressed && input.mouse.overUi) {
    const recipe = game.ui.craftOpen ? recipeAt(input.mouse.x, input.mouse.y) : null;
    if (recipe) tryCraft(game, recipe, sound);
    const slot = hotbarSlotAt(input.mouse.x, input.mouse.y);
    if (slot >= 0) p.inventory.selected = slot;
  }

  advanceDay(game.cycle, dt);
  game.night = isNight(game.cycle);
  if (game.cycle.justFell) {
    showBanner(game.feedback, 'Night falls', 'Keep to the firelight. The Gloam is waking.', '#b9a6ff');
    logEvent(game.feedback, 'Night falls over the moor', '#b9a6ff');
    sound('dusk');
    setTimeout(() => sound('howl'), 1600);
  }
  if (game.cycle.justRose) {
    if (p.alive) game.tally.nights += 1;
    if (game.map.structures.some((s) => s.alive && s.kind === 'pyre')) game.tally.pyreDawns += 1;
    showBanner(game.feedback, `Dawn · Day ${game.cycle.day}`, 'The Gloam unravels in the light.', '#ffd9a0');
    sound('dawn');
  }
  if (updateWeather(game.weather, game.rng, dt) === 'thunder') sound('thunder');

  const view = { x: game.camera.x - WORLD_VIEW.width / 2, y: game.camera.y - WORLD_VIEW.height / 2, w: WORLD_VIEW.width, h: WORLD_VIEW.height };
  const lights = gatherLights(game, view);
  game.lights = lights;

  if (p.alive) updatePlayer(game, input, dt, sound);
  else game.deathTimer += dt;

  for (const c of game.creatures) {
    if (!c.alive) continue;
    const event = updateCreature(c, game, lights, dt);
    if (!event) continue;
    if (event.type === 'bite') applyCreatureStrike(game, event, sound);
    else if (event.type === 'smash') damageStructure(game, event.target, event.damage, sound);
    else if (event.type === 'burned') killCreature(game, c, sound);
  }
  springSnares(game, sound);

  const raining = game.weather.rain > 0.3;
  for (const s of game.map.structures) if (s.alive) updateStructure(s, dt, raining);
  regrow(game, dt);
  updateDrops(game, dt, sound);
  updateSurvival(game, dt, sound);
  updateSpawner(game, lights, dt);
  updateCamera(game.camera, p, input.mouse, nearestThreat(game), dt);
  updateFeedback(game.feedback, dt);
  if (p.alive) updateQuests(game, dt, sound);
  if (game.won) game.wonTimer += dt;

  if (game.night && Math.random() < dt * 0.05) sound('howl');
  game.revealTimer -= dt;
  if (game.revealTimer <= 0) {
    game.revealTimer = 0.3;
    revealAround(game);
    game.creatures = game.creatures.filter((c) => c.alive);
    game.map.structures = game.map.structures.filter((s) => s.alive);
  }
}

/** Is the cursor over the craft panel or the hotbar, where a click is not a strike? */
function pointerOverUi(game, mouse) {
  if (game.ui.craftOpen) {
    const c = craftLayout();
    if (mouse.x >= c.x && mouse.x <= c.x + c.width && mouse.y >= c.y && mouse.y <= c.y + c.height) return true;
  }
  return hotbarSlotAt(mouse.x, mouse.y) >= 0;
}

function hotbarSlotAt(mx, my) {
  const h = hotbarLayout();
  if (my < h.y || my > h.y + h.size || mx < h.x || mx > h.x + h.width) return -1;
  const i = Math.floor((mx - h.x) / (h.size + h.gap));
  return mx - h.x - i * (h.size + h.gap) <= h.size ? i : -1;
}

function tryCraft(game, recipe, sound) {
  const status = recipeStatus(recipe, game.player.inventory, game.player.nearFire);
  if (!status.ok) {
    logEvent(game.feedback, status.reason === 'fire' ? 'That needs a lit hearth close by' : status.reason === 'full' ? 'Your satchel is full' : 'You lack the materials', '#ff9a8a');
    sound('deny');
    return;
  }
  craft(recipe, game.player.inventory);
  game.stats.crafted += 1;
  tallyAdd(game, 'crafted', recipe.id);
  logEvent(game.feedback, `Crafted ${ITEMS[recipe.makes[0]].name.toLowerCase()}`, '#cfe8a0');
  sound('craft');
}

/** Thorn snares bite anything that walks into them, and wear out. */
function springSnares(game, sound) {
  for (const c of game.creatures) {
    if (!c.alive || c.kind === 'hare') continue;
    const s = occupantAt(game.map, Math.floor(c.x / TILE), Math.floor(c.y / TILE));
    if (!s || s.kind !== 'spikes' || !s.alive || s.cooldown > 0) continue;
    s.cooldown = 0.8;
    damageCreature(game, c, 18, s.tx * TILE + 16, s.ty * TILE + 16, sound);
    s.hp -= 1;
    if (s.hp <= 0) damageStructure(game, s, 1, sound);
  }
}

function regrow(game, dt) {
  for (const r of game.map.resources) {
    if (!r.alive) continue;
    const info = RESOURCE_KINDS[r.kind];
    if (!info.regrowsTo) continue;
    r.timer -= dt;
    if (r.timer <= 0) {
      r.alive = false;
      const next = createResource(info.regrowsTo, r.tx, r.ty, r.variant);
      game.map.resources.push(next);
      game.map.occupant[r.ty * game.map.size + r.tx] = next;
    }
  }
  if (Math.random() < dt * 0.2) game.map.resources = game.map.resources.filter((r) => r.alive);
}

/** The closest hostile thing, for the camera to lean toward. */
function nearestThreat(game) {
  let best = null;
  let bestD = 800;
  for (const c of game.creatures) {
    if (!c.alive) continue;
    const hostile = CREATURE_KINDS[c.kind].nocturnal || (c.kind === 'boar' && c.angry);
    if (!hostile) continue;
    const d = Math.hypot(c.x - game.player.x, c.y - game.player.y);
    if (d < bestD) { bestD = d; best = c; }
  }
  return best;
}
