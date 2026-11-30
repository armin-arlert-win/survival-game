// player.js — the lighthouse keeper: movement, hunger, health and the
// inventory hotbar. The keeper is the only thing the player directly
// controls; everything else in the game reacts to where they stand and
// what they carry.

import { WORLD_W, WORLD_H, clamp, isWater } from './world.js';

export const PLAYER_SPEED = 210; // world units per second
export const PLAYER_RADIUS = 18;

// The hotbar is the whole inventory: five slots, no hidden backpack.
// Slot order is fixed so keys 1–5 always mean the same thing.
export const SLOT_DEFS = [
  { key: 'wood', name: 'Wood', icon: '🪵', color: '#8a5a2b' },
  { key: 'stone', name: 'Stone', icon: '🪨', color: '#8d8d94' },
  { key: 'berry', name: 'Berries', icon: '🫐', color: '#7a4a9e' },
  { key: 'fish', name: 'Raw Fish', icon: '🐟', color: '#5b8fa8' },
  { key: 'torch', name: 'Torch', icon: '🔥', color: '#e07b2a' },
];

export function makePlayer(world) {
  return {
    x: world.lighthouse.x,
    y: world.lighthouse.y + 190,
    vx: 0,
    vy: 0,
    face: 1, // -1 left, 1 right
    moving: false,
    swing: 0, // seconds left on the gather/attack swing animation
    swingKind: 'gather',
    health: 100,
    maxHealth: 100,
    hunger: 100,
    maxHunger: 100,
    // What the keeper carries. Torches and spears are tools, the rest food
    // and material; cooked fish is eaten straight from the fire instead.
    inv: { wood: 4, stone: 2, berry: 3, fish: 0, torch: 1, spear: 0 },
    selected: 0, // hotbar index 0..4
    hurtFlash: 0,
    eatFlash: 0,
    steps: 0,
  };
}

export function addItem(player, key, n) {
  if (player.inv[key] === undefined) player.inv[key] = 0;
  player.inv[key] = Math.min(99, player.inv[key] + n);
}

export function takeItem(player, key, n) {
  if ((player.inv[key] ?? 0) < n) return false;
  player.inv[key] -= n;
  return true;
}

export function hasItem(player, key, n) {
  return (player.inv[key] ?? 0) >= n;
}

// Hunger drains slowly in the day and faster at night; an empty stomach
// eats health. A lit campfire nearby warms the keeper and slows the drain.
export function updatePlayer(player, world, input, dt, nearFire) {
  const ix = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const iy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(ix, iy) || 1;
  const speed = PLAYER_SPEED * (player.swing > 0 ? 0.35 : 1);
  player.vx = (ix / len) * speed;
  player.vy = (iy / len) * speed;
  player.moving = ix !== 0 || iy !== 0;
  if (ix !== 0) player.face = ix > 0 ? 1 : -1;

  const nx = clamp(player.x + player.vx * dt, 40, WORLD_W - 40);
  const ny = clamp(player.y + player.vy * dt, 40, WORLD_H - 40);
  // The keeper cannot walk on water; the shore and the pond block them.
  if (!isWater(world, nx, player.y)) player.x = nx;
  if (!isWater(world, player.x, ny)) player.y = ny;

  if (player.moving) player.steps += dt * 9;
  if (player.swing > 0) player.swing -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.eatFlash > 0) player.eatFlash -= dt;

  const night = world.time >= 0.5;
  const drain = (night ? 1.6 : 1.0) * (nearFire ? 0.55 : 1);
  player.hunger = Math.max(0, player.hunger - drain * dt * 0.55);
  if (player.hunger <= 0) {
    player.health = Math.max(0, player.health - 2.2 * dt);
  } else if (player.hunger > 60 && nearFire) {
    // A fed keeper resting by the fire slowly recovers.
    player.health = Math.min(player.maxHealth, player.health + 1.2 * dt);
  }
}

export function eatSelected(player) {
  const slot = SLOT_DEFS[player.selected];
  if (!slot) return null;
  if (slot.key === 'berry' && hasItem(player, 'berry', 1)) {
    takeItem(player, 'berry', 1);
    player.hunger = Math.min(player.maxHunger, player.hunger + 22);
    player.eatFlash = 0.6;
    return { food: 'Berries', gain: 22 };
  }
  if (slot.key === 'fish' && hasItem(player, 'fish', 1)) {
    takeItem(player, 'fish', 1);
    player.hunger = Math.min(player.maxHunger, player.hunger + 14);
    player.eatFlash = 0.6;
    return { food: 'Raw Fish', gain: 14 };
  }
  return null;
}

export function hurtPlayer(player, dmg) {
  player.health = Math.max(0, player.health - dmg);
  player.hurtFlash = 0.5;
  return player.health <= 0;
}

export function isDead(player) {
  return player.health <= 0;
}
