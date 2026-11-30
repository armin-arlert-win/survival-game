// craft.js — what the keeper builds with what the island gives.
//
// The whole survival loop lives here: wood and stone become fire, shelter
// and traps; a spear and a torch become the keeper's answer to the dark.
// Every recipe costs something the player gathered, so every build is a
// choice — wood for the fire is wood not spent on the spear.

import { dist } from './world.js';
import { hasItem, takeItem } from './player.js';

export const RECIPES = [
  {
    id: 'campfire', name: 'Campfire', icon: '🔥',
    desc: 'Light + warmth. Wisps fear its glow. Rain can kill it.',
    cost: { wood: 3, stone: 2 }, kind: 'campfire',
  },
  {
    id: 'hut', name: 'Hut', icon: '🛖',
    desc: 'A roof over a fire. Fires near a hut never die in the rain.',
    cost: { wood: 6, stone: 2 }, kind: 'hut',
  },
  {
    id: 'trap', name: 'Snare Trap', icon: '🪤',
    desc: 'Snaps shut on the first wisp that wanders over it.',
    cost: { wood: 2, stone: 1 }, kind: 'trap',
  },
  {
    id: 'spear', name: 'Spear', icon: '🗡️',
    desc: 'Attack with click / Space. Kills wisps in two hits.',
    cost: { wood: 2, stone: 1 }, kind: 'spear',
  },
  {
    id: 'torch', name: 'Torch', icon: '🕯️',
    desc: 'Carry light with you. Shoves wisps back with a swing.',
    cost: { wood: 2 }, kind: 'torch',
  },
  {
    id: 'cook', name: 'Cook Fish', icon: '🍢',
    desc: 'Grill a raw fish on a lit fire. Restores 40 hunger.',
    cost: { fish: 1 }, kind: 'cook', needsFire: true,
  },
];

export function canCraft(player, recipe, nearFire) {
  if (recipe.needsFire && !nearFire) return false;
  return Object.entries(recipe.cost).every(([k, n]) => hasItem(player, k, n));
}

export function makeStructures() {
  return { fires: [], traps: [] };
}

// A campfire's glow radius; a hut's roof protects fires within 260 units.
export function fireRoofed(structures, fire) {
  return structures.fires.some((f) => f.kind === 'hut' && dist(f.x, f.y, fire.x, fire.y) < 260);
}

export function placeBuild(player, structures, recipe, x, y) {
  for (const [k, n] of Object.entries(recipe.cost)) takeItem(player, k, n);
  if (recipe.kind === 'campfire') {
    const fire = { kind: 'campfire', x, y, lit: true, fuel: 100, glowR: 230, flicker: 0 };
    structures.fires.push(fire);
    return { placed: fire, label: 'Campfire built — stay in the light!' };
  }
  if (recipe.kind === 'hut') {
    const hut = { kind: 'hut', x, y, lit: false, glowR: 0, flicker: 0 };
    structures.fires.push(hut);
    return { placed: hut, label: 'Hut built — fires nearby are rain-proof' };
  }
  if (recipe.kind === 'trap') {
    const trap = { x, y, sprung: false, caught: null };
    structures.traps.push(trap);
    return { placed: trap, label: 'Snare trap set' };
  }
  if (recipe.kind === 'spear') {
    player.inv.spear = (player.inv.spear ?? 0) + 1;
    return { placed: null, label: 'Spear crafted — click to attack!' };
  }
  if (recipe.kind === 'torch') {
    player.inv.torch = (player.inv.torch ?? 0) + 1;
    return { placed: null, label: 'Torch crafted — light follows you' };
  }
  if (recipe.kind === 'cook') {
    return { placed: null, label: 'Grilled fish (+40 hunger)' };
  }
  return { placed: null, label: '' };
}

// Fires burn fuel; rain drinks it faster. An unroofed fire in heavy rain
// can go out — the keeper relights it with 1 wood while standing close.
export function updateFires(structures, world, dt) {
  for (const f of structures.fires) {
    if (f.kind !== 'campfire') continue;
    if (!f.lit) continue;
    f.flicker += dt * 9;
    const rain = world.rain;
    const roofed = fireRoofed(structures, f);
    let burn = 1.1 * dt;
    if (rain > 0.3 && !roofed) burn += rain * 3.2 * dt;
    f.fuel -= burn;
    if (f.fuel <= 0) {
      f.fuel = 0;
      f.lit = false;
    }
  }
}

export function nearestFire(structures, x, y, range) {
  let best = null;
  let bestD = range;
  for (const f of structures.fires) {
    if (f.kind !== 'campfire' || !f.lit) continue;
    const d = dist(x, y, f.x, f.y);
    if (d < bestD) {
      bestD = d;
      best = f;
    }
  }
  return best;
}

export function relightFire(player, fire) {
  if (fire.lit) return false;
  if (!takeItem(player, 'wood', 1)) return false;
  fire.lit = true;
  fire.fuel = 60;
  return true;
}

export function cookFish(player, structures) {
  const fire = nearestFire(structures, player.x, player.y, 130);
  if (!fire) return null;
  if (!takeItem(player, 'fish', 1)) return null;
  player.hunger = Math.min(player.maxHunger, player.hunger + 40);
  player.eatFlash = 0.6;
  return { food: 'Grilled Fish', gain: 40 };
}
