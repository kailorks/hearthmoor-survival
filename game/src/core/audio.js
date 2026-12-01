// Every sound is synthesised with Web Audio: no files. A soft modal drone and plucked tune score the day,
// a lower, colder one the night; rain is filtered noise.

export function createAudio() {
  let ctx = null;
  let master = null;
  let music = null;
  let rainGain = null;
  let noiseBuffer = null;
  let nextNote = 0;
  let noteIndex = 0;
  let muted = false;

  function start() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    music = ctx.createGain();
    music.gain.value = 0.18;
    music.connect(master);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const rain = ctx.createBufferSource();
    rain.buffer = noiseBuffer;
    rain.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 2400;
    band.Q.value = 0.6;
    rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rain.connect(band).connect(rainGain).connect(master);
    rain.start();
  }

  function tone(freq, dur, type = 'sine', vol = 0.3, slide = 0, delay = 0, dest = master) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise(dur, freq, vol = 0.3, q = 1, delay = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  const SOUNDS = {
    step: () => noise(0.07, 500, 0.05, 2),
    swing: () => noise(0.12, 1400, 0.09, 0.8),
    hit: () => { tone(160, 0.12, 'square', 0.12, -90); noise(0.08, 900, 0.18); },
    chop: () => { noise(0.09, 700, 0.3, 3); tone(220, 0.08, 'triangle', 0.12, -60); },
    mine: () => { tone(900, 0.06, 'square', 0.08, -300); noise(0.1, 3000, 0.18, 4); },
    pluck: () => tone(620, 0.1, 'triangle', 0.12, 200),
    fall: () => { noise(0.6, 300, 0.35, 0.7); tone(90, 0.5, 'sine', 0.25, -40, 0.05); },
    pickup: () => { tone(880, 0.07, 'sine', 0.12); tone(1320, 0.09, 'sine', 0.1, 0, 0.05); },
    build: () => { noise(0.12, 500, 0.3, 2); tone(196, 0.2, 'triangle', 0.2, 0, 0.04); },
    deny: () => tone(140, 0.12, 'square', 0.06),
    eat: () => { noise(0.06, 1200, 0.12, 2); noise(0.06, 1000, 0.12, 2, 0.09); },
    hurt: () => { tone(200, 0.25, 'sawtooth', 0.18, -120); noise(0.15, 600, 0.2); },
    thud: () => tone(110, 0.3, 'sine', 0.3, -50),
    banish: () => { tone(520, 0.5, 'sine', 0.15, -380); tone(780, 0.4, 'triangle', 0.08, -500, 0.05); },
    roll: () => noise(0.18, 700, 0.12, 1),
    fuel: () => { noise(0.35, 1800, 0.12, 0.5); tone(330, 0.15, 'triangle', 0.06); },
    sizzle: () => noise(0.5, 4000, 0.12, 0.6),
    fizzle: () => noise(0.4, 2600, 0.1, 0.5),
    smash: () => { noise(0.3, 400, 0.4, 1); tone(70, 0.3, 'square', 0.15, -20); },
    craft: () => { tone(523, 0.1, 'triangle', 0.12); tone(784, 0.16, 'triangle', 0.12, 0, 0.08); },
    thunder: () => { noise(2.2, 120, 0.7, 0.4); noise(1.2, 300, 0.3, 0.5, 0.1); },
    dusk: () => { tone(220, 1.6, 'sine', 0.15); tone(207.65, 1.6, 'sine', 0.12, 0, 0.4); tone(164.8, 2.2, 'sine', 0.15, 0, 0.8); },
    dawn: () => { tone(392, 1, 'sine', 0.12); tone(523.25, 1, 'sine', 0.1, 0, 0.3); tone(659.25, 1.4, 'sine', 0.1, 0, 0.6); },
    death: () => { tone(330, 1.5, 'sine', 0.2, -250); tone(247, 2, 'sine', 0.18, -180, 0.3); },
    howl: () => { tone(380, 1.1, 'sine', 0.06, 160); tone(570, 0.9, 'sine', 0.03, 120, 0.15); },
  };

  // Day: a bright Dorian line; night: a low Phrygian one.
  const DAY_SCALE = [293.66, 329.63, 349.23, 392, 440, 493.88, 523.25, 587.33];
  const NIGHT_SCALE = [146.83, 155.56, 174.61, 196, 220, 233.08, 261.63, 293.66];
  const MOTIF = [0, 2, 4, 3, 1, 4, 5, 2, 0, 4, 6, 4, 3, 2, 1, 0];

  return {
    start,
    play(name) { if (SOUNDS[name]) SOUNDS[name](); },
    toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.55; return muted; },
    /** Called each frame: step the tune and set the rain's level. */
    update(night, rain) {
      if (!ctx) return;
      rainGain.gain.value = muted ? 0 : rain * 0.22;
      if (ctx.currentTime < nextNote) return;
      const scale = night ? NIGHT_SCALE : DAY_SCALE;
      const degree = MOTIF[noteIndex % MOTIF.length];
      const beat = night ? 0.9 : 0.6;
      if (Math.random() > 0.25) tone(scale[degree], beat * 2.2, night ? 'sine' : 'triangle', 0.4, 0, 0, music);
      if (noteIndex % 8 === 0) tone(scale[0] / 2, beat * 8, 'sine', 0.35, 0, 0, music);
      noteIndex += 1;
      nextNote = ctx.currentTime + beat;
    },
  };
}
