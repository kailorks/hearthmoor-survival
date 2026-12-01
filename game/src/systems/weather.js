// Moor weather: clear spells, mist, and squalls of rain with wind and the odd lightning flash.
import { WEATHER } from '../config.js';

export function createWeather(rng) {
  return { kind: 'clear', timer: rng.range(WEATHER.minClear, WEATHER.maxClear), rain: 0, mist: 0, wind: 0.3, flash: 0, thunderIn: -1 };
}

/** Advance the weather and ease its rain, mist and wind toward the current spell. Returns 'thunder' on a strike. */
export function updateWeather(weather, rng, dt) {
  weather.timer -= dt;
  if (weather.timer <= 0) {
    if (weather.kind === 'clear') {
      weather.kind = rng.chance(0.6) ? 'rain' : 'mist';
      weather.timer = rng.range(WEATHER.minRain, WEATHER.maxRain);
      if (weather.kind === 'rain' && rng.chance(0.45)) weather.kind = 'storm';
    } else {
      weather.kind = 'clear';
      weather.timer = rng.range(WEATHER.minClear, WEATHER.maxClear);
    }
  }
  const wantRain = weather.kind === 'storm' ? 1 : weather.kind === 'rain' ? 0.6 : 0;
  const wantMist = weather.kind === 'mist' ? 0.8 : weather.kind === 'rain' ? 0.2 : 0;
  const wantWind = weather.kind === 'storm' ? 1 : weather.kind === 'rain' ? 0.55 : 0.25;
  const ease = Math.min(1, dt * 0.35);
  weather.rain += (wantRain - weather.rain) * ease;
  weather.mist += (wantMist - weather.mist) * ease;
  weather.wind += (wantWind - weather.wind) * ease;
  weather.flash = Math.max(0, weather.flash - dt * 2.5);
  if (weather.kind === 'storm' && weather.rain > 0.7) {
    if (weather.thunderIn < 0) weather.thunderIn = rng.range(6, 16);
    weather.thunderIn -= dt;
    if (weather.thunderIn <= 0) {
      weather.flash = 1;
      weather.thunderIn = -1;
      return 'thunder';
    }
  }
  return null;
}

export const isRaining = (weather) => weather.rain > 0.3;

export function weatherLabel(weather) {
  if (weather.kind === 'storm') return 'Squall';
  if (weather.kind === 'rain') return 'Rain';
  if (weather.kind === 'mist') return 'Moor mist';
  return 'Clear';
}
