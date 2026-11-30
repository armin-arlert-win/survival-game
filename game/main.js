// main.js — ASHEN TIDE: the game loop and the state that ties the modules
// together. One frame is always: read input, update the world, then draw
// it. Nothing here draws or plays sound itself; it asks render.js and
// audio.js to do that.

import { makeWorld, updateWorld, isNight, daylight, makeRng, dist, WORLD_W, WORLD_H } from './world.js';
import { makePlayer, updatePlayer, addItem, hurtPlayer, isDead, eatSelected } from './player.js';
import { nearestNode, nearestFish, gatherSwing, catchFish, dawnRegrow, makeFloaters, addFloater, updateFloaters } from './items.js';
import { makeCreatures, updateCreatures, spearSwing, torchShove } from './creatures.js';
import { RECIPES, canCraft, makeStructures, placeBuild, updateFires, nearestFire, relightFire, cookFish, fireRoofed } from './craft.js';
import { makeInput, attachInput, pressed, consumePress } from './input.js';
import { makeAudio } from './audio.js';
import { render } from './render.js';
import { setupShots } from './shots.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

export function makeGame(seed) {
  const world = makeWorld(seed);
  const player = makePlayer(world);
  const structures = makeStructures();
  const creatures = makeCreatures();
  const rng = makeRng(seed * 7919 + 13);
  // The keeper starts the game with one campfire already burning by the
  // lighthouse — the first night is survivable, the second is earned.
  structures.fires.push({
    kind: 'campfire', x: world.lighthouse.x + 60, y: world.lighthouse.y + 190,
    lit: true, fuel: 100, glowR: 230, flicker: 0,
  });
  return {
    world, player, structures, creatures, rng,
    input: makeInput(),
    audio: makeAudio(),
    floaters: makeFloaters(),
    RECIPES,
    canCraftNow(recipe) {
      const nearFire = nearestFire(structures, player.x, player.y, 130) !== null;
      return canCraft(player, recipe, nearFire);
    },
    buildOpen: false,
    buildSel: 0,
    toast: '',
    toastT: 0,
    objective: 'Gather wood & stone before dusk',
    over: false,
    titleT: 3.5,
    wasNight: false,
    wasDay: 1,
    elapsed: 0,
    shots: 0,
  };
}

function toast(game, text) {
  game.toast = text;
  game.toastT = 3;
}

function setObjective(game) {
  const { world, player, structures } = game;
  if (isDead(player)) return;
  if (isNight(world)) {
    game.objective = game.creatures.wisps.length > 0
      ? 'Survive the night — stay in the light!'
      : 'Night falls — keep the fire lit';
  } else if ((player.inv.wood ?? 0) < 3 || (player.inv.stone ?? 0) < 2) {
    game.objective = 'Gather wood & stone before dusk';
  } else if (!structures.fires.some((f) => f.kind === 'hut')) {
    game.objective = 'Build a hut — rain kills open fires';
  } else if ((player.inv.spear ?? 0) < 1) {
    game.objective = 'Craft a spear for the night';
  } else {
    game.objective = 'Stock food — cook fish at the fire';
  }
}

function doAction(game) {
  const { player, world, structures, creatures, audio } = game;
  if (player.swing > 0 || game.over) return;
  player.swing = 0.38;
  player.swingKind = 'gather';
  // 1. A wisp in reach is always the priority: attack it.
  const hasSpear = (player.inv.spear ?? 0) > 0;
  if (hasSpear) {
    const killed = spearSwing(creatures, player);
    if (killed.length > 0) {
      audio.kill();
      addFloater(game.floaters, player.x + player.face * 40, player.y - 30, 'Wisp slain! +1', '#b78cff');
      game.shots += killed.length;
      return;
    }
    // A spear swing with no wisp in reach falls through to gathering:
    // the same swing can chop, mine or pick.
  }
  // 2. A torch shoves wisps back out of the glow.
  if (!hasSpear && (player.inv.torch ?? 0) > 0) {
    const shoved = torchShove(creatures, player);
    if (shoved > 0) {
      audio.hit();
      addFloater(game.floaters, player.x, player.y - 34, 'Shoved back!', '#ffb84d');
      return;
    }
  }
  // 3. Fish in the pond, when the keeper stands at the water's edge.
  const fish = nearestFish(world, player.x, player.y);
  if (fish) {
    const got = catchFish(world, fish.fish);
    addItem(player, got.key, got.n);
    addFloater(game.floaters, player.x, player.y - 34, got.label, '#7ec8e3');
    audio.pickup();
    return;
  }
  // 4. Chop, mine or pick the nearest node.
  const target = nearestNode(world, player.x, player.y);
  if (target) {
    const result = gatherSwing(world, target);
    audio.chop();
    if (result.got) {
      addItem(player, result.got.key, result.got.n);
      addFloater(game.floaters, target.node.x, target.node.y - 30, result.got.label, '#ffe98a');
      audio.pickup();
    }
    return;
  }
  // 5. Nothing in reach — the swing whiffs, softly.
  audio.hit();
}

