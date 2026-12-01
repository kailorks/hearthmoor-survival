// Draws one frame of the world: ground, everything standing on it sorted by depth, effects, light and weather.
import { VIEW, WORLD_VIEW, ZOOM, TILE } from '../config.js';
import { viewOrigin } from '../core/camera.js';
import { STRUCTURE_KINDS, createStructure } from '../world/structures.js';
import { drawGround, drawWaterShimmer } from './terrainArt.js';
import { drawPlayer, drawCreature, drawResource, drawStructure, drawDrop } from './sprites.js';
import { drawLighting } from './lighting.js';
import { drawRain, drawMist, drawVignette } from './weatherArt.js';
import { outlinedText, FONT } from './hudStyle.js';

export function drawWorld(ctx, game, lights, time, dt) {
  const origin = viewOrigin(game.camera);
  const view = { width: WORLD_VIEW.width, height: WORLD_VIEW.height };
  ctx.fillStyle = '#1d4a63';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.scale(ZOOM, ZOOM);
  drawGround(ctx, game.map, origin, view);
  drawWaterShimmer(ctx, game.map, origin, view, time, game.weather.wind);

  // Everything that stands up, painted back to front.
  const sprites = [];
  const tx0 = Math.floor(origin.x / TILE) - 2;
  const ty0 = Math.floor(origin.y / TILE) - 2;
  const tx1 = Math.floor((origin.x + view.width) / TILE) + 2;
  const ty1 = Math.floor((origin.y + view.height) / TILE) + 3;
  for (let ty = ty0; ty <= ty1; ty += 1) {
    for (let tx = tx0; tx <= tx1; tx += 1) {
      if (tx < 0 || ty < 0 || tx >= game.map.size || ty >= game.map.size) continue;
      const thing = game.map.occupant[ty * game.map.size + tx];
      if (!thing || !thing.alive) continue;
      const flat = thing.kind === 'spikes' || thing.kind === 'pebbles' || thing.kind === 'flintbed';
      sprites.push({ depth: ty * TILE + (flat ? 0 : TILE - 4), draw: () => (STRUCTURE_KINDS[thing.kind]
        ? drawStructure(ctx, thing, tx * TILE - origin.x, ty * TILE - origin.y, time)
        : drawResource(ctx, thing, tx * TILE - origin.x, ty * TILE - origin.y, time, game.weather.wind)) });
    }
  }
  const onScreen = (x, y) => x > origin.x - 80 && y > origin.y - 80 && x < origin.x + view.width + 80 && y < origin.y + view.height + 80;
  for (const c of game.creatures) {
    if (c.alive && onScreen(c.x, c.y)) sprites.push({ depth: c.y + c.radius * 0.5, draw: () => drawCreature(ctx, c, c.x - origin.x, c.y - origin.y, time) });
  }
  for (const d of game.drops) {
    if (onScreen(d.x, d.y)) sprites.push({ depth: d.y, draw: () => drawDrop(ctx, d, d.x - origin.x, d.y - origin.y, time) });
  }
  const p = game.player;
  if (p.alive) sprites.push({ depth: p.y + 6, draw: () => drawPlayer(ctx, p, p.x - origin.x, p.y - origin.y, time) });
  else sprites.push({ depth: p.y, draw: () => drawFallen(ctx, p.x - origin.x, p.y - origin.y) });

  // A ghost of the building about to be placed.
  const t = p.target;
  if (t && t.kind === 'build' && !game.ui.craftOpen) {
    const ghost = createStructure(t.places, t.tx, t.ty);
    ghost.fuel = 30;
    sprites.push({ depth: t.ty * TILE + TILE, draw: () => drawStructure(ctx, ghost, t.tx * TILE - origin.x, t.ty * TILE - origin.y, time, true) });
  }
  sprites.sort((a, b) => a.depth - b.depth);
  for (const s of sprites) s.draw();

  drawParticles(ctx, game.feedback.particles, origin, false);
  drawLighting(ctx, game, lights, origin, time);
  drawParticles(ctx, game.feedback.particles, origin, true);
  ctx.restore();
  drawMist(ctx, game.weather, origin, time);
  drawRain(ctx, game.weather, time, dt);
  drawFloaters(ctx, game.feedback.floaters, origin);
  const p2 = game.player;
  const starving = p2.alive && (p2.hunger <= 0 || p2.warmth <= 0) ? 0.35 + Math.sin(time * 5) * 0.15 : 0;
  drawVignette(ctx, Math.max(game.feedback.vignette, starving, p2.alive && p2.health < 25 ? 0.3 : 0));
  return origin;
}

function drawParticles(ctx, particles, origin, glowing) {
  ctx.save();
  if (glowing) ctx.globalCompositeOperation = 'lighter';
  for (const p of particles) {
    if (p.glow !== glowing) continue;
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.colour;
    ctx.fillRect(p.x - origin.x - p.size / 2, p.y - origin.y - p.size / 2, p.size, p.size);
  }
  ctx.restore();
}

function drawFloaters(ctx, floaters, origin) {
  ctx.textAlign = 'center';
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, (f.life - f.age) / 0.4));
    ctx.font = `bold ${f.size}px ${FONT.body}`;
    outlinedText(ctx, f.text, (f.x - origin.x) * ZOOM, (f.y - origin.y) * ZOOM, f.colour, 'rgba(10, 8, 6, 0.85)', 3);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawFallen(ctx, x, y) {
  ctx.fillStyle = 'rgba(15, 18, 12, 0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f6670';
  ctx.fillRect(x - 14, y - 2, 22, 9);
  ctx.fillStyle = '#5b3b26';
  ctx.beginPath();
  ctx.arc(x + 12, y + 2, 7, 0, Math.PI * 2);
  ctx.fill();
}
