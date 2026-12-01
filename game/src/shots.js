
import { LIGHT_SHELTER } from './config.js';
import { BUILDINGS } from './content.js';
import { gatherTarget } from './player.js';
import { distance } from './random.js';
import { createMonster } from './wolves.js';

function nearestOfKind(game, kind, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const r of game.world.resources) {
    if (r.kind !== kind || r.hits <= 0) continue;
    const d = distance(x, y, r.x, r.y);
    if (d < bestD) {
      best = r;
      bestD = d;
    }
  }
  return best;
}

function setInventory(game, inv) {
  Object.assign(game.player.inv, { wood: 0, stone: 0, fiber: 0, berry: 0, torch: 0, spear: 0 }, inv);
}

function freezeClock(game) {
  game.frozen = true;
}

function clearAround(game, x, y, r) {
  game.world.resources = game.world.resources.filter((res) => distance(x, y, res.x, res.y) > r);
}

function addStructure(game, type, x, y, extra) {
  const def = BUILDINGS[type];
  const s = { type, x, y, hp: def.hp, maxHp: def.hp, builtAt: 10, stored: 0, ...(extra || {}) };
  game.structures.push(s);
  clearAround(game, x, y, 100);
  return s;
}

function addMonster(game, kind, x, y, overrides) {
  const m = createMonster(kind, x, y, game.player.level);
  Object.assign(m, overrides || {});
  game.wolves.push(m);
  return m;
}

function addFloat(game, text, x, y, color) {
  game.floatTexts.push({ text, x, y, life: 1.1, maxLife: 1.2, color: color || '#ffffff', kind: 'pop' });
}

function stageDay(game) {
  game.day = 1;
  game.clock = 102;
  game.phase = 'dusk';
  game.phaseLabel = 'Dusk — night is coming';
  game.darkness = 0.57;
  const px = 1020;
  const py = 1480;
  game.player.x = px;
  game.player.y = py;
  game.player.skinId = 'drifter';
  game.player.unlockedSkins = ['drifter'];
  addStructure(game, 'campfire', px - 130, py - 80);
  addStructure(game, 'torchPost', px - 60, py - 30);
  addStructure(game, 'fishTrap', px + 90, py + 175);
  const bush = nearestOfKind(game, 'bush', px, py);
  if (bush) { bush.x = px + 65; bush.y = py + 15; }
  const tree = nearestOfKind(game, 'tree', px, py);
  if (tree) { tree.x = px - 35; tree.y = py - 45; tree.hits = 1; }
  addMonster(game, 'wolf', 965, 1605, { state: 'hunt', howled: true, phase: 1 });
  addMonster(game, 'bat', 880, 1500, { state: 'hunt', howled: true, phase: 2 });
  setInventory(game, { wood: 5, stone: 4, berry: 5, fiber: 3 });
  gatherTarget(game);
  game.toasts = [];
  setInventory(game, { wood: 6, stone: 4, berry: 5, fiber: 3 });
  game.player.health = 100;
  game.player.hunger = 86;
  game.score.gathered = 18;
  game.score.built = 1;
  game.player.torchLit = true;
  game.ui.tab = 'survival';
  game.zoom = 1.3;
  freezeClock(game);
}

function stageNight(game) {
  game.day = 1;
  game.clock = 132;
  game.phase = 'night';
  game.phaseLabel = 'Night';
  game.darkness = 0.82;
  const px = 1200;
  const py = 1060;
  game.player.x = px;
  game.player.y = py;
  game.player.facing = Math.PI / 4;
  game.player.level = 3;
  game.player.xp = 420;
  game.player.skinId = 'wolfbane';
  game.player.unlockedSkins = ['drifter', 'stalker', 'wolfbane'];
  game.player.weapons = [
    { id: 'spear', upgraded: true, upgrade: 'A' },
    { id: 'bow', upgraded: false, upgrade: null },
  ];
  game.player.equippedIndex = 0;
  setInventory(game, { wood: 9, stone: 6, berry: 4, fiber: 5, torch: 1, spear: 0 });
  game.player.torchLit = true;
  addStructure(game, 'campfire', px + 90, py - 70);
  addStructure(game, 'shelter', px - 150, py + 40);
  addStructure(game, 'torchPost', px + 40, py + 20);
  game.player.swing = 0.25;
  game.player.swingKind = 'spear';
  const wolf = addMonster(game, 'wolf', px + 190, py + 160, { state: 'hunt', howled: true, phase: 1, flash: 0.06 });
  wolf.hp = 8;
  const boar = addMonster(game, 'boar', px + 250, py + 170, { state: 'hunt', howled: true, phase: 2 });
  boar.chargeState = 'tele';
  boar.chargeDir = Math.atan2(py - boar.y, px - boar.x);
  addMonster(game, 'lurker', px, py + 270, { state: 'hunt', howled: true, phase: 3, cloaked: false });
  addMonster(game, 'bat', px + 220, py - 180, { state: 'hunt', howled: true, phase: 4 });
  game.enemyProjectiles.push({ x: px - 20, y: py + 300, vx: 0, vy: -180, kind: 'acid', friendly: false, life: 2, maxLife: 2, r: 5 });
  addFloat(game, '-1', wolf.x, wolf.y - 40, '#ffb3b3');
  game.player.health = 78;
  game.player.hunger = 62;
  game.score.gathered = 24;
  game.score.built = 2;
  game.ui.tab = 'arms';
  freezeClock(game);
}

