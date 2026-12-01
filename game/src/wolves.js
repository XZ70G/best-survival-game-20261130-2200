// Ember Isle wolves: the night threat. They hunt the castaway after dark,
// shy away from firelight, and run for the trees at dawn.

import { LIGHT_FIRE, LIGHT_SHELTER, LIGHT_TORCH, WOLF_ATTACK_COOLDOWN, WOLF_ATTACK_RANGE, WOLF_DAMAGE, WOLF_HEALTH, WOLF_SPEED } from './config.js';
import { angleTo, clamp, distance, mulberry32, randRange } from './random.js';
import { isLand } from './world.js';

export function createWolf(x, y) {
  return {
    x,
    y,
    hp: WOLF_HEALTH,
    state: 'hunt',
    attackCooldown: 0,
    phase: Math.random() * Math.PI * 2,
    fade: 1,
    howled: false,
    flash: 0,
  };
}

function safeRadiusAt(game, x, y) {
  for (const s of game.structures) {
    const d = distance(x, y, s.x, s.y);
    if (s.type === 'campfire' && d < LIGHT_FIRE) return { cx: s.x, cy: s.y, r: LIGHT_FIRE };
    if (s.type === 'shelter' && d < LIGHT_SHELTER) return { cx: s.x, cy: s.y, r: LIGHT_SHELTER };
  }
  const p = game.player;
  if (p.torchLit && p.inv.torch > 0) {
    const d = distance(x, y, p.x, p.y);
    if (d < LIGHT_TORCH) return { cx: p.x, cy: p.y, r: LIGHT_TORCH };
  }
  return null;
}

function spawnEdgePoint(game, rng) {
  const angle = rng() * Math.PI * 2;
  const x = 1200 + Math.cos(angle) * 980;
  const y = 900 + Math.sin(angle) * 700;
  return { x: clamp(x, 80, 2320), y: clamp(y, 80, 1720) };
}

export function spawnNightWolves(game, count) {
  const rng = mulberry32((game.day * 7919 + 13) >>> 0);
  let spawned = 0;
  for (let i = 0; i < count; i++) {
    const p = spawnEdgePoint(game, rng);
    if (!isLand(p.x, p.y)) continue;
    game.wolves.push(createWolf(p.x, p.y));
    spawned += 1;
  }
  if (spawned > 0) {
    game.sounds.howl();
    game.toast(`${spawned} ${spawned === 1 ? 'wolf' : 'wolves'} stalk out of the dark. Stay near your fire!`);
  }
  return spawned;
}

export function updateWolves(game, dt) {
  const p = game.player;
  for (const wolf of game.wolves) {
    if (wolf.flash > 0) wolf.flash -= dt;
    if (wolf.state === 'dead') {
      wolf.fade -= dt * 1.4;
      continue;
    }
    wolf.phase += dt * 9;
    if (wolf.attackCooldown > 0) wolf.attackCooldown -= dt;
    const dPlayer = distance(wolf.x, wolf.y, p.x, p.y);

    if (game.phase === 'day' || game.phase === 'dusk') {
      wolf.state = 'flee';
    }

    if (wolf.state === 'flee') {
      const angle = angleTo(p.x, p.y, wolf.x, wolf.y);
      wolf.x += Math.cos(angle) * WOLF_SPEED * 1.25 * dt;
      wolf.y += Math.sin(angle) * WOLF_SPEED * 1.25 * dt;
      if (!isLand(wolf.x, wolf.y) || dPlayer > 900) wolf.fade -= dt * 2;
      continue;
    }

    const safe = safeRadiusAt(game, wolf.x, wolf.y);
    if (safe) {
      const angle = angleTo(safe.cx, safe.cy, wolf.x, wolf.y);
      const want = safe.r + 26;
      const d = distance(wolf.x, wolf.y, safe.cx, safe.cy);
      const radial = d < want ? 1 : -0.4;
      wolf.x += (Math.cos(angle) * radial + Math.cos(angle + Math.PI / 2) * 0.7) * WOLF_SPEED * 0.55 * dt;
      wolf.y += (Math.sin(angle) * radial + Math.sin(angle + Math.PI / 2) * 0.7) * WOLF_SPEED * 0.55 * dt;
      continue;
    }

    const angle = angleTo(wolf.x, wolf.y, p.x, p.y);
    const step = WOLF_SPEED * dt;
    wolf.x += Math.cos(angle) * step;
    wolf.y += Math.sin(angle) * step;
    if (dPlayer < WOLF_ATTACK_RANGE && wolf.attackCooldown <= 0) {
      wolf.attackCooldown = WOLF_ATTACK_COOLDOWN;
      if (p.hurtTimer <= 0) {
        p.health = Math.max(0, p.health - WOLF_DAMAGE);
        p.hurtTimer = 0.9;
        p.x += Math.cos(angle) * 22;
        p.y += Math.sin(angle) * 22;
        game.sounds.hurt();
        game.toast('A wolf bit you! Get to your fire or fight back with a spear.');
        if (p.health <= 0) game.die();
      }
    }
  }
  game.wolves = game.wolves.filter((w) => w.fade > 0);
}

export function nearestWolfDistance(game) {
  let best = Infinity;
  for (const wolf of game.wolves) {
    if (wolf.state === 'dead' || wolf.state === 'flee') continue;
    best = Math.min(best, distance(wolf.x, wolf.y, game.player.x, game.player.y));
  }
  return best;
}

export function wolvesAlive(game) {
  return game.wolves.filter((w) => w.state !== 'dead' && w.state !== 'flee').length;
}

export function randomShoreSpawn(rng) {
  return { x: randRange(rng, 200, 2200), y: randRange(rng, 200, 1600) };
}
