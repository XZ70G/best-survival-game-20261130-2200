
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
  if (kind === 'tree') return { item: 'wood', amount: 2 };
  if (kind === 'rock') return { item: 'stone', amount: 2 };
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

export function solidAt(world, structures, x, y, radius, isMonster = false) {
  for (const r of world.resources) {
    if (r.hits <= 0) continue;
    if (r.kind !== 'tree' && r.kind !== 'rock') continue;
    if (distance(x, y, r.x, r.y) < r.r + radius) return r;
  }
  for (const s of structures) {
    const col = s.col || { player: 26, monster: 26 };
    const sr = isMonster ? col.monster : col.player;
    if (distance(x, y, s.x, s.y) < sr + radius) return s;
  }
  return null;
}

export function isShore(x, y) {
  if (isBeach(x, y)) return true;
  if (!isLand(x, y)) return false;
  const dx = (x - ISLAND_CX) / ISLAND_RX;
  const dy = (y - ISLAND_CY) / ISLAND_RY;
  return dx * dx + dy * dy > 0.72;
}

export function canPlaceBuilding(game, type, x, y) {
  const def = game.buildingsDef[type];
  if (!def) return { ok: false, reason: 'Unknown structure.' };
  if (game.player.level < def.lv) return { ok: false, reason: `Needs Lv ${def.lv}.` };
  const inv = game.player.inv;
  if (inv.wood < def.cost.w || inv.stone < def.cost.s || inv.fiber < def.cost.f) {
    return { ok: false, reason: `Needs ${def.cost.w} wood, ${def.cost.s} stone, ${def.cost.f} fiber.` };
  }
  if (def.terrain === 'shore' ? !isShore(x, y) : !isLand(x, y)) {
    return { ok: false, reason: def.terrain === 'shore' ? 'Fish traps go on the shore.' : 'Needs open land.' };
  }
  if (def.max) {
    const count = game.structures.filter((s) => s.type === type).length;
    if (count >= def.max) return { ok: false, reason: `Only ${def.max} ${def.name}s.` };
  }
  for (const r of game.world.resources) {
    if (r.hits <= 0) continue;
    if ((r.kind === 'tree' || r.kind === 'rock') && distance(x, y, r.x, r.y) < r.r + 14) {
      return { ok: false, reason: 'Too close to a tree or rock.' };
    }
  }
  for (const s of game.structures) {
    if (distance(x, y, s.x, s.y) < def.spacing) return { ok: false, reason: 'Too close to another build.' };
  }
  return { ok: true };
}

export function regrowBushes(world, dt) {
  for (const r of world.resources) {
    if (r.kind === 'bush') {
      if (r.berries > 0) continue;
      r.regrow -= dt;
      if (r.regrow <= 0) {
        r.berries = 3;
        r.hits = 1;
      }
      continue;
    }
    if (r.hits <= 0 && r.maxHits > 0) {
      if (r.regrow === undefined) r.regrow = 135;
      r.regrow -= dt;
      if (r.regrow <= 0) r.hits = r.maxHits;
    }
  }
}

export const regrowWorld = regrowBushes;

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
