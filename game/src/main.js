// Boot and loop: sizes the canvas, runs the title, the watch, pause and the end, at a fixed 60 steps a second.
import { VIEW } from './config.js';
import { createInput, endInputFrame, wasPressed } from './core/input.js';
import { createAudio } from './core/audio.js';
import { newGame, stepGame } from './game.js';
import { drawWorld } from './render/renderer.js';
import { drawHud } from './render/hud.js';
import { drawTitle, drawPause, drawDeath, drawVictory } from './render/screens.js';
import { stageShot } from './shots.js';
import { gatherLights } from './systems/lights.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${VIEW.width * scale}px`;
  canvas.style.height = `${VIEW.height * scale}px`;
  canvas.style.left = `${(window.innerWidth - VIEW.width * scale) / 2}px`;
  canvas.style.top = `${(window.innerHeight - VIEW.height * scale) / 2}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const input = createInput(canvas, VIEW);
const audio = createAudio();
const sound = (name) => audio.play(name);
const params = new URLSearchParams(location.search);
const STEP = 1 / 60;

let mode = 'title';
let game = newGame(Number(params.get('seed')) || 1337);
game.cycle.t = 0.69; // the title shows the moor at dusk
let last = performance.now();
let acc = 0;
let time = 0;

function startWatch() {
  audio.start();
  game = newGame(Math.floor(Math.random() * 1e6));
  mode = 'play';
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    acc -= STEP;
    time += STEP;
    update(STEP);
    endInputFrame(input);
  }
  render(dt);
  requestAnimationFrame(frame);
}

function update(dt) {
  if (wasPressed(input, 'm')) audio.toggleMute();
  if (mode === 'title') {
    // The moor idles behind the title while the camera drifts.
    game.camera.x += dt * 18;
    game.ui.hideHints = true;
    game.lights = gatherLights(game, { x: game.camera.x - 427, y: game.camera.y - 240, w: 854, h: 480 });
    if (input.mouse.leftPressed || wasPressed(input, 'enter', ' ')) startWatch();
    return;
  }
  if (mode === 'paused') {
    if (wasPressed(input, 'p', 'escape')) mode = 'play';
    return;
  }
  if (wasPressed(input, 'p', 'escape')) { mode = 'paused'; return; }
  stepGame(game, input, dt, sound);
  audio.update(game.night, game.weather.rain);
  const over = (!game.player.alive && game.deathTimer > 1.5) || (game.won && game.wonTimer > 3);
  if (over && (input.mouse.leftPressed || wasPressed(input, 'r', 'enter'))) startWatch();
}

function render(dt) {
  const origin = drawWorld(ctx, game, game.lights, time, mode === 'play' ? dt : 0);
  if (mode === 'title') { drawTitle(ctx, time); return; }
  drawHud(ctx, game, input.mouse, origin, time);
  if (mode === 'paused') drawPause(ctx);
  if (!game.player.alive) drawDeath(ctx, game, time);
  else if (game.won) drawVictory(ctx, game, time);
}

// A handle for play-testing from the browser console.
window.hearthmoor = { get game() { return game; }, get mode() { return mode; } };

const shot = params.get('shot');
if (shot) {
  // Screenshot scenes: stage a real game state, run it for a moment, then hold the frame.
  const staged = stageShot(shot, Number(params.get('seed')) || 7);
  game = staged.game;
  mode = staged.mode;
  time = staged.time;
  const origin = drawWorld(ctx, game, game.lights, time, 1 / 60);
  if (mode === 'title') drawTitle(ctx, time);
  else drawHud(ctx, game, staged.mouse, origin, time);
  document.body.dataset.ready = '1';
} else {
  requestAnimationFrame(frame);
}
