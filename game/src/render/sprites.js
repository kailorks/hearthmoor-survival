// Hand-drawn (in code) sprites: the Warden, the moor's creatures, its plants and stones, what the Warden builds,
// and the item icons the HUD shares with the world.
import { TILE, LIGHT } from '../config.js';
import { ITEMS } from '../world/items.js';

const TAU = Math.PI * 2;

function shadow(ctx, x, y, rx, ry, alpha = 0.28) {
  ctx.fillStyle = `rgba(15, 18, 12, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function outlined(ctx, fill, stroke = '#1b1a17', width = 2) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = width;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

// ---------------------------------------------------------------- the Warden

export function drawPlayer(ctx, p, x, y, time) {
  const bob = p.moving ? Math.sin(p.step * Math.PI) * 1.5 : Math.sin(time * 2) * 0.6;
  const legSwing = p.moving ? Math.sin(p.step * Math.PI) * 4 : 0;
  const flash = p.hurtFlash > 0.5 && Math.floor(time * 20) % 2 === 0;
  const face = p.facingX >= 0 ? 1 : -1;
  shadow(ctx, x, y + 9, 12, 5);
  ctx.save();
  if (p.roll > 0) {
    ctx.translate(x, y);
    ctx.rotate((0.28 - p.roll) / 0.28 * TAU * Math.sign(p.rollX || 1));
    ctx.translate(-x, -y);
  }
  // Legs and boots.
  ctx.fillStyle = '#3b2b22';
  ctx.fillRect(x - 6 + legSwing * 0.5, y + 2, 4, 8);
  ctx.fillRect(x + 2 - legSwing * 0.5, y + 2, 4, 8);
  // Cloak body.
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 5 - bob);
  ctx.quadraticCurveTo(x, y + 9 - bob, x + 9, y + 5 - bob);
  ctx.lineTo(x + 7, y - 10 - bob);
  ctx.quadraticCurveTo(x, y - 14 - bob, x - 7, y - 10 - bob);
  ctx.closePath();
  outlined(ctx, flash ? '#ffffff' : p.wearing === 'cloak' ? '#7a4c33' : '#2f6670');
  // Sash.
  ctx.fillStyle = flash ? '#ffffff' : '#c9a54a';
  ctx.fillRect(x - 8, y - 2 - bob, 16, 3);
  // Hooded head.
  ctx.beginPath();
  ctx.arc(x, y - 16 - bob, 8, 0, TAU);
  outlined(ctx, flash ? '#ffffff' : '#5b3b26');
  ctx.beginPath();
  ctx.ellipse(x + face * 3, y - 15 - bob, 4.5, 4.5, 0, 0, TAU);
  ctx.fillStyle = flash ? '#ffffff' : '#e8b88f';
  ctx.fill();
  ctx.fillStyle = '#1b1a17';
  ctx.fillRect(x + face * 4 - 1, y - 16 - bob, 2, 2);
  ctx.restore();
  drawHeld(ctx, p, x, y - 4 - bob, time);
}

/** The held item, swung through an arc toward the aim when attacking. */
function drawHeld(ctx, p, x, y, time) {
  const slot = p.inventory.slots[p.inventory.selected];
  const id = slot ? slot.id : null;
  const swingArc = p.swing > 0 ? Math.sin((1 - p.swing) * Math.PI) * 1.9 - 0.95 : 0;
  const angle = (p.swing > 0 ? p.swingAngle : p.aim) + swingArc;
  if (p.swing > 0.15) {
    ctx.strokeStyle = `rgba(255, 245, 220, ${p.swing * 0.55})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, 30, p.swingAngle - 0.95, p.swingAngle - 0.95 + (1 - p.swing) * 1.9);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(x + Math.cos(angle) * 10, y + Math.sin(angle) * 10);
  ctx.rotate(angle);
  if (id && ITEMS[id].kind !== 'material' && ITEMS[id].kind !== 'food') {
    drawToolShape(ctx, id, time);
  } else {
    ctx.beginPath();
    ctx.arc(2, 0, 3.5, 0, TAU);
    outlined(ctx, '#e8b88f', '#1b1a17', 1.5);
  }
  ctx.restore();
}

