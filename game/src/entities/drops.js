// Items lying on the ground. They hop out when something breaks and drift to the player when near.
import { addItem } from '../systems/inventory.js';
import { floatText, burst } from '../systems/feedback.js';
import { itemName, ITEMS } from '../world/items.js';
import { tallyAdd } from '../systems/quests.js';

export function spawnDrop(game, id, count, x, y) {
  const a = Math.random() * Math.PI * 2;
  game.drops.push({ id, count, x, y, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, z: 0, vz: 120, age: 0 });
}

export function updateDrops(game, dt, sound) {
  const p = game.player;
  for (const d of game.drops) {
    d.age += dt;
    d.vz -= 420 * dt;
    d.z = Math.max(0, d.z + d.vz * dt);
    if (d.z === 0) d.vz = 0;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vx *= 1 - Math.min(1, dt * 5);
    d.vy *= 1 - Math.min(1, dt * 5);
    if (!p.alive || d.age < 0.35) continue;
    const dx = p.x - d.x;
    const dy = p.y - d.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 80) {
      d.x += (dx / dist) * 260 * dt;
      d.y += (dy / dist) * 260 * dt;
    }
    if (dist < 16) {
      const left = addItem(p.inventory, d.id, d.count);
      const got = d.count - left;
      if (got > 0) {
        floatText(game.feedback, p.x, p.y - 26, `+${got} ${itemName(d.id)}`, ITEMS[d.id].tint === '#4b5866' ? '#b8c6d6' : '#fff3c4', 14);
        burst(game.feedback, d.x, d.y, ITEMS[d.id].tint, 4, 60, 0.3, 2);
        game.stats.gathered += got;
        tallyAdd(game, 'gathered', d.id, got);
        sound('pickup');
      }
      d.count = left;
      if (left > 0) d.age = 0; // satchel full: it lies there a while longer
    }
  }
  game.drops = game.drops.filter((d) => d.count > 0);
}
