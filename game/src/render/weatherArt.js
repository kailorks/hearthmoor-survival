// Rain streaks slanted by the wind, splashes, drifting mist banks and falling embers of the hurt vignette.
import { VIEW } from '../config.js';
import { valueNoise } from '../core/random.js';

const drops = [];
for (let i = 0; i < 420; i += 1) drops.push({ x: Math.random() * VIEW.width, y: Math.random() * VIEW.height, speed: 0.7 + Math.random() * 0.6, len: 10 + Math.random() * 14 });

export function drawRain(ctx, weather, time, dt) {
  if (weather.rain < 0.03) return;
  const count = Math.floor(drops.length * weather.rain);
  const slant = weather.wind * 0.45;
  ctx.strokeStyle = 'rgba(190, 210, 235, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < count; i += 1) {
    const d = drops[i];
    d.y += 900 * d.speed * dt;
    d.x += 900 * d.speed * slant * dt;
    if (d.y > VIEW.height) { d.y = -20; d.x = Math.random() * (VIEW.width + 200) - 200; }
    if (d.x > VIEW.width) d.x -= VIEW.width;
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - d.len * slant, d.y - d.len);
  }
  ctx.stroke();
  // Splashes.
  ctx.fillStyle = 'rgba(200, 220, 240, 0.4)';
  for (let i = 0; i < count / 6; i += 1) {
    const x = (Math.sin(i * 91.7 + Math.floor(time * 8)) * 0.5 + 0.5) * VIEW.width;
    const y = (Math.cos(i * 37.3 + Math.floor(time * 8)) * 0.5 + 0.5) * VIEW.height;
    ctx.fillRect(x - 2, y, 4, 1);
  }
}

export function drawMist(ctx, weather, origin, time) {
  const amount = weather.mist;
  if (amount < 0.03) return;
  for (let i = 0; i < 9; i += 1) {
    const wx = origin.x * 0.6 + i * 220 + time * 14 * (1 + weather.wind);
    const x = ((wx % (VIEW.width + 600)) + VIEW.width + 600) % (VIEW.width + 600) - 300;
    const y = (valueNoise(i * 3.1, 0.5, 9) * VIEW.height * 1.2 - origin.y * 0.15) % VIEW.height;
    const r = 220 + (i % 3) * 60;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(205, 212, 214, ${0.32 * amount})`);
    grad.addColorStop(1, 'rgba(205, 212, 214, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

/** The red edge that flashes when hurt and pulses when starving or freezing. */
export function drawVignette(ctx, strength, colour = '180, 30, 30') {
  if (strength <= 0.01) return;
  const grad = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.35, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.85);
  grad.addColorStop(0, `rgba(${colour}, 0)`);
  grad.addColorStop(1, `rgba(${colour}, ${Math.min(0.7, strength * 0.6)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}
