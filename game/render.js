// render.js — everything the player sees, drawn on one canvas.
//
// The world is drawn in layers: ground and water, the lighthouse and the
// pond, resources and structures, creatures and the keeper, then the light
// — at night a darkness overlay is cut open around every flame — then
// weather, then the HUD. The HUD is drawn in screen space so it stays
// readable whatever the camera does.

import { WORLD_W, WORLD_H, daylight, timeLabel, isNight } from './world.js';
import { SLOT_DEFS } from './player.js';

const VIEW_W = 1280;
const VIEW_H = 720;

function skyColors(world) {
  const day = daylight(world);
  if (day > 0.75) return { top: '#7ec8e3', bot: '#cfeecb', fog: 'rgba(255,255,255,0)' };
  if (day > 0.25) return { top: '#f2a65e', bot: '#f7d9a0', fog: 'rgba(242,166,94,0.08)' };
  if (day > 0.02) return { top: '#3b3f6b', bot: '#b0705a', fog: 'rgba(59,63,107,0.12)' };
  return { top: '#0b1026', bot: '#1c2340', fog: 'rgba(11,16,38,0.25)' };
}

function groundColor(world) {
  const day = daylight(world);
  if (day > 0.5) return '#5d8a4a';
  if (day > 0.1) return '#6d7a44';
  return '#2e4034';
}

function drawGround(ctx, world, cam) {
  const sky = skyColors(world);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, sky.top);
  g.addColorStop(1, sky.bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // The island, seen from above: grass with a sandy ring and the sea.
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  ctx.fillStyle = '#2f6f8f';
  ctx.fillRect(-80, -80, WORLD_W + 160, WORLD_H + 160);
  ctx.fillStyle = groundColor(world);
  ctx.beginPath();
  ctx.ellipse(WORLD_W / 2, WORLD_H / 2, WORLD_W / 2 - 30, WORLD_H / 2 - 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9c48a';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.ellipse(WORLD_W / 2, WORLD_H / 2, WORLD_W / 2 - 44, WORLD_H / 2 - 44, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Grass tufts for texture.
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 260; i++) {
    const x = ((i * 397) % WORLD_W) + 20;
    const y = ((i * 613) % WORLD_H) + 20;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 4, y - 7);
    ctx.moveTo(x + 8, y);
    ctx.lineTo(x + 10, y - 6);
    ctx.stroke();
  }
  // The pond.
  ctx.fillStyle = isNight(world) ? '#16283f' : '#4fa3c4';
  ctx.beginPath();
  ctx.arc(world.pond.x, world.pond.y, world.pond.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9c48a';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.restore();
}

function drawLighthouse(ctx, world, cam) {
  const { x, y } = world.lighthouse;
  const night = isNight(world);
  ctx.save();
  ctx.translate(x - cam.x, y - cam.y);
  ctx.fillStyle = '#e8e2d2';
  ctx.fillRect(-26, -70, 52, 110);
  ctx.fillStyle = '#b3402e';
  ctx.fillRect(-26, -46, 52, 20);
  ctx.fillRect(-26, -6, 52, 20);
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(-20, -92, 40, 26);
  ctx.fillStyle = night ? '#ffe98a' : '#ffd76a';
  ctx.fillRect(-14, -88, 28, 16);
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(-34, 40, 68, 10);
  // "LIGHTHOUSE" label so the landmark reads at a glance.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LIGHTHOUSE', 0, -104);
  ctx.restore();
}

