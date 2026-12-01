// Ember Isle main: the game state, the loop, the clock that turns day
// into night, the camera, the weather, and the win and lose conditions.

import {
  DAY_END,
  DAY_LENGTH,
  DUSK_END,
  LIGHT_FIRE,
  LIGHT_SHELTER,
  NIGHT_DARKNESS,
  RESCUE_DAY,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './config.js';
import { clamp, distance, mulberry32, randRange } from './random.js';
import { SPAWN_X, SPAWN_Y, generateWorld, nearestResource, regrowBushes } from './world.js';
import { attackWithSpear, craftItem, createPlayer, eatBerry, gatherTarget, movePlayer, updatePlayerStats } from './player.js';
import { nearestWolfDistance, spawnNightWolves, updateWolves } from './wolves.js';
import { createSoundBank } from './audio.js';
import { attachInput } from './input.js';
import { buildGroundCanvas, renderFrame } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const debugStatus = document.getElementById('debug-status');

const game = {
  canvas,
  ctx,
  view: { w: 1280, h: 800 },
  groundCanvas: null,
  world: null,
  player: null,
  wolves: [],
  structures: [],
  boat: null,
  floatTexts: [],
  toasts: [],
  score: { gathered: 0, built: 0, wolvesDriven: 0, total: 0 },
  mode: 'title',
  day: 1,
  clock: 0,
  phase: 'day',
  phaseLabel: 'Morning',
  darkness: 0,
  frozen: false,
  zoom: 1,
  time: 0,
  camera: { x: 0, y: 0 },
  weather: { rain: 0, rainTarget: 0, rainTimer: 26, drops: [], clouds: [] },
  fireflies: [],
  input: null,
  sounds: createSoundBank(),
  ui: { craftButtons: [] },
  nearestTarget: null,
  nearestWolf: Infinity,
  goal: '',
  muted: false,
  nightSpawned: false,
  boatSpawned: false,
};

game.toast = (text) => {
  game.toasts.push({ text, life: 3.2 });
  if (game.toasts.length > 3) game.toasts.shift();
};

game.die = () => {
  if (game.mode !== 'playing') return;
  game.mode = 'dead';
  game.sounds.nightSting();
};

function computePhase() {
  if (game.clock < DAY_END) return 'day';
  if (game.clock < DUSK_END) return 'dusk';
  return 'night';
}

function computePhaseLabel() {
  if (game.phase === 'night') return 'Night — wolves hunt';
  if (game.phase === 'dusk') return 'Dusk — night is coming';
  if (game.clock < 30) return 'Morning';
  if (game.clock < 62) return 'Midday';
  return 'Afternoon';
}

function computeDarkness() {
  if (game.phase === 'day') return 0;
  if (game.phase === 'dusk') return ((game.clock - DAY_END) / (DUSK_END - DAY_END)) * NIGHT_DARKNESS;
  return NIGHT_DARKNESS;
}

function computeGoal() {
  const hasFire = game.structures.some((s) => s.type === 'campfire');
  const hasShelter = game.structures.some((s) => s.type === 'shelter');
  if (!hasFire) return 'Goal: build a campfire before dark — press 1 (5 wood, 3 stone)';
  if (!hasShelter) return 'Goal: build a shelter — press 2 (8 wood, 4 fiber)';
  if (game.player.inv.spear < 1) return 'Goal: craft a spear to fight wolves — press 4';
  if (game.day < RESCUE_DAY) return `Goal: survive until dawn of Day ${RESCUE_DAY} — the boat is coming`;
  return 'Goal: reach the rescue boat on the shore!';
}

function initGame(seed) {
  game.world = generateWorld(seed);
  game.groundCanvas = buildGroundCanvas(game.world);
  game.player = createPlayer(SPAWN_X, SPAWN_Y);
  game.wolves = [];
  game.structures = [];
  game.boat = null;
  game.floatTexts = [];
  game.toasts = [];
  game.score = { gathered: 0, built: 0, wolvesDriven: 0, total: 0 };
  game.day = 1;
  game.clock = 6;
  game.phase = 'day';
  game.phaseLabel = 'Morning';
  game.darkness = 0;
  game.frozen = false;
  game.zoom = 1;
  game.nightSpawned = false;
  game.boatSpawned = false;
  game.weather = { rain: 0, rainTarget: 0, rainTimer: 26, drops: [], clouds: [] };
  const rng = mulberry32(seed + 5);
  for (let i = 0; i < 4; i++) {
    game.weather.clouds.push({
      x: randRange(rng, 300, 2100),
      y: randRange(rng, 300, 1500),
      rx: randRange(rng, 180, 320),
      ry: randRange(rng, 60, 110),
      speed: randRange(rng, 4, 9),
    });
  }
  game.fireflies = [];
  for (let i = 0; i < 26; i++) {
    game.fireflies.push({ x: randRange(rng, 700, 1700), y: randRange(rng, 500, 1500), phase: rng() * Math.PI * 2 });
  }
  game.camera.x = game.player.x - game.view.w / 2;
  game.camera.y = game.player.y - game.view.h / 2;
  game.goal = computeGoal();
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  game.view.w = window.innerWidth;
  game.view.h = window.innerHeight;
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const actions = {
  start() {
    if (game.mode !== 'title') return;
    game.mode = 'playing';
    game.sounds.unlock();
    game.sounds.dawnChime();
    game.toast('Gather wood and stone. Build a campfire before night.');
  },
  togglePause() {
    if (game.mode === 'playing') game.mode = 'paused';
    else if (game.mode === 'paused') game.mode = 'playing';
  },
  restart() {
    initGame(Math.floor(Math.random() * 1000000000));
    game.mode = 'playing';
  },
  gather() {
    gatherTarget(game);
  },
  eat() {
    eatBerry(game);
  },
  craft(kind) {
    craftItem(game, kind);
  },
  attack() {
    attackWithSpear(game);
  },
  toggleTorch() {
    const p = game.player;
    if (p.inv.torch < 1) {
      game.toast('No torch. Craft one with key 3.');
      game.sounds.denied();
      return;
    }
    p.torchLit = !p.torchLit;
    game.sounds.click();
    game.toast(p.torchLit ? 'Torch lit.' : 'Torch out.');
  },
  toggleMute() {
    game.muted = !game.muted;
    game.sounds.setMuted(game.muted);
    game.toast(game.muted ? 'Sound off.' : 'Sound on.');
  },
};

attachInput(game, canvas, actions);

function updateWeather(dt) {
  const w = game.weather;
  w.rainTimer -= dt;
  if (w.rainTimer <= 0) {
    w.rainTarget = w.rainTarget > 0.5 ? 0 : 1;
    w.rainTimer = w.rainTarget > 0.5 ? 14 : 34 + Math.random() * 30;
  }
  w.rain += (w.rainTarget - w.rain) * Math.min(1, dt * 0.7);
  if (w.rain > 0.05) {
    if (w.drops.length < 70) {
      w.drops.push({ x: Math.random() * game.view.w, y: Math.random() * game.view.h, s: 500 + Math.random() * 300 });
    }
    for (const d of w.drops) {
      d.y += d.s * dt;
      d.x -= 60 * dt;
      if (d.y > game.view.h + 20) {
        d.y = -20;
        d.x = Math.random() * (game.view.w + 100);
      }
    }
  } else {
    w.drops.length = 0;
  }
  for (const cloud of w.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x - cloud.rx > WORLD_WIDTH) cloud.x = -cloud.rx;
  }
}

function update(dt) {
  game.time += dt;
  if (game.mode !== 'playing') return;

  if (!game.frozen) {
    const prevPhase = game.phase;
    game.clock += dt;
    if (game.clock >= DAY_LENGTH) {
      game.clock -= DAY_LENGTH;
      game.day += 1;
      game.nightSpawned = false;
      game.sounds.dawnChime();
      if (game.day === RESCUE_DAY && !game.boatSpawned) {
        game.boatSpawned = true;
        game.boat = { x: 1200, y: 1630 };
        game.toast('A rescue boat! Reach the shore!');
        game.sounds.rescue();
      } else {
        game.toast(`Day ${game.day}. The island is quiet — for now.`);
      }
    }
    game.phase = computePhase();
    game.phaseLabel = computePhaseLabel();
    game.darkness = computeDarkness();
    if (game.phase === 'night' && prevPhase !== 'night' && !game.nightSpawned) {
      game.nightSpawned = true;
      game.sounds.nightSting();
      spawnNightWolves(game, Math.min(2 + game.day, 6));
    }
    regrowBushes(game.world, dt);
    movePlayer(game, dt);
    updatePlayerStats(game, dt);
    updateWolves(game, dt);
    updateWeather(dt);
    if (game.boat && distance(game.player.x, game.player.y, game.boat.x, game.boat.y) < 56) {
      game.mode = 'rescued';
      game.sounds.rescue();
    }
    if (game.player.health <= 0) game.die();
  }

  game.nearestTarget = nearestResource(game.world, game.player.x, game.player.y, 72);
  if (game.nearestTarget) {
    const labels = { tree: 'Chop', rock: 'Mine', bush: 'Pick berries', grass: 'Cut grass', driftwood: 'Gather wood' };
    game.nearestTarget.label = labels[game.nearestTarget.kind] || 'Gather';
  }
  game.nearestWolf = nearestWolfDistance(game);
  game.score.total = game.day * 100 + game.score.gathered * 5 + game.score.built * 40 + game.score.wolvesDriven * 25;
  game.goal = computeGoal();

  // With a zoomed camera the visible world is smaller, so the clamp uses
  // the zoomed view size; at zoom 1 this is the old behaviour exactly.
  const zoom = game.zoom || 1;
  const ew = game.view.w / zoom;
  const eh = game.view.h / zoom;
  const tx = game.player.x - ew / 2;
  const ty = game.player.y - eh / 2;
  game.camera.x = clamp(tx, 0, WORLD_WIDTH - ew);
  game.camera.y = clamp(ty, 0, WORLD_HEIGHT - eh);
  if (ew >= WORLD_WIDTH) game.camera.x = (WORLD_WIDTH - ew) / 2;
  if (eh >= WORLD_HEIGHT) game.camera.y = (WORLD_HEIGHT - eh) / 2;

  // A staged shot freezes the clock, but its floating numbers and toasts
  // are the moment itself: hold them for the camera instead of letting
  // them decay before the screenshot. Live play is never frozen, so the
  // live game is unchanged.
  if (!game.frozen) {
    for (const f of game.floatTexts) f.life -= dt;
    game.floatTexts = game.floatTexts.filter((f) => f.life > 0);
    for (const t of game.toasts) t.life -= dt;
    game.toasts = game.toasts.filter((t) => t.life > 0);
  }
}

let last = performance.now();
let debugTick = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  renderFrame(game);
  debugTick += dt;
  if (debugTick > 0.25) {
    debugTick = 0;
    debugStatus.textContent = JSON.stringify({
      mode: game.mode,
      day: game.day,
      clock: Math.round(game.clock),
      phase: game.phase,
      health: Math.round(game.player.health),
      hunger: Math.round(game.player.hunger),
      inv: game.player.inv,
      wolves: game.wolves.length,
      structures: game.structures.length,
      score: game.score.total,
    });
  }
  requestAnimationFrame(frame);
}

initGame(20261130);
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  stageShot(game, shot);
  game.mode = 'playing';
}
window.__emberIsle = game;
requestAnimationFrame(frame);
