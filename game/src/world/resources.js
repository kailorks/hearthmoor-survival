// Things that grow and lie on the moor and what striking them yields.

export const RESOURCE_KINDS = {
  pine: { name: 'Pine', hp: 6, tool: 'chop', solid: true, yields: [['wood', 3, 4]], becomes: 'stump', regrow: 0 },
  stump: { name: 'Stump', hp: 3, tool: 'chop', solid: false, yields: [['wood', 1, 1]], becomes: null, regrow: 0 },
  boulder: { name: 'Granite boulder', hp: 9, tool: 'mine', solid: true, yields: [['stone', 3, 4], ['flint', 0, 1]], becomes: null, regrow: 0 },
  pebbles: { name: 'Loose stones', hp: 1, tool: 'hand', solid: false, yields: [['stone', 1, 2], ['flint', 0, 1]], becomes: null, regrow: 0 },
  flintbed: { name: 'Flint nodules', hp: 1, tool: 'hand', solid: false, yields: [['flint', 1, 2]], becomes: null, regrow: 0 },
  bilberry: { name: 'Bilberry bush', hp: 1, tool: 'hand', solid: false, yields: [['berries', 2, 3]], becomes: 'bilberryBare', regrow: 0 },
  bilberryBare: { name: 'Picked bush', hp: 99, tool: 'none', solid: false, yields: [], becomes: null, regrow: 70, regrowsTo: 'bilberry' },
  sedge: { name: 'Sedge tussock', hp: 1, tool: 'hand', solid: false, yields: [['fiber', 2, 3]], becomes: null, regrow: 0 },
  glowcap: { name: 'Glowcap ring', hp: 1, tool: 'hand', solid: false, yields: [['glowcap', 1, 2]], becomes: null, regrow: 0, light: 70 },
};

export function createResource(kind, tx, ty, variant) {
  const info = RESOURCE_KINDS[kind];
  return { kind, tx, ty, hp: info.hp, variant, timer: info.regrow, shake: 0, alive: true };
}

/** How much one strike with the held tool works this node; 0 when it cannot. */
export function strikePower(kind, tool) {
  const info = RESOURCE_KINDS[kind];
  if (info.tool === 'hand') return info.hp;
  if (info.tool === 'chop') return tool.chop || 1;
  if (info.tool === 'mine') return tool.mine || 0;
  return 0;
}

/** Roll a node's yield into a list of [item, count]. */
export function rollYield(kind, rng) {
  const out = [];
  for (const [item, lo, hi] of RESOURCE_KINDS[kind].yields) {
    const n = rng.int(lo, hi);
    if (n > 0) out.push([item, n]);
  }
  return out;
}
