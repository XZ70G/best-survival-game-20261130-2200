// Ember Isle player: movement, gathering, eating, crafting and fighting.
// Every action the castaway takes goes through here.

import {
  ATTACK_ARC,
  ATTACK_RANGE,
  BERRY_FOOD,
  BERRY_HEAL,
  GATHER_RANGE,
  HEALTH_MAX,
  HUNGER_DRAIN_PER_SECOND,
  HUNGER_MAX,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  RECIPES,
  REGEN_IN_SHELTER_PER_SECOND,
  REGEN_NEAR_FIRE_PER_SECOND,
  STARVE_DAMAGE_PER_SECOND,
  WOLF_HEALTH,
} from './config.js';
import { clamp, distance } from './random.js';
import { clampToLand, isLand, nearestResource, resourceLabel, resourceYield, solidAt } from './world.js';

export function createPlayer(x, y) {
  return {
    x,
    y,
    facing: -Math.PI / 2,
    moving: false,
    walkPhase: 0,
    swing: 0,
    swingKind: '',
    health: HEALTH_MAX,
    hunger: HUNGER_MAX,
    inv: { wood: 0, stone: 0, fiber: 0, berry: 0, torch: 0, spear: 0 },
    torchLit: false,
    hurtTimer: 0,
    gatherCooldown: 0,
  };
}

export function movePlayer(game, dt) {
  const p = game.player;
  const keys = game.input.keys;
  let dx = 0;
  let dy = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
  const len = Math.sqrt(dx * dx + dy * dy);
  p.moving = len > 0;
  if (!p.moving) return;
  dx /= len;
  dy /= len;
  p.facing = Math.atan2(dy, dx);
  p.walkPhase += dt * 11;
  const step = PLAYER_SPEED * dt;
  const nx = p.x + dx * step;
  const ny = p.y + dy * step;
  const onLand = clampToLand(nx, ny, 26);
  const blocked = solidAt(game.world, game.structures, onLand.x, onLand.y, PLAYER_RADIUS);
  if (!blocked) {
    p.x = onLand.x;
    p.y = onLand.y;
    return;
  }
  const slideX = solidAt(game.world, game.structures, clampToLand(nx, p.y, 26).x, p.y, PLAYER_RADIUS);
  if (!slideX) {
    p.x = clampToLand(nx, p.y, 26).x;
    return;
  }
  const slideY = solidAt(game.world, game.structures, p.x, clampToLand(p.x, ny, 26).y, PLAYER_RADIUS);
  if (!slideY) {
    p.y = clampToLand(p.x, ny, 26).y;
  }
}

export function nearestGatherable(game) {
  return nearestResource(game.world, game.player.x, game.player.y, GATHER_RANGE);
}

export function gatherTarget(game) {
  const p = game.player;
  if (p.gatherCooldown > 0) return false;
  const target = nearestGatherable(game);
  if (!target) return false;
  p.gatherCooldown = 0.32;
  p.swing = 0.32;
  p.swingKind = target.kind;
  p.facing = Math.atan2(target.y - p.y, target.x - p.x);
  game.sounds.chop();
  target.hits -= 1;
  const gain = resourceYield(target.kind);
  if (target.hits <= 0) {
    if (target.kind === 'bush') {
      target.berries = 0;
      target.regrow = 60;
    }
    game.score.gathered += gain.amount;
    p.inv[gain.item] = Math.min(99, p.inv[gain.item] + gain.amount);
    game.sounds.pickup();
    addFloatText(game, target.x, target.y - 20, `+${gain.amount} ${gain.item}`, '#ffe9a8');
    if (target.kind === 'tree') game.toast('Wood gathered. A campfire needs 5 wood and 3 stone.');
    if (target.kind === 'rock') game.toast('Stone gathered.');
    if (target.kind === 'bush') game.toast('Berries gathered. Press Q to eat one.');
    if (target.kind === 'grass') game.toast('Fiber gathered.');
    if (target.kind === 'driftwood') game.toast('Driftwood gathered.');
  } else {
    addFloatText(game, target.x, target.y - 20, `${target.hits} left`, '#ffffff');
  }
  return true;
}

export function eatBerry(game) {
  const p = game.player;
  if (p.inv.berry <= 0) {
    game.toast('No berries. Pick them from red bushes.');
    game.sounds.denied();
    return false;
  }
  p.inv.berry -= 1;
  p.hunger = clamp(p.hunger + BERRY_FOOD, 0, HUNGER_MAX);
  p.health = clamp(p.health + BERRY_HEAL, 0, HEALTH_MAX);
  game.sounds.eat();
  addFloatText(game, p.x, p.y - 30, `+${BERRY_FOOD} food`, '#ffb3a0');
  return true;
}

export function recipeAffordable(recipe, inv) {
  return inv.wood >= recipe.wood && inv.stone >= recipe.stone && inv.fiber >= recipe.fiber;
}

