// Ember Isle render: everything the eye sees. The ground is painted once
// to an offscreen canvas; each frame draws the living things, the light,
// the weather and a HUD drawn in the same hand-painted style.

import { LIGHT_FIRE, LIGHT_PLAYER_NIGHT, LIGHT_SHELTER, LIGHT_TORCH, PALETTE, RECIPES } from './config.js';
import { clamp, mulberry32 } from './random.js';
import { isBeach, isLand } from './world.js';

const FONT = "'Trebuchet MS', 'Segoe UI', Verdana, sans-serif";

let lightCanvas = null;
let lightCtx = null;

// World point -> screen point. The cover shot zooms the camera 1.3x, so
// anything drawn outside the world transform (light, prompt pill,
// fireflies) must map through the zoom; at zoom 1 this is the identity.
function toScreen(game, wx, wy) {
  const zoom = game.zoom || 1;
  const cx = game.view.w / 2;
  const cy = game.view.h / 2;
  return { x: cx + zoom * (wx - game.camera.x - cx), y: cy + zoom * (wy - game.camera.y - cy) };
}

export function buildGroundCanvas(world) {
  const canvas = document.createElement('canvas');
  canvas.width = 2400;
  canvas.height = 1800;
  const c = canvas.getContext('2d');
  const water = c.createRadialGradient(1200, 900, 300, 1200, 900, 1600);
  water.addColorStop(0, PALETTE.waterShallow);
  water.addColorStop(1, PALETTE.waterDeep);
  c.fillStyle = water;
  c.fillRect(0, 0, 2400, 1800);

  c.save();
  c.beginPath();
  c.ellipse(1200, 900, 1020 + 52, 740 + 38, 0, 0, Math.PI * 2);
  c.fillStyle = PALETTE.sand;
  c.fill();
  c.beginPath();
  c.ellipse(1200, 900, 1020, 740, 0, 0, Math.PI * 2);
  c.fillStyle = PALETTE.grass;
  c.fill();
  c.restore();

  const rng = mulberry32(world.seed + 77);
  for (let i = 0; i < 220; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng());
    const x = 1200 + Math.cos(a) * 1020 * r;
    const y = 900 + Math.sin(a) * 740 * r;
    if (!isLand(x, y)) continue;
    const rad = 26 + rng() * 70;
    const shade = rng() < 0.5 ? PALETTE.grassDark : PALETTE.grassLight;
    const g = c.createRadialGradient(x, y, rad * 0.1, x, y, rad);
    g.addColorStop(0, shade);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = 0.16 + rng() * 0.22;
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x, y, rad, rad * (0.6 + rng() * 0.3), rng() * Math.PI, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
  for (const f of world.flowers) {
    c.fillStyle = f.color;
    c.beginPath();
    c.arc(f.x, f.y, f.s, 0, Math.PI * 2);
    c.fill();
  }
  for (const p of world.pebbles) {
    c.fillStyle = '#b89a68';
    c.beginPath();
    c.arc(p.x, p.y, p.s, 0, Math.PI * 2);
    c.fill();
  }
  for (let i = 0; i < 120; i++) {
    const a = rng() * Math.PI * 2;
    const x = 1200 + Math.cos(a) * (1020 + rng() * 46);
    const y = 900 + Math.sin(a) * (740 + rng() * 32);
    c.fillStyle = PALETTE.sandDark;
    c.globalAlpha = 0.4;
    c.beginPath();
    c.arc(x, y, 1.5 + rng() * 3, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
  return canvas;
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function drawHeart(c, x, y, s, color) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y + s * 0.9);
  c.bezierCurveTo(x - s, y, x - s * 0.5, y - s * 0.9, x, y - s * 0.25);
  c.bezierCurveTo(x + s * 0.5, y - s * 0.9, x + s, y, x, y + s * 0.9);
  c.fill();
}

function drawBerryIcon(c, x, y, s) {
  c.fillStyle = '#c0392b';
  c.beginPath();
  c.arc(x - s * 0.35, y + s * 0.2, s * 0.45, 0, Math.PI * 2);
  c.arc(x + s * 0.4, y + s * 0.25, s * 0.4, 0, Math.PI * 2);
  c.arc(x, y - s * 0.3, s * 0.45, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#5d9b4a';
  c.fillRect(x - 1, y - s * 1.1, 2, s * 0.7);
}

function drawTree(c, r, time) {
  const sway = Math.sin(time * 0.9 + r.phase) * 2.5;
  c.save();
  c.translate(r.x, r.y);
  c.fillStyle = 'rgba(0,0,0,0.18)';
  c.beginPath();
  c.ellipse(0, 10, 20, 7, 0, 0, Math.PI * 2);
  c.fill();
  if (r.variant === 'palm') {
    c.strokeStyle = '#7a5230';
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(0, 8);
    c.quadraticCurveTo(4 + sway, -18, 8 + sway, -34);
    c.stroke();
    c.strokeStyle = PALETTE.palm;
    c.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI * 0.9 + (i / 5) * Math.PI * 0.8;
      c.beginPath();
      c.moveTo(8 + sway, -34);
      c.quadraticCurveTo(8 + sway + Math.cos(a) * 22, -34 + Math.sin(a) * 14, 8 + sway + Math.cos(a) * 34, -34 + Math.sin(a) * 26);
      c.stroke();
    }
    c.fillStyle = '#8a5a33';
    c.beginPath();
    c.arc(6 + sway, -30, 4, 0, Math.PI * 2);
    c.arc(12 + sway, -28, 4, 0, Math.PI * 2);
    c.fill();
  } else {
    c.fillStyle = '#6b4a2a';
    c.fillRect(-3, -6, 6, 16);
    c.fillStyle = PALETTE.pine;
    for (let i = 0; i < 3; i++) {
      const w = 34 - i * 9;
      const y = -6 - i * 16;
      c.beginPath();
      c.moveTo(sway * (i + 1) * 0.3, y - 18);
      c.lineTo(-w / 2, y + 8);
      c.lineTo(w / 2, y + 8);
      c.closePath();
      c.fill();
    }
    c.fillStyle = PALETTE.pineDark;
    c.beginPath();
    c.moveTo(sway * 0.9, -56);
    c.lineTo(-8, -32);
    c.lineTo(8, -32);
    c.closePath();
    c.fill();
  }
  c.restore();
}

function drawRock(c, r) {
  c.save();
  c.translate(r.x, r.y);
  c.fillStyle = 'rgba(0,0,0,0.18)';
  c.beginPath();
  c.ellipse(0, 8, 20, 6, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = PALETTE.rock;
  c.beginPath();
  if (r.variant === 'tall') {
    c.moveTo(-14, 8);
    c.lineTo(-10, -16);
    c.lineTo(2, -22);
    c.lineTo(14, -6);
    c.lineTo(12, 8);
  } else if (r.variant === 'flat') {
    c.moveTo(-22, 6);
    c.lineTo(-16, -6);
    c.lineTo(14, -8);
    c.lineTo(22, 4);
    c.lineTo(10, 8);
  } else {
    c.moveTo(-18, 8);
    c.lineTo(-14, -10);
    c.lineTo(4, -16);
    c.lineTo(18, -2);
    c.lineTo(14, 8);
  }
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.25)';
  c.beginPath();
  c.ellipse(-4, -8, 8, 4, -0.4, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawBush(c, r, time) {
  c.save();
  c.translate(r.x, r.y);
  c.fillStyle = 'rgba(0,0,0,0.15)';
  c.beginPath();
  c.ellipse(0, 8, 18, 6, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#3f7d33';
  c.beginPath();
  c.arc(-8, -2, 10, 0, Math.PI * 2);
  c.arc(6, -6, 11, 0, Math.PI * 2);
  c.arc(10, 2, 8, 0, Math.PI * 2);
  c.fill();
  if (r.berries > 0) {
    c.fillStyle = PALETTE.berry;
    const sway = Math.sin(time * 1.4 + r.phase) * 1.5;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(-10 + i * 9 + sway, -4 + (i % 2) * 5, 3.2, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}

function drawGrassTuft(c, r, time) {
  const sway = Math.sin(time * 1.6 + r.phase) * 2;
  c.strokeStyle = '#7fae62';
  c.lineWidth = 2;
  c.beginPath();
  for (let i = -1; i <= 1; i++) {
    c.moveTo(r.x + i * 5, r.y + 4);
    c.quadraticCurveTo(r.x + i * 5 + sway, r.y - 6, r.x + i * 7 + sway * 1.4, r.y - 12);
  }
  c.stroke();
}

function drawDriftwood(c, r) {
  c.save();
  c.translate(r.x, r.y);
  c.rotate(0.5);
  c.strokeStyle = '#a9805a';
  c.lineWidth = 6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-16, 0);
  c.quadraticCurveTo(0, -6, 16, 2);
  c.stroke();
  c.strokeStyle = '#8a6a44';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-4, -2);
  c.lineTo(2, -12);
  c.stroke();
  c.restore();
}

function drawCampfire(c, s, time) {
  c.save();
  c.translate(s.x, s.y);
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath();
  c.ellipse(0, 10, 24, 8, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = PALETTE.rockDark;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    c.beginPath();
    c.arc(Math.cos(a) * 20, Math.sin(a) * 12 + 4, 5, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = '#6b4a2a';
  c.lineWidth = 5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-12, 6);
  c.lineTo(12, -2);
  c.moveTo(12, 6);
  c.lineTo(-12, -2);
  c.stroke();
  const flick = 1 + Math.sin(time * 13 + s.x) * 0.12 + Math.sin(time * 29) * 0.08;
  c.fillStyle = PALETTE.fire;
  c.beginPath();
  c.moveTo(0, -26 * flick);
  c.quadraticCurveTo(10, -10, 7, 2);
  c.quadraticCurveTo(0, 8, -7, 2);
  c.quadraticCurveTo(-10, -10, 0, -26 * flick);
  c.fill();
  c.fillStyle = PALETTE.fireCore;
  c.beginPath();
  c.moveTo(0, -16 * flick);
  c.quadraticCurveTo(6, -6, 4, 2);
  c.quadraticCurveTo(0, 5, -4, 2);
  c.quadraticCurveTo(-6, -6, 0, -16 * flick);
  c.fill();
  c.restore();
}

function drawShelter(c, s) {
  c.save();
  c.translate(s.x, s.y);
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath();
  c.ellipse(0, 10, 30, 9, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#7a5230';
  c.lineWidth = 5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-26, 8);
  c.lineTo(0, -26);
  c.lineTo(26, 8);
  c.stroke();
  c.fillStyle = '#c9a86a';
  c.beginPath();
  c.moveTo(-26, 8);
  c.lineTo(0, -26);
  c.lineTo(26, 8);
  c.closePath();
  c.fill();
  c.fillStyle = '#a9884f';
  c.beginPath();
  c.moveTo(-26, 8);
  c.lineTo(0, -26);
  c.lineTo(0, 8);
  c.closePath();
  c.fill();
  c.fillStyle = '#3a2c1c';
  c.beginPath();
  c.moveTo(-9, 8);
  c.lineTo(0, -8);
  c.lineTo(9, 8);
  c.closePath();
  c.fill();
  c.restore();
}

function drawBoat(c, b, time) {
  const bob = Math.sin(time * 1.2) * 3;
  c.save();
  c.translate(b.x, b.y + bob);
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath();
  c.ellipse(0, 12, 34, 8, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#7a4a26';
  c.beginPath();
  c.moveTo(-34, 0);
  c.lineTo(34, 0);
  c.lineTo(24, 12);
  c.lineTo(-24, 12);
  c.closePath();
  c.fill();
  c.strokeStyle = '#5d3a1e';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, -44);
  c.stroke();
  c.fillStyle = '#f4ead0';
  c.beginPath();
  c.moveTo(0, -42);
  c.quadraticCurveTo(22, -28, 0, -8);
  c.closePath();
  c.fill();
  c.fillStyle = '#e86a92';
  c.beginPath();
  c.moveTo(0, -44);
  c.lineTo(16, -40);
  c.lineTo(0, -35);
  c.closePath();
  c.fill();
  c.restore();
}

function drawPlayer(c, game) {
  const p = game.player;
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : 0;
  c.save();
  c.translate(p.x, p.y);
  if (p.hurtTimer > 0 && Math.floor(game.time * 12) % 2 === 0) c.globalAlpha = 0.45;
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.beginPath();
  c.ellipse(0, 12, 15, 5, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#3f6fb5';
  c.beginPath();
  c.arc(0, 2 + bob * 0.4, 13, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#f0c8a0';
  c.beginPath();
  c.arc(0, -12 + bob * 0.4, 9, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#e3c98f';
  c.beginPath();
  c.ellipse(0, -15 + bob * 0.4, 13, 4.5, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(0, -17 + bob * 0.4, 6, Math.PI, 0);
  c.fill();
  c.fillStyle = '#2c2c2c';
  const ex = Math.cos(p.facing) * 3;
  const ey = Math.sin(p.facing) * 2;
  c.beginPath();
  c.arc(-3 + ex, -13 + ey + bob * 0.4, 1.4, 0, Math.PI * 2);
  c.arc(3 + ex, -13 + ey + bob * 0.4, 1.4, 0, Math.PI * 2);
  c.fill();
  // Held gear: a crafted spear rests in the hand, a lit torch burns beside it.
  const fx = Math.cos(p.facing);
  const fy = Math.sin(p.facing);
  const hx = fx * 12 - fy * 8;
  const hy = fy * 12 + fx * 8;
  if (p.inv.spear > 0 && !(p.swing > 0 && p.swingKind === 'spear')) {
    c.strokeStyle = '#8a5a33';
    c.lineWidth = 3.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(hx - fx * 8, hy - fy * 8);
    c.lineTo(hx + fx * 26, hy + fy * 26);
    c.stroke();
    c.fillStyle = '#c8ccd4';
    c.beginPath();
    c.moveTo(hx + fx * 26, hy + fy * 26);
    c.lineTo(hx + fx * 16 - fy * 4, hy + fy * 16 + fx * 4);
    c.lineTo(hx + fx * 16 + fy * 4, hy + fy * 16 - fx * 4);
    c.closePath();
    c.fill();
  }
  if (p.torchLit && p.inv.torch > 0) {
    const tx = -fx * 4 - fy * 14;
    const ty = -fy * 4 + fx * 14;
    c.strokeStyle = '#7a4a22';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(tx, ty + 8);
    c.lineTo(tx, ty - 6);
    c.stroke();
    c.fillStyle = '#ffb347';
    c.beginPath();
    c.arc(tx, ty - 10, 4.5 + Math.sin(game.time * 9) * 1, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffe08a';
    c.beginPath();
    c.arc(tx, ty - 9, 2.2, 0, Math.PI * 2);
    c.fill();
  }
  if (p.swing > 0 && p.swingKind === 'spear' && p.inv.spear > 0) {
    const a = p.facing + (0.3 - p.swing) * 6;
    c.strokeStyle = '#8a5a33';
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
    c.lineTo(Math.cos(a) * 44, Math.sin(a) * 44);
    c.stroke();
    c.fillStyle = '#c8ccd4';
    c.beginPath();
    c.moveTo(Math.cos(a) * 44, Math.sin(a) * 44);
    c.lineTo(Math.cos(a + 0.35) * 34, Math.sin(a + 0.35) * 34);
    c.lineTo(Math.cos(a - 0.35) * 34, Math.sin(a - 0.35) * 34);
    c.closePath();
    c.fill();
  }
  if (p.swing > 0 && p.swingKind !== 'spear') {
    c.strokeStyle = 'rgba(255,255,255,0.7)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 26, p.facing - 0.9, p.facing + 0.9);
    c.stroke();
  }
  c.restore();
}

function drawWolf(c, game, w) {
  if (w.fade <= 0) return;
  c.save();
  c.translate(w.x, w.y);
  c.globalAlpha = Math.max(0, Math.min(1, w.fade));
  const legSwing = Math.sin(w.phase) * 4;
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.beginPath();
  c.ellipse(0, 10, 20, 6, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#33373f';
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-8, 6);
  c.lineTo(-8 + legSwing, 12);
  c.moveTo(8, 6);
  c.lineTo(8 - legSwing, 12);
  c.stroke();
  const face = Math.atan2(game.player.y - w.y, game.player.x - w.x);
  const fx = Math.cos(face);
  c.fillStyle = '#3a3f4a';
  c.beginPath();
  c.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(fx * 16, -4, 9, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(fx * 12 - 5, -10);
  c.lineTo(fx * 14 - 8, -18);
  c.lineTo(fx * 14 - 1, -11);
  c.closePath();
  c.moveTo(fx * 12 + 5, -10);
  c.lineTo(fx * 14 + 8, -18);
  c.lineTo(fx * 14 + 1, -11);
  c.closePath();
  c.fill();
  c.strokeStyle = '#2c3038';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-18, -2);
  c.quadraticCurveTo(-30, -8, -28, 2);
  c.stroke();
  // White hit flash: the wolf whites out for a beat when the spear lands,
  // so a hit reads even at contact-sheet size. The glowing eyes are drawn
  // after it, so they shine through the flash.
  if (w.flash > 0) {
    c.save();
    c.globalAlpha = Math.min(1, w.flash * 5);
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(fx * 16, -4, 9, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  const night = game.darkness > 0.4;
  c.fillStyle = night ? '#ff3b30' : '#ffd76a';
  if (night) {
    c.shadowColor = '#ff453a';
    c.shadowBlur = 16;
  }
  c.beginPath();
  c.arc(fx * 18 - 3, -6, 2.6, 0, Math.PI * 2);
  c.arc(fx * 18 + 3, -6, 2.6, 0, Math.PI * 2);
  c.fill();
  c.shadowBlur = 0;
  if (night) {
    // Silver rim light along the back so the silhouette reads in the dark.
    c.strokeStyle = 'rgba(170, 180, 200, 0.75)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(0, 0, 20, 11, 0, Math.PI * 1.1, Math.PI * 1.9);
    c.stroke();
  }
  c.restore();
}

function drawLighting(c, game, view) {
  const darkness = game.darkness;
  if (darkness <= 0.01 && !game.boat) return;
  if (!lightCanvas || lightCanvas.width !== view.w || lightCanvas.height !== view.h) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = view.w;
    lightCanvas.height = view.h;
    lightCtx = lightCanvas.getContext('2d');
  }
  const lc = lightCtx;
  lc.clearRect(0, 0, view.w, view.h);
  lc.globalCompositeOperation = 'source-over';
  lc.fillStyle = `rgba(5, 9, 28, ${darkness})`;
  lc.fillRect(0, 0, view.w, view.h);
  lc.globalCompositeOperation = 'destination-out';
  const zoom = game.zoom || 1;
  const punch = (wx, wy, r, strength) => {
    const s = toScreen(game, wx, wy);
    const sx = s.x;
    const sy = s.y;
    const sr = r * zoom;
    if (sx < -sr || sx > view.w + sr || sy < -sr || sy > view.h + sr) return;
    const g = lc.createRadialGradient(sx, sy, sr * 0.1, sx, sy, sr);
    g.addColorStop(0, `rgba(255,255,255,${strength})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    lc.fillStyle = g;
    lc.beginPath();
    lc.arc(sx, sy, sr, 0, Math.PI * 2);
    lc.fill();
  };
  punch(game.player.x, game.player.y, LIGHT_PLAYER_NIGHT, 0.75);
  for (const s of game.structures) {
    if (s.type === 'campfire') punch(s.x, s.y, LIGHT_FIRE, 1);
    else punch(s.x, s.y, LIGHT_SHELTER, 0.8);
  }
  if (game.player.torchLit && game.player.inv.torch > 0) {
    punch(game.player.x, game.player.y, LIGHT_TORCH, 0.95);
  }
  if (game.boat) punch(game.boat.x, game.boat.y, 130, 0.8);
  c.drawImage(lightCanvas, 0, 0);
  c.save();
  c.globalCompositeOperation = 'lighter';
  const warmGlow = (wx, wy, r, alpha) => {
    const s = toScreen(game, wx, wy);
    const sx = s.x;
    const sy = s.y;
    const sr = r * zoom;
    if (sx < -sr || sx > view.w + sr || sy < -sr || sy > view.h + sr) return;
    const g = c.createRadialGradient(sx, sy, 8, sx, sy, sr);
    g.addColorStop(0, `rgba(255, 150, 40, ${alpha})`);
    g.addColorStop(1, 'rgba(255, 150, 40, 0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(sx, sy, sr, 0, Math.PI * 2);
    c.fill();
  };
  for (const s of game.structures) {
    if (s.type === 'campfire') {
      const flick = 1 + Math.sin(game.time * 11 + s.x) * 0.08;
      warmGlow(s.x, s.y, 150 * flick, 0.34);
    } else {
      warmGlow(s.x, s.y, 130, 0.14);
    }
  }
  if (game.player.torchLit && game.player.inv.torch > 0) {
    warmGlow(game.player.x, game.player.y, 120, 0.30);
  }
  c.restore();
}

function drawBar(c, x, y, w, h, frac, fill, label) {
  c.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(c, x, y, w, h, h / 2);
  c.fill();
  if (frac > 0) {
    c.fillStyle = fill;
    roundRect(c, x + 2, y + 2, Math.max(6, (w - 4) * clamp(frac, 0, 1)), h - 4, (h - 4) / 2);
    c.fill();
  }
  c.fillStyle = PALETTE.hudText;
  c.font = `bold 11px ${FONT}`;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(label, x + 8, y + h / 2 + 0.5);
}

function drawCraftPanel(c, game, view) {
  const kinds = ['campfire', 'shelter', 'torch', 'spear'];
  const w = 236;
  const h = 44;
  const gap = 8;
  const x = view.w - w - 16;
  let y = view.h - (h + gap) * kinds.length - 16;
  game.ui.craftButtons = [];
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  kinds.forEach((kind, i) => {
    const recipe = RECIPES[kind];
    const inv = game.player.inv;
    const afford = inv.wood >= recipe.wood && inv.stone >= recipe.stone && inv.fiber >= recipe.fiber;
    const owned = (kind === 'torch' && inv.torch > 0) || (kind === 'spear' && inv.spear > 0);
    const by = y + i * (h + gap);
    c.fillStyle = afford && !owned ? 'rgba(40, 54, 40, 0.85)' : PALETTE.hudPanel;
    roundRect(c, x, by, w, h, 8);
    c.fill();
    c.strokeStyle = afford && !owned ? '#8fb573' : 'rgba(216,198,144,0.35)';
    c.lineWidth = 1.5;
    c.stroke();
    c.fillStyle = PALETTE.hudText;
    c.font = `bold 13px ${FONT}`;
    c.fillText(`[${recipe.key}] ${recipe.name}`, x + 10, by + 15);
    c.fillStyle = afford ? '#cfe6b8' : PALETTE.hudDim;
    c.font = `12px ${FONT}`;
    const cost = [];
    if (recipe.wood) cost.push(`${recipe.wood} wood`);
    if (recipe.stone) cost.push(`${recipe.stone} stone`);
    if (recipe.fiber) cost.push(`${recipe.fiber} fiber`);
    c.fillText(owned ? 'Owned' : cost.join('  '), x + 10, by + 32);
    game.ui.craftButtons.push({ kind, x, y: by, w, h });
  });
}

function drawInventory(c, game, view) {
  const slots = [
    { item: 'wood', label: 'Wood', color: '#a9805a' },
    { item: 'stone', label: 'Stone', color: '#9a9aa2' },
    { item: 'fiber', label: 'Fiber', color: '#7fae62' },
    { item: 'berry', label: 'Berries', color: '#c0392b' },
    { item: 'torch', label: 'Torch', color: '#ff9a2e' },
    { item: 'spear', label: 'Spear', color: '#c8ccd4' },
  ];
  const size = 52;
  const gap = 8;
  const total = slots.length * size + (slots.length - 1) * gap;
  let x = (view.w - total) / 2;
  const y = view.h - size - 16;
  c.textAlign = 'center';
  slots.forEach((slot) => {
    c.fillStyle = PALETTE.hudPanel;
    roundRect(c, x, y, size, size, 8);
    c.fill();
    c.strokeStyle = 'rgba(216,198,144,0.4)';
    c.lineWidth = 1.5;
    c.stroke();
    c.fillStyle = slot.color;
    if (slot.item === 'wood') {
      c.save();
      c.translate(x + size / 2, y + 20);
      c.rotate(0.6);
      c.fillRect(-12, -4, 24, 8);
      c.restore();
    } else if (slot.item === 'stone') {
      c.beginPath();
      c.moveTo(x + 16, y + 28);
      c.lineTo(x + 22, y + 12);
      c.lineTo(x + 34, y + 14);
      c.lineTo(x + 38, y + 28);
      c.closePath();
      c.fill();
    } else if (slot.item === 'fiber') {
      c.strokeStyle = slot.color;
      c.lineWidth = 2;
      c.beginPath();
      for (let i = -1; i <= 1; i++) {
        c.moveTo(x + size / 2 + i * 6, y + 30);
        c.quadraticCurveTo(x + size / 2 + i * 6, y + 16, x + size / 2 + i * 9, y + 10);
      }
      c.stroke();
    } else if (slot.item === 'berry') {
      drawBerryIcon(c, x + size / 2, y + 20, 9);
    } else if (slot.item === 'torch') {
      c.fillStyle = '#8a5a33';
      c.fillRect(x + size / 2 - 3, y + 14, 6, 18);
      c.fillStyle = PALETTE.fire;
      c.beginPath();
      c.arc(x + size / 2, y + 12, 6, 0, Math.PI * 2);
      c.fill();
    } else {
      c.strokeStyle = '#8a5a33';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x + 16, y + 32);
      c.lineTo(x + 36, y + 12);
      c.stroke();
      c.fillStyle = slot.color;
      c.beginPath();
      c.moveTo(x + 36, y + 12);
      c.lineTo(x + 30, y + 14);
      c.lineTo(x + 34, y + 20);
      c.closePath();
      c.fill();
    }
    const count = game.player.inv[slot.item];
    c.fillStyle = count > 0 ? PALETTE.hudText : PALETTE.hudDim;
    c.font = `bold 13px ${FONT}`;
    c.fillText(String(count), x + size / 2, y + size - 8);
    x += size + gap;
  });
  c.textAlign = 'left';
}

function drawHUD(c, game, view) {
  const p = game.player;
  c.save();
  c.fillStyle = PALETTE.hudPanel;
  roundRect(c, 16, 14, 252, 66, 10);
  c.fill();
  c.strokeStyle = 'rgba(216,198,144,0.4)';
  c.lineWidth = 1.5;
  c.stroke();
  drawHeart(c, 34, 32, 8, '#e05252');
  drawBar(c, 48, 22, 200, 16, p.health / 100, '#d94f3d', `${Math.ceil(p.health)}`);
  drawBerryIcon(c, 34, 58, 8);
  drawBar(c, 48, 48, 200, 16, p.hunger / 100, '#e08a3c', `${Math.ceil(p.hunger)}`);
  c.restore();

  const cx = view.w / 2;
  c.save();
  c.fillStyle = PALETTE.hudPanel;
  roundRect(c, cx - 92, 14, 184, 52, 10);
  c.fill();
  c.strokeStyle = 'rgba(216,198,144,0.4)';
  c.stroke();
  c.fillStyle = PALETTE.hudText;
  c.font = `bold 15px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(`Day ${game.day}`, cx, 30);
  c.font = `12px ${FONT}`;
  c.fillStyle = PALETTE.hudDim;
  c.fillText(game.phaseLabel, cx, 50);
  const dialR = 13;
  const dialX = cx - 72;
  const dialY = 40;
  c.strokeStyle = 'rgba(244,234,208,0.5)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(dialX, dialY, dialR, 0, Math.PI * 2);
  c.stroke();
  const frac = game.clock / 150;
  const angle = -Math.PI / 2 + frac * Math.PI * 2;
  const sx = dialX + Math.cos(angle) * dialR;
  const sy = dialY + Math.sin(angle) * dialR;
  c.fillStyle = game.phase === 'night' ? '#cfd6e4' : '#ffd76a';
  c.beginPath();
  c.arc(sx, sy, 5, 0, Math.PI * 2);
  c.fill();
  c.restore();

  c.save();
  c.fillStyle = PALETTE.hudPanel;
  roundRect(c, view.w - 236, 14, 220, 52, 10);
  c.fill();
  c.strokeStyle = 'rgba(216,198,144,0.4)';
  c.stroke();
  c.fillStyle = PALETTE.hudText;
  c.font = `bold 13px ${FONT}`;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(`Score  ${game.score.total}`, view.w - 222, 32);
  c.fillStyle = PALETTE.hudDim;
  c.font = `12px ${FONT}`;
  c.fillText(`Gathered ${game.score.gathered}   Wolves driven off ${game.score.wolvesDriven}`, view.w - 222, 52);
  c.restore();

  drawInventory(c, game, view);
  drawCraftPanel(c, game, view);

  if (game.goal) {
    c.save();
    c.font = `13px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const w = c.measureText(game.goal).width + 28;
    c.fillStyle = 'rgba(20, 26, 22, 0.6)';
    roundRect(c, cx - w / 2, 76, w, 26, 13);
    c.fill();
    c.fillStyle = '#e8d9a8';
    c.fillText(game.goal, cx, 89.5);
    c.restore();
  }

  let ty = 112;
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const toast of game.toasts) {
    c.globalAlpha = Math.min(1, toast.life * 2);
    c.font = `13px ${FONT}`;
    const w = c.measureText(toast.text).width + 24;
    c.fillStyle = 'rgba(20, 26, 22, 0.75)';
    roundRect(c, cx - w / 2, ty, w, 24, 12);
    c.fill();
    c.fillStyle = PALETTE.hudText;
    c.fillText(toast.text, cx, ty + 12.5);
    ty += 30;
  }
  c.restore();

  if (game.mode === 'playing') {
    const target = game.nearestTarget;
    if (target) {
      const s = toScreen(game, target.x, target.y - 44);
      const sx = s.x;
      const sy = s.y;
      c.save();
      c.font = `bold 13px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const label = `E — ${target.label}`;
      const w = c.measureText(label).width + 22;
      c.fillStyle = 'rgba(20, 26, 22, 0.8)';
      roundRect(c, sx - w / 2, sy - 13, w, 26, 13);
      c.fill();
      c.strokeStyle = PALETTE.hudEdge;
      c.lineWidth = 1.5;
      c.stroke();
      c.fillStyle = PALETTE.hudText;
      c.fillText(label, sx, sy + 0.5);
      c.restore();
    }
  }
}

function drawVignette(c, game, view) {
  const nearest = game.nearestWolf;
  let red = 0;
  if (nearest !== Infinity && nearest < 320) red = (1 - nearest / 320) * (0.35 + Math.sin(game.time * 6) * 0.12);
  const g = c.createRadialGradient(view.w / 2, view.h / 2, Math.min(view.w, view.h) * 0.42, view.w / 2, view.h / 2, Math.max(view.w, view.h) * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(10, 4, 4, ${0.22 + red})`);
  c.fillStyle = g;
  c.fillRect(0, 0, view.w, view.h);
  if (red > 0.05) {
    c.save();
    const label = 'Something is close…';
    c.font = `bold 15px ${FONT}`;
    const w = c.measureText(label).width + 28;
    c.fillStyle = 'rgba(0, 0, 0, 0.6)';
    roundRect(c, view.w / 2 - w / 2, view.h - 114, w, 30, 15);
    c.fill();
    c.fillStyle = `rgba(255, 120, 100, ${0.6 + red * 0.4})`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(label, view.w / 2, view.h - 98);
    c.restore();
  }
}

function drawFloatTexts(c, game) {
  // Drawn inside the world transform, so these are world coordinates: the
  // transform already applies the camera (and the cover zoom). An earlier
  // version subtracted the camera a second time, which threw every pickup
  // pop and hit number far up-left of the action.
  c.save();
  c.textAlign = 'center';
  c.font = `bold 14px ${FONT}`;
  for (const f of game.floatTexts) {
    c.globalAlpha = Math.min(1, f.life);
    c.fillStyle = f.color;
    c.fillText(f.text, f.x, f.y - (1.1 - f.life) * 30);
  }
  c.restore();
}

function drawScreen(c, game, view, title, lines, accent) {
  c.fillStyle = 'rgba(8, 14, 12, 0.72)';
  c.fillRect(0, 0, view.w, view.h);
  c.save();
  c.textAlign = 'center';
  c.fillStyle = accent;
  c.font = `bold 54px ${FONT}`;
  c.fillText(title, view.w / 2, view.h / 2 - 110);
  c.fillStyle = PALETTE.hudText;
  c.font = `17px ${FONT}`;
  lines.forEach((line, i) => {
    c.fillText(line, view.w / 2, view.h / 2 - 58 + i * 28);
  });
  c.fillStyle = '#ffd76a';
  c.font = `bold 16px ${FONT}`;
  c.fillText(game.mode === 'title' ? 'Click or press Enter to begin' : 'Press R or click to try again', view.w / 2, view.h / 2 - 58 + lines.length * 28 + 34);
  c.restore();
}

export function renderFrame(game) {
  const c = game.ctx;
  const view = game.view;
  const time = game.time;
  c.clearRect(0, 0, view.w, view.h);

  // The world is drawn through the camera, zoomed about the screen centre
  // when game.zoom > 1 (the cover shot). The HUD below stays in screen
  // space and is not zoomed.
  const zoom = game.zoom || 1;
  const cx = view.w / 2;
  const cy = view.h / 2;
  c.save();
  c.translate(cx, cy);
  c.scale(zoom, zoom);
  c.translate(-cx - Math.round(game.camera.x), -cy - Math.round(game.camera.y));
  c.drawImage(game.groundCanvas, 0, 0);
  c.strokeStyle = 'rgba(207, 238, 240, 0.5)';
  c.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const t = time * 0.5 + i * 2.1;
    c.beginPath();
    c.ellipse(1200, 900, 1032 + Math.sin(t) * 6 + i * 10, 748 + Math.cos(t * 0.8) * 5 + i * 7, 0, 0, Math.PI * 2);
    c.globalAlpha = 0.35 - i * 0.1;
    c.stroke();
  }
  c.globalAlpha = 1;
  for (const cloud of game.weather.clouds) {
    c.fillStyle = 'rgba(10, 20, 10, 0.10)';
    c.beginPath();
    c.ellipse(cloud.x, cloud.y, cloud.rx, cloud.ry, 0, 0, Math.PI * 2);
    c.fill();
  }

  // At dusk the low sun throws long shadows east: one stretched shadow per
  // tall thing, drawn under the sprites so dusk reads as a different hour.
  if (game.phase === 'dusk') {
    c.save();
    c.fillStyle = 'rgba(35, 12, 55, 0.20)';
    const longShadow = (x, y, h) => {
      c.beginPath();
      c.ellipse(x + h * 0.85, y + 8, h * 0.9, 6.5, 0, 0, Math.PI * 2);
      c.fill();
    };
    for (const r of game.world.resources) {
      if (r.hits <= 0 && r.kind !== 'bush') continue;
      if (r.kind === 'tree') longShadow(r.x, r.y, 56);
      else if (r.kind === 'rock') longShadow(r.x, r.y, 22);
    }
    for (const s of game.structures) longShadow(s.x, s.y, s.type === 'shelter' ? 34 : 26);
    for (const w of game.wolves) if (w.fade > 0) longShadow(w.x, w.y, 18);
    longShadow(game.player.x, game.player.y, 30);
    if (game.boat) longShadow(game.boat.x, game.boat.y, 44);
    c.restore();
  }

  const drawables = [];
  for (const r of game.world.resources) {
    if (r.hits <= 0 && r.kind !== 'bush') continue;
    drawables.push({ y: r.y, draw: () => {
      if (r.kind === 'tree') drawTree(c, r, time);
      else if (r.kind === 'rock') drawRock(c, r);
      else if (r.kind === 'bush') drawBush(c, r, time);
      else if (r.kind === 'grass') drawGrassTuft(c, r, time);
      else drawDriftwood(c, r);
    }});
  }
  for (const s of game.structures) {
    drawables.push({ y: s.y, draw: () => (s.type === 'campfire' ? drawCampfire(c, s, time) : drawShelter(c, s)) });
  }
  if (game.boat) drawables.push({ y: game.boat.y, draw: () => drawBoat(c, game.boat, time) });
  for (const w of game.wolves) {
    if (w.fade > 0) drawables.push({ y: w.y, draw: () => drawWolf(c, game, w) });
  }
  drawables.push({ y: game.player.y, draw: () => drawPlayer(c, game) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Faint dashed rings mark the ground wolves will not enter.
  const ringAlpha = 0.07 + game.darkness * 0.28;
  c.save();
  c.setLineDash([10, 9]);
  c.lineWidth = 2;
  c.strokeStyle = `rgba(255, 205, 110, ${ringAlpha})`;
  for (const s of game.structures) {
    const r = s.type === 'campfire' ? LIGHT_FIRE : LIGHT_SHELTER;
    c.beginPath();
    c.arc(s.x, s.y, r, 0, Math.PI * 2);
    c.stroke();
  }
  c.setLineDash([]);
  c.restore();

  drawFloatTexts(c, game);
  c.restore();

  if (game.darkness > 0.01 || game.boat) drawLighting(c, game, view);

  // Dusk gets a strong amber-to-purple sunset gradient, so it reads as a
  // different hour from day instead of a slightly warmer day.
  if (game.phase === 'dusk') {
    const g = c.createLinearGradient(0, 0, 0, view.h);
    g.addColorStop(0, 'rgba(88, 40, 120, 0.30)');
    g.addColorStop(0.55, 'rgba(190, 70, 70, 0.16)');
    g.addColorStop(1, 'rgba(255, 130, 40, 0.24)');
    c.fillStyle = g;
    c.fillRect(0, 0, view.w, view.h);
  }

  // Early morning gets a cool pink-blue haze with a light mist, so dawn
  // reads as a different hour from midday.
  if (game.phase === 'day' && game.clock < 30) {
    const g = c.createLinearGradient(0, 0, 0, view.h);
    g.addColorStop(0, 'rgba(150, 130, 205, 0.27)');
    g.addColorStop(0.6, 'rgba(255, 180, 200, 0.14)');
    g.addColorStop(1, 'rgba(255, 200, 210, 0.08)');
    c.fillStyle = g;
    c.fillRect(0, 0, view.w, view.h);
    c.save();
    for (let i = 0; i < 3; i++) {
      const my = view.h * (0.55 + i * 0.14);
      const mx = view.w * (0.3 + i * 0.2);
      const mg = c.createRadialGradient(mx, my, 10, mx, my, 320);
      mg.addColorStop(0, 'rgba(235, 225, 245, 0.14)');
      mg.addColorStop(1, 'rgba(235, 225, 245, 0)');
      c.fillStyle = mg;
      c.fillRect(0, my - 60, view.w, 120);
    }
    c.restore();
  }

  if (game.weather.rain > 0) {
    c.save();
    c.strokeStyle = `rgba(180, 200, 220, ${0.35 * game.weather.rain})`;
    c.lineWidth = 1;
    for (const drop of game.weather.drops) {
      c.beginPath();
      c.moveTo(drop.x, drop.y);
      c.lineTo(drop.x - 3, drop.y + 14);
      c.stroke();
    }
    c.restore();
  }

  if (game.darkness > 0.4) {
    c.save();
    for (const f of game.fireflies) {
      const a = 0.3 + Math.sin(time * 2 + f.phase) * 0.3;
      c.fillStyle = `rgba(190, 255, 130, ${a})`;
      const s = toScreen(game, f.x + Math.sin(time * 0.7 + f.phase) * 14, f.y + Math.cos(time * 0.5 + f.phase) * 10);
      c.beginPath();
      c.arc(s.x, s.y, 2, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  drawHUD(c, game, view);
  drawVignette(c, game, view);

  if (game.mode === 'title') {
    drawScreen(c, game, view, 'EMBER ISLE', [
      'You wake on a small island, alone, with the tide coming in.',
      'Gather wood, stone and berries by day. Build a fire before dark.',
      'Wolves hunt at night. Survive three nights and the rescue boat comes.',
      '',
      'Move  WASD / Arrows      Gather  E (or click)      Eat berry  Q',
      'Craft  1 Campfire  2 Shelter  3 Torch  4 Spear      Attack  Space',
      'Light torch  T      Pause  P      Mute  M',
    ], '#ffd76a');
  } else if (game.mode === 'paused') {
    drawScreen(c, game, view, 'PAUSED', ['Take a breath. The island waits.', '', `Day ${game.day} — ${game.phaseLabel}`], '#f4ead0');
  } else if (game.mode === 'dead') {
    drawScreen(c, game, view, 'THE ISLAND KEEPS YOU', [
      `You survived ${game.day - 1} ${game.day - 1 === 1 ? 'night' : 'nights'} and gathered ${game.score.gathered} things.`,
      `Score ${game.score.total}`,
      '',
      'The fire goes out. The tide takes the rest.',
    ], '#ff9a8a');
  } else if (game.mode === 'rescued') {
    drawScreen(c, game, view, 'RESCUED!', [
      `You survived ${game.day - 1} nights on Ember Isle.`,
      `Gathered ${game.score.gathered} resources, built ${game.score.built} things, drove off ${game.score.wolvesDriven} wolves.`,
      `Score ${game.score.total}`,
      '',
      'The boat carries you home. The island keeps your fire.',
    ], '#ffd76a');
  }
}
