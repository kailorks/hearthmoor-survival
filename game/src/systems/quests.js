// The Warden's charge: a chain of objectives that teach the moor and end in a way off the island.
// Raise the Signal Pyre and keep it burning through one night, and a boat comes at dawn. Or simply
// outlast seven nights.
import { showBanner, logEvent } from './feedback.js';

export const NIGHTS_TO_SURVIVE = 7;

/** Each step: what it asks, and a test against what the Warden has done so far. */
export const QUESTS = [
  { id: 'logs', text: 'Gather 8 pine logs', done: (t) => (t.gathered.wood || 0) >= 8 },
  { id: 'torch', text: 'Craft a pitch torch', done: (t) => (t.crafted.torch || 0) >= 1 },
  { id: 'hearth', text: 'Build a hearth before dusk', done: (t) => (t.built.campfire || 0) >= 1 },
  { id: 'night1', text: 'Survive the first night', done: (t) => t.nights >= 1 },
  { id: 'spear', text: 'Craft a fire-hardened spear', done: (t) => (t.crafted.spear || 0) >= 1 },
  { id: 'boar', text: 'Hunt a Mossback boar for hide', done: (t) => (t.slain.boar || 0) >= 1 },
  { id: 'lantern', text: 'Raise a glow lantern', done: (t) => (t.built.lantern || 0) >= 1 },
  { id: 'maw', text: 'Fell a Barrowmaw', done: (t) => (t.slain.maw || 0) >= 1 },
  { id: 'pyre', text: 'Build the Signal Pyre', done: (t) => (t.built.pyre || 0) >= 1 },
  { id: 'rescue', text: 'Keep the Pyre lit until dawn', done: (t) => t.pyreDawns >= 1 },
];

export function createTally() {
  return { gathered: {}, crafted: {}, built: {}, slain: {}, nights: 0, pyreDawns: 0 };
}

export function tallyAdd(game, bucket, id, n = 1) {
  const b = game.tally[bucket];
  b[id] = (b[id] || 0) + n;
}

export function createQuestLog() {
  return { index: 0, flash: 0 };
}

/** Advance past every objective already met; the last one met wins the game. */
export function updateQuests(game, dt, sound) {
  const q = game.quests;
  q.flash = Math.max(0, q.flash - dt);
  while (q.index < QUESTS.length && QUESTS[q.index].done(game.tally, game)) {
    const step = QUESTS[q.index];
    q.index += 1;
    q.flash = 2.5;
    logEvent(game.feedback, `Objective complete: ${step.text}`, '#cfe8a0');
    sound('craft');
  }
  // Either way off the moor ends the watch: a pyre that burned until dawn, or seven nights outlasted.
  if (!game.won && (game.tally.pyreDawns >= 1 || game.tally.nights >= NIGHTS_TO_SURVIVE)) {
    game.won = true;
    game.wonTimer = 0;
    showBanner(game.feedback, 'A sail on the grey sea', 'The Signal Pyre was seen. The moor lets you go.', '#ffd9a0');
    sound('dawn');
  }
}

/** The current objective and the two after it, for the HUD. */
export function visibleQuests(game) {
  const out = [];
  for (let i = Math.max(0, game.quests.index - 1); i < QUESTS.length && out.length < 4; i += 1) {
    out.push({ text: QUESTS[i].text, done: i < game.quests.index, current: i === game.quests.index });
  }
  return out;
}
