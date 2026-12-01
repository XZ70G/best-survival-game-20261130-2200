// Ember Isle world: the island itself. It places every tree, rock, bush and
// tuft once from a seed, and answers where land is and what can be gathered.

import {
  BEACH_WIDTH,
  ISLAND_CX,
  ISLAND_CY,
  ISLAND_RX,
  ISLAND_RY,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './config.js';
import { chance, clamp, distance, mulberry32, pick, randInt, randRange } from './random.js';

export const SPAWN_X = 1200;
export const SPAWN_Y = 1060;

function insideEllipse(x, y, cx, cy, rx, ry) {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return dx * dx + dy * dy <= 1;
}

export function isLand(x, y) {
  return insideEllipse(x, y, ISLAND_CX, ISLAND_CY, ISLAND_RX, ISLAND_RY);
}

export function isBeach(x, y) {
  return (
    insideEllipse(x, y, ISLAND_CX, ISLAND_CY, ISLAND_RX + BEACH_WIDTH, ISLAND_RY + BEACH_WIDTH * 0.7) &&
    !isLand(x, y)
  );
}

export function clampToLand(x, y, margin) {
  if (isLand(x, y)) return { x, y };
  const dx = (x - ISLAND_CX) / ISLAND_RX;
  const dy = (y - ISLAND_CY) / ISLAND_RY;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const scale = (1 - margin / 1000) / len;
  return { x: ISLAND_CX + dx * scale * ISLAND_RX, y: ISLAND_CY + dy * scale * ISLAND_RY };
}

function scatterPoint(rng, minRx, maxRx) {
  for (let tries = 0; tries < 40; tries++) {
    const angle = rng() * Math.PI * 2;
    const radius = Math.sqrt(rng());
    const x = ISLAND_CX + Math.cos(angle) * ISLAND_RX * radius * maxRx;
    const y = ISLAND_CY + Math.sin(angle) * ISLAND_RY * radius * maxRx;
    if (x < 60 || x > WORLD_WIDTH - 60 || y < 60 || y > WORLD_HEIGHT - 60) continue;
    if (distance(x, y, SPAWN_X, SPAWN_Y) < 150) continue;
    if (radius < minRx) continue;
    return { x, y };
  }
  return null;
}

export function generateWorld(seed) {
  const rng = mulberry32(seed);
  const resources = [];
  let id = 0;
  const add = (kind, x, y, extra) => {
    resources.push({ id: id++, kind, x, y, phase: rng() * Math.PI * 2, ...extra });
  };

  for (let i = 0; i < 64; i++) {
    const p = scatterPoint(rng, 0.12, 0.96);
    if (!p) continue;
    const palm = isBeach(p.x, p.y) || chance(rng, 0.3);
    add('tree', p.x, p.y, { hits: 3, maxHits: 3, variant: palm ? 'palm' : 'pine', r: 18 });
  }
  for (let i = 0; i < 26; i++) {
    const p = scatterPoint(rng, 0.1, 0.95);
    if (!p) continue;
    add('rock', p.x, p.y, { hits: 3, maxHits: 3, variant: pick(rng, ['round', 'flat', 'tall']), r: 20 });
  }
  for (let i = 0; i < 22; i++) {
    const p = scatterPoint(rng, 0.15, 0.92);
    if (!p) continue;
    add('bush', p.x, p.y, { hits: 1, maxHits: 1, berries: 3, regrow: 0, r: 16 });
  }
  for (let i = 0; i < 48; i++) {
    const p = scatterPoint(rng, 0.05, 0.97);
    if (!p) continue;
    add('grass', p.x, p.y, { hits: 1, maxHits: 1, r: 10 });
  }
  for (let i = 0; i < 9; i++) {
    const angle = rng() * Math.PI * 2;
    const x = ISLAND_CX + Math.cos(angle) * (ISLAND_RX + randRange(rng, 6, BEACH_WIDTH - 8));
    const y = ISLAND_CY + Math.sin(angle) * (ISLAND_RY + randRange(rng, 6, BEACH_WIDTH * 0.7 - 8));
    if (x < 40 || x > WORLD_WIDTH - 40 || y < 40 || y > WORLD_HEIGHT - 40) continue;
    add('driftwood', x, y, { hits: 1, maxHits: 1, r: 14 });
  }

  const flowers = [];
  for (let i = 0; i < 90; i++) {
    const p = scatterPoint(rng, 0.05, 0.95);
    if (!p) continue;
    flowers.push({ x: p.x, y: p.y, color: pick(rng, ['#e86a92', '#f2d06b', '#ffffff', '#c99df2']), s: randRange(rng, 2, 3.5) });
  }
  const pebbles = [];
  for (let i = 0; i < 70; i++) {
    const p = scatterPoint(rng, 0.85, 1.04);
    if (!p) continue;
    pebbles.push({ x: p.x, y: p.y, s: randRange(rng, 2, 5) });
  }

  return { seed, resources, flowers, pebbles };
}

export function resourceLabel(kind) {
  if (kind === 'tree') return 'Chop';
  if (kind === 'rock') return 'Mine';
  if (kind === 'bush') return 'Pick berries';
  if (kind === 'grass') return 'Cut grass';
  return 'Gather wood';
}

export function resourceYield(kind) {
  if (kind === 'tree') return { item: 'wood', amount: 1 };
  if (kind === 'rock') return { item: 'stone', amount: 1 };
  if (kind === 'bush') return { item: 'berry', amount: 3 };
  if (kind === 'grass') return { item: 'fiber', amount: 2 };
  return { item: 'wood', amount: 2 };
}

export function nearestResource(world, x, y, range) {
  let best = null;
  let bestD = range;
  for (const r of world.resources) {
    if (r.hits <= 0) continue;
    if (r.kind === 'bush' && r.berries <= 0) continue;
    const d = distance(x, y, r.x, r.y);
    if (d < bestD) {
      best = r;
      bestD = d;
    }
  }
  return best;
}

export function solidAt(world, structures, x, y, radius) {
  for (const r of world.resources) {
    if (r.hits <= 0) continue;
    if (r.kind !== 'tree' && r.kind !== 'rock') continue;
    if (distance(x, y, r.x, r.y) < r.r + radius) return r;
  }
  for (const s of structures) {
    if (distance(x, y, s.x, s.y) < 26 + radius) return s;
  }
  return null;
}

export function regrowBushes(world, dt) {
  for (const r of world.resources) {
    if (r.kind !== 'bush' || r.berries > 0) continue;
    r.regrow -= dt;
    if (r.regrow <= 0) {
      r.berries = 3;
      r.hits = 1;
    }
  }
}

export function randomShorePoint(rng) {
  const angle = randRange(rng, Math.PI * 0.15, Math.PI * 0.85);
  return {
    x: ISLAND_CX + Math.cos(angle) * (ISLAND_RX + 30),
    y: ISLAND_CY + Math.sin(angle) * (ISLAND_RY + 24),
  };
}

export function clampWorld(x, y) {
  return { x: clamp(x, 30, WORLD_WIDTH - 30), y: clamp(y, 30, WORLD_HEIGHT - 30) };
}

export { randInt };