function drawTree(ctx, t, world, cam) {
  const x = t.x - cam.x;
  const y = t.y - cam.y;
  const sway = Math.sin(performance.now() / 900 + t.sway) * 2;
  const s = t.size;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(-5 * s, -6 * s, 10 * s, 22 * s);
  ctx.fillStyle = world.time >= 0.5 ? '#1d3a24' : '#2e6b34';
  ctx.beginPath();
  ctx.moveTo(-30 * s + sway, 0);
  ctx.lineTo(sway, -58 * s);
  ctx.lineTo(30 * s + sway, 0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-22 * s + sway, -26 * s);
  ctx.lineTo(sway, -72 * s);
  ctx.lineTo(22 * s + sway, -26 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRock(ctx, r, cam) {
  ctx.save();
  ctx.translate(r.x - cam.x, r.y - cam.y);
  ctx.rotate(r.rot);
  ctx.fillStyle = '#8d8d94';
  ctx.beginPath();
  ctx.moveTo(-22 * r.size, 8 * r.size);
  ctx.lineTo(-14 * r.size, -16 * r.size);
  ctx.lineTo(10 * r.size, -18 * r.size);
  ctx.lineTo(24 * r.size, 4 * r.size);
  ctx.lineTo(12 * r.size, 14 * r.size);
  ctx.lineTo(-12 * r.size, 14 * r.size);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(-14 * r.size, -16 * r.size);
  ctx.lineTo(10 * r.size, -18 * r.size);
  ctx.lineTo(2 * r.size, -4 * r.size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBush(ctx, b, cam) {
  ctx.save();
  ctx.translate(b.x - cam.x, b.y - cam.y);
  ctx.fillStyle = '#3f7a33';
  ctx.beginPath();
  ctx.arc(-12, 4, 16 * b.size, 0, Math.PI * 2);
  ctx.arc(10, 0, 18 * b.size, 0, Math.PI * 2);
  ctx.arc(0, -12, 15 * b.size, 0, Math.PI * 2);
  ctx.fill();
  if (b.berries > 0) {
    ctx.fillStyle = '#7a4a9e';
    for (let i = 0; i < b.berries * 2; i++) {
      const a = i * 2.4;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 14, Math.sin(a) * 8 - 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFish(ctx, f, world, cam) {
  const x = f.x - cam.x;
  const y = f.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(Math.cos(f.a), -Math.sin(f.a)) * 0 + f.a);
  ctx.fillStyle = '#dfe9ee';
  ctx.beginPath();
  ctx.ellipse(0, 0, 12 * f.size, 5 * f.size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-10 * f.size, 0);
  ctx.lineTo(-18 * f.size, -6 * f.size);
  ctx.lineTo(-18 * f.size, 6 * f.size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFire(ctx, f, cam) {
  const x = f.x - cam.x;
  const y = f.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  if (f.kind === 'hut') {
    ctx.fillStyle = '#7a5a38';
    ctx.beginPath();
    ctx.moveTo(-52, 26);
    ctx.lineTo(0, -42);
    ctx.lineTo(52, 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d4429';
    ctx.fillRect(-34, -6, 68, 32);
    ctx.fillStyle = '#2c2118';
    ctx.fillRect(-12, 6, 24, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HUT', 0, -52);
    ctx.restore();
    return;
  }
  // Stone ring.
  ctx.fillStyle = '#8d8d94';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 26, Math.sin(a) * 20, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#4a3520';
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  if (f.lit) {
    const fl = 1 + Math.sin(f.flicker) * 0.12;
    const grad = ctx.createRadialGradient(0, -8, 2, 0, -8, 46 * fl);
    grad.addColorStop(0, 'rgba(255,220,120,0.95)');
    grad.addColorStop(0.5, 'rgba(255,140,50,0.75)');
    grad.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -8, 46 * fl, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffcf5e';
    ctx.beginPath();
    ctx.moveTo(0, -34 * fl);
    ctx.quadraticCurveTo(12, -8, 0, 4);
    ctx.quadraticCurveTo(-12, -8, 0, -34 * fl);
    ctx.fill();
    ctx.fillStyle = '#ff7b2a';
    ctx.beginPath();
    ctx.moveTo(0, -22 * fl);
    ctx.quadraticCurveTo(8, -6, 0, 4);
    ctx.quadraticCurveTo(-8, -6, 0, -22 * fl);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OUT — press E: relight (1 wood)', 0, -40);
  }
  ctx.restore();
}

function drawTrap(ctx, t, cam) {
  const x = t.x - cam.x;
  const y = t.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = t.sprung ? '#c0392b' : '#8a6a3b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(20, 0);
  ctx.moveTo(0, -20);
  ctx.lineTo(0, 20);
  ctx.stroke();
  if (t.caught) {
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CAUGHT!', 0, -28);
  }
  ctx.restore();
}

function drawWisp(ctx, w, cam) {
  const x = w.x - cam.x;
  const y = w.y - cam.y;
  const bob = Math.sin(w.phase) * 5;
  const alpha = 0.65 + Math.sin(w.flicker * 6) * 0.2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.globalAlpha = alpha;
  const s = w.size * (w.kind === 'brute' ? 1.5 : 1);
  const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 34 * s);
  grad.addColorStop(0, 'rgba(40,16,80,0.95)');
  grad.addColorStop(0.7, 'rgba(20,8,40,0.8)');
  grad.addColorStop(1, 'rgba(20,8,40,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 34 * s, 0, Math.PI * 2);
  ctx.fill();
  // Two glowing eyes — the only thing that reads in the dark.
  ctx.fillStyle = w.kind === 'brute' ? '#ff4444' : '#b78cff';
  ctx.beginPath();
  ctx.arc(-8 * s, -4, 4 * s, 0, Math.PI * 2);
  ctx.arc(8 * s, -4, 4 * s, 0, Math.PI * 2);
  ctx.fill();
  if (w.trappedT > 0) {
    ctx.strokeStyle = '#e8c85a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 24 * s, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer(ctx, player, cam, hasTorch) {
  const x = player.x - cam.x;
  const y = player.y - cam.y;
  const bob = player.moving ? Math.sin(player.steps) * 2 : 0;
  ctx.save();
  ctx.translate(x, y);
  if (player.hurtFlash > 0) {
    ctx.globalAlpha = 0.6 + Math.sin(player.hurtFlash * 30) * 0.3;
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.fillStyle = '#3a3f4a';
  const legSwing = player.moving ? Math.sin(player.steps) * 6 : 0;
  ctx.fillRect(-8, 2 + legSwing * 0.3, 6, 14);
  ctx.fillRect(2, 2 - legSwing * 0.3, 6, 14);
  // Coat.
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(-13, -16 + bob, 26, 22);
  ctx.fillStyle = '#8a6d14';
  ctx.fillRect(-13, 2 + bob, 26, 4);
  // Head + keeper's hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -22 + bob, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d4429';
  ctx.beginPath();
  ctx.arc(0, -24 + bob, 11, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-13, -26 + bob, 26, 4);
  // Lantern in hand, or a spear when swinging one.
  ctx.fillStyle = '#2c2c34';
  if (player.swing > 0) {
    ctx.save();
    ctx.rotate(player.face * -0.9);
    ctx.fillRect(player.face * 10 - 2, -30 + bob, 4, 44);
    ctx.fillStyle = '#cfd6dd';
    ctx.beginPath();
    ctx.moveTo(player.face * 10, -38 + bob);
    ctx.lineTo(player.face * 10 - 5, -28 + bob);
    ctx.lineTo(player.face * 10 + 5, -28 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    ctx.fillRect(player.face * 12 - 3, -12 + bob, 6, 10);
    ctx.fillStyle = hasTorch ? '#ffb84d' : '#ffe98a';
    ctx.beginPath();
    ctx.arc(player.face * 12, -7 + bob, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFloaters(ctx, floaters, cam) {
  ctx.save();
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / f.life);
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 3;
    const x = f.x - cam.x;
    const y = f.y - cam.y;
    ctx.strokeText(f.text, x, y);
    ctx.fillText(f.text, x, y);
  }
  ctx.restore();
}

// Night darkness, punched open around every light. The darkness lives on
// an offscreen canvas so the holes reveal the world beneath instead of
// erasing it.
let nightCanvas = null;
function drawNight(ctx, world, structures, player, cam) {
  const day = daylight(world);
  if (day > 0.12) return;
  if (!nightCanvas) {
    nightCanvas = document.createElement('canvas');
    nightCanvas.width = VIEW_W;
    nightCanvas.height = VIEW_H;
  }
  const nctx = nightCanvas.getContext('2d');
  const dark = 0.72 * (1 - day / 0.12);
  nctx.clearRect(0, 0, VIEW_W, VIEW_H);
  nctx.globalCompositeOperation = 'source-over';
  nctx.fillStyle = `rgba(6,8,26,${dark})`;
  nctx.fillRect(0, 0, VIEW_W, VIEW_H);
  nctx.globalCompositeOperation = 'destination-out';
  const hole = (wx, wy, r) => {
    const g = nctx.createRadialGradient(wx - cam.x, wy - cam.y, 4, wx - cam.x, wy - cam.y, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    nctx.fillStyle = g;
    nctx.beginPath();
    nctx.arc(wx - cam.x, wy - cam.y, r, 0, Math.PI * 2);
    nctx.fill();
  };
  for (const f of structures.fires) {
    if (f.kind === 'campfire' && f.lit) hole(f.x, f.y, f.glowR);
  }
  hole(player.x, player.y, 130);
  const { x, y } = world.lighthouse;
  hole(x, y, 190);
  ctx.drawImage(nightCanvas, 0, 0);
}

// The lighthouse beam sweeps after the darkness is laid down, so it stays
// visible at night instead of being swallowed by it.
function drawBeam(ctx, world, cam) {
  if (!isNight(world)) return;
  const { x, y } = world.lighthouse;
  const a = (performance.now() / 2400) % (Math.PI * 2);
  ctx.save();
  ctx.translate(x - cam.x, y - 92 - cam.y);
  ctx.rotate(a);
  const beam = ctx.createLinearGradient(0, 0, 560, 0);
  beam.addColorStop(0, 'rgba(255,244,180,0.4)');
  beam.addColorStop(1, 'rgba(255,244,180,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(560, -70);
  ctx.lineTo(560, 70);
  ctx.lineTo(0, 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRain(ctx, world) {
  if (world.rain < 0.05) return;
  ctx.save();
  ctx.strokeStyle = `rgba(180,200,230,${0.35 * world.rain})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  const drops = Math.floor(90 * world.rain);
  for (let i = 0; i < drops; i++) {
    const x = (i * 137.5 + performance.now() * 0.9) % (VIEW_W + 40) - 20;
    const y = (i * 89.3 + performance.now() * 1.7) % (VIEW_H + 40) - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 18);
  }
  ctx.stroke();
  if (world.weather === 'storm') {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.restore();
}

function drawClouds(ctx, world, cam) {
  ctx.save();
  ctx.fillStyle = world.weather === 'clear' ? 'rgba(255,255,255,0.45)' : 'rgba(60,60,80,0.55)';
  for (const c of world.clouds) {
    const x = c.x - cam.x * 0.4;
    const y = c.y - cam.y * 0.4;
    ctx.beginPath();
    ctx.ellipse(x, y, c.w / 2, c.h / 2, 0, 0, Math.PI * 2);
    ctx.ellipse(x + c.w / 4, y + 8, c.w / 3, c.h / 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, fill, label, icon) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${icon} ${label}`, x + 6, y + h - 4);
  ctx.restore();
}

function drawHUD(ctx, game) {
  const { world, player, creatures } = game;
  ctx.save();
  // Top-left: survival bars.
  bar(ctx, 18, 16, 240, 20, player.health / player.maxHealth,
    player.health < 30 ? '#e0392e' : '#4caf50', `${Math.ceil(player.health)}`, '❤️');
  bar(ctx, 18, 42, 240, 20, player.hunger / player.maxHunger,
    player.hunger < 30 ? '#e07b2a' : '#e8a13c', `${Math.ceil(player.hunger)}`, '🍖');
  // Top-center: day + clock.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(VIEW_W / 2 - 150, 14, 300, 46);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  const sun = world.time < 0.5 ? '☀️' : '🌙';
  ctx.fillText(`DAY ${world.day} — ${timeLabel(world)} ${sun}`, VIEW_W / 2, 34);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#ffd76a';
  const weather = world.weather === 'clear' ? 'Clear skies' : world.weather === 'rain' ? '🌧️ Rain — fires can die!' : '⛈️ STORM — get to shelter!';
  ctx.fillText(weather, VIEW_W / 2, 52);
  // Top-right: threat count + objective.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(VIEW_W - 268, 14, 250, 46);
  ctx.fillStyle = creatures.wisps.length > 0 ? '#ff8a8a' : '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(creatures.wisps.length > 0
    ? `👁️ ${creatures.wisps.length} shadow wisp${creatures.wisps.length > 1 ? 's' : ''} near!`
    : '👁️ No wisps — yet', VIEW_W - 30, 34);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '13px sans-serif';
  ctx.fillText(game.objective, VIEW_W - 30, 52);
  // Bottom: hotbar.
  const slotW = 74;
  const totalW = slotW * SLOT_DEFS.length + 10 * (SLOT_DEFS.length - 1);
  let x = (VIEW_W - totalW) / 2;
  const y = VIEW_H - 88;
  SLOT_DEFS.forEach((slot, i) => {
    const count = player.inv[slot.key] ?? 0;
    const sel = i === player.selected;
    ctx.fillStyle = sel ? 'rgba(255,215,106,0.95)' : 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - 2, y - 2, slotW + 4, 56);
    ctx.fillStyle = sel ? '#ffe98a' : 'rgba(20,20,30,0.9)';
    ctx.fillRect(x, y, slotW, 52);
    ctx.fillStyle = sel ? '#2c2118' : '#fff';
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(slot.icon, x + slotW / 2, y + 24);
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(slot.name, x + slotW / 2, y + 42);
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`×${count}`, x + slotW - 6, y + 16);
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = sel ? '#2c2118' : '#aaa';
    ctx.fillText(`[${i + 1}]`, x + 5, y + 16);
    x += slotW + 10;
  });
  // Controls hint.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(18, VIEW_H - 30, 560, 20);
  ctx.fillStyle = '#eee';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD move · Click/Space gather & attack · E interact · Q eat · B build menu · 1–5 hotbar', 24, VIEW_H - 16);
  // Toast message.
  if (game.toastT > 0) {
    ctx.globalAlpha = Math.min(1, game.toastT);
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    const tw = ctx.measureText(game.toast).width + 28;
    ctx.fillRect((VIEW_W - tw) / 2, 76, tw, 30);
    ctx.fillStyle = '#ffe98a';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.toast, VIEW_W / 2, 96);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawBuildMenu(ctx, game) {
  if (!game.buildOpen) return;
  const { RECIPES } = game;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 560;
  const h = 92 + RECIPES.length * 62;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = '#1e2433';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#e8c85a';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#ffe98a';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🔨 BUILD & CRAFT  (B to close)', VIEW_W / 2, y + 34);
  ctx.fillStyle = '#aaa';
  ctx.font = '13px sans-serif';
  ctx.fillText('Click a recipe — wood for fire is wood not spent on a spear.', VIEW_W / 2, y + 56);
  RECIPES.forEach((r, i) => {
    const ry = y + 72 + i * 62;
    const ok = game.canCraftNow(r);
    ctx.fillStyle = i === game.buildSel ? 'rgba(255,215,106,0.18)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(x + 12, ry, w - 24, 54);
    ctx.fillStyle = ok ? '#fff' : '#888';
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(r.icon, x + 26, ry + 34);
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(r.name, x + 62, ry + 24);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = ok ? '#cfe8ff' : '#777';
    ctx.fillText(r.desc, x + 62, ry + 44);
    ctx.textAlign = 'right';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = ok ? '#8fe08a' : '#e07b6a';
    const cost = Object.entries(r.cost).map(([k, n]) => `${n} ${k}`).join(' + ');
    ctx.fillText(ok ? `✓ ${cost}` : `✗ ${cost}`, x + w - 26, ry + 32);
  });
  ctx.restore();
}

function drawTitle(ctx, game) {
  if (!game.titleT || game.titleT <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, game.titleT);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 180, VIEW_W, 120);
  ctx.fillStyle = '#ffe98a';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('ASHEN TIDE', VIEW_W / 2, 240);
  ctx.fillStyle = '#fff';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Keep the lighthouse. Keep the fire. Survive the night.', VIEW_W / 2, 274);
  ctx.restore();
}

function drawGameOver(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,0,0,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a8a';
  ctx.font = 'bold 48px Georgia, serif';
  ctx.fillText('THE TIDE TOOK YOU', VIEW_W / 2, 320);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText(`You survived ${game.world.day - 1} night${game.world.day - 1 === 1 ? '' : 's'} — the lighthouse keeps burning without you.`, VIEW_W / 2, 360);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('Press R to try again', VIEW_W / 2, 400);
  ctx.restore();
}

export function render(ctx, game) {
  const { world, player, structures, creatures } = game;
  const cam = {
    x: Math.max(0, Math.min(WORLD_W - VIEW_W, player.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(WORLD_H - VIEW_H, player.y - VIEW_H / 2)),
  };
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawGround(ctx, world, cam);
  drawClouds(ctx, world, cam);
  drawLighthouse(ctx, world, cam);
  for (const s of world.stumps) {
    ctx.fillStyle = '#6b4a2a';
    ctx.beginPath();
    ctx.arc(s.x - cam.x, s.y - cam.y, 12 * s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const b of world.bushes) drawBush(ctx, b, cam);
  for (const r of world.rocks) drawRock(ctx, r, cam);
  for (const t of world.trees) drawTree(ctx, t, world, cam);
  for (const f of world.fish) drawFish(ctx, f, world, cam);
  for (const f of structures.fires) drawFire(ctx, f, cam);
  for (const t of structures.traps) drawTrap(ctx, t, cam);
  for (const w of creatures.wisps) drawWisp(ctx, w, cam);
  drawPlayer(ctx, player, cam, (player.inv.torch ?? 0) > 0);
  drawFloaters(ctx, game.floaters, cam);
  drawNight(ctx, world, structures, player, cam);
  drawBeam(ctx, world, cam);
  drawRain(ctx, world);
  drawTitle(ctx, game);
  drawHUD(ctx, game);
  drawBuildMenu(ctx, game);
  if (game.over) drawGameOver(ctx, game);
}
