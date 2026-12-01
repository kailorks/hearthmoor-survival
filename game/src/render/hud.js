// The heads-up display: the body's ledger, the sky dial, the satchel, the chart, the log,
// arrows toward danger beyond the screen's edge, and what the cursor is pointing at.
import { VIEW, ZOOM, PLAYER, TILE, COLORS, HOTBAR_SLOTS, LIGHT } from '../config.js';
import { ITEMS } from '../world/items.js';
import { RESOURCE_KINDS } from '../world/resources.js';
import { STRUCTURE_KINDS } from '../world/structures.js';
import { CREATURE_KINDS } from '../entities/creatures.js';
import { phaseName, secondsToDusk, secondsToDawn, isNight } from '../systems/daycycle.js';
import { weatherLabel } from '../systems/weather.js';
import { drawItemIcon, flame } from './sprites.js';
import { drawMinimap } from './minimap.js';
import { drawCraftPanel } from './craftPanel.js';
import { panel, outlinedText, FONT } from './hudStyle.js';
import { visibleQuests, NIGHTS_TO_SURVIVE } from '../systems/quests.js';

const TAU = Math.PI * 2;

export function drawHud(ctx, game, mouse, origin, time) {
  drawTargetInfo(ctx, game, origin, mouse);
  drawCreatureTags(ctx, game, origin, mouse);
  drawVitals(ctx, game, time);
  if (!game.ui.hideHints || game.time > 70) drawObjectives(ctx, game, time);
  drawSkyDial(ctx, game, time);
  if (!game.ui.craftOpen) drawMinimap(ctx, game, VIEW.width - 176, 16, 160, time);
  drawHotbar(ctx, game, time);
  drawLog(ctx, game);
  if (game.ui.craftOpen) drawCraftPanel(ctx, game, mouse, time);
  drawHints(ctx, game);
  drawThreatArrows(ctx, game, origin, time);
  drawBanner(ctx, game);
}

// ------------------------------------------------------------- vitals

function drawVitals(ctx, game, time) {
  const p = game.player;
  const x = 14;
  const y = 14;
  panel(ctx, x, y, 300, 156);
  const rows = [
    ['Health', p.health, PLAYER.maxHealth, COLORS.health, drawHeart],
    ['Hunger', p.hunger, PLAYER.maxHunger, COLORS.hunger, drawBowl],
    ['Warmth', p.warmth, PLAYER.maxWarmth, COLORS.warmth, (c, ix, iy) => flame(c, ix, iy + 6, 6, time)],
    ['Stamina', p.stamina, PLAYER.staminaMax, COLORS.stamina, drawBoot],
  ];
  rows.forEach(([label, value, max, colour, icon], i) => {
    const ry = y + 16 + i * 34;
    const low = value / max < 0.25;
    const blink = low && Math.floor(time * 4) % 2 === 0;
    ctx.save();
    ctx.translate(x + 24, ry + 12);
    ctx.scale(1.35, 1.35);
    icon(ctx, 0, 0);
    ctx.restore();
    ctx.font = `bold 15px ${FONT.body}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = blink ? '#ff8a7a' : '#efe2c2';
    ctx.fillText(label.toUpperCase(), x + 46, ry + 8);
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.ceil(value)}`, x + 286, ry + 8);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(x + 46, ry + 13, 240, 11);
    ctx.fillStyle = colour;
    ctx.fillRect(x + 46, ry + 13, 240 * Math.max(0, value / max), 11);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(x + 46, ry + 13, 240 * Math.max(0, value / max), 4);
  });
  ctx.textAlign = 'left';
  ctx.font = `bold 12px ${FONT.body}`;
  if (p.nearFire) {
    ctx.fillStyle = '#ffc07a';
    ctx.fillText('Warming by the hearth', x + 14, y + 172);
  } else if (p.wearing === 'cloak') {
    ctx.fillStyle = '#d9b48a';
    ctx.fillText('Hide cloak: chill halved', x + 14, y + 172);
  }
}

// ------------------------------------------------------------- objectives