function stageCraft(game) {
  game.day = 2;
  game.clock = 101;
  game.phase = 'dusk';
  game.phaseLabel = 'Dusk';
  game.darkness = 0.16;
  const px = 1228;
  const py = 1076;
  game.player.x = px;
  game.player.y = py;
  game.player.level = 3;
  game.player.xp = 440;
  game.player.skinId = 'warden';
  game.player.unlockedSkins = ['drifter', 'stalker', 'warden'];
  game.player.weapons = [
    { id: 'spear', upgraded: true, upgrade: 'B' },
    { id: 'chakram', upgraded: false, upgrade: null },
  ];
  game.player.equippedIndex = 1;
  setInventory(game, { wood: 9, stone: 6, berry: 8, fiber: 5, torch: 1, spear: 0 });
  addStructure(game, 'campfire', px + 62, py - 86);
  const shelter = addStructure(game, 'shelter', px - 168, py - 126);
  addStructure(game, 'spikeWall', px - 48, py + 54);
  addStructure(game, 'spikeWall', px + 32, py + 84);
  addStructure(game, 'spikeWall', px + 112, py + 54);
  addStructure(game, 'dryingRack', px + 132, py - 96, { stored: 2 });
  addStructure(game, 'torchPost', px + 12, py - 56);
  addStructure(game, 'watchtower', px + 192, py - 96);
  const dirX = (px - shelter.x) / distance(px, py, shelter.x, shelter.y);
  const dirY = (py - shelter.y) / distance(px, py, shelter.x, shelter.y);
  const ringX = shelter.x + dirX * LIGHT_SHELTER;
  const ringY = shelter.y + dirY * LIGHT_SHELTER;
  addMonster(game, 'wolf', ringX, ringY, { state: 'hunt', howled: true, phase: 1, flash: 0.06 });
  const crab = addMonster(game, 'crab', px + 242, py + 24, { state: 'hunt', howled: true, phase: 2, flash: 0.06 });
  game.projectiles.push({ x: px + 190, y: py - 10, vx: 120, vy: -30, kind: 'chakram', friendly: true, life: 2, maxLife: 2, r: 11, color: '#ffd76a' });
  addFloat(game, '-16', crab.x, crab.y - 40, '#ffb3b3');
  game.player.swing = 0.25;
  game.player.swingKind = 'chakram';
  game.player.facing = Math.atan2(crab.y - py, crab.x - px);
  game.player.health = 92;
  game.player.hunger = 74;
  game.score.gathered = 41;
  game.score.built = 2;
  game.score.wolvesDriven = 2;
  game.toast('Cyclone Chakram spins true!');
  game.ui.tab = 'build';
  freezeClock(game);
}

function stageRescue(game) {
  game.day = 4;
  game.clock = 8;
  game.phase = 'day';
  game.phaseLabel = 'Morning';
  game.darkness = 0;
  const px = 1200;
  const py = 1380;
  game.player.x = px;
  game.player.y = py;
  game.player.facing = Math.PI / 2;
  game.player.level = 4;
  game.player.xp = 760;
  game.player.skinId = 'sovereign';
  game.player.unlockedSkins = ['drifter', 'stalker', 'warden', 'wolfbane', 'corsair', 'sovereign'];
  game.player.weapons = [
    { id: 'spear', upgraded: false, upgrade: null },
    { id: 'whip', upgraded: false, upgrade: null },
  ];
  game.player.equippedIndex = 0;
  setInventory(game, { wood: 4, stone: 3, berry: 6, fiber: 2, torch: 1, spear: 0 });
  addStructure(game, 'campfire', px - 120, py - 40);
  addStructure(game, 'shelter', px + 140, py - 140);
  addStructure(game, 'torchPost', px - 60, py - 60);
  addStructure(game, 'watchtower', px + 220, py - 200);
  clearAround(game, px, py, 90);
  game.boat = { x: 1200, y: 1620, arrived: true };
  const alpha = addMonster(game, 'alpha', px + 320, py - 320, { state: 'flee', howled: true, phase: 1, fade: 0.85 });
  alpha.hp = 120;
  addMonster(game, 'wolf', px + 360, py + 40, { state: 'flee', howled: true, phase: 2 });
  game.player.swing = 0.25;
  game.player.swingKind = 'spear';
  game.player.health = 88;
  game.player.hunger = 70;
  game.score.gathered = 63;
  game.score.built = 2;
  game.score.wolvesDriven = 3;
  game.toast('A rescue boat! Reach the shore!');
  game.ui.tab = 'forge';
  freezeClock(game);
}

export function stageShot(game, name) {
  const stages = { day: stageDay, night: stageNight, craft: stageCraft, rescue: stageRescue };
  const stage = stages[name];
  if (!stage) return false;
  game.mode = 'playing';
  game.structures = [];
  game.wolves = [];
  game.boat = null;
  game.floatTexts = [];
  game.toasts = [];
  game.projectiles = [];
  game.enemyProjectiles = [];
  game.particles = [];
  game.hitFlashes = [];
  game.beams = [];
  game.buildGhost = null;
  game.zoom = 1;
  game.score = { gathered: 0, built: 0, wolvesDriven: 0, fused: 0, total: 0 };
  stage(game);
  game.score.total = game.day * 100 + game.score.gathered * 5 + game.score.wolvesDriven * 25;
  game.camera.x = game.player.x - game.view.w / 2;
  game.camera.y = game.player.y - game.view.h / 2;
  return true;
}