export function craftItem(game, kind) {
  const p = game.player;
  const recipe = RECIPES[kind];
  if (!recipe) return false;
  if (kind === 'torch' && p.inv.torch >= 1) {
    game.toast('You already carry a torch. Press T to light it.');
    return false;
  }
  if (kind === 'spear' && p.inv.spear >= 1) {
    game.toast('You already carry a spear.');
    return false;
  }
  if (!recipeAffordable(recipe, p.inv)) {
    game.toast(`Not enough for a ${recipe.name}: needs ${recipe.wood} wood, ${recipe.stone} stone, ${recipe.fiber} fiber.`);
    game.sounds.denied();
    return false;
  }
  p.inv.wood -= recipe.wood;
  p.inv.stone -= recipe.stone;
  p.inv.fiber -= recipe.fiber;
  if (kind === 'campfire' || kind === 'shelter') {
    const px = p.x + Math.cos(p.facing) * 52;
    const py = p.y + Math.sin(p.facing) * 52;
    const spot = clampToLand(px, py, 40);
    if (!isLand(spot.x, spot.y)) {
      p.inv.wood += recipe.wood;
      p.inv.stone += recipe.stone;
      p.inv.fiber += recipe.fiber;
      game.toast('No room to build there. Face open ground.');
      game.sounds.denied();
      return false;
    }
    for (const s of game.structures) {
      if (distance(spot.x, spot.y, s.x, s.y) < 70) {
        p.inv.wood += recipe.wood;
        p.inv.stone += recipe.stone;
        p.inv.fiber += recipe.fiber;
        game.toast('Too close to another build.');
        game.sounds.denied();
        return false;
      }
    }
    game.structures.push({ type: kind, x: spot.x, y: spot.y, builtAt: game.clock });
    game.sounds.craft();
    addFloatText(game, spot.x, spot.y - 30, `${recipe.name} built!`, '#ffd76a');
    game.toast(kind === 'campfire' ? 'Campfire lit. Its light keeps wolves away.' : 'Shelter raised. Wolves will not enter its ring.');
    game.score.built += 1;
    return true;
  }
  p.inv[kind] += 1;
  game.sounds.craft();
  addFloatText(game, p.x, p.y - 30, `${recipe.name} ready`, '#ffd76a');
  game.toast(kind === 'torch' ? 'Torch crafted. Press T to light it.' : 'Spear crafted. Press Space to strike.');
  return true;
}

export function attackWithSpear(game) {
  const p = game.player;
  if (p.swing > 0) return false;
  p.swing = 0.3;
  p.swingKind = 'spear';
  game.sounds.swing();
  if (p.inv.spear < 1) {
    game.toast('No spear. Craft one with key 4.');
    return false;
  }
  let hitAny = false;
  for (const wolf of game.wolves) {
    if (wolf.state === 'dead' || wolf.state === 'flee') continue;
    const d = distance(p.x, p.y, wolf.x, wolf.y);
    if (d > ATTACK_RANGE + 14) continue;
    let da = Math.atan2(wolf.y - p.y, wolf.x - p.x) - p.facing;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    if (Math.abs(da) > ATTACK_ARC / 2) continue;
    hitAny = true;
    wolf.hp -= 1;
    // A white hit flash plus a floating damage number: the hit must read
    // at a glance, in live play as well as in a screenshot.
    wolf.flash = 0.22;
    wolf.x += Math.cos(Math.atan2(wolf.y - p.y, wolf.x - p.x)) * 26;
    wolf.y += Math.sin(Math.atan2(wolf.y - p.y, wolf.x - p.x)) * 26;
    game.sounds.wolfHit();
    addFloatText(game, wolf.x, wolf.y - 24, '-1', '#ff9a8a');
    if (wolf.hp <= 0) {
      wolf.state = 'dead';
      wolf.fade = 1;
      game.score.wolvesDriven += 1;
      addFloatText(game, wolf.x, wolf.y - 44, '+1 driven off', '#ffd76a');
      game.toast('Wolf driven off!');
    }
  }
  return hitAny;
}

export function updatePlayerStats(game, dt) {
  const p = game.player;
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN_PER_SECOND * dt);
  if (p.hunger <= 0) {
    p.health -= STARVE_DAMAGE_PER_SECOND * dt;
    if (Math.random() < dt * 0.5) game.toast('You are starving. Eat berries with Q.');
  }
  let regen = 0;
  for (const s of game.structures) {
    const d = distance(p.x, p.y, s.x, s.y);
    if (s.type === 'campfire' && d < 170) regen = Math.max(regen, REGEN_NEAR_FIRE_PER_SECOND);
    if (s.type === 'shelter' && d < 130) regen = Math.max(regen, REGEN_IN_SHELTER_PER_SECOND);
  }
  if (regen > 0 && p.health < HEALTH_MAX) p.health = Math.min(HEALTH_MAX, p.health + regen * dt);
  p.health = clamp(p.health, 0, HEALTH_MAX);
  if (p.gatherCooldown > 0) p.gatherCooldown -= dt;
  if (p.swing > 0) p.swing -= dt;
  if (p.hurtTimer > 0) p.hurtTimer -= dt;
}

export function addFloatText(game, x, y, text, color) {
  game.floatTexts.push({ x, y, text, color, life: 1.1 });
}

export function wolfHealthMax() {
  return WOLF_HEALTH;
}
