// What the player builds: hearths that warm and ward, palisades, thorn snares and glow lanterns.
import { LIGHT } from '../config.js';

export const STRUCTURE_KINDS = {
  campfire: { name: 'Hearth', hp: 80, solid: true, light: LIGHT.campfireRadius, warms: 150 },
  wall: { name: 'Palisade', hp: 70, solid: true, light: 0 },
  spikes: { name: 'Thorn snare', hp: 5, solid: false, light: 0, damage: 18 },
  lantern: { name: 'Glow lantern', hp: 40, solid: true, light: 165 },
  pyre: { name: 'Signal Pyre', hp: 160, solid: true, light: 270 },
};

export function createStructure(kind, tx, ty) {
  const info = STRUCTURE_KINDS[kind];
  return {
    kind,
    tx,
    ty,
    hp: info.hp,
    fuel: kind === 'campfire' ? LIGHT.campfireFuelMax * 0.6 : 0,
    flash: 0,
    alive: true,
    cooldown: 0,
  };
}

/** The light radius a structure throws right now (a hearth dims as its fuel runs down). */
export function structureLight(structure) {
  const info = STRUCTURE_KINDS[structure.kind];
  if (structure.kind === 'campfire') {
    if (structure.fuel <= 0) return 0;
    return info.light * (0.45 + 0.55 * Math.min(1, structure.fuel / 40));
  }
  return info.light;
}

/** Hearths burn fuel; rain makes them burn faster. */
export function updateStructure(structure, dt, raining) {
  structure.flash = Math.max(0, structure.flash - dt * 4);
  structure.cooldown = Math.max(0, structure.cooldown - dt);
  if (structure.kind === 'campfire' && structure.fuel > 0) {
    structure.fuel = Math.max(0, structure.fuel - dt * (raining ? 1.6 : 1));
  }
}

export function feedHearth(structure) {
  structure.fuel = Math.min(LIGHT.campfireFuelMax, structure.fuel + LIGHT.campfireFuelPerWood);
}
