// What can be made from what. Some recipes need a lit hearth close by.
import { addItem, countItem, removeItem, hasRoomFor } from './inventory.js';

export const RECIPES = [
  { id: 'torch', makes: ['torch', 1], needs: { wood: 1, fiber: 1 }, hint: 'Light that wards the Gloam' },
  { id: 'axe', makes: ['axe', 1], needs: { wood: 2, flint: 2, fiber: 1 }, hint: 'Fells pines thrice as fast' },
  { id: 'pick', makes: ['pick', 1], needs: { wood: 2, stone: 2, fiber: 1 }, hint: 'Splits granite boulders' },
  { id: 'spear', makes: ['spear', 1], needs: { wood: 3, flint: 1, fiber: 2 }, hint: 'Long reach, heavy thrust' },
  { id: 'campfire', makes: ['campfire', 1], needs: { wood: 4, stone: 3 }, hint: 'Warmth, light, cooking' },
  { id: 'wall', makes: ['wall', 2], needs: { wood: 3 }, hint: 'Blocks beasts; Barrowmaws break it' },
  { id: 'spikes', makes: ['spikes', 1], needs: { wood: 2, flint: 1 }, hint: 'Bites whatever steps in' },
  { id: 'bandage', makes: ['bandage', 1], needs: { fiber: 3, berries: 1 }, hint: 'Heals 30' },
  { id: 'lantern', makes: ['lantern', 1], needs: { stone: 2, glowcap: 2 }, hint: 'Light that never needs wood' },
  { id: 'cloak', makes: ['cloak', 1], needs: { hide: 2, fiber: 2 }, hint: 'Halves the night chill' },
  { id: 'pyre', makes: ['pyre', 1], needs: { wood: 16, stone: 8, glowcap: 3, hide: 2 }, hint: 'Burn it one night: a boat will come' },
  { id: 'cookedmeat', makes: ['cookedmeat', 1], needs: { rawmeat: 1 }, nearFire: true, hint: 'Cook at a lit hearth' },
  { id: 'stew', makes: ['stew', 1], needs: { cookedmeat: 1, berries: 2, fiber: 1 }, nearFire: true, hint: 'Feeds, heals and warms' },
];

/** Whether a recipe can be made now, and if not, why. */
export function recipeStatus(recipe, inv, nearFire) {
  for (const [id, n] of Object.entries(recipe.needs)) {
    if (countItem(inv, id) < n) return { ok: false, reason: 'missing' };
  }
  if (recipe.nearFire && !nearFire) return { ok: false, reason: 'fire' };
  if (!hasRoomFor(inv, recipe.makes[0]) && !freesSlot(recipe, inv)) return { ok: false, reason: 'full' };
  return { ok: true };
}

function freesSlot(recipe, inv) {
  return Object.entries(recipe.needs).some(([id, n]) => countItem(inv, id) === n);
}

export function craft(recipe, inv) {
  for (const [id, n] of Object.entries(recipe.needs)) removeItem(inv, id, n);
  return addItem(inv, recipe.makes[0], recipe.makes[1]);
}
