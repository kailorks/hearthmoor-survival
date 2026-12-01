// The camera follows the player, leans toward the mouse and toward the nearest threat, and shakes on hits.
import { WORLD_VIEW as VIEW, ZOOM, TILE, WORLD_TILES } from '../config.js';
import { clamp, lerp } from './random.js';

export function createCamera(x, y) {
  return { x, y, shake: 0, shakeX: 0, shakeY: 0, zoom: 1 };
}

/** Ease toward the player, leaning a little toward where they aim and where danger comes from. */
export function updateCamera(camera, player, mouse, threat, dt) {
  const aimX = (mouse.x / ZOOM - VIEW.width / 2) * 0.18;
  const aimY = (mouse.y / ZOOM - VIEW.height / 2) * 0.18;
  let leanX = 0;
  let leanY = 0;
  if (threat) {
    const dx = threat.x - player.x;
    const dy = threat.y - player.y;
    const d = Math.hypot(dx, dy) || 1;
    const pull = clamp((700 - d) / 700, 0, 1) * 90;
    leanX = (dx / d) * pull;
    leanY = (dy / d) * pull;
  }
  const targetX = player.x + aimX + leanX;
  const targetY = player.y + aimY + leanY;
  const ease = 1 - Math.pow(0.002, dt);
  camera.x = lerp(camera.x, targetX, ease);
  camera.y = lerp(camera.y, targetY, ease);
  const worldPx = WORLD_TILES * TILE;
  camera.x = clamp(camera.x, VIEW.width / 2, worldPx - VIEW.width / 2);
  camera.y = clamp(camera.y, VIEW.height / 2, worldPx - VIEW.height / 2);
  camera.shake = Math.max(0, camera.shake - dt * 30);
  camera.shakeX = (Math.random() * 2 - 1) * camera.shake;
  camera.shakeY = (Math.random() * 2 - 1) * camera.shake;
}

export function shakeCamera(camera, amount) {
  camera.shake = Math.min(14, camera.shake + amount);
}

/** Top-left world pixel of the view. */
export function viewOrigin(camera) {
  return {
    x: Math.round(camera.x - VIEW.width / 2 + camera.shakeX),
    y: Math.round(camera.y - VIEW.height / 2 + camera.shakeY),
  };
}

export function screenToWorld(camera, sx, sy) {
  const o = viewOrigin(camera);
  return { x: sx / ZOOM + o.x, y: sy / ZOOM + o.y };
}