function doInteract(game) {
  const { player, world, structures, audio } = game;
  if (game.over) return;
  // Relight a dead fire first — one wood, standing close.
  const dead = structures.fires.find(
    (f) => f.kind === 'campfire' && !f.lit && dist(player.x, player.y, f.x, f.y) < 90,
  );
  if (dead) {
    if (relightFire(player, dead)) {
      toast(game, 'Fire relit — the dark backs off');
      audio.fire();
      addFloater(game.floaters, dead.x, dead.y - 40, 'Fire lit!', '#ffb84d');
    } else {
      toast(game, 'Need 1 wood to relight the fire');
    }
    return;
  }
  // Cook on a lit fire.
  const cooked = cookFish(player, structures);
  if (cooked) {
    toast(game, `Ate ${cooked.food} (+${cooked.gain} hunger)`);
    audio.eat();
    return;
  }
  // Stoking a lit fire with wood tops up its fuel.
  const fire = nearestFire(structures, player.x, player.y, 90);
  if (fire && (player.inv.wood ?? 0) > 0) {
    player.inv.wood -= 1;
    fire.fuel = Math.min(100, fire.fuel + 35);
    toast(game, 'Stoked the fire (+fuel)');
    audio.fire();
    return;
  }
  toast(game, 'Nothing to use here — gather first');
}

function doBuild(game) {
  const { player, structures, audio } = game;
  const recipe = RECIPES[game.buildSel];
  if (!recipe) return;
  const nearFire = nearestFire(structures, player.x, player.y, 130) !== null;
  if (!canCraft(player, recipe, nearFire)) {
    toast(game, recipe.needsFire && !nearFire ? 'Cook fish at a lit fire' : 'Not enough materials');
    return;
  }
  const px = player.x + player.face * 70;
  const py = player.y + 30;
  const result = placeBuild(player, structures, recipe, px, py);
  toast(game, result.label);
  audio.craft();
  if (recipe.kind === 'campfire') audio.fire();
  if (recipe.kind === 'cook') {
    // Cooked directly: the recipe already ate the fish via placeBuild's cost.
    player.hunger = Math.min(player.maxHunger, player.hunger + 40);
    player.eatFlash = 0.6;
  }
  game.buildOpen = false;
}

export function update(game, dt) {
  const { world, player, structures, creatures, input, audio } = game;
  dt = Math.min(dt, 0.05);
  game.elapsed += dt;
  if (game.titleT > 0) game.titleT -= dt;
  if (game.toastT > 0) game.toastT -= dt;

  if (game.over) {
    if (pressed(input, 'action')) {
      // Restart handled by the page (reload with the same seed).
      window.location.reload();
    }
    return;
  }

  // Build menu input has priority over the world.
  if (pressed(input, 'build')) {
    game.buildOpen = !game.buildOpen;
    consumePress(input, 'KeyB');
  }
  if (game.buildOpen) {
    if (input.action) {
      doBuild(game);
      consumePress(input, 'Space');
      consumePress(input, 'Mouse');
    }
    return;
  }

  if (pressed(input, 'interact')) {
    doInteract(game);
    consumePress(input, 'KeyE');
  }
  if (pressed(input, 'eat')) {
    const eaten = eatSelected(player);
    if (eaten) {
      toast(game, `Ate ${eaten.food} (+${eaten.gain} hunger)`);
      audio.eat();
    }
    consumePress(input, 'KeyQ');
  }
  if (input.action && player.swing <= 0) doAction(game);

  const nearFire = nearestFire(structures, player.x, player.y, 200) !== null;
  updatePlayer(player, world, input, dt, nearFire);
  updateWorld(world, dt);
  updateFires(structures, world, dt);
  updateFloaters(game.floaters, dt);

  // Dawn: the world refruits; dusk: warn the keeper.
  if (world.day !== game.wasDay) {
    game.wasDay = world.day;
    dawnRegrow(world);
    toast(game, `Day ${world.day} — the bushes fruit again`);
    audio.dawn();
  }
  const night = isNight(world);
  if (night && !game.wasNight) {
    toast(game, 'Night falls — wisps are coming. Stay in the light!');
    audio.wisp();
  }
  game.wasNight = night;

  // Rain ambience, throttled.
  if (world.rain > 0.4 && Math.random() < dt * 0.5) audio.rain();

  const result = updateCreatures(creatures, world, player, structures.fires, structures.traps, dt, game.rng);
  if (result.hit) {
    const dead = hurtPlayer(player, result.dmg);
    audio.hurt();
    addFloater(game.floaters, player.x, player.y - 40, `-${result.dmg}`, '#ff6a6a');
    if (dead) {
      game.over = true;
      toast(game, 'The tide took you…');
    }
  }
  setObjective(game);
}

export function boot(canvas) {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || '1');
  const game = makeGame(seed);
  const ctx = canvas.getContext('2d');
  game.canvas = canvas;
  attachInput(game.input, canvas, (i) => {
    game.player.selected = i;
  });
  canvas.addEventListener('click', () => game.audio.unlock());
  window.addEventListener('keydown', () => game.audio.unlock(), { once: true });

  // Screenshot driver: ?shot=day|night|build|storm stages a fixed scene
  // and reports readiness through window.__shotReady.
  const shot = params.get('shot');
  if (shot) setupShots(game, shot);

  let last = performance.now();
  const frame = (now) => {
    const dt = (now - last) / 1000;
    last = now;
    update(game, dt);
    render(ctx, game);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  // Debug/testing handle: the smoke test drives the game through this.
  window.__ashen = { game, update, doAction, doInteract, doBuild };
  return game;
}