/** The Warden's charge: the current objective, the one just met and the next ones, and the nights left. */
function drawObjectives(ctx, game, time) {
  const x = 14;
  const y = 196;
  const list = visibleQuests(game);
  const h = 40 + list.length * 22;
  panel(ctx, x, y, 300, h, 0.8);
  ctx.textAlign = 'left';
  ctx.font = `bold 16px ${FONT.title}`;
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText("The Warden's charge", x + 14, y + 24);
  ctx.textAlign = 'right';
  ctx.font = `bold 13px ${FONT.body}`;
  ctx.fillStyle = '#b9a6ff';
  ctx.fillText(`Night ${Math.min(NIGHTS_TO_SURVIVE, game.tally.nights + 1)} of ${NIGHTS_TO_SURVIVE}`, x + 286, y + 23);
  ctx.textAlign = 'left';
  list.forEach((q, i) => {
    const ry = y + 46 + i * 22;
    const glow = q.done && game.quests.flash > 0 && i === 0;
    ctx.strokeStyle = q.done ? '#9ee08a' : q.current ? '#ffd98a' : 'rgba(239, 226, 194, 0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 16, ry - 11, 12, 12);
    if (q.done) {
      ctx.beginPath();
      ctx.moveTo(x + 18, ry - 5);
      ctx.lineTo(x + 21.5, ry - 1.5);
      ctx.lineTo(x + 27, ry - 10);
      ctx.stroke();
    }
    ctx.font = `${q.current ? 'bold ' : ''}14px ${FONT.body}`;
    ctx.fillStyle = glow ? '#e8ffd0' : q.done ? 'rgba(200, 224, 170, 0.75)' : q.current ? '#fff3c4' : 'rgba(239, 226, 194, 0.55)';
    ctx.fillText(q.text, x + 38, ry);
  });
}

function drawHeart(ctx, x, y) {
  ctx.fillStyle = COLORS.health;
  ctx.beginPath();
  ctx.moveTo(x, y + 6);
  ctx.bezierCurveTo(x - 10, y - 2, x - 5, y - 9, x, y - 3);
  ctx.bezierCurveTo(x + 5, y - 9, x + 10, y - 2, x, y + 6);
  ctx.fill();
}

