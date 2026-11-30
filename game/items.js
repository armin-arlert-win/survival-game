// items.js — the things the island gives up: trees, rocks, berry bushes
// and pond fish. Every node has hit points; each swing takes one and, when
// the node breaks, pays out its resource. Bushes regrow their berries at
// dawn; trees leave a stump behind.

import { dist } from './world.js';

export const GATHER_RANGE = 92;

// The nearest gatherable thing inside range, with what a swing on it does.
export function nearestNode(world, x, y) {
  let best = null;
  let bestD = GATHER_RANGE;
  const consider = (node, kind) => {
    const d = dist(x, y, node.x, node.y);
    if (d < bestD) {
      bestD = d;
      best = { node, kind, d };
    }
  };
  for (const t of world.trees) consider(t, 'tree');
  for (const r of world.rocks) consider(r, 'rock');
  for (const b of world.bushes) if (b.berries > 0) consider(b, 'bush');
  return best;
}

export function nearestFish(world, x, y) {
  let best = null;
  let bestD = 110;
  for (const f of world.fish) {
    const d = dist(x, y, f.x, f.y);
    if (d < bestD) {
      bestD = d;
      best = { fish: f, d };
    }
  }
  return best;
}

// One swing at a node. Returns what the swing produced, or null when the
// node still stands. The caller plays the sound and the floating text.
export function gatherSwing(world, target) {
  const { node, kind } = target;
  node.hp -= 1;
  if (node.hp > 0) {
    return { kind, broke: false, got: null, shake: 1 };
  }
  if (kind === 'tree') {
    world.trees.splice(world.trees.indexOf(node), 1);
    world.stumps.push({ x: node.x, y: node.y, size: node.size });
    return { kind, broke: true, got: { key: 'wood', n: 3, label: '+3 Wood' } };
  }
  if (kind === 'rock') {
    world.rocks.splice(world.rocks.indexOf(node), 1);
    return { kind, broke: true, got: { key: 'stone', n: 3, label: '+3 Stone' } };
  }
  // Bush: the bush survives, only its berries are taken.
  const n = node.berries;
  node.berries = 0;
  node.hp = 2;
  return { kind, broke: true, got: { key: 'berry', n, label: `+${n} Berries` } };
}

export function catchFish(world, fish) {
  world.fish.splice(world.fish.indexOf(fish), 1);
  return { key: 'fish', n: 1, label: '+1 Fish' };
}

// At dawn the bushes fruit again and a few fish return to the pond.
export function dawnRegrow(world) {
  for (const b of world.bushes) b.berries = 3;
  while (world.fish.length < 10) {
    const a = Math.random() * Math.PI * 2;
    const r = 20 + Math.random() * (world.pond.r - 40);
    world.fish.push({
      x: world.pond.x + Math.cos(a) * r,
      y: world.pond.y + Math.sin(a) * r,
      a, r: Math.max(20, r), speed: 0.2 + Math.random() * 0.4, size: 0.8 + Math.random() * 0.5,
    });
  }
}

// Floating "+3 Wood" style popups that rise and fade above the action.
export function makeFloaters() {
  return [];
}

export function addFloater(floaters, x, y, text, color) {
  floaters.push({ x, y, text, color: color || '#fff', t: 0, life: 1.1 });
  if (floaters.length > 24) floaters.shift();
}

export function updateFloaters(floaters, dt) {
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.t += dt;
    f.y -= 34 * dt;
    if (f.t >= f.life) floaters.splice(i, 1);
  }
}
