// Night and light: a darkness layer with holes cut by every light, warm additive glows, golden-hour grading
// and lightning.
import { WORLD_VIEW as VIEW } from '../config.js';
import { darkness, goldenHour, nightColour } from '../systems/daycycle.js';

let shade = null;

function shadeLayer() {
  if (!shade) {
    shade = document.createElement('canvas');
    shade.width = VIEW.width;
    shade.height = VIEW.height;
  }
  return shade;
}

/** Pale moths that loop around every hearth and torch after dark. */
function drawMoths(ctx, lights, origin, time, dark) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = `rgba(255, 236, 200, ${0.5 * dark})`;
  for (const l of lights) {
    if (!l.flicker) continue;
    for (let i = 0; i < 5; i += 1) {
      const a = time * (1.3 + i * 0.37) + i * 2.1;
      const r = 18 + i * 9 + Math.sin(time * 3 + i) * 6;
      const x = l.x - origin.x + Math.cos(a) * r;
      const y = l.y - origin.y - 14 + Math.sin(a * 1.7) * r * 0.5;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  ctx.restore();
}

export function drawLighting(ctx, game, lights, origin, time) {
  const dark = Math.min(1, darkness(game.cycle) + game.weather.rain * 0.22 + game.weather.mist * 0.1);
  const gold = goldenHour(game.cycle);

  if (gold > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = `rgba(255, 140, 50, ${gold * 0.55})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();
  }

  if (dark > 0.01) {
    const layer = shadeLayer();
    const g = layer.getContext('2d');
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, VIEW.width, VIEW.height);
    g.fillStyle = darkness(game.cycle) > 0 ? nightColour(game.cycle) : `rgba(30, 36, 48, ${dark * 0.8})`;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    if (game.weather.rain > 0.05 && darkness(game.cycle) < 0.5) {
      g.fillStyle = `rgba(30, 38, 52, ${game.weather.rain * 0.3})`;
      g.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    g.globalCompositeOperation = 'destination-out';
    for (const l of lights) {
      const flicker = l.flicker ? 1 + Math.sin(time * 13 + l.x) * 0.03 + Math.sin(time * 7.3) * 0.03 : 1;
      const r = l.radius * flicker;
      const x = l.x - origin.x;
      const y = l.y - origin.y;
      if (x < -r || y < -r || x > VIEW.width + r || y > VIEW.height + r) continue;
      const grad = g.createRadialGradient(x, y, r * 0.1, x, y, r);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.75)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.drawImage(layer, 0, 0);
  }

  // Coloured glow, stronger the darker it is.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = 0.05 + dark * 0.15;
  for (const l of lights) {
    const flicker = l.flicker ? 0.85 + Math.sin(time * 11 + l.y) * 0.1 + Math.random() * 0.05 : 1;
    const r = l.radius * 0.75;
    const x = l.x - origin.x;
    const y = l.y - origin.y;
    if (x < -r || y < -r || x > VIEW.width + r || y > VIEW.height + r) continue;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${l.colour}, ${glow * flicker})`);
    grad.addColorStop(1, `rgba(${l.colour}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();

  if (dark > 0.4) drawMoths(ctx, lights, origin, time, dark);

  if (game.weather.flash > 0) {
    ctx.fillStyle = `rgba(220, 230, 255, ${game.weather.flash * 0.55})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
