// The turning day: where the sun is, how dark it is, and what colour the light takes.
import { DAY } from '../config.js';
import { clamp, lerp } from '../core/random.js';

export function createDayCycle() {
  return { t: DAY.startAt, day: 1, justFell: false, justRose: false };
}

export function advanceDay(cycle, dt) {
  const wasNight = isNight(cycle);
  cycle.t += dt / DAY.length;
  if (cycle.t >= 1) {
    cycle.t -= 1;
  }
  const night = isNight(cycle);
  cycle.justFell = !wasNight && night;
  cycle.justRose = wasNight && !night;
  if (cycle.justRose) cycle.day += 1;
}

export const isNight = (cycle) => cycle.t >= DAY.dusk || cycle.t < DAY.dawn;

/** 0 at full day, 1 at deep night, easing through dusk and dawn. */
export function darkness(cycle) {
  const t = cycle.t;
  const fade = 0.06;
  if (t >= DAY.dawn + fade && t < DAY.dusk - fade) return 0;
  if (t >= DAY.dusk - fade && t < DAY.dusk + fade) return clamp((t - (DAY.dusk - fade)) / (fade * 2), 0, 1);
  if (t >= DAY.dawn - fade && t < DAY.dawn + fade) return clamp(1 - (t - (DAY.dawn - fade)) / (fade * 2), 0, 1);
  return 1;
}

/** How golden the light is: high near dusk and dawn. */
export function goldenHour(cycle) {
  const near = (a) => Math.max(0, 1 - Math.abs(cycle.t - a) / 0.09);
  return Math.max(near(DAY.dusk - 0.02), near(DAY.dawn + 0.02));
}

export function phaseName(cycle) {
  const t = cycle.t;
  if (t < DAY.dawn - 0.04) return 'Deep night';
  if (t < DAY.dawn + 0.06) return 'Dawn';
  if (t < 0.45) return 'Morning';
  if (t < 0.6) return 'Afternoon';
  if (t < DAY.dusk - 0.02) return 'Evening';
  if (t < DAY.dusk + 0.06) return 'Dusk';
  return 'Night';
}

/** Seconds until the next dusk, or null while it is night. */
export function secondsToDusk(cycle) {
  if (isNight(cycle)) return null;
  return (DAY.dusk - cycle.t) * DAY.length;
}

/** Seconds until dawn, or null by day. */
export function secondsToDawn(cycle) {
  if (!isNight(cycle)) return null;
  const left = cycle.t >= DAY.dusk ? 1 - cycle.t + DAY.dawn : DAY.dawn - cycle.t;
  return left * DAY.length;
}

/** The ambient night colour, bluer as it deepens. */
export function nightColour(cycle) {
  const d = darkness(cycle);
  return `rgba(${Math.round(lerp(40, 8, d))}, ${Math.round(lerp(30, 12, d))}, ${Math.round(lerp(60, 38, d))}, ${(d * 0.88).toFixed(3)})`;
}
