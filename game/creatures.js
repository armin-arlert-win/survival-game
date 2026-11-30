// creatures.js — the things that come out when the sun goes down.
//
// Shadow wisps spawn at the edge of the dark and drift toward the keeper.
// Firelight is the only thing they fear: inside a campfire's glow they
// slow, take damage and keep their distance. A spear swing kills one; a
// snare trap holds one still until the keeper finishes it. Dawn burns
// whatever is left.

import { WORLD_W, WORLD_H, dist, clamp } from './world.js';

export const WISP_SPEED = 62;
export const WISP_HP = 2;
export const WISP_DAMAGE = 9;
export const WISP_ATTACK_RANGE = 34;
export const WISP_ATTACK_CD = 1.1;

export function makeCreatures() {
  return { wisps: [], spawnT: 6, trapped: [] };
}

function spawnWisp(creatures, player, rng) {
  // Spawn just outside the camera's view, on the side away from the fire.
  const a = rng() * Math.PI * 2;
  const r = 620 + rng() * 180;
  const x = clamp(player.x + Math.cos(a) * r, 60, WORLD_W - 60);
  const y = clamp(player.y + Math.sin(a) * r, 60, WORLD_H - 60);
  creatures.wisps.push({
    x, y, hp: WISP_HP, phase: rng() * Math.PI * 2,
    size: 0.9 + rng() * 0.5, attackCd: 0, trappedT: 0,
    flicker: rng() * 10, kind: rng() < 0.25 ? 'brute' : 'wisp',
  });
}

// How much a point is lit by the fires the keeper has built. 0 is open
// dark, 1 is standing in the glow.
export function lightAt(fires, x, y) {
  let light = 0;
  for (const f of fires) {
    if (!f.lit) continue;
    const d = dist(x, y, f.x, f.y);
    const glow = f.kind === 'hut' ? 0 : 1;
    light = Math.max(light, glow * Math.max(0, 1 - d / f.glowR));
  }
  return light;
}

export function updateCreatures(creatures, world, player, fires, traps, dt, rng) {
  const night = world.time >= 0.5;
  // Spawn pressure grows through the night and with each passing day.
  if (night) {
    creatures.spawnT -= dt;
    const cap = Math.min(3 + world.day, 9);
    if (creatures.spawnT <= 0 && creatures.wisps.length < cap) {
      spawnWisp(creatures, player, rng);
      creatures.spawnT = 7 - Math.min(4, world.day * 0.6) + rng() * 3;
    }
  } else {
    // Dawn burns the shadows away.
    for (const w of creatures.wisps) w.hp -= dt * 1.5;
  }

  for (let i = creatures.wisps.length - 1; i >= 0; i--) {
    const w = creatures.wisps[i];
    w.phase += dt * 3;
    w.flicker += dt;
    if (w.attackCd > 0) w.attackCd -= dt;

    // A snare trap snaps shut on the first wisp that wanders over it.
    if (w.trappedT <= 0) {
      for (const t of traps) {
        if (!t.sprung && dist(w.x, w.y, t.x, t.y) < 46) {
          t.sprung = true;
          t.caught = w;
          w.trappedT = 6;
          break;
        }
      }
    }
    if (w.trappedT > 0) {
      w.trappedT -= dt;
      if (w.trappedT <= 0) {
        const t = traps.find((tr) => tr.caught === w);
        if (t) t.caught = null;
      }
      continue;
    }

    const d = dist(w.x, w.y, player.x, player.y);
    const light = lightAt(fires, w.x, w.y);
    // Firelight slows wisps and burns them; brutes push through it.
    const slow = w.kind === 'brute' ? 1 - light * 0.35 : 1 - light * 0.8;
    if (light > 0.25) w.hp -= dt * (w.kind === 'brute' ? 0.25 : 0.8);
    if (d > WISP_ATTACK_RANGE) {
      const sp = WISP_SPEED * (w.kind === 'brute' ? 0.75 : 1) * slow;
      const wobble = Math.sin(w.phase) * 0.5;
      const dx = (player.x - w.x) / d;
      const dy = (player.y - w.y) / d;
      w.x += (dx * sp + -dy * wobble * 14) * dt;
      w.y += (dy * sp + dx * wobble * 14) * dt;
    } else if (w.attackCd <= 0) {
      w.attackCd = WISP_ATTACK_CD;
      w.lunge = 0.25;
      return { hit: true, dmg: WISP_DAMAGE, wisp: w };
    }
    if (w.lunge !== undefined && w.lunge > 0) w.lunge -= dt;
    if (w.hp <= 0) creatures.wisps.splice(i, 1);
  }
  return { hit: false };
}

// A spear swing in front of the keeper. Returns the wisps it killed.
export function spearSwing(creatures, player) {
  const reach = 74;
  const killed = [];
  const px = player.x + player.face * 26;
  for (let i = creatures.wisps.length - 1; i >= 0; i--) {
    const w = creatures.wisps[i];
    if (dist(px, player.y, w.x, w.y) < reach) {
      w.hp -= 1;
      if (w.hp <= 0) {
        killed.push(w);
        creatures.wisps.splice(i, 1);
      }
    }
  }
  return killed;
}

// A torch shove: no damage, but the wisp is knocked back out of the glow.
export function torchShove(creatures, player) {
  let shoved = 0;
  for (const w of creatures.wisps) {
    const d = dist(player.x, player.y, w.x, w.y);
    if (d < 90) {
      const push = 130 * (1 - d / 90) + 60;
      w.x += ((w.x - player.x) / (d || 1)) * push;
      w.y += ((w.y - player.y) / (d || 1)) * push;
      shoved++;
    }
  }
  return shoved;
}
