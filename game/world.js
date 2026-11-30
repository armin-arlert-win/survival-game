// world.js — seeded world generation, the day/night clock and the weather.
//
// ASHEN TIDE is set on a tidal island: a lighthouse on the north cliff, a
// pond in the east hollow, a beach ringing the south shore. Everything the
// game places — trees, rocks, berry bushes, fish — comes from one seeded
// generator, so the same seed always grows the same island. The clock runs
// a full day in DAY_LENGTH seconds; weather rolls on top of it.

export const WORLD_W = 2400;
export const WORLD_H = 1800;
export const DAY_LENGTH = 150; // seconds per full day/night cycle

// mulberry32: a tiny deterministic PRNG. Same seed, same island.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// A point on the island is water when it is inside the pond or outside the
// island's rounded shore. The shore is an ellipse squashed by a noise wobble.
export function isWater(world, x, y) {
  const dx = (x - WORLD_W / 2) / (WORLD_W / 2);
  const dy = (y - WORLD_H / 2) / (WORLD_H / 2);
  const wobble = 0.06 * Math.sin(x * 0.011 + world.seed) + 0.05 * Math.cos(y * 0.013);
  if (dx * dx + dy * dy > 0.92 + wobble) return true;
  if (dist(x, y, world.pond.x, world.pond.y) < world.pond.r) return true;
  return false;
}

export function makeWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    time: 0.08, // 0..1 across the day; 0.08 is mid-morning
    day: 1,
    weather: 'clear', // clear | rain | storm
    weatherT: 0, // seconds until the weather is re-rolled
    rain: 0, // 0..1 rain intensity, eased toward its target
    rainTarget: 0,
    lighthouse: { x: WORLD_W / 2, y: 150 },
    pond: { x: WORLD_W - 420, y: WORLD_H / 2 + 120, r: 150 },
    trees: [],
    rocks: [],
    bushes: [],
    fish: [],
    stumps: [],
    clouds: [],
  };

  const scatter = (list, n, make, minGap) => {
    let guard = 0;
    while (list.length < n && guard++ < n * 40) {
      const x = 120 + rng() * (WORLD_W - 240);
      const y = 220 + rng() * (WORLD_H - 340);
      if (isWater(world, x, y)) continue;
      if (dist(x, y, world.lighthouse.x, world.lighthouse.y) < 220) continue;
      if (list.some((o) => dist(x, y, o.x, o.y) < minGap)) continue;
      list.push(make(x, y));
    }
  };

  scatter(world.trees, 46, (x, y) => ({
    x, y, kind: 'pine', hp: 3, sway: rng() * Math.PI * 2, size: 0.85 + rng() * 0.4,
  }), 70);
  scatter(world.rocks, 26, (x, y) => ({
    x, y, kind: 'rock', hp: 3, size: 0.8 + rng() * 0.5, rot: rng() * Math.PI,
  }), 80);
  scatter(world.bushes, 18, (x, y) => ({
    x, y, kind: 'bush', hp: 2, berries: 3, size: 0.9 + rng() * 0.3,
  }), 90);
  for (let i = 0; i < 10; i++) {
    const a = rng() * Math.PI * 2;
    const r = rng() * (world.pond.r - 30);
    world.fish.push({
      x: world.pond.x + Math.cos(a) * r,
      y: world.pond.y + Math.sin(a) * r,
      a, r: Math.max(20, r), speed: 0.2 + rng() * 0.4, size: 0.8 + rng() * 0.5,
    });
  }
  for (let i = 0; i < 7; i++) {
    world.clouds.push({
      x: rng() * WORLD_W, y: 60 + rng() * 260,
      w: 110 + rng() * 130, h: 24 + rng() * 22, speed: 6 + rng() * 10,
    });
  }
  return world;
}

// The sun is up while time is in [0, 0.5); the moon takes the other half.
// Returns 0 (full night) .. 1 (full noon) of daylight.
export function daylight(world) {
  const t = world.time;
  if (t < 0.5) return Math.sin((t / 0.5) * Math.PI);
  return 0;
}

export function isNight(world) {
  return world.time >= 0.5;
}

export function timeLabel(world) {
  const t = world.time;
  if (t < 0.05) return 'Dawn';
  if (t < 0.45) return 'Day';
  if (t < 0.55) return 'Dusk';
  return 'Night';
}

export function updateWorld(world, dt) {
  world.time += dt / DAY_LENGTH;
  if (world.time >= 1) {
    world.time -= 1;
    world.day += 1;
  }
  // Weather re-rolls every 25–50 s. Rain is likelier at night.
  world.weatherT -= dt;
  if (world.weatherT <= 0) {
    const roll = Math.random();
    const night = isNight(world);
    if (roll < (night ? 0.42 : 0.22)) {
      world.weather = roll < (night ? 0.14 : 0.06) ? 'storm' : 'rain';
      world.rainTarget = world.weather === 'storm' ? 1 : 0.6;
    } else {
      world.weather = 'clear';
      world.rainTarget = 0;
    }
    world.weatherT = 25 + Math.random() * 25;
  }
  world.rain += (world.rainTarget - world.rain) * Math.min(1, dt * 0.5);
  for (const c of world.clouds) {
    c.x += c.speed * dt * (world.weather === 'clear' ? 1 : 2.2);
    if (c.x - c.w > WORLD_W) c.x = -c.w;
  }
  for (const f of world.fish) {
    f.a += f.speed * dt * 0.25;
    f.x = world.pond.x + Math.cos(f.a) * f.r;
    f.y = world.pond.y + Math.sin(f.a) * f.r;
  }
}
