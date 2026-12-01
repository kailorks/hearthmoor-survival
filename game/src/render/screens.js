// Full-screen moments: the title over the living moor, the pause card and the end of a Warden's watch.
import { VIEW } from '../config.js';
import { panel, outlinedText, FONT } from './hudStyle.js';
import { flame } from './sprites.js';

export function drawTitle(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, 'rgba(12, 10, 24, 0.55)');
  g.addColorStop(0.5, 'rgba(12, 10, 24, 0.15)');
  g.addColorStop(1, 'rgba(12, 10, 24, 0.7)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cx = VIEW.width / 2;
  flame(ctx, cx, 168, 16, time);
  ctx.textAlign = 'center';
  ctx.font = `bold 84px ${FONT.title}`;
  outlinedText(ctx, 'HEARTHMOOR', cx, 270, '#ffd9a0', 'rgba(20, 10, 4, 0.95)', 10);
  ctx.font = `italic 22px ${FONT.title}`;
  outlinedText(ctx, 'Keep the fire. Outlast the Gloam.', cx, 312, '#efe2c2', 'rgba(20, 10, 4, 0.9)', 5);
  panel(ctx, cx - 250, 360, 500, 196, 0.78);
  ctx.font = `14px ${FONT.body}`;
  ctx.fillStyle = '#e4d6b4';
  const lines = [
    'Gather pine, granite, flint and sedge by day.',
    'Craft tools, a hearth, palisades and torches.',
    'Keep fed and keep warm: rain and night both chill.',
    'At dusk the Gloam hounds come. They burn in firelight.',
    'From the second night, Barrowmaws break through walls.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, cx, 392 + i * 24));
  ctx.font = `bold 13px ${FONT.body}`;
  ctx.fillStyle = '#c9a54a';
  ctx.fillText('WASD · Shift · Space · Mouse · 1-0 · Tab · E · M mute', cx, 528);
  const pulse = 0.6 + Math.sin(time * 3) * 0.4;
  ctx.globalAlpha = pulse;
  ctx.font = `bold 20px ${FONT.title}`;
  outlinedText(ctx, 'Click or press Enter to begin the watch', cx, 610, '#ffd9a0');
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(10, 8, 6, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = `bold 48px ${FONT.title}`;
  outlinedText(ctx, 'Paused', VIEW.width / 2, VIEW.height / 2, '#efe2c2');
  ctx.font = `16px ${FONT.body}`;
  outlinedText(ctx, 'Press P or Esc to return to the moor', VIEW.width / 2, VIEW.height / 2 + 34, '#c9a54a');
  ctx.textAlign = 'left';
}

export function drawVictory(ctx, game, time) {
  const k = Math.min(1, game.wonTimer / 2);
  ctx.fillStyle = `rgba(40, 24, 8, ${0.55 * k})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (k < 0.5) return;
  const cx = VIEW.width / 2;
  ctx.globalAlpha = Math.min(1, (k - 0.5) * 2);
  ctx.textAlign = 'center';
  flame(ctx, cx, 150, 14, time);
  ctx.font = `bold 56px ${FONT.title}`;
  outlinedText(ctx, 'You outlasted the Gloam', cx, 240, '#ffd9a0', 'rgba(20, 10, 4, 0.95)', 8);
  ctx.font = `italic 20px ${FONT.title}`;
  outlinedText(ctx, `${game.cycle.day - 1} days on Hearthmoor · ${game.stats.slain} slain · ${game.stats.built} built`, cx, 284, '#efe2c2');
  ctx.font = `bold 20px ${FONT.title}`;
  ctx.globalAlpha *= 0.6 + Math.sin(time * 3) * 0.4;
  outlinedText(ctx, 'Click or press R to keep a new watch', cx, 360, '#ffd9a0');
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

export function drawDeath(ctx, game, time) {
  const k = Math.min(1, game.deathTimer / 1.5);
  ctx.fillStyle = `rgba(14, 8, 24, ${0.7 * k})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (k < 0.4) return;
  ctx.globalAlpha = Math.min(1, (k - 0.4) / 0.6);
  const cx = VIEW.width / 2;
  ctx.textAlign = 'center';
  ctx.font = `bold 58px ${FONT.title}`;
  outlinedText(ctx, 'The Gloam takes you', cx, 230, '#b9a6ff', 'rgba(10, 6, 20, 0.95)', 8);
  panel(ctx, cx - 210, 270, 420, 170, 0.85);
  ctx.font = `18px ${FONT.body}`;
  ctx.fillStyle = '#efe2c2';
  const s = game.stats;
  const rows = [
    ['Days survived', `${game.cycle.day - 1}`],
    ['Creatures slain', `${s.slain}`],
    ['Things built', `${s.built}`],
    ['Items crafted', `${s.crafted}`],
    ['Materials gathered', `${s.gathered}`],
  ];
  rows.forEach(([label, value], i) => {
    ctx.textAlign = 'left';
    ctx.fillText(label, cx - 180, 306 + i * 28);
    ctx.textAlign = 'right';
    ctx.fillText(value, cx + 180, 306 + i * 28);
  });
  ctx.textAlign = 'center';
  ctx.globalAlpha *= 0.6 + Math.sin(time * 3) * 0.4;
  ctx.font = `bold 20px ${FONT.title}`;
  outlinedText(ctx, 'Click or press R to keep a new watch', cx, 490, '#ffd9a0');
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}
