// Game feel: floating numbers, particles, the event log and the screen-reader status line.

export function createFeedback() {
  return { particles: [], floaters: [], log: [], vignette: 0, banner: null };
}

export function logEvent(fb, text, colour = '#efe2c2') {
  fb.log.unshift({ text, colour, age: 0 });
  if (fb.log.length > 6) fb.log.length = 6;
  const status = typeof document !== 'undefined' && document.getElementById('status');
  if (status) status.textContent = text;
}

export function floatText(fb, x, y, text, colour = '#fff', size = 15) {
  fb.floaters.push({ x, y, text, colour, size, age: 0, life: 1.1, vy: -38 });
}

/** A big centred banner such as "Night falls". */
export function showBanner(fb, title, subtitle, colour = '#efe2c2') {
  fb.banner = { title, subtitle, colour, age: 0, life: 3.6 };
}

export function burst(fb, x, y, colour, count, speed = 120, life = 0.6, size = 3, gravity = 0) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.35 + Math.random() * 0.65);
    fb.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * 0.2, colour, life: life * (0.6 + Math.random() * 0.5), age: 0, size: size * (0.6 + Math.random() * 0.7), gravity, glow: false });
  }
}

/** Rising embers and sparks that add light (drawn with additive blending). */
export function sparks(fb, x, y, count, colour = '#ffb24a') {
  for (let i = 0; i < count; i += 1) {
    fb.particles.push({ x: x + (Math.random() - 0.5) * 10, y, vx: (Math.random() - 0.5) * 30, vy: -40 - Math.random() * 50, colour, life: 0.7 + Math.random() * 0.8, age: 0, size: 1.5 + Math.random() * 1.6, gravity: -10, glow: true });
  }
}

export function updateFeedback(fb, dt) {
  for (const p of fb.particles) {
    p.age += dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - dt * 2.2;
    p.vy *= 1 - dt * 2.2;
  }
  fb.particles = fb.particles.filter((p) => p.age < p.life);
  for (const f of fb.floaters) {
    f.age += dt;
    f.y += f.vy * dt;
    f.vy *= 1 - dt * 2;
  }
  fb.floaters = fb.floaters.filter((f) => f.age < f.life);
  for (const entry of fb.log) entry.age += dt;
  fb.vignette = Math.max(0, fb.vignette - dt * 1.6);
  if (fb.banner) {
    fb.banner.age += dt;
    if (fb.banner.age > fb.banner.life) fb.banner = null;
  }
}
