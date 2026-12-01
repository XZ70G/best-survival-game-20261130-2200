
import { LIGHT_FIRE, LIGHT_PLAYER_NIGHT, LIGHT_SHELTER, LIGHT_TORCH, LIGHT_TORCH_POST, LIGHT_WATCHTOWER, PALETTE, RECIPES } from './config.js';
import { BUILDINGS, BUILDING_ORDER, FUSIONS, LEVELS, SKINS, UPGRADES, WEAPONS, WEAPON_ORDER } from './content.js';
import { costAffordable, equippedWeapon, ghostPosition, recipeAffordable, weaponDisplayName, weaponStats } from './player.js';
import { clamp, mulberry32 } from './random.js';
import { canPlaceBuilding, isBeach, isLand } from './world.js';

const FONT = "'Trebuchet MS', 'Segoe UI', Verdana, sans-serif";

let lightCanvas = null;
let lightCtx = null;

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

function drawWeaponInHand(c, game, inst, hx, hy, fx, fy) {
  if (!inst) return;
  const st = weaponStats(game, inst);
  const ang = Math.atan2(fy, fx);
  c.save();
  c.translate(hx, hy);
  c.rotate(ang);
  c.lineCap = 'round';
  const m = st.main;
  if (inst.id === 'spear' || inst.id === 'harpoon') {
    c.strokeStyle = '#8a5a33'; c.lineWidth = 3.5;
    c.beginPath(); c.moveTo(-8, 0); c.lineTo(26, 0); c.stroke();
    c.fillStyle = m; c.beginPath(); c.moveTo(26, 0); c.lineTo(16, -4); c.lineTo(16, 4); c.closePath(); c.fill();
  } else if (inst.id === 'dagger' || inst.id === 'sawblade') {
    c.fillStyle = m; c.beginPath(); c.moveTo(2, 0); c.lineTo(20, -3.5); c.lineTo(20, 3.5); c.closePath(); c.fill();
    c.strokeStyle = '#8a5a33'; c.lineWidth = 3; c.beginPath(); c.moveTo(-6, 0); c.lineTo(4, 0); c.stroke();
  } else if (inst.id === 'club' || inst.id === 'hammer' || inst.id === 'flail') {
    c.strokeStyle = '#8a5a33'; c.lineWidth = 4; c.beginPath(); c.moveTo(-8, 0); c.lineTo(16, 0); c.stroke();
    c.fillStyle = m; c.beginPath(); c.arc(20, 0, inst.id === 'hammer' || inst.id === 'flail' ? 9 : 7, 0, Math.PI * 2); c.fill();
  } else if (inst.id === 'axe') {
    c.strokeStyle = '#8a5a33'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(-8, 0); c.lineTo(14, 0); c.stroke();
    c.fillStyle = m; c.beginPath(); c.moveTo(14, -9); c.quadraticCurveTo(26, 0, 14, 9); c.closePath(); c.fill();
  } else if (inst.id === 'whip') {
    c.strokeStyle = m; c.lineWidth = 3; c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(8, -8, 18, 4); c.quadraticCurveTo(24, 8, 28, 0); c.stroke();
  } else if (inst.id === 'sling') {
    c.strokeStyle = '#cbb070'; c.lineWidth = 2; c.beginPath(); c.arc(8, 0, 10, -1.2, 1.2); c.stroke();
    c.fillStyle = m; c.beginPath(); c.arc(18, 0, 4, 0, Math.PI * 2); c.fill();
  } else if (inst.id === 'bow' || inst.id === 'repeater') {
    c.strokeStyle = '#8a5a33'; c.lineWidth = 3; c.beginPath(); c.arc(4, 0, 16, -1.1, 1.1); c.stroke();
    c.strokeStyle = '#f4ead0'; c.lineWidth = 1; c.beginPath(); c.moveTo(4 + Math.cos(-1.1) * 16, Math.sin(-1.1) * 16); c.lineTo(4 + Math.cos(1.1) * 16, Math.sin(1.1) * 16); c.stroke();
  } else if (inst.id === 'boomerang' || inst.id === 'chakram') {
    c.strokeStyle = m; c.lineWidth = 4; c.beginPath(); c.arc(10, 0, 10, -1.4, 1.4); c.stroke();
  } else if (inst.id === 'blowgun') {
    c.strokeStyle = '#6b4a2a'; c.lineWidth = 4; c.beginPath(); c.moveTo(-10, 0); c.lineTo(22, 0); c.stroke();
    c.fillStyle = m; c.beginPath(); c.arc(24, 0, 3, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

function drawPlayer(c, game) {
  const p = game.player;
  const skin = SKINS.find((s) => s.id === p.skinId) || SKINS[0];
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : 0;
  const b = bob * 0.4;
  c.save();
  c.translate(p.x, p.y);
  if (p.hurtTimer > 0 && Math.floor(game.time * 12) % 2 === 0) c.globalAlpha = 0.45;
  if (skin.aura) {
    c.fillStyle = skin.aura;
    c.beginPath(); c.arc(0, 0, skin.auraR + Math.sin(game.time * 3) * 2, 0, Math.PI * 2); c.fill();
  }
  if (p.levelRing > 0) {
    const f = 1 - p.levelRing / 0.65;
    c.strokeStyle = `rgba(255, 215, 106, ${1 - f})`;
    c.lineWidth = 3;
    c.beginPath(); c.arc(0, 0, 18 + f * 78, 0, Math.PI * 2); c.stroke();
  }
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.beginPath();
  c.ellipse(0, 12, 15, 5, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = skin.cloak;
  c.beginPath();
  c.arc(0, 2 + b, 13, 0, Math.PI * 2);
  c.fill();
  if (skin.trim) {
    c.strokeStyle = skin.trim; c.lineWidth = 2;
    c.beginPath(); c.arc(0, 2 + b, 13, 0.3, Math.PI - 0.3); c.stroke();
  }
  if (skin.sash) {
    c.strokeStyle = skin.sash; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-9, -3); c.lineTo(9, 7); c.stroke();
  }
  c.fillStyle = '#f0c8a0';
  c.beginPath();
  c.arc(0, -12 + b, 9, 0, Math.PI * 2);
  c.fill();
  if (skin.head === 'hat') {
    c.fillStyle = skin.hat;
    c.beginPath(); c.ellipse(0, -15 + b, 13, 4.5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = skin.crown;
    c.beginPath(); c.arc(0, -17 + b, 6, Math.PI, 0); c.fill();
  } else if (skin.head === 'visor') {
    c.fillStyle = skin.hat;
    c.fillRect(-10, -19 + b, 20, 4);
    c.strokeStyle = '#f2d06b'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(6, -18); c.lineTo(12, -26); c.moveTo(10, -18); c.lineTo(16, -25); c.stroke();
  } else if (skin.head === 'cowl') {
    c.fillStyle = skin.hat;
    c.beginPath(); c.moveTo(-10, -8); c.lineTo(0, -24 + b); c.lineTo(10, -8); c.closePath(); c.fill();
    c.fillStyle = '#ffd76a'; c.beginPath(); c.arc(0, -16, 2.2, 0, Math.PI * 2); c.fill();
  } else if (skin.head === 'wolfhood') {
    c.fillStyle = skin.hat;
    c.beginPath(); c.arc(0, -12 + b, 10, Math.PI, 0); c.fill();
    c.beginPath(); c.moveTo(-7, -20); c.lineTo(-9, -28); c.lineTo(-3, -21); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(7, -20); c.lineTo(9, -28); c.lineTo(3, -21); c.closePath(); c.fill();
  } else if (skin.head === 'bandana') {
    c.fillStyle = skin.hat;
    c.fillRect(-9, -19 + b, 18, 5);
    c.beginPath(); c.moveTo(8, -17); c.lineTo(15, -12); c.lineTo(13, -19); c.closePath(); c.fill();
  } else if (skin.head === 'crown') {
    c.fillStyle = skin.hat;
    c.beginPath(); c.arc(0, -14 + b, 9, Math.PI, 0); c.fill();
    c.fillStyle = '#f4ead0';
    c.beginPath();
    c.moveTo(-8, -19); c.lineTo(-8, -27); c.lineTo(-4, -21); c.lineTo(0, -28); c.lineTo(4, -21); c.lineTo(8, -27); c.lineTo(8, -19);
    c.closePath(); c.fill();
  }
  if (skin.accessory === 'quiver') {
    c.strokeStyle = '#8a5a33'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-10, -4); c.lineTo(10, 8); c.stroke();
  } else if (skin.accessory === 'clasp') {
    c.fillStyle = '#ffd76a'; c.beginPath(); c.arc(0, -6, 2.5, 0, Math.PI * 2); c.fill();
  } else if (skin.accessory === 'fangs') {
    c.fillStyle = '#f4ead0';
    c.beginPath(); c.moveTo(-6, 6); c.lineTo(-4, 10); c.lineTo(-2, 6); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(6, 6); c.lineTo(4, 10); c.lineTo(2, 6); c.closePath(); c.fill();
  } else if (skin.accessory === 'pauldron') {
    c.fillStyle = '#e86a92'; c.beginPath(); c.arc(-11, -2, 5, 0, Math.PI * 2); c.fill();
  } else if (skin.accessory === 'sparks') {
    c.fillStyle = '#ffd76a';
    for (let i = 0; i < 2; i++) {
      const a = game.time * 2.4 + i * Math.PI;
      c.beginPath(); c.arc(Math.cos(a) * 19, Math.sin(a) * 19 - 4, 1.8, 0, Math.PI * 2); c.fill();
    }
  }
  c.fillStyle = skin.eyeGlint || '#2c2c2c';
  const ex = Math.cos(p.facing) * 3;
  const ey = Math.sin(p.facing) * 2;
  c.beginPath();
  c.arc(-3 + ex, -13 + ey + b, 1.4, 0, Math.PI * 2);
  c.arc(3 + ex, -13 + ey + b, 1.4, 0, Math.PI * 2);
  c.fill();
  const fx = Math.cos(p.facing);
  const fy = Math.sin(p.facing);
  const hx = fx * 12 - fy * 8;
  const hy = fy * 12 + fx * 8;
  const eq = equippedWeapon(game);
  if (eq && !(p.swing > 0)) drawWeaponInHand(c, game, eq, hx, hy, fx, fy);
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
  if (p.swing > 0 && eq) {
    const st = weaponStats(game, eq);
    const a = p.facing + (0.3 - p.swing) * 6;
    c.save();
    c.globalAlpha = 0.55;
    c.strokeStyle = st.main;
    c.lineWidth = 5;
    c.beginPath();
    c.arc(0, 0, st.reach * 0.55, a - (st.arc || 1.9) / 2, a + (st.arc || 1.9) / 2);
    c.stroke();
    c.restore();
    drawWeaponInHand(c, game, eq, Math.cos(a) * 12, Math.sin(a) * 12, Math.cos(a), Math.sin(a));
  }
  if (p.swing > 0 && !eq) {
    c.strokeStyle = 'rgba(255,255,255,0.7)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 26, p.facing - 0.9, p.facing + 0.9);
    c.stroke();
  }
  c.restore();
}

function drawWolf(c, game, w, opt = {}) {
  if (w.fade <= 0) return;
  const body = opt.body || '#3a3f4a';
  const scale = opt.scale || 1;
  c.save();
  c.translate(w.x, w.y);
  c.scale(scale, scale);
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
  c.fillStyle = body;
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
  if (opt.eyeL || opt.eyeR) {
    c.fillStyle = opt.eyeL || '#ffd76a';
    c.shadowColor = opt.eyeL || '#ffd76a';
    c.shadowBlur = 12;
    c.beginPath();
    c.arc(fx * 18 - 3, -6, 2.6, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = opt.eyeR || '#ffd76a';
    c.shadowColor = opt.eyeR || '#ffd76a';
    c.beginPath();
    c.arc(fx * 18 + 3, -6, 2.6, 0, Math.PI * 2);
    c.fill();
    c.shadowBlur = 0;
  } else {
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
  }
  if (night) {
    c.strokeStyle = 'rgba(170, 180, 200, 0.75)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(0, 0, 20, 11, 0, Math.PI * 1.1, Math.PI * 1.9);
    c.stroke();
  }
  c.restore();
}

function drawBat(c, game, m) {
  if (m.fade <= 0) return;
  c.save();
  c.translate(m.x, m.y);
  c.globalAlpha = Math.max(0, Math.min(1, m.fade));
  const flap = Math.sin(game.time * 14 + m.phase) * 0.7;
  c.fillStyle = '#4a3560';
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(side * 4, 0);
    c.quadraticCurveTo(side * 16, -14 - flap * 10, side * 24, -4 - flap * 14);
    c.quadraticCurveTo(side * 14, 4, side * 4, 2);
    c.closePath();
    c.fill();
  }
  c.fillStyle = '#2b213a';
  c.beginPath();
  c.ellipse(0, 0, 8, 6, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(4, -4, 4, 0, Math.PI * 2);
  c.fill();
  if (m.flash > 0) {
    c.globalAlpha = Math.min(1, m.flash * 5);
    c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(0, 0, 8, 6, 0, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = '#ff9f1c';
  c.shadowColor = '#ff9f1c'; c.shadowBlur = 8;
  c.beginPath(); c.arc(5, -5, 1.8, 0, Math.PI * 2); c.arc(2, -6, 1.8, 0, Math.PI * 2); c.fill();
  c.shadowBlur = 0;
  c.restore();
}

function drawBoar(c, game, m) {
  if (m.fade <= 0) return;
  c.save();
  c.translate(m.x, m.y);
  c.globalAlpha = Math.max(0, Math.min(1, m.fade));
  if (m.chargeState === 'tele') {
    c.save();
    c.strokeStyle = '#ff884d'; c.lineWidth = 2; c.setLineDash([8, 6]);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.cos(m.chargeDir || 0) * 190, Math.sin(m.chargeDir || 0) * 190);
    c.stroke();
    c.restore();
  }
  const face = Math.atan2(game.player.y - m.y, game.player.x - m.x);
  c.rotate(face);
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.beginPath(); c.ellipse(0, 12, 22, 6, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#5c3d2e';
  c.beginPath(); c.ellipse(0, 0, 24, 14, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#3b251b';
  c.beginPath(); c.ellipse(-2, -8, 18, 5, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f4ead0';
  c.beginPath(); c.moveTo(16, -8); c.quadraticCurveTo(28, -6, 26, 2); c.quadraticCurveTo(20, -2, 16, -4); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(16, 8); c.quadraticCurveTo(28, 6, 26, -2); c.quadraticCurveTo(20, 2, 16, 4); c.closePath(); c.fill();
  if (m.flash > 0) {
    c.globalAlpha = Math.min(1, m.flash * 5);
    c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(0, 0, 24, 14, 0, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = '#ffae42';
  c.beginPath(); c.arc(14, -5, 2.4, 0, Math.PI * 2); c.arc(14, 5, 2.4, 0, Math.PI * 2); c.fill();
  c.restore();
}

function drawLurker(c, game, m) {
  if (m.fade <= 0) return;
  c.save();
  c.translate(m.x, m.y);
  c.globalAlpha = Math.max(0, Math.min(1, m.fade)) * (m.cloaked ? 0.38 : 1);
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.beginPath(); c.ellipse(0, 10, 18, 6, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#2d5a43';
  c.beginPath(); c.ellipse(0, 0, 18, 13, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(8, -8, 8, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#88ff66';
  c.beginPath(); c.arc(-8, -8, 2.5, 0, Math.PI * 2); c.arc(0, -12, 2.5, 0, Math.PI * 2); c.arc(8, -10, 2.5, 0, Math.PI * 2); c.fill();
  if (m.flash > 0) {
    c.globalAlpha = Math.min(1, m.flash * 5);
    c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(0, 0, 18, 13, 0, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = '#88ff66';
  c.shadowColor = '#88ff66'; c.shadowBlur = 10;
  c.beginPath(); c.arc(10, -10, 2.4, 0, Math.PI * 2); c.arc(5, -11, 2.4, 0, Math.PI * 2); c.fill();
  c.shadowBlur = 0;
  c.restore();
}

function drawCrab(c, game, m) {
  if (m.fade <= 0) return;
  c.save();
  c.translate(m.x, m.y);
  c.globalAlpha = Math.max(0, Math.min(1, m.fade));
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.beginPath(); c.ellipse(0, 10, 24, 6, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#6e7b8b'; c.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    c.beginPath(); c.moveTo(-14 + i * 10, 4); c.lineTo(-22 + i * 10, 12); c.stroke();
    c.beginPath(); c.moveTo(-14 + i * 10, -4); c.lineTo(-22 + i * 10, -12); c.stroke();
  }
  c.fillStyle = '#a8423b';
  c.beginPath(); c.ellipse(0, 0, 23, 15, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#6e7b8b';
  c.beginPath(); c.ellipse(0, -4, 16, 8, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#d95d4e';
  c.beginPath(); c.arc(24, -6, 6, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(24, 8, 4.5, 0, Math.PI * 2); c.fill();
  if (m.flash > 0) {
    c.globalAlpha = Math.min(1, m.flash * 5);
    c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(0, 0, 23, 15, 0, 0, Math.PI * 2); c.fill();
  }
  c.strokeStyle = '#63e5ff'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(8, -8); c.lineTo(10, -16); c.moveTo(16, -8); c.lineTo(18, -16); c.stroke();
  c.fillStyle = '#63e5ff';
  c.beginPath(); c.arc(10, -17, 2.2, 0, Math.PI * 2); c.arc(18, -17, 2.2, 0, Math.PI * 2); c.fill();
  c.restore();
}

function drawAlpha(c, game, m) {
  if (m.fade <= 0) return;
  c.save();
  c.translate(m.x, m.y);
  c.fillStyle = 'rgba(76, 60, 140, 0.25)';
  c.beginPath(); c.ellipse(0, 14, 26, 8, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  drawWolf(c, game, m, { body: '#211c33', scale: 1.45, eyeL: '#4ef2b8', eyeR: '#ff3b30' });
  c.save();
  c.translate(m.x, m.y);
  c.scale(1.45, 1.45);
  const face = Math.atan2(game.player.y - m.y, game.player.x - m.x);
  const fx = Math.cos(face);
  c.strokeStyle = '#cfd6e4'; c.lineWidth = 2.5; c.lineCap = 'round';
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(fx * 14 + side * 5, -10);
    c.quadraticCurveTo(fx * 14 + side * 10, -22, fx * 14 + side * 4, -28);
    c.moveTo(fx * 14 + side * 8, -18);
    c.lineTo(fx * 14 + side * 14, -24);
    c.stroke();
  }
  c.restore();
}

function drawMonster(c, game, m) {
  if (m.kind === 'bat') return drawBat(c, game, m);
  if (m.kind === 'boar') return drawBoar(c, game, m);
  if (m.kind === 'lurker') return drawLurker(c, game, m);
  if (m.kind === 'crab') return drawCrab(c, game, m);
  if (m.kind === 'alpha') return drawAlpha(c, game, m);
  return drawWolf(c, game, m);
}

function drawStructure(c, game, s, time) {
  if (s.type === 'campfire') return drawCampfire(c, s, time);
  if (s.type === 'shelter') return drawShelter(c, s);
  c.save();
  c.translate(s.x, s.y);
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath(); c.ellipse(0, 10, 22, 7, 0, 0, Math.PI * 2); c.fill();
  if (s.type === 'spikeWall') {
    c.strokeStyle = '#8a5a33'; c.lineWidth = 4; c.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      c.beginPath(); c.moveTo(i * 8, 8); c.lineTo(i * 8 + (i % 2 ? 3 : -3), -16 - Math.abs(i) * -2); c.stroke();
    }
    c.strokeStyle = '#7fae62'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-16, 2); c.lineTo(16, 2); c.stroke();
    c.fillStyle = '#c8ccd4';
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * 8 + (i % 2 ? 3 : -3), -16, 2, 0, Math.PI * 2); c.fill(); }
  } else if (s.type === 'torchPost') {
    c.fillStyle = '#6b4a2a'; c.fillRect(-3, -18, 6, 28);
    c.fillStyle = '#6e6e75';
    c.beginPath(); c.moveTo(-9, -18); c.lineTo(9, -18); c.lineTo(6, -10); c.lineTo(-6, -10); c.closePath(); c.fill();
    const fl = 1 + Math.sin(time * 12 + s.x) * 0.15;
    c.fillStyle = '#ffb347';
    c.beginPath(); c.ellipse(0, -22 * fl, 5, 8 * fl, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffe08a';
    c.beginPath(); c.arc(0, -21, 2.5, 0, Math.PI * 2); c.fill();
  } else if (s.type === 'fishTrap') {
    c.strokeStyle = '#c9a86a'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(0, 0, 16, 10, 0, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(-16, 0); c.lineTo(16, 0); c.stroke();
    c.beginPath(); c.moveTo(0, -10); c.lineTo(0, 10); c.stroke();
    if (s.stored > 0) {
      c.fillStyle = '#9fe8df';
      for (let i = 0; i < s.stored; i++) { c.beginPath(); c.ellipse(-8 + i * 8, 0, 4, 2.5, 0.4, 0, Math.PI * 2); c.fill(); }
    }
    c.strokeStyle = 'rgba(207, 238, 240, 0.7)'; c.lineWidth = 1.5;
    c.beginPath(); c.ellipse(0, 0, 22, 13, 0, 0, Math.PI * 2); c.stroke();
  } else if (s.type === 'dryingRack') {
    c.strokeStyle = '#8a5a33'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-14, 8); c.lineTo(0, -20); c.lineTo(14, 8); c.stroke();
    c.beginPath(); c.moveTo(-16, -6); c.lineTo(16, -6); c.stroke();
    c.fillStyle = '#c0392b'; c.fillRect(-12, -14, 6, 10);
    c.fillStyle = '#e08a3c'; c.fillRect(-3, -14, 6, 10);
    c.fillStyle = '#c0392b'; c.fillRect(6, -14, 6, 10);
  } else if (s.type === 'watchtower') {
    c.strokeStyle = '#9e7b47'; c.lineWidth = 4;
    for (const [lx, ly] of [[-14, 8], [14, 8], [-10, -14], [10, -14]]) {
      c.beginPath(); c.moveTo(lx, 10); c.lineTo(lx * 0.7, ly); c.stroke();
    }
    c.fillStyle = '#c9a86a'; c.fillRect(-18, -18, 36, 8);
    c.fillStyle = '#8a5a33'; c.fillRect(-2, -40, 4, 22);
    c.fillStyle = '#ffd76a';
    c.beginPath(); c.arc(0, -42, 4 + Math.sin(time * 6) * 1, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  if (s.hp < s.maxHp) {
    c.save();
    c.fillStyle = 'rgba(0,0,0,0.55)';
    c.fillRect(s.x - 16, s.y - 34, 32, 4);
    c.fillStyle = s.hp / s.maxHp > 0.5 ? '#8fb573' : '#e05252';
    c.fillRect(s.x - 16, s.y - 34, 32 * Math.max(0, s.hp / s.maxHp), 4);
    c.restore();
  }
}

function drawBuildGhost(c, game) {
  const g = game.buildGhost;
  if (!g) return;
  const def = BUILDINGS[g.type];
  const pos = ghostPos(game);
  const ok = pos.ok;
  c.save();
  c.globalAlpha = 0.55;
  drawStructure(c, game, { type: g.type, x: pos.x, y: pos.y, hp: def.hp, maxHp: def.hp, stored: 0 }, game.time);
  c.restore();
  c.save();
  c.setLineDash([8, 6]);
  c.lineWidth = 2;
  c.strokeStyle = ok ? '#8fb573' : '#e05252';
  c.beginPath(); c.arc(pos.x, pos.y, (def.col.monster || 22) + 8, 0, Math.PI * 2); c.stroke();
  c.setLineDash([]);
  if (def.light) {
    c.globalAlpha = 0.18;
    c.fillStyle = '#ff9a2e';
    c.beginPath(); c.arc(pos.x, pos.y, def.light, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

function ghostPos(game) {
  const pos = ghostPosition(game);
  const check = canPlaceBuilding(game, game.buildGhost.type, pos.x, pos.y);
  return { x: pos.x, y: pos.y, ok: check.ok };
}

function drawProjectiles(c, game) {
  for (const pr of game.projectiles) {
    c.save();
    c.globalAlpha = 0.9;
    c.strokeStyle = pr.trail || pr.color;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(pr.x - pr.vx * 0.05, pr.y - pr.vy * 0.05);
    c.lineTo(pr.x, pr.y);
    c.stroke();
    if (pr.kind === 'boomerang' || pr.kind === 'chakram') {
      c.translate(pr.x, pr.y);
      c.rotate(game.time * 22);
      c.strokeStyle = pr.color; c.lineWidth = 4;
      c.beginPath(); c.arc(0, 0, pr.r, -1.2, 1.2); c.stroke();
      c.fillStyle = '#fff0b3'; c.beginPath(); c.arc(0, 0, 3, 0, Math.PI * 2); c.fill();
    } else if (pr.kind === 'dart') {
      c.fillStyle = pr.color;
      c.beginPath(); c.moveTo(pr.x, pr.y); c.lineTo(pr.x - pr.vx * 0.03, pr.y - pr.vy * 0.03); c.lineTo(pr.x - pr.vx * 0.03 + 3, pr.y - pr.vy * 0.03); c.closePath(); c.fill();
    } else {
      c.fillStyle = pr.color;
      c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(pr.x, pr.y, pr.r * 0.4, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  for (const pr of game.enemyProjectiles) {
    c.save();
    c.fillStyle = '#76ff57';
    c.shadowColor = '#76ff57'; c.shadowBlur = 10;
    c.beginPath(); c.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  for (const b of game.beams) {
    c.save();
    c.globalAlpha = Math.max(0, b.life / b.maxLife);
    c.strokeStyle = b.color; c.lineWidth = 8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(b.x1, b.y1); c.lineTo(b.x2, b.y2); c.stroke();
    c.strokeStyle = '#ffffff'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(b.x1, b.y1); c.lineTo(b.x2, b.y2); c.stroke();
    c.restore();
  }
  for (const hf of game.hitFlashes) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(hf.x, hf.y, 2, hf.x, hf.y, hf.r);
    g.addColorStop(0, hf.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = Math.max(0, hf.life / hf.maxLife);
    c.fillStyle = g;
    c.beginPath(); c.arc(hf.x, hf.y, hf.r, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  for (const pt of game.particles) {
    c.save();
    c.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    c.fillStyle = pt.color;
    c.beginPath(); c.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); c.fill();
    c.restore();
  }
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
  const glow = (ctx, wx, wy, r, alpha, rgb, inner) => {
    const s = toScreen(game, wx, wy);
    const sr = r * zoom;
    if (s.x < -sr || s.x > view.w + sr || s.y < -sr || s.y > view.h + sr) return;
    const g = ctx.createRadialGradient(s.x, s.y, inner < 1 ? sr * inner : inner, s.x, s.y, sr);
    g.addColorStop(0, `rgba(${rgb},${alpha})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s.x, s.y, sr, 0, Math.PI * 2);
    ctx.fill();
  };
  const punch = (wx, wy, r, strength) => glow(lc, wx, wy, r, strength, '255,255,255', 0.1);
  punch(game.player.x, game.player.y, LIGHT_PLAYER_NIGHT, 0.75);
  for (const s of game.structures) {
    if (s.type === 'campfire') {
      const dim = game.wolves.some((w) => w.kind === 'alpha' && w.state !== 'dead' && Math.hypot(w.x - s.x, w.y - s.y) < 300);
      punch(s.x, s.y, LIGHT_FIRE, dim ? 0.65 : 1);
    } else if (s.type === 'torchPost') punch(s.x, s.y, LIGHT_TORCH_POST, 0.85);
    else if (s.type === 'watchtower') punch(s.x, s.y, LIGHT_WATCHTOWER, 0.7);
    else punch(s.x, s.y, LIGHT_SHELTER, 0.8);
  }
  const eq = equippedWeapon(game);
  if (eq) {
    const st = weaponStats(game, eq);
    if (st.light) punch(game.player.x, game.player.y, st.light, 0.8);
  }
  if (game.player.torchLit && game.player.inv.torch > 0) {
    punch(game.player.x, game.player.y, LIGHT_TORCH, 0.95);
  }
  if (game.boat) punch(game.boat.x, game.boat.y, 130, 0.8);
  c.drawImage(lightCanvas, 0, 0);
  c.save();
  c.globalCompositeOperation = 'lighter';
  const warmGlow = (wx, wy, r, alpha) => glow(c, wx, wy, r, alpha, '255,150,40', 8);
  for (const s of game.structures) {
    if (s.type === 'campfire') {
      const flick = 1 + Math.sin(game.time * 11 + s.x) * 0.08;
      warmGlow(s.x, s.y, 150 * flick, 0.34);
    } else if (s.type === 'torchPost') {
      warmGlow(s.x, s.y, 120, 0.25);
    } else if (s.type === 'watchtower') {
      warmGlow(s.x, s.y, 130, 0.18);
    } else {
      warmGlow(s.x, s.y, 130, 0.14);
    }
  }
  if (game.player.torchLit && game.player.inv.torch > 0) {
    warmGlow(game.player.x, game.player.y, 120, 0.30);
  }
  c.restore();
}

function panel(c, x, y, w, h, r) {
  c.fillStyle = PALETTE.hudPanel;
  roundRect(c, x, y, w, h, r || 10);
  c.fill();
  c.strokeStyle = 'rgba(216,198,144,0.4)';
  c.lineWidth = 1.5;
  c.stroke();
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

const TABS = [
  { id: 'survival', label: 'Survival' },
  { id: 'build', label: 'Build' },
  { id: 'arms', label: 'Arms' },
  { id: 'forge', label: 'Forge' },
];

function costParts(c, short) {
  const w = c.w ?? c.wood, s = c.s ?? c.stone, f = c.f ?? c.fiber, b = c.b ?? c.berry;
  const parts = [];
  if (w) parts.push(short ? `${w}w` : `${w} wood`);
  if (s) parts.push(short ? `${s}s` : `${s} stone`);
  if (f) parts.push(short ? `${f}f` : `${f} fiber`);
  if (b) parts.push(short ? `${b}b` : `${b} berry`);
  return parts;
}

function slotRow(c, game, x, y, w, h, key, title, sub, state, active) {
  c.fillStyle = active ? 'rgba(54, 73, 54, 0.9)' : state === 'ok' ? 'rgba(40, 54, 40, 0.85)' : PALETTE.hudPanel;
  roundRect(c, x, y, w, h, 8);
  c.fill();
  c.strokeStyle = active ? '#ffd76a' : state === 'ok' ? '#8fb573' : 'rgba(216,198,144,0.35)';
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = state === 'locked' ? PALETTE.hudDim : PALETTE.hudText;
  c.font = `bold 13px ${FONT}`;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(`[${key}] ${title}`, x + 10, y + h / 2 - (sub ? 7 : 0));
  if (sub) {
    c.fillStyle = state === 'owned' ? '#8fb573' : state === 'locked' ? '#e08a3c' : '#cfe6b8';
    c.font = `11px ${FONT}`;
    c.fillText(sub, x + 10, y + h / 2 + 10);
  }
}

function drawWorkshopPanel(c, game, view) {
  const tab = game.ui.tab || 'survival';
  const w = 260;
  const x = view.w - w - 16;
  const tabH = 26;
  const gap = 6;
  let contentH;
  if (tab === 'survival') contentH = 4 * 44 + 3 * gap;
  else if (tab === 'build') contentH = 7 * 36 + 6 * gap;
  else if (tab === 'arms') contentH = 5 * 38 + 4 * gap;
  else contentH = 2 * 42 + 5 * 36 + 6 * gap;
  const h = tabH + 8 + contentH;
  const y = view.h - h - 16;
  game.ui.workshopTabs = [];
  game.ui.workshopSlots = [];
  game.ui.craftButtons = game.ui.workshopSlots;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  const pillW = (w - 38) / 4;
  // [C] badge, left of tab bar.
  panel(c, x + 1, y + 4, 20, 18, 6);
  c.fillStyle = '#ffd76a';
  c.font = `11px ${FONT}`;
  c.textAlign = 'left';
  c.fillText('[C]', x + 4, y + tabH / 2 + 0.5);
  TABS.forEach((t, i) => {
    const px = x + 22 + i * (pillW + 4);
    const active = t.id === tab;
    c.fillStyle = active ? '#364936' : PALETTE.hudPanel;
    roundRect(c, px, y, pillW, tabH, 7);
    c.fill();
    c.strokeStyle = active ? '#ffd76a' : 'rgba(216,198,144,0.35)';
    c.lineWidth = 1.5;
    c.stroke();
    c.fillStyle = active ? '#ffd76a' : PALETTE.hudText;
    c.font = `bold 12px ${FONT}`;
    c.textAlign = 'center';
    c.fillText(t.label, px + pillW / 2, y + tabH / 2 + 0.5);
    game.ui.workshopTabs.push({ tab: t.id, x: px, y, w: pillW, h: tabH });
  });
  c.textAlign = 'left';
  let cy = y + tabH + 8;
  const p = game.player;
  const addSlot = (slot, bx, by, bw, bh) => game.ui.workshopSlots.push({ slot, x: bx, y: by, w: bw, h: bh });

  if (tab === 'survival') {
    const kinds = ['campfire', 'shelter', 'torch', 'spear'];
    kinds.forEach((kind, i) => {
      const recipe = RECIPES[kind];
      const inv = p.inv;
      const afford = recipeAffordable(recipe, inv);
      const owned = (kind === 'torch' && inv.torch > 0) || (kind === 'spear' && p.weapons.some((wp) => wp.id === 'spear'));
      const ghost = game.buildGhost && game.buildGhost.type === kind;
      const by = cy + i * (44 + gap);
      const cost = costParts(recipe, false);
      slotRow(c, game, x, by, w, 44, recipe.key, recipe.name, owned ? 'Owned' : cost.join('  '), owned ? 'owned' : afford ? 'ok' : '', ghost);
      addSlot(i, x, by, w, 44);
    });
  } else if (tab === 'build') {
    BUILDING_ORDER.forEach((type, i) => {
      const def = BUILDINGS[type];
      const locked = p.level < def.lv;
      const afford = costAffordable(def.cost, p.inv);
      const ghost = game.buildGhost && game.buildGhost.type === type;
      const by = cy + i * (36 + gap);
      const cost = costParts(def.cost, true);
      slotRow(c, game, x, by, w, 36, String(i + 1), def.name, locked ? `Lv ${def.lv}` : `${cost.join(' ')} · ${def.role}`, locked ? 'locked' : afford ? 'ok' : '', ghost);
      addSlot(i, x, by, w, 36);
    });
  } else if (tab === 'arms') {
    const cellW = 126;
    const cellH = 38;
    WEAPON_ORDER.forEach((id, i) => {
      const def = WEAPONS[id];
      const ownedIdx = p.weapons.findIndex((wp) => wp.id === id);
      const locked = p.level < def.lv;
      const afford = costAffordable(def.cost, p.inv);
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = x + col * (cellW + 8);
      const by = cy + row * (cellH + gap);
      const key = i === 9 ? '0' : String(i + 1);
      const cost = costParts(def.cost, true);
      const sub = ownedIdx >= 0 ? (ownedIdx === p.equippedIndex ? 'Owned · equipped' : 'Owned') : locked ? `Lv ${def.lv}` : cost.join(' ');
      slotRow(c, game, bx, by, cellW, cellH, key, def.short, sub, ownedIdx >= 0 ? 'owned' : locked ? 'locked' : afford ? 'ok' : '', ownedIdx === p.equippedIndex);
      addSlot(i, bx, by, cellW, cellH);
    });
  } else {
    const eq = p.weapons[p.equippedIndex];
    const branches = eq && !eq.upgraded && !WEAPONS[eq.id].fused ? UPGRADES[eq.id] : null;
    const needLv = eq ? (WEAPONS[eq.id].lv >= 3 ? 3 : 2) : 2;
    ['A', 'B'].forEach((br, i) => {
      const by = cy + i * (42 + gap);
      let title = br === 'A' ? 'Branch A' : 'Branch B';
      let sub = 'Craft a weapon first';
      let state = 'locked';
      if (eq && branches) {
        const up = branches[br];
        const locked = p.level < needLv;
        title = up.name;
        sub = locked ? `Lv ${needLv}` : costParts(up.cost, true).join(' ');
        state = locked ? 'locked' : costAffordable(up.cost, p.inv) ? 'ok' : '';
      } else if (eq) {
        sub = eq.upgraded ? 'Already upgraded' : 'Fused weapons cannot upgrade';
      }
      slotRow(c, game, x, by, w, 42, String(i + 1), title, sub, state, false);
      addSlot(i, x, by, w, 42);
    });
    const nearFire = p && game.structures.some((s) => s.type === 'campfire' && Math.hypot(p.x - s.x, p.y - s.y) < 170);
    FUSIONS.forEach((f, i) => {
      const by = cy + 2 * (42 + gap) + i * (36 + gap);
      const hasA = p.weapons.some((wp) => wp.id === f.a);
      const hasB = p.weapons.some((wp) => wp.id === f.b);
      const locked = p.level < f.lv;
      const ready = hasA && hasB && costAffordable(f.cost, p.inv) && !locked && nearFire;
      const cost = costParts(f.cost, true);
      const sub = locked ? `Lv ${f.lv}` : !nearFire ? 'Need Campfire' : `${cost.join(' ')}`;
      slotRow(c, game, x, by, w, 36, f.key, `${WEAPONS[f.a].short} + ${WEAPONS[f.b].short} → ${WEAPONS[f.result].short}`, sub, ready ? 'ok' : locked || !hasA || !hasB ? 'locked' : '', ready);
      addSlot(i + 2, x, by, w, 36);
    });
  }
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
  const eq0 = equippedWeapon(game);
  c.textAlign = 'center';
  slots.forEach((slot) => {
    panel(c, x, y, size, size, 8);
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
      const eq = eq0;
      if (eq) {
        const st = weaponStats(game, eq);
        c.fillStyle = 'rgba(0,0,0,0.65)'; roundRect(c, x + size / 2 - 18, y + 12, 36, 16, 8); c.fill();
        c.strokeStyle = st.main; c.lineWidth = 1.5; c.stroke();
        c.fillStyle = '#ffffff'; c.font = `bold 10px ${FONT}`;
        c.fillText(st.short.slice(0, 3).toUpperCase(), x + size / 2, y + 20);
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
    }
    if (slot.item === 'spear' && eq0) {
      c.fillStyle = '#ffd76a';
      c.font = `bold 11px ${FONT}`;
      c.fillText(`${game.player.equippedIndex + 1}/${game.player.weapons.length} [F]`, x + size / 2, y + size - 8);
    } else {
      const count = game.player.inv[slot.item];
      c.fillStyle = count > 0 ? PALETTE.hudText : PALETTE.hudDim;
      c.font = `bold 13px ${FONT}`;
      c.fillText(String(count), x + size / 2, y + size - 8);
    }
    if (slot.item === 'spear') game.ui.weaponSlot = { x, y, w: size, h: size };
    x += size + gap;
  });
  c.textAlign = 'left';
}

function drawHUD(c, game, view) {
  const p = game.player;
  const skin = SKINS.find((s) => s.id === p.skinId) || SKINS[0];
  c.save();
  panel(c, 16, 14, 264, 94);
  drawHeart(c, 34, 32, 8, '#e05252');
  drawBar(c, 48, 22, 204, 16, p.health / p.maxHealth, '#d94f3d', `${Math.ceil(p.health)}/${p.maxHealth}`);
  drawBerryIcon(c, 34, 58, 8);
  drawBar(c, 48, 48, 204, 16, p.hunger / 100, '#e08a3c', `${Math.ceil(p.hunger)}`);
  c.fillStyle = '#26332b';
  c.beginPath();
  c.arc(34, 79, 11, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#ffd76a';
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = '#ffd76a';
  c.font = `bold 11px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(`Lv${p.level}`, 34, 79.5);
  const curFloor = LEVELS[p.level - 1].xp;
  const nextFloor = p.level >= LEVELS.length ? null : LEVELS[p.level].xp;
  const xpFrac = nextFloor ? (p.xp - curFloor) / (nextFloor - curFloor) : 1;
  drawBar(c, 50, 71, 202, 16, xpFrac, '#2a8f88', nextFloor ? `XP ${p.xp - curFloor}/${nextFloor - curFloor}` : 'MAX LV 6');
  c.restore();

  const cx = view.w / 2;
  c.save();
  panel(c, cx - 106, 14, 212, 52);
  c.fillStyle = PALETTE.hudText;
  c.font = `bold 15px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(`Day ${game.day}`, cx, 30);
  c.font = `12px ${FONT}`;
  c.fillStyle = PALETTE.hudDim;
  c.fillText(game.phaseLabel, cx, 50);
  const dialR = 11;
  const dialX = cx - 86;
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
  panel(c, view.w - 248, 14, 232, 70);
  c.fillStyle = PALETTE.hudText;
  c.font = `bold 13px ${FONT}`;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(`Score  ${game.score.total}`, view.w - 234, 28);
  c.fillStyle = PALETTE.hudDim;
  c.font = `12px ${FONT}`;
  c.fillText(`Gathered ${game.score.gathered}   Slain ${game.score.wolvesDriven}`, view.w - 234, 47);
  c.fillStyle = skin.cloak;
  c.beginPath();
  c.arc(view.w - 229, 64, 5, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#e8d9a8';
  c.font = `11px ${FONT}`;
  c.fillText(`Skin [V]: ${skin.name} (${p.unlockedSkins.length}/6)`, view.w - 220, 64);
  game.ui.skinBadge = { x: view.w - 248, y: 14, w: 232, h: 70 };
  c.restore();

  drawInventory(c, game, view);
  drawWorkshopPanel(c, game, view);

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

function vWash(c, view, stops) {
  const g = c.createLinearGradient(0, 0, 0, view.h);
  for (const [o, col] of stops) g.addColorStop(o, col);
  c.fillStyle = g;
  c.fillRect(0, 0, view.w, view.h);
}

export function renderFrame(game) {
  const c = game.ctx;
  const view = game.view;
  const time = game.time;
  c.clearRect(0, 0, view.w, view.h);
  c.fillStyle = PALETTE.waterDeep;
  c.fillRect(0, 0, view.w, view.h);

  const zoom = game.zoom || 1;
  const cx = view.w / 2;
  const cy = view.h / 2;
  let shX = 0;
  let shY = 0;
  if (game.shake && game.shake.t > 0) {
    const f = game.shake.t / game.shake.dur;
    shX = (Math.random() * 2 - 1) * game.shake.amp * f;
    shY = (Math.random() * 2 - 1) * game.shake.amp * f;
  }
  c.save();
  c.translate(cx, cy);
  c.scale(zoom, zoom);
  c.translate(-cx - Math.round(game.camera.x) + shX, -cy - Math.round(game.camera.y) + shY);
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
    drawables.push({ y: s.y, draw: () => drawStructure(c, game, s, time) });
  }
  if (game.boat) drawables.push({ y: game.boat.y, draw: () => drawBoat(c, game.boat, time) });
  for (const w of game.wolves) {
    if (w.fade > 0) drawables.push({ y: w.y, draw: () => drawMonster(c, game, w) });
  }
  drawables.push({ y: game.player.y, draw: () => drawPlayer(c, game) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  drawProjectiles(c, game);
  drawBuildGhost(c, game);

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

  if (game.phase === 'dusk') {
    vWash(c, view, [[0, 'rgba(88, 40, 120, 0.30)'], [0.55, 'rgba(190, 70, 70, 0.16)'], [1, 'rgba(255, 130, 40, 0.24)']]);
  }

  if (game.phase === 'day' && game.clock < 30) {
    vWash(c, view, [[0, 'rgba(150, 130, 205, 0.27)'], [0.6, 'rgba(255, 180, 200, 0.14)'], [1, 'rgba(255, 200, 210, 0.08)']]);
    c.save();
    for (let i = 0; i < 3; i++) {
      const my = view.h * (0.55 + i * 0.14);
      const mx = view.w * (0.3 + i * 0.2);
      const mg = c.createRadialGradient(mx, my, 10, mx, my, 320);
      mg.addColorStop(0, 'rgba(235, 225, 245, 0.14)');
      mg.addColorStop(1, 'rgba(235, 225, 245, 0)');
      c.fillStyle = mg;
      c.fillRect(0, 0, view.w, view.h);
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

  if (game.levelFlash > 0) {
    c.fillStyle = `rgba(255, 215, 106, ${0.22 * (game.levelFlash / 0.35)})`;
    c.fillRect(0, 0, view.w, view.h);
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
      'Workshop  C / Tab      Weapons  F      Skin  V      Build  B',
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
