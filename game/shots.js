// shots.js — the screenshot driver.
//
// ?shot=day|night|build|storm stages one fixed, deterministic scene for
// the cover sheet and then reports readiness through window.__shotReady.
// The staged scenes use the same code paths the player uses — real fires,
// real wisps, a real open build menu — so the screenshots show the actual
// game, not a mock-up. Seeded world + fixed placements = the same pixels
// every run.

import { makeRng, isNight } from './world.js';
import { addItem } from './player.js';
import { RECIPES, placeBuild } from './craft.js';

function nearestTreeTo(game, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const t of game.world.trees) {
    const d = Math.hypot(t.x - x, t.y - y);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

function putPlayerNear(game, x, y) {
  game.player.x = x;
  game.player.y = y;
  game.player.vx = 0;
  game.player.vy = 0;
}

function addWisps(game, positions) {
  for (const [x, y, kind] of positions) {
    game.creatures.wisps.push({
      x, y, hp: 2, phase: 0.7, size: 1.1, attackCd: 0, trappedT: 0,
      flicker: 1, kind: kind || 'wisp',
    });
  }
}

function buildDemoCamp(game) {
  // A lived-in camp: hut, two fires, a trap, stocked inventory.
  const cx = game.world.lighthouse.x + 60;
  const cy = game.world.lighthouse.y + 190;
  addItem(game.player, 'wood', 30);
  addItem(game.player, 'stone', 20);
  addItem(game.player, 'berry', 8);
  addItem(game.player, 'fish', 4);
  game.player.inv.spear = 1;
  game.player.inv.torch = 2;
  const fire = game.structures.fires[0];
  placeBuild(game.player, game.structures, RECIPES[1], cx + 190, cy + 40); // hut
  placeBuild(game.player, game.structures, RECIPES[0], cx - 170, cy + 60); // 2nd fire
  placeBuild(game.player, game.structures, RECIPES[2], cx + 40, cy + 150); // trap
  return { cx, cy, fire };
}

export function setupShots(game, shot) {
  const world = game.world;
  const rng = makeRng(99);
  game.titleT = 0; // no title card in screenshots
  game.toastT = 0;
  world.weatherT = 999; // freeze the staged weather for the shot

  if (shot === 'day') {
    // Mid-morning: the keeper chops a pine beside the burning campfire,
    // the lighthouse behind them, HUD complete.
    world.time = 0.16;
    world.weather = 'clear';
    world.rain = 0;
    world.rainTarget = 0;
    const camp = buildDemoCamp(game);
    const tree = nearestTreeTo(game, camp.cx, camp.cy);
    putPlayerNear(game, tree.x + 52, tree.y + 18);
    game.player.swing = 0.3;
    game.player.face = -1;
    game.toast = 'Chopped pine — +3 Wood';
    game.toastT = 3;
  } else if (shot === 'night') {
    // Deep night: three wisps close in on the fire's glow, one brute
    // among them; the keeper stands in the light, spear ready.
    world.time = 0.72;
    world.weather = 'clear';
    world.rain = 0;
    world.rainTarget = 0;
    const camp = buildDemoCamp(game);
    putPlayerNear(game, camp.cx + 30, camp.cy + 10);
    game.player.face = 1;
    game.player.inv.spear = 1;
    addWisps(game, [
      [camp.cx + 260, camp.cy - 60, 'wisp'],
      [camp.cx + 300, camp.cy + 90, 'wisp'],
      [camp.cx + 210, camp.cy + 170, 'brute'],
      [camp.cx - 250, camp.cy - 120, 'wisp'],
    ]);
    game.toast = 'Night falls — stay in the light!';
    game.toastT = 3;
  } else if (shot === 'build') {
    // Golden afternoon: hut and trap already built, the build menu open
    // over the camp so every recipe and cost is visible.
    world.time = 0.38;
    world.weather = 'clear';
    world.rain = 0;
    world.rainTarget = 0;
    const camp = buildDemoCamp(game);
    putPlayerNear(game, camp.cx - 60, camp.cy + 90);
    game.buildOpen = true;
    game.buildSel = 1;
    game.toast = 'Built a hut — fires nearby are rain-proof';
    game.toastT = 3;
  } else if (shot === 'storm') {
    // A storm night: heavy rain, a wisp caught in the snare, the keeper
    // mid-swing with the spear while the fire fights the rain.
    world.time = 0.66;
    world.weather = 'storm';
    world.weatherT = 999;
    world.rain = 1;
    world.rainTarget = 1;
    const camp = buildDemoCamp(game);
    putPlayerNear(game, camp.cx + 40, camp.cy - 10);
    game.player.swing = 0.3;
    game.player.face = 1;
    game.player.inv.spear = 1;
    const wisp = {
      x: camp.cx + 130, y: camp.cy + 40, hp: 1, phase: 0.7, size: 1.1,
      attackCd: 0, trappedT: 5, flicker: 1, kind: 'wisp',
    };
    game.creatures.wisps.push(wisp);
    game.structures.traps[0].sprung = true;
    game.structures.traps[0].caught = wisp;
    addWisps(game, [[camp.cx + 320, camp.cy - 100, 'wisp']]);
    game.toast = '⛈️ STORM — the fire is dying!';
    game.toastT = 3;
  }
  void rng;
  game.wasNight = isNight(world); // don't let the dusk warning overwrite the staged toast
  // Let the loop paint a few frames, then declare the shot ready.
  let frames = 0;
  const wait = () => {
    frames++;
    if (frames >= 5) {
      window.__shotReady = true;
      return;
    }
    requestAnimationFrame(wait);
  };
  requestAnimationFrame(wait);
}
