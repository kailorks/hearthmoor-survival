// Every item a player can carry: its name, what it does in the hand, and its icon colours.

export const ITEMS = {
  wood: { name: 'Pine log', kind: 'material', tint: '#9b6b3d' },
  stone: { name: 'Granite', kind: 'material', tint: '#9a958b' },
  flint: { name: 'Flint', kind: 'material', tint: '#4b5866' },
  fiber: { name: 'Sedge fibre', kind: 'material', tint: '#b7c46a' },
  glowcap: { name: 'Glowcap', kind: 'material', tint: '#8fe3d0' },
  hide: { name: 'Boar hide', kind: 'material', tint: '#8c5a3c' },
  berries: { name: 'Bilberries', kind: 'food', tint: '#5b4ab8', food: 12, heal: 0 },
  rawmeat: { name: 'Raw haunch', kind: 'food', tint: '#c2575a', food: 10, heal: -4 },
  cookedmeat: { name: 'Roast haunch', kind: 'food', tint: '#a0582c', food: 38, heal: 6 },
  stew: { name: 'Moor stew', kind: 'food', tint: '#b87a3a', food: 55, heal: 18, warmth: 30 },
  bandage: { name: 'Sedge poultice', kind: 'heal', tint: '#e4dcc0', heal: 30 },
  axe: { name: 'Flint hatchet', kind: 'tool', tint: '#c9b28a', damage: 14, chop: 3, reach: 48 },
  pick: { name: 'Antler pick', kind: 'tool', tint: '#d6cbb0', damage: 10, mine: 3, reach: 48 },
  spear: { name: 'Fire-hardened spear', kind: 'weapon', tint: '#cfa36a', damage: 26, reach: 66 },
  torch: { name: 'Pitch torch', kind: 'light', tint: '#ffb25a', damage: 9, reach: 44, burn: true },
  cloak: { name: 'Hide cloak', kind: 'wear', tint: '#7a4c33' },
  campfire: { name: 'Hearth stones', kind: 'place', tint: '#ff8a3a', places: 'campfire' },
  wall: { name: 'Palisade', kind: 'place', tint: '#86603a', places: 'wall' },
  spikes: { name: 'Thorn snare', kind: 'place', tint: '#6d7a3f', places: 'spikes' },
  lantern: { name: 'Glow lantern', kind: 'place', tint: '#9ff0de', places: 'lantern' },
  pyre: { name: 'Signal Pyre', kind: 'place', tint: '#ffcf5a', places: 'pyre' },
};

export const BARE_HANDS = { name: 'Bare hands', damage: 5, chop: 1, mine: 0, reach: 40 };

export function itemName(id) {
  return ITEMS[id] ? ITEMS[id].name : id;
}