function drawBowl(ctx, x, y) {
  ctx.fillStyle = '#8a5a30';
  ctx.beginPath();
  ctx.ellipse(x, y, 8, 6, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = COLORS.hunger;
  ctx.beginPath();
  ctx.ellipse(x, y, 8, 2.5, 0, 0, TAU);
  ctx.fill();
}

function drawBoot(ctx, x, y) {
  ctx.fillStyle = COLORS.stamina;
  ctx.fillRect(x - 3, y - 7, 6, 10);
  ctx.fillRect(x - 3, y + 1, 10, 4);
}

// ------------------------------------------------------------- sky dial

function drawSkyDial(ctx, game, time) {
  const cx = VIEW.width / 2;
  const y = 14;
  const w = 300;
  panel(ctx, cx - w / 2, y, w, 70);
  // A half-disc of sky: the sun or moon rides across it.
  const dialX = cx - w / 2 + 48;
  const dialY = y + 56;
  const r = 32;
  ctx.save();
  ctx.beginPath();
  ctx.arc(dialX, dialY, r, Math.PI, 0);
  ctx.closePath();
  ctx.clip();
  const night = isNight(game.cycle);
  const sky = ctx.createLinearGradient(0, dialY - r, 0, dialY);
  sky.addColorStop(0, night ? '#141634' : '#5a9ad1');
  sky.addColorStop(1, night ? '#3a2a5a' : '#f0c47a');
  ctx.fillStyle = sky;
  ctx.fillRect(dialX - r, dialY - r, r * 2, r);
  const t = game.cycle.t;
  const arc = night ? ((t >= 0.72 ? t - 0.72 : t + 0.28) / 0.48) : (t - 0.2) / 0.52;
  const a = Math.PI + arc * Math.PI;
  const bx = dialX + Math.cos(a) * r * 0.72;
  const by = dialY + Math.sin(a) * r * 0.72;
  ctx.fillStyle = night ? '#e8e6ff' : '#ffd25a';
  ctx.shadowColor = ctx.fillStyle;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(bx, by, 7, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (night) {
    ctx.fillStyle = '#141634';
    ctx.beginPath();
    ctx.arc(bx + 3, by - 2, 6, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = '#c9a54a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(dialX, dialY, r, Math.PI, 0);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `bold 20px ${FONT.title}`;
  ctx.fillStyle = '#efe2c2';
  ctx.fillText(`Day ${game.cycle.day}`, cx - w / 2 + 92, y + 30);
  ctx.font = `13px ${FONT.body}`;
  ctx.fillStyle = night ? '#b9a6ff' : '#ffd9a0';
  ctx.fillText(`${phaseName(game.cycle)} · ${weatherLabel(game.weather)}`, cx - w / 2 + 92, y + 50);
  const toDusk = secondsToDusk(game.cycle);
  ctx.textAlign = 'right';
  ctx.font = `bold 12px ${FONT.body}`;
  if (toDusk !== null && toDusk < 60) {
    ctx.fillStyle = Math.floor(time * 3) % 2 ? '#ff9a6a' : '#ffd0a0';
    ctx.fillText(`Dusk in ${Math.ceil(toDusk)}s`, cx + w / 2 - 14, y + 30);
  } else if (night) {
    const left = Math.ceil(secondsToDawn(game.cycle));
    ctx.fillStyle = '#b9a6ff';
    ctx.fillText(`Dawn in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, cx + w / 2 - 14, y + 30);
  }
  ctx.fillStyle = '#b8a888';
  ctx.font = `12px ${FONT.body}`;
  ctx.fillText(`${game.stats.slain} slain · ${game.stats.built} built`, cx + w / 2 - 14, y + 50);
  ctx.textAlign = 'left';
}

// ------------------------------------------------------------- hotbar

export function hotbarLayout() {
  const size = 56;
  const gap = 6;
  const width = HOTBAR_SLOTS * (size + gap) - gap;
  return { x: (VIEW.width - width) / 2, y: VIEW.height - size - 16, size, gap, width };
}

function drawHotbar(ctx, game, time) {
  const p = game.player;
  const { x, y, size, gap, width } = hotbarLayout();
  panel(ctx, x - 10, y - 10, width + 20, size + 20);
  p.inventory.slots.forEach((slot, i) => {
    const sx = x + i * (size + gap);
    const selected = i === p.inventory.selected;
    ctx.fillStyle = selected ? 'rgba(201, 165, 74, 0.38)' : 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(sx, y, size, size);
    ctx.strokeStyle = selected ? '#ffd98a' : 'rgba(201, 165, 74, 0.35)';
    ctx.lineWidth = selected ? 3 : 1;
    ctx.strokeRect(sx + 0.5, y + 0.5, size - 1, size - 1);
    ctx.font = `11px ${FONT.body}`;
    ctx.fillStyle = 'rgba(239, 226, 194, 0.55)';
    ctx.textAlign = 'left';
    ctx.fillText(String((i + 1) % 10), sx + 4, y + 12);
    if (!slot) return;
    drawItemIcon(ctx, slot.id, sx + size / 2, y + size / 2 + 1, 38, time);
    if (slot.count > 1) {
      ctx.font = `bold 15px ${FONT.body}`;
      ctx.textAlign = 'right';
      outlinedText(ctx, String(slot.count), sx + size - 4, y + size - 5, '#ffffff', 'rgba(0,0,0,0.9)', 3);
    }
    if (slot.id === 'torch' && selected) {
      ctx.fillStyle = '#ffb25a';
      ctx.fillRect(sx + 4, y + size - 4, (size - 8) * (p.torchBurn / LIGHT.torchSeconds), 2);
    }
    if (p.wearing === slot.id) {
      ctx.fillStyle = '#9ef0a0';
      ctx.fillRect(sx + size - 9, y + 4, 5, 5);
    }
  });
  const slot = p.inventory.slots[p.inventory.selected];
  ctx.textAlign = 'center';
  ctx.font = `bold 14px ${FONT.body}`;
  const label = slot ? ITEMS[slot.id].name : 'Bare hands';
  outlinedText(ctx, label, VIEW.width / 2, y - 18);
  ctx.textAlign = 'left';
}

// ------------------------------------------------------------- log, hints, banners

function drawLog(ctx, game) {
  const x = 18;
  const y = VIEW.height - 30;
  ctx.font = `14px ${FONT.body}`;
  ctx.textAlign = 'left';
  game.feedback.log.forEach((entry, i) => {
    const alpha = Math.max(0, Math.min(1, 1 - (entry.age - 7) / 3)) * (1 - i * 0.12);
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    outlinedText(ctx, entry.text, x, y - i * 20, entry.colour, 'rgba(10, 8, 6, 0.85)', 3);
  });
  ctx.globalAlpha = 1;
}

function drawHints(ctx, game) {
  if (game.time > 70 || game.ui.craftOpen || game.ui.hideHints) return;
  const lines = ['WASD move · Shift sprint · Space roll', 'Left-click: strike, gather, build', 'Right-click or E: eat, tend hearth · Tab: craft'];
  const x = VIEW.width / 2 - 150;
  const y = 118;
  panel(ctx, x - 4, y - 18, 308, lines.length * 19 + 14, 0.65);
  ctx.font = `12px ${FONT.body}`;
  ctx.fillStyle = '#e4d6b4';
  lines.forEach((line, i) => ctx.fillText(line, x + 8, y + i * 19));
}

function drawBanner(ctx, game) {
  const b = game.feedback.banner;
  if (!b) return;
  const fadeIn = Math.min(1, b.age / 0.5);
  const fadeOut = Math.min(1, (b.life - b.age) / 0.8);
  ctx.globalAlpha = Math.max(0, Math.min(fadeIn, fadeOut));
  ctx.textAlign = 'center';
  ctx.font = `bold 46px ${FONT.title}`;
  outlinedText(ctx, b.title, VIEW.width / 2, VIEW.height * 0.3, b.colour, 'rgba(10, 8, 6, 0.9)', 6);
  ctx.font = `italic 18px ${FONT.title}`;
  outlinedText(ctx, b.subtitle, VIEW.width / 2, VIEW.height * 0.3 + 32, '#e4d6b4', 'rgba(10, 8, 6, 0.9)', 4);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

// ------------------------------------------------------------- danger off-screen

/** Pulsing chevrons at the screen's rim pointing at hostiles coming in from beyond it. */
function drawThreatArrows(ctx, game, origin, time) {
  const p = game.player;
  for (const c of game.creatures) {
    if (!c.alive || !CREATURE_KINDS[c.kind].nocturnal && !(c.kind === 'boar' && c.angry)) continue;
    const sx = (c.x - origin.x) * ZOOM;
    const sy = (c.y - origin.y) * ZOOM;
    if (sx > 0 && sy > 0 && sx < VIEW.width && sy < VIEW.height) continue;
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d > 1100) continue;
    const cx = VIEW.width / 2;
    const cy = VIEW.height / 2;
    const a = Math.atan2(sy - cy, sx - cx);
    // Where the line from the centre toward the threat leaves the screen, kept a little inside the rim.
    const reach = Math.min((cx - 34) / Math.max(1e-6, Math.abs(Math.cos(a))), (cy - 34) / Math.max(1e-6, Math.abs(Math.sin(a))));
    const edgeX = cx + Math.cos(a) * reach;
    const edgeY = cy + Math.sin(a) * reach;
    const k = Math.max(0.35, 1 - d / 1100);
    const pulse = 0.6 + Math.sin(time * 8 + c.x) * 0.4;
    ctx.save();
    ctx.translate(edgeX, edgeY);
    ctx.rotate(a);
    ctx.globalAlpha = k * pulse + 0.2;
    ctx.fillStyle = c.kind === 'maw' ? '#ff6a2a' : c.kind === 'boar' ? '#e0b25a' : '#b48cff';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, -11 * (0.7 + k));
    ctx.lineTo(-3, 0);
    ctx.lineTo(-8, 11 * (0.7 + k));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/** A name tag and outline for whatever the cursor rests on; the ghost of a building about to be placed. */
function drawTargetInfo(ctx, game, origin, mouse) {
  const t = game.player.target;
  if (!t || game.ui.craftOpen) return;
  const x = (t.tx * TILE - origin.x) * ZOOM;
  const y = (t.ty * TILE - origin.y) * ZOOM;
  const size = TILE * ZOOM;
  if (t.kind === 'build') {
    ctx.strokeStyle = t.valid ? 'rgba(160, 240, 150, 0.9)' : 'rgba(255, 110, 90, 0.9)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
    ctx.setLineDash([]);
    return;
  }
  const info = RESOURCE_KINDS[t.thing.kind] || STRUCTURE_KINDS[t.thing.kind];
  let label = info.name;
  if (t.thing.kind === 'campfire') label += t.thing.fuel > 0 ? ` · fuel ${Math.ceil(t.thing.fuel)}s · E: add log` : ' · out · E: add log';
  ctx.font = `bold 12px ${FONT.body}`;
  ctx.textAlign = 'center';
  outlinedText(ctx, label, x + size / 2, y - 30, t.valid ? '#fff3c4' : '#b8a888', 'rgba(10, 8, 6, 0.85)', 3);
  ctx.textAlign = 'left';
}

/** Name tags over creatures: the one under the cursor, and every hostile close enough to matter. */
function drawCreatureTags(ctx, game, origin, mouse) {
  const p = game.player;
  const mx = origin.x + mouse.x / ZOOM;
  const my = origin.y + mouse.y / ZOOM;
  ctx.textAlign = 'center';
  for (const c of game.creatures) {
    if (!c.alive || c.fade > 0.5) continue;
    const info = CREATURE_KINDS[c.kind];
    const hostile = info.nocturnal || (c.kind === 'boar' && c.angry);
    const hovered = Math.hypot(c.x - mx, c.y - my) < c.radius + 12;
    const close = hostile && Math.hypot(c.x - p.x, c.y - p.y) < 340;
    if (!hovered && !close) continue;
    const sx = (c.x - origin.x) * ZOOM;
    const sy = (c.y - origin.y - c.radius) * ZOOM - (c.kind === 'maw' ? 58 : 34);
    ctx.font = `bold 13px ${FONT.body}`;
    const colour = c.kind === 'maw' ? '#ffb08a' : hostile ? '#d4c2ff' : '#f0dcb0';
    outlinedText(ctx, info.name, sx, sy, colour, 'rgba(10, 8, 6, 0.9)', 4);
    if (hostile && (c.state === 'hunt' || c.state === 'charge')) {
      ctx.font = `bold 18px ${FONT.title}`;
      outlinedText(ctx, '!', sx + ctx.measureText(info.name).width / 2 + 16, sy + 1, '#ff7a5a', 'rgba(10, 8, 6, 0.9)', 4);
    }
  }
  ctx.textAlign = 'left';
}