function drawToolShape(ctx, id, time) {
  if (id === 'torch') {
    ctx.fillStyle = '#6b4526';
    ctx.fillRect(0, -2, 18, 4);
    flame(ctx, 21, 0, 7, time, -Math.PI / 2);
  } else if (id === 'spear') {
    ctx.fillStyle = '#9a6a3a';
    ctx.fillRect(-8, -1.5, 34, 3);
    ctx.beginPath();
    ctx.moveTo(26, -4); ctx.lineTo(36, 0); ctx.lineTo(26, 4); ctx.closePath();
    outlined(ctx, '#4b5866', '#1b1a17', 1.5);
  } else if (id === 'axe') {
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(0, -1.5, 20, 3);
    ctx.beginPath();
    ctx.moveTo(14, -2); ctx.lineTo(22, -9); ctx.lineTo(24, -1); ctx.closePath();
    outlined(ctx, '#56636f', '#1b1a17', 1.5);
  } else if (id === 'pick') {
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(0, -1.5, 20, 3);
    ctx.strokeStyle = '#e6dcc4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(20, 0, 9, -1.4, 1.4);
    ctx.stroke();
  } else {
    ctx.save();
    ctx.translate(6, -6);
    ctx.rotate(-0.5);
    drawItemIcon(ctx, id, 0, 0, 16, time);
    ctx.restore();
  }
}

