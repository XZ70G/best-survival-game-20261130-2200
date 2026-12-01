// Ember Isle screenshot staging: deterministic scenes for the entry's
// screenshots. A ?shot=day|night|craft|rescue URL freezes the clock and
// sets up one readable moment, so every screenshot is a real render of
// the game in a state a player can reach.

import { distance } from './random.js';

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

// Remove resources crowding a spot, so built structures (and the
// castaway, in the rescue shot) are never half-buried in a bush or tree.
function clearAround(game, x, y, r) {
  game.world.resources = game.world.resources.filter((res) => distance(x, y, res.x, res.y) > r);
}

function stageDay(game) {
  game.day = 1;
  game.clock = 34;
  game.phase = 'day';
  game.phaseLabel = 'Morning';
  // Near the south shore, so the cover frame shows beach and water.
  const px = 1020;
  const py = 1480;
  game.player.x = px;
  game.player.y = py;
  game.player.facing = Math.atan2(18, 46);
  setInventory(game, { wood: 6, stone: 4, berry: 5, fiber: 3 });
  game.structures.push({ type: 'campfire', x: px - 130, y: py - 80, builtAt: 10 });
  // A berry bush right beside the castaway, so the gather prompt is visible.
  const bush = nearestOfKind(game, 'bush', px, py);
  if (bush) { bush.x = px + 46; bush.y = py + 18; }
  clearAround(game, px - 130, py - 80, 100);
  game.player.health = 100;
  game.player.hunger = 86;
  game.score.gathered = 18;
  game.score.built = 1;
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
  setInventory(game, { wood: 9, stone: 6, berry: 4, fiber: 5, torch: 1, spear: 1 });
  game.player.torchLit = true;
  game.structures.push({ type: 'campfire', x: px + 90, y: py - 70, builtAt: 60 });
  game.structures.push({ type: 'shelter', x: px - 150, y: py + 40, builtAt: 70 });
  for (const s of game.structures) clearAround(game, s.x, s.y, 100);
  // Mid-swing at the nearest wolf: the spear arc is part of the frame.
  game.player.swing = 0.25;
  game.player.swingKind = 'spear';
  const angles = [Math.PI * 0.15, Math.PI * 0.5, Math.PI * 0.85];
  angles.forEach((a, i) => {
    game.wolves.push({
      x: px + Math.cos(a) * (240 + i * 40),
      y: py + Math.sin(a) * (240 + i * 40),
      hp: 2,
      state: 'hunt',
      attackCooldown: 0,
      phase: i * 1.7,
      fade: 1,
      howled: true,
    });
  });
  game.player.health = 78;
  game.player.hunger = 62;
  game.score.gathered = 24;
  game.score.built = 2;
  freezeClock(game);
}

function stageCraft(game) {
  game.day = 2;
  game.clock = 100;
  game.phase = 'dusk';
  game.phaseLabel = 'Dusk';
  game.darkness = 0.3;
  const px = 1180;
  const py = 1040;
  game.player.x = px;
  game.player.y = py;
  game.player.facing = -Math.PI / 2;
  setInventory(game, { wood: 9, stone: 6, berry: 8, fiber: 5, torch: 1, spear: 1 });
  game.structures.push({ type: 'campfire', x: px + 110, y: py - 50, builtAt: 40 });
  game.structures.push({ type: 'shelter', x: px - 120, y: py - 90, builtAt: 80 });
  for (const s of game.structures) clearAround(game, s.x, s.y, 100);
  game.player.health = 92;
  game.player.hunger = 74;
  game.score.gathered = 41;
  game.score.built = 2;
  game.toast('Shelter raised. Wolves will not enter its ring.');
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
  setInventory(game, { wood: 4, stone: 2, berry: 6, fiber: 2, torch: 1, spear: 1 });
  game.structures.push({ type: 'campfire', x: px - 160, y: py - 120, builtAt: 40 });
  game.structures.push({ type: 'shelter', x: px + 140, y: py - 140, builtAt: 80 });
  for (const s of game.structures) clearAround(game, s.x, s.y, 100);
  // Keep the castaway clear of gatherables: no prompt pill in the climax.
  clearAround(game, px, py, 90);
  game.boat = { x: 1200, y: 1620 };
  game.wolves.push({
    x: 1520,
    y: 1060,
    hp: 2,
    state: 'flee',
    attackCooldown: 0,
    phase: 1,
    fade: 1,
    howled: true,
  });
  game.player.health = 88;
  game.player.hunger = 70;
  game.score.gathered = 63;
  game.score.built = 2;
  game.score.wolvesDriven = 3;
  game.toast('A rescue boat! Reach the shore!');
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
  game.score = { gathered: 0, built: 0, wolvesDriven: 0, total: 0 };
  stage(game);
  game.score.total = game.day * 100 + game.score.gathered * 5 + game.score.wolvesDriven * 25;
  game.camera.x = game.player.x - game.view.w / 2;
  game.camera.y = game.player.y - game.view.h / 2;
  return true;
}
