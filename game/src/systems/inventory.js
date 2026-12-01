// A small satchel: a fixed row of slots, each holding one stack of one item.
import { HOTBAR_SLOTS, STACK_MAX } from '../config.js';
import { ITEMS } from '../world/items.js';

const TOOL_KINDS = new Set(['tool', 'weapon', 'wear']);

export function createInventory() {
  return { slots: new Array(HOTBAR_SLOTS).fill(null), selected: 0 };
}

const stackLimit = (id) => (TOOL_KINDS.has(ITEMS[id].kind) ? 1 : STACK_MAX);

/** Add items, filling existing stacks first. Returns how many did not fit. */
export function addItem(inv, id, count) {
  let left = count;
  for (const slot of inv.slots) {
    if (slot && slot.id === id && slot.count < stackLimit(id)) {
      const put = Math.min(left, stackLimit(id) - slot.count);
      slot.count += put;
      left -= put;
      if (left === 0) return 0;
    }
  }
  for (let i = 0; i < inv.slots.length && left > 0; i += 1) {
    if (!inv.slots[i]) {
      const put = Math.min(left, stackLimit(id));
      inv.slots[i] = { id, count: put };
      left -= put;
    }
  }
  return left;
}

export function countItem(inv, id) {
  return inv.slots.reduce((n, slot) => n + (slot && slot.id === id ? slot.count : 0), 0);
}

export function removeItem(inv, id, count) {
  let left = count;
  for (let i = inv.slots.length - 1; i >= 0 && left > 0; i -= 1) {
    const slot = inv.slots[i];
    if (slot && slot.id === id) {
      const take = Math.min(left, slot.count);
      slot.count -= take;
      left -= take;
      if (slot.count === 0) inv.slots[i] = null;
    }
  }
  return count - left;
}

export function selectedItem(inv) {
  return inv.slots[inv.selected];
}

/** Use one of the selected stack. */
export function consumeSelected(inv) {
  const slot = inv.slots[inv.selected];
  if (!slot) return;
  slot.count -= 1;
  if (slot.count <= 0) inv.slots[inv.selected] = null;
}

export function hasRoomFor(inv, id) {
  return inv.slots.some((slot) => !slot || (slot.id === id && slot.count < stackLimit(id)));
}