export function flame(ctx, x, y, size, time, dir = -Math.PI / 2) {
  const f = 1 + Math.sin(time * 18 + x) * 0.12 + Math.sin(time * 31) * 0.08;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(dir + Math.PI / 2);
  const layers = [['#d4572a', 1.0], ['#ff9a3c', 0.75], ['#ffe07a', 0.45]];
  for (const [colour, k] of layers) {
    const h = size * 2 * k * f;
    const w = size * k;
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.quadraticCurveTo(w, -h * 0.25, 0, w * 0.6);
    ctx.quadraticCurveTo(-w, -h * 0.25, 0, -h);
    ctx.fillStyle = colour;
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- creatures

export function drawCreature(ctx, c, x, y, time) {
  const alpha = Math.max(0, Math.min(c.spawnFade, 1 - c.fade));
  ctx.save();
  ctx.globalAlpha = alpha;
  if (c.kind === 'hare') drawHare(ctx, c, x, y, time);
  else if (c.kind === 'boar') drawBoar(ctx, c, x, y, time);
  else if (c.kind === 'hound') drawHound(ctx, c, x, y, time);
  else if (c.kind === 'maw') drawMaw(ctx, c, x, y, time);
  ctx.restore();
  if (c.hp < c.maxHp && c.hp > 0) healthPip(ctx, x, y - c.radius - 16, c.hp / c.maxHp, c.kind === 'hound' || c.kind === 'maw');
}

function healthPip(ctx, x, y, frac, hostile) {
  ctx.fillStyle = 'rgba(20, 18, 15, 0.8)';
  ctx.fillRect(x - 15, y, 30, 5);
  ctx.fillStyle = hostile ? '#a98cff' : '#e0b25a';
  ctx.fillRect(x - 14, y + 1, 28 * frac, 3);
}

function drawHare(ctx, c, x, y, time) {
  const hop = c.state === 'flee' || c.state === 'wander' ? Math.abs(Math.sin(c.step * 2)) * 4 : 0;
  shadow(ctx, x, y + 5, 8, 3);
  const f = c.facing;
  const white = c.hitFlash > 0.5;
  ctx.beginPath();
  ctx.ellipse(x, y - hop, 9, 6, 0, 0, TAU);
  outlined(ctx, white ? '#fff' : '#9c8466');
  ctx.beginPath();
  ctx.ellipse(x + f * 7, y - 5 - hop, 4.5, 4, 0, 0, TAU);
  outlined(ctx, white ? '#fff' : '#a88f70');
  ctx.fillStyle = white ? '#fff' : '#8a7458';
  ctx.beginPath();
  ctx.ellipse(x + f * 5, y - 13 - hop, 1.8, 6, -0.25 * f, 0, TAU);
  ctx.ellipse(x + f * 8, y - 13 - hop, 1.8, 6, 0.15 * f, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#f4efe4';
  ctx.beginPath();
  ctx.arc(x - f * 9, y - 2 - hop, 2.6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#1b1a17';
  ctx.fillRect(x + f * 9 - 1, y - 6 - hop, 2, 2);
}

function drawBoar(ctx, c, x, y, time) {
  const f = c.facing;
  const trot = Math.sin(c.step * 2) * 2.5;
  const white = c.hitFlash > 0.5;
  shadow(ctx, x, y + 9, 17, 5);
  ctx.fillStyle = '#2d2117';
  for (const lx of [-9, -3, 4, 10]) ctx.fillRect(x + lx * f - 2, y + 3 + (lx % 2 ? trot : -trot) * 0.5, 4, 7);
  ctx.beginPath();
  ctx.ellipse(x, y - 4, 17, 11, 0, 0, TAU);
  outlined(ctx, white ? '#fff' : c.angry ? '#5e3b2a' : '#4d3a2a');
  // The moss along its back.
  ctx.fillStyle = white ? '#fff' : '#6f8f3c';
  ctx.beginPath();
  ctx.ellipse(x - f * 2, y - 12, 12, 4.5, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#8fb052';
  for (let i = -2; i <= 2; i += 1) ctx.fillRect(x - f * 2 + i * 4, y - 16 + Math.abs(i), 2, 3);
  // Head and snout.
  ctx.beginPath();
  ctx.ellipse(x + f * 15, y - 2, 8, 7, 0, 0, TAU);
  outlined(ctx, white ? '#fff' : '#5a4331');
  ctx.fillStyle = '#c99b84';
  ctx.beginPath();
  ctx.ellipse(x + f * 21, y, 3.5, 3, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#f2ead6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + f * 18, y + 3);
  ctx.quadraticCurveTo(x + f * 22, y + 2, x + f * 22, y - 3);
  ctx.stroke();
  ctx.fillStyle = c.angry ? '#ff5a3c' : '#1b1a17';
  ctx.fillRect(x + f * 16 - 1, y - 6, 2.5, 2.5);
}

function drawHound(ctx, c, x, y, time) {
  const f = c.facing;
  const lope = Math.sin(c.step * 2.4);
  const burn = c.state === 'burn';
  // A trail of shadow wisps.
  for (let i = 1; i <= 4; i += 1) {
    ctx.fillStyle = `rgba(70, 45, 140, ${0.22 - i * 0.04})`;
    ctx.beginPath();
    ctx.arc(x - f * i * 7, y - 6 + Math.sin(time * 6 + i) * 2, 9 - i, 0, TAU);
    ctx.fill();
  }
  shadow(ctx, x, y + 8, 15, 4, 0.4);
  const body = c.hitFlash > 0.5 ? '#e8dcff' : burn ? '#5b3f9e' : '#1d1630';
  ctx.fillStyle = body;
  for (const lx of [-8, -3, 5, 10]) ctx.fillRect(x + lx * f - 1.5, y + 1 + (lx > 0 ? lope : -lope) * 3, 3, 8);
  ctx.beginPath();
  ctx.moveTo(x - f * 15, y - 8);
  ctx.quadraticCurveTo(x, y - 15 - lope, x + f * 11, y - 9);
  ctx.lineTo(x + f * 12, y + 2);
  ctx.quadraticCurveTo(x, y + 4, x - f * 13, y);
  ctx.closePath();
  ctx.shadowColor = '#7a5cff';
  ctx.shadowBlur = 12;
  outlined(ctx, body, '#8a6cff', 1.5);
  ctx.shadowBlur = 0;
  // Head with ears and a long jaw.
  ctx.beginPath();
  ctx.moveTo(x + f * 8, y - 12);
  ctx.lineTo(x + f * 10, y - 22);
  ctx.lineTo(x + f * 14, y - 13);
  ctx.lineTo(x + f * 24, y - 7);
  ctx.lineTo(x + f * 13, y - 2);
  ctx.closePath();
  outlined(ctx, body, '#6c4fd1', 1.5);
  // Burning eyes.
  ctx.fillStyle = '#c8f7ff';
  ctx.shadowColor = '#9ee8ff';
  ctx.shadowBlur = 10;
  ctx.fillRect(x + f * 15 - 1.5, y - 12, 3.5, 2.5);
  ctx.shadowBlur = 0;
  if (burn && Math.random() < 0.5) {
    ctx.fillStyle = '#ffb05a';
    ctx.fillRect(x + (Math.random() - 0.5) * 24, y - Math.random() * 18, 2, 2);
  }
}

function drawMaw(ctx, c, x, y, time) {
  const f = c.facing;
  const heave = Math.sin(c.step * 1.4) * 2;
  const white = c.hitFlash > 0.5;
  shadow(ctx, x, y + 12, 24, 7, 0.45);
  ctx.fillStyle = white ? '#fff' : '#2b2420';
  ctx.fillRect(x - 14, y + 2 + heave, 7, 12);
  ctx.fillRect(x + 7, y + 2 - heave, 7, 12);
  // Hunched barrow-earth body.
  ctx.beginPath();
  ctx.moveTo(x - 24, y + 6);
  ctx.quadraticCurveTo(x - 26, y - 26 - heave, x, y - 30 - heave);
  ctx.quadraticCurveTo(x + 26, y - 26 - heave, x + 24, y + 6);
  ctx.quadraticCurveTo(x, y + 12, x - 24, y + 6);
  outlined(ctx, white ? '#fff' : '#3c332c', '#120f0c', 2.5);
  // Standing-stone plates and bone antlers.
  ctx.fillStyle = white ? '#fff' : '#77706a';
  for (const [px, py, w, h] of [[-14, -20, 7, 10], [-3, -26, 8, 11], [9, -19, 7, 9]]) ctx.fillRect(x + px * f, y + py - heave, w, h);
  ctx.strokeStyle = white ? '#fff' : '#e9dfc8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 28 - heave); ctx.lineTo(x - 16, y - 42 - heave); ctx.lineTo(x - 22, y - 44 - heave);
  ctx.moveTo(x + 8, y - 28 - heave); ctx.lineTo(x + 16, y - 42 - heave); ctx.lineTo(x + 22, y - 44 - heave);
  ctx.stroke();
  // The glowing maw.
  const open = 4 + Math.abs(Math.sin(time * 3)) * 4 + (c.attackCooldown > 1.2 ? 5 : 0);
  ctx.fillStyle = '#1a0c06';
  ctx.beginPath();
  ctx.ellipse(x + f * 8, y - 6 - heave, 11, open, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ff6a2a';
  ctx.shadowColor = '#ff5a1a';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.ellipse(x + f * 8, y - 6 - heave, 7, open * 0.6, 0, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#efe2c2';
  for (let i = -2; i <= 2; i += 1) ctx.fillRect(x + f * 8 + i * 4 - 1, y - 6 - open - heave, 2, 4);
}

// ---------------------------------------------------------------- plants and stones

export function drawResource(ctx, r, x, y, time, wind) {
  const shake = r.shake > 0 ? Math.sin(time * 60) * r.shake * 3 : 0;
  r.shake = Math.max(0, r.shake - 0.05);
  const cx = x + TILE / 2 + shake;
  const cy = y + TILE / 2;
  const v = r.variant;
  switch (r.kind) {
    case 'pine': drawPine(ctx, cx, cy, v, time, wind); break;
    case 'stump':
      shadow(ctx, cx, cy + 6, 9, 3);
      ctx.beginPath(); ctx.ellipse(cx, cy + 2, 8, 5, 0, 0, TAU); outlined(ctx, '#8a5e36');
      ctx.beginPath(); ctx.ellipse(cx, cy, 6, 3.5, 0, 0, TAU); ctx.fillStyle = '#d9b07a'; ctx.fill();
      ctx.strokeStyle = '#a77945'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy, 3, 1.8, 0, 0, TAU); ctx.stroke();
      break;
    case 'boulder': drawBoulder(ctx, cx, cy, v); break;
    case 'pebbles':
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath(); ctx.ellipse(cx - 7 + i * 6 + v * 4, cy + 3 + ((i * 5) % 4), 4, 3, 0, 0, TAU); outlined(ctx, '#a7a196', '#4a463f', 1.5);
      }
      break;
    case 'flintbed':
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        const px = cx - 8 + i * 7;
        ctx.moveTo(px, cy + 6); ctx.lineTo(px + 3, cy - 3 - i); ctx.lineTo(px + 6, cy + 6); ctx.closePath();
        outlined(ctx, i === 1 ? '#6e7f92' : '#4b5866', '#1b1a17', 1.5);
      }
      break;
    case 'bilberry': drawBush(ctx, cx, cy, true, time, wind); break;
    case 'bilberryBare': drawBush(ctx, cx, cy, false, time, wind); break;
    case 'sedge': drawSedge(ctx, cx, cy, time, wind); break;
    case 'glowcap': drawGlowcaps(ctx, cx, cy, v, time); break;
    default: break;
  }
}

function drawPine(ctx, x, y, v, time, wind) {
  const sway = Math.sin(time * (1.2 + wind) + x * 0.05) * (1 + wind * 3);
  const scale = 0.9 + v * 0.35;
  shadow(ctx, x + 6, y + 8, 18 * scale, 7 * scale, 0.32);
  ctx.fillStyle = '#5b3a22';
  ctx.fillRect(x - 3, y - 4, 6, 13);
  const tiers = [[0, 22, '#24452a'], [-15, 18, '#2f5a33'], [-29, 13, '#3c6e3c']];
  for (const [dy, w, colour] of tiers) {
    const top = y + (dy - 22) * scale;
    const base = y + (dy + 2) * scale;
    const s = sway * (1 - dy / 40) * 0.6;
    ctx.beginPath();
    ctx.moveTo(x + s, top);
    ctx.lineTo(x + w * scale + s * 0.3, base);
    ctx.quadraticCurveTo(x, base + 5, x - w * scale + s * 0.3, base);
    ctx.closePath();
    outlined(ctx, colour, '#14261a', 2);
    ctx.fillStyle = 'rgba(160, 200, 120, 0.25)';
    ctx.beginPath();
    ctx.moveTo(x + s, top + 3);
    ctx.lineTo(x - w * scale * 0.6 + s * 0.3, base - 3);
    ctx.lineTo(x - w * scale * 0.2, base - 3);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBoulder(ctx, x, y, v) {
  shadow(ctx, x + 3, y + 9, 17, 6, 0.3);
  ctx.beginPath();
  ctx.moveTo(x - 15, y + 8);
  ctx.lineTo(x - 13, y - 6 - v * 4);
  ctx.lineTo(x - 3, y - 14 - v * 3);
  ctx.lineTo(x + 10, y - 10);
  ctx.lineTo(x + 16, y + 2);
  ctx.lineTo(x + 12, y + 9);
  ctx.closePath();
  outlined(ctx, '#8d877c', '#2e2b26', 2);
  ctx.fillStyle = '#aea89b';
  ctx.beginPath();
  ctx.moveTo(x - 11, y - 5 - v * 3); ctx.lineTo(x - 3, y - 12 - v * 2); ctx.lineTo(x + 6, y - 8); ctx.lineTo(x - 4, y - 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b6c06a';
  ctx.fillRect(x + 4, y + 1, 4, 3);
  ctx.fillRect(x - 9, y + 3, 3, 2);
}

function drawBush(ctx, x, y, berries, time, wind) {
  const sway = Math.sin(time * 2 + x) * wind * 1.5;
  shadow(ctx, x, y + 8, 13, 4);
  for (const [dx, dy, r] of [[-7, 2, 8], [6, 2, 8], [0, -5, 9]]) {
    ctx.beginPath();
    ctx.arc(x + dx + sway, y + dy, r, 0, TAU);
    outlined(ctx, berries ? '#3f6b35' : '#5c6b3a', '#1c2b18', 1.5);
  }
  if (!berries) return;
  ctx.fillStyle = '#4c3fae';
  for (const [dx, dy] of [[-8, 0], [-3, -7], [4, -3], [8, 3], [0, 4], [3, -9]]) {
    ctx.beginPath(); ctx.arc(x + dx + sway, y + dy, 2.4, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = '#b6b0ff';
  ctx.fillRect(x - 4 + sway, y - 8, 1, 1);
  ctx.fillRect(x + 7 + sway, y + 2, 1, 1);
}

function drawSedge(ctx, x, y, time, wind) {
  shadow(ctx, x, y + 7, 9, 3);
  ctx.lineWidth = 2;
  for (let i = -4; i <= 4; i += 1) {
    const sway = Math.sin(time * 2.5 + i + x) * (2 + wind * 4);
    ctx.strokeStyle = i % 2 ? '#a8b55e' : '#c6cf78';
    ctx.beginPath();
    ctx.moveTo(x + i * 1.5, y + 7);
    ctx.quadraticCurveTo(x + i * 3, y - 4, x + i * 3.5 + sway, y - 12 - Math.abs(i));
    ctx.stroke();
  }
}

function drawGlowcaps(ctx, x, y, v, time) {
  const pulse = 0.75 + Math.sin(time * 2 + v * 10) * 0.25;
  for (const [dx, dy, s] of [[-7, 3, 1], [2, -3, 1.3], [8, 4, 0.9], [-1, 6, 0.8]]) {
    ctx.fillStyle = '#e3e0c8';
    ctx.fillRect(x + dx - 1, y + dy - 2, 2, 5 * s);
    ctx.beginPath();
    ctx.ellipse(x + dx, y + dy - 3, 4 * s, 2.6 * s, 0, Math.PI, 0);
    ctx.fillStyle = `rgba(120, 240, 215, ${pulse})`;
    ctx.shadowColor = '#7ff0d8';
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

// ---------------------------------------------------------------- what the Warden builds

export function drawStructure(ctx, s, x, y, time, ghost = false) {
  const cx = x + TILE / 2;
  const cy = y + TILE / 2;
  ctx.save();
  if (ghost) ctx.globalAlpha = 0.55;
  if (s.flash > 0.5) ctx.filter = 'brightness(2)';
  if (s.kind === 'campfire') drawHearth(ctx, s, cx, cy, time);
  else if (s.kind === 'wall') drawPalisade(ctx, cx, cy);
  else if (s.kind === 'spikes') drawSnare(ctx, cx, cy);
  else if (s.kind === 'lantern') drawLantern(ctx, cx, cy, time);
  else if (s.kind === 'pyre') drawPyre(ctx, cx, cy, time);
  ctx.restore();
}

function drawHearth(ctx, s, x, y, time) {
  shadow(ctx, x, y + 6, 16, 6, 0.3);
  ctx.fillStyle = '#3a2a1e';
  ctx.beginPath(); ctx.ellipse(x, y + 3, 12, 6, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * TAU;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * 14, y + 3 + Math.sin(a) * 7, 4.5, 3.5, 0, 0, TAU);
    outlined(ctx, i % 2 ? '#8d877c' : '#a29b8e', '#2e2b26', 1.5);
  }
  ctx.fillStyle = '#6b4526';
  ctx.save(); ctx.translate(x, y + 2); ctx.rotate(0.5); ctx.fillRect(-10, -2.5, 20, 5); ctx.rotate(-1); ctx.fillRect(-10, -2.5, 20, 5); ctx.restore();
  fuelGauge(ctx, x, y - 30, s.fuel / LIGHT.campfireFuelMax);
  if (s.fuel > 0) {
    const size = 5 + Math.min(1, s.fuel / 40) * 6;
    flame(ctx, x - 3, y + 1, size * 0.7, time + 1.3);
    flame(ctx, x + 3, y + 1, size * 0.75, time + 0.4);
    flame(ctx, x, y + 2, size, time);
  } else {
    ctx.fillStyle = '#555';
    ctx.fillRect(x - 4, y - 1, 8, 3);
  }
}

/** A small ember gauge over a hearth: how long it will burn. */
function fuelGauge(ctx, x, y, frac) {
  ctx.fillStyle = 'rgba(20, 14, 10, 0.75)';
  ctx.fillRect(x - 13, y, 26, 5);
  ctx.fillStyle = frac > 0.3 ? '#ff9a3c' : '#ff5a3c';
  ctx.fillRect(x - 12, y + 1, 24 * Math.max(0, Math.min(1, frac)), 3);
}

function drawPalisade(ctx, x, y) {
  shadow(ctx, x, y + 12, 18, 4, 0.3);
  for (let i = 0; i < 4; i += 1) {
    const px = x - 14 + i * 7.5;
    const h = 30 + (i % 2) * 4;
    ctx.beginPath();
    ctx.moveTo(px, y + 12);
    ctx.lineTo(px, y + 12 - h + 6);
    ctx.lineTo(px + 3.5, y + 12 - h);
    ctx.lineTo(px + 7, y + 12 - h + 6);
    ctx.lineTo(px + 7, y + 12);
    ctx.closePath();
    outlined(ctx, i % 2 ? '#8a6038' : '#9b6d40', '#2a1d12', 1.5);
  }
  ctx.fillStyle = '#c7a96a';
  ctx.fillRect(x - 15, y - 3, 31, 3);
}

function drawSnare(ctx, x, y) {
  ctx.strokeStyle = '#4e5a2c';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y + 4, 13, 7, 0, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#d8cfb0';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * TAU;
    const px = x + Math.cos(a) * 11;
    const py = y + 4 + Math.sin(a) * 6;
    ctx.beginPath(); ctx.moveTo(px - 2, py); ctx.lineTo(px, py - 9); ctx.lineTo(px + 2, py); ctx.closePath();
    outlined(ctx, '#b9a77a', '#2a1d12', 1);
  }
}

/** A tall cone of split pine on a granite plinth, burning bright enough to be seen from the sea. */
function drawPyre(ctx, x, y, time) {
  shadow(ctx, x, y + 12, 22, 7, 0.35);
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 20, 8, 0, 0, TAU);
  outlined(ctx, '#8d877c', '#2e2b26', 2);
  for (let i = 0; i < 7; i += 1) {
    const a = -0.9 + (i / 6) * 1.8;
    ctx.save();
    ctx.translate(x + Math.sin(a) * 12, y + 6);
    ctx.rotate(a * 0.55);
    ctx.fillStyle = i % 2 ? '#7a5030' : '#946338';
    ctx.strokeStyle = '#2a1d12';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-2.5, -34, 5, 34);
    ctx.strokeRect(-2.5, -34, 5, 34);
    ctx.restore();
  }
  flame(ctx, x - 6, y - 26, 9, time + 0.7);
  flame(ctx, x + 6, y - 26, 9, time + 1.9);
  flame(ctx, x, y - 30, 14, time);
}

function drawLantern(ctx, x, y, time) {
  shadow(ctx, x, y + 10, 10, 4, 0.3);
  ctx.beginPath();
  ctx.moveTo(x - 7, y + 10); ctx.lineTo(x - 5, y - 18); ctx.lineTo(x + 5, y - 18); ctx.lineTo(x + 7, y + 10); ctx.closePath();
  outlined(ctx, '#8d877c', '#2e2b26', 2);
  ctx.fillStyle = '#5f5a52';
  ctx.fillRect(x - 8, y - 22, 16, 5);
  const pulse = 0.8 + Math.sin(time * 2.4) * 0.2;
  ctx.fillStyle = `rgba(150, 250, 225, ${pulse})`;
  ctx.shadowColor = '#7ff0d8';
  ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.arc(x, y - 28, 6, 0, TAU); ctx.fill();
  ctx.shadowBlur = 0;
}

// ---------------------------------------------------------------- items

/** One icon per item, drawn centred at (x, y) to fit `size`. Shared by the HUD and ground drops. */
export function drawItemIcon(ctx, id, x, y, size, time = 0) {
  const k = size / 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  const tint = ITEMS[id] ? ITEMS[id].tint : '#fff';
  ctx.lineJoin = 'round';
  switch (id) {
    case 'wood':
      ctx.beginPath(); ctx.roundRect(-10, -5, 20, 10, 4); outlined(ctx, '#8a5a30');
      ctx.beginPath(); ctx.ellipse(8, 0, 3.5, 5, 0, 0, TAU); outlined(ctx, '#e0b884', '#1b1a17', 1.5);
      break;
    case 'stone':
      ctx.beginPath(); ctx.moveTo(-9, 6); ctx.lineTo(-7, -5); ctx.lineTo(3, -8); ctx.lineTo(10, -1); ctx.lineTo(7, 7); ctx.closePath(); outlined(ctx, '#9a958b');
      ctx.fillStyle = '#c3bdb0'; ctx.fillRect(-4, -5, 6, 3);
      break;
    case 'flint':
      ctx.beginPath(); ctx.moveTo(-8, 7); ctx.lineTo(-2, -9); ctx.lineTo(8, -2); ctx.lineTo(4, 8); ctx.closePath(); outlined(ctx, '#4b5866');
      ctx.fillStyle = '#8aa0b8'; ctx.fillRect(-2, -5, 3, 6);
      break;
    case 'fiber':
      ctx.strokeStyle = '#b7c46a'; ctx.lineWidth = 2.5;
      for (let i = -2; i <= 2; i += 1) { ctx.beginPath(); ctx.moveTo(i * 2, 9); ctx.quadraticCurveTo(i * 4, -2, i * 5, -9); ctx.stroke(); }
      ctx.fillStyle = '#c9a54a'; ctx.fillRect(-5, 2, 10, 3);
      break;
    case 'glowcap':
      ctx.fillStyle = '#e3e0c8'; ctx.fillRect(-2, -2, 4, 10);
      ctx.beginPath(); ctx.ellipse(0, -2, 9, 6, 0, Math.PI, 0); ctx.closePath(); outlined(ctx, '#8fe3d0');
      break;
    case 'hide':
      ctx.beginPath(); ctx.moveTo(-10, -6); ctx.quadraticCurveTo(0, -10, 10, -6); ctx.lineTo(8, 8); ctx.quadraticCurveTo(0, 5, -8, 8); ctx.closePath(); outlined(ctx, '#8c5a3c');
      ctx.fillStyle = '#6f8f3c'; ctx.fillRect(-5, -6, 10, 3);
      break;
    case 'berries':
      ctx.fillStyle = '#3f6b35'; ctx.beginPath(); ctx.ellipse(0, -7, 6, 3, 0.3, 0, TAU); ctx.fill();
      for (const [dx, dy] of [[-5, 2], [4, 1], [0, -2], [-1, 6], [6, 6]]) { ctx.beginPath(); ctx.arc(dx, dy, 4, 0, TAU); outlined(ctx, '#5b4ab8', '#1b1a17', 1.2); }
      break;
    case 'rawmeat':
    case 'cookedmeat':
      ctx.beginPath(); ctx.ellipse(-2, 0, 9, 7, -0.5, 0, TAU); outlined(ctx, id === 'rawmeat' ? '#c2575a' : '#9a5228');
      ctx.fillStyle = '#efe2c2'; ctx.fillRect(5, 3, 7, 3); ctx.beginPath(); ctx.arc(12, 4.5, 2.6, 0, TAU); ctx.fill();
      if (id === 'cookedmeat') { ctx.fillStyle = '#5e2e14'; ctx.fillRect(-6, -3, 8, 2); ctx.fillRect(-4, 1, 6, 2); }
      break;
    case 'stew':
      ctx.beginPath(); ctx.ellipse(0, 2, 11, 7, 0, 0, Math.PI); ctx.closePath(); outlined(ctx, '#6b4526');
      ctx.beginPath(); ctx.ellipse(0, 2, 10, 3, 0, 0, TAU); ctx.fillStyle = '#c47e3a'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-3, -3); ctx.quadraticCurveTo(-1, -7, -3, -10); ctx.moveTo(3, -3); ctx.quadraticCurveTo(5, -7, 3, -10); ctx.stroke();
      break;
    case 'bandage':
      ctx.beginPath(); ctx.roundRect(-9, -6, 18, 12, 3); outlined(ctx, '#e4dcc0');
      ctx.fillStyle = '#7fae5a'; ctx.fillRect(-2, -5, 4, 10); ctx.fillRect(-5, -2, 10, 4);
      break;
    case 'torch':
      ctx.fillStyle = '#6b4526'; ctx.save(); ctx.rotate(0.6); ctx.fillRect(-2, -4, 4, 16); ctx.restore();
      flame(ctx, -3, -5, 5, time);
      break;
    case 'axe':
      ctx.save(); ctx.rotate(-0.7); ctx.fillStyle = '#8a5a30'; ctx.fillRect(-2, -10, 4, 22);
      ctx.beginPath(); ctx.moveTo(1, -10); ctx.lineTo(11, -12); ctx.lineTo(10, -1); ctx.lineTo(1, -4); ctx.closePath(); outlined(ctx, '#56636f'); ctx.restore();
      break;
    case 'pick':
      ctx.save(); ctx.rotate(-0.7); ctx.fillStyle = '#8a5a30'; ctx.fillRect(-2, -8, 4, 20);
      ctx.strokeStyle = '#e6dcc4'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(0, 2, 12, -2.4, -0.7); ctx.stroke(); ctx.restore();
      break;
    case 'spear':
      ctx.save(); ctx.rotate(-0.78); ctx.fillStyle = '#9a6a3a'; ctx.fillRect(-1.5, -6, 3, 20);
      ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(0, -14); ctx.lineTo(4, -6); ctx.closePath(); outlined(ctx, '#4b5866', '#1b1a17', 1.5); ctx.restore();
      break;
    case 'cloak':
      ctx.beginPath(); ctx.moveTo(-6, -9); ctx.lineTo(6, -9); ctx.lineTo(11, 9); ctx.quadraticCurveTo(0, 12, -11, 9); ctx.closePath(); outlined(ctx, '#7a4c33');
      ctx.fillStyle = '#c9a54a'; ctx.fillRect(-2, -8, 4, 4);
      break;
    case 'campfire':
      for (let i = 0; i < 5; i += 1) { const a = (i / 5) * Math.PI + Math.PI; ctx.beginPath(); ctx.arc(Math.cos(a) * -9, 6 + Math.sin(a) * -2, 3.5, 0, TAU); outlined(ctx, '#9a958b', '#1b1a17', 1.2); }
      flame(ctx, 0, 4, 6, time);
      break;
    case 'wall':
      for (let i = 0; i < 3; i += 1) { ctx.beginPath(); const px = -9 + i * 6.5; ctx.moveTo(px, 10); ctx.lineTo(px, -6); ctx.lineTo(px + 3, -11); ctx.lineTo(px + 6, -6); ctx.lineTo(px + 6, 10); ctx.closePath(); outlined(ctx, '#86603a', '#1b1a17', 1.5); }
      break;
    case 'spikes':
      for (let i = 0; i < 4; i += 1) { ctx.beginPath(); const px = -10 + i * 6; ctx.moveTo(px, 8); ctx.lineTo(px + 3, -8); ctx.lineTo(px + 6, 8); ctx.closePath(); outlined(ctx, '#b9a77a', '#1b1a17', 1.2); }
      ctx.fillStyle = '#4e5a2c'; ctx.fillRect(-11, 6, 22, 3);
      break;
    case 'pyre':
      for (let i = 0; i < 5; i += 1) { ctx.save(); ctx.translate(-8 + i * 4, 10); ctx.rotate(-0.4 + i * 0.2); ctx.fillStyle = '#8a5a30'; ctx.fillRect(-1.5, -16, 3, 16); ctx.restore(); }
      flame(ctx, 0, -6, 7, time);
      break;
    case 'lantern':
      ctx.beginPath(); ctx.moveTo(-5, 10); ctx.lineTo(-4, -4); ctx.lineTo(4, -4); ctx.lineTo(5, 10); ctx.closePath(); outlined(ctx, '#8d877c', '#1b1a17', 1.5);
      ctx.fillStyle = '#9ff0de'; ctx.shadowColor = '#7ff0d8'; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(0, -8, 5, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
      break;
    default:
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); outlined(ctx, tint);
  }
  ctx.restore();
}

export function drawDrop(ctx, d, x, y, time) {
  shadow(ctx, x, y + 6, 7, 3, 0.25);
  const bob = Math.sin(time * 4 + d.x) * 1.5;
  drawItemIcon(ctx, d.id, x, y - d.z - 4 + bob, 18, time);
}

