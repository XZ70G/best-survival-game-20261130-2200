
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
} from './config.js';
import { BUILDINGS, BUILDING_ORDER, FUSIONS, LEVELS, MONSTERS, SKINS, UPGRADES, WEAPONS, WEAPON_ORDER, XP_REWARDS } from './content.js';
import { clamp, distance } from './random.js';
import { canPlaceBuilding, clampToLand, isLand, nearestResource, resourceLabel, resourceYield, solidAt } from './world.js';

export function createPlayer(x, y) {
  return {
    x,
    y,
    facing: -Math.PI / 2,
    moving: false,
    walkPhase: 0,
    swing: 0,
    swingKind: '',
    swingArc: 0,
    health: HEALTH_MAX,
    maxHealth: HEALTH_MAX,
    hunger: HUNGER_MAX,
    inv: { wood: 0, stone: 0, fiber: 0, berry: 0, torch: 0, spear: 0 },
    torchLit: false,
    hurtTimer: 0,
    gatherCooldown: 0,
    xp: 0,
    level: 1,
    weapons: [],
    equippedIndex: 0,
    craftedWeaponKinds: [],
    skinId: 'drifter',
    unlockedSkins: ['drifter'],
    slowTimer: 0,
    hasteTimer: 0,
    levelRing: 0,
    attackCooldown: 0,
    buildCounts: {},
  };
}

export function equippedWeapon(game) {
  const p = game.player;
  if (!p.weapons.length) return null;
  return p.weapons[clamp(p.equippedIndex, 0, p.weapons.length - 1)];
}

export function weaponDisplayName(inst) {
  if (!inst) return '—';
  const base = WEAPONS[inst.id];
  if (inst.upgraded) return UPGRADES[inst.id][inst.upgraded].name;
  return base.name;
}

export function weaponStats(game, inst) {
  const base = WEAPONS[inst.id];
  const stats = { ...base };
  if (inst.upgraded) Object.assign(stats, UPGRADES[inst.id][inst.upgraded]);
  let dmgMul = 1 + (inst.legacy || 0) * 0.15;
  if (game.player.level >= 5) dmgMul *= 1.08;
  stats.dmg = Math.max(1, Math.round(stats.dmg * dmgMul));
  return stats;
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
  let speed = PLAYER_SPEED;
  const eq = equippedWeapon(game);
  if (eq) {
    const st = weaponStats(game, eq);
    if (st.moveSpeed) speed += st.moveSpeed;
  }
  if (p.hasteTimer > 0) speed += 20;
  if (p.slowTimer > 0) speed *= 0.75;
  const step = speed * dt;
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

function nearestDamagedStructure(game) {
  let best = null;
  let bestD = 64;
  for (const s of game.structures) {
    if (s.hp >= s.maxHp) continue;
    const d = distance(game.player.x, game.player.y, s.x, s.y);
    if (d < bestD) {
      best = s;
      bestD = d;
    }
  }
  return best;
}

function nearestYieldStructure(game) {
  let best = null;
  let bestD = 56;
  for (const s of game.structures) {
    if ((s.type !== 'fishTrap' && s.type !== 'dryingRack') || !s.stored) continue;
    const d = distance(game.player.x, game.player.y, s.x, s.y);
    if (d < bestD) {
      best = s;
      bestD = d;
    }
  }
  return best;
}

export function gatherTarget(game) {
  const p = game.player;
  if (p.gatherCooldown > 0) return false;
  const damaged = nearestDamagedStructure(game);
  if (damaged && p.inv.wood >= 1) {
    p.inv.wood -= 1;
    damaged.hp = Math.min(damaged.maxHp, damaged.hp + 35);
    p.gatherCooldown = 0.32;
    game.sounds.chop();
    addFloatText(game, damaged.x, damaged.y - 30, '+35 HP', '#8fb573');
    return true;
  }
  const target = nearestGatherable(game);
  if (!target) return false;
  let hits = 1;
  const eq = equippedWeapon(game);
  if (eq) {
    const st = weaponStats(game, eq);
    if (st.gatherHits) hits = st.gatherHits;
  }
  const cdMul = 1 - Math.min(0.2, (p.level - 1) * 0.04);
  p.gatherCooldown = 0.32 * cdMul;
  p.swing = 0.32;
  p.swingKind = target.kind;
  p.facing = Math.atan2(target.y - p.y, target.x - p.x);
  game.sounds.chop();
  target.hits -= hits;
  const gain = resourceYield(target.kind);
  if (target.hits <= 0) {
    let amount = gain.amount;
    if (eq) {
      const st = weaponStats(game, eq);
      if (st.bonusYield && Math.random() < st.bonusYield) amount += 1;
    }
    if (target.kind === 'bush') {
      target.berries = 0;
      target.regrow = 60;
    } else {
      target.regrow = 135;
    }
    game.score.gathered += amount;
    p.inv[gain.item] = Math.min(99, p.inv[gain.item] + amount);
    game.sounds.pickup();
    addFloatText(game, target.x, target.y - 20, `+${amount} ${gain.item}`, '#ffe9a8');
    grantXp(game, XP_REWARDS.gather[target.kind] || 3, target.x, target.y - 34);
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
  const hasRack = game.structures.some((s) => s.type === 'dryingRack');
  const food = hasRack ? 40 : BERRY_FOOD;
  const heal = hasRack ? 10 : BERRY_HEAL;
  p.inv.berry -= 1;
  p.hunger = clamp(p.hunger + food, 0, HUNGER_MAX);
  p.health = clamp(p.health + heal, 0, p.maxHealth);
  game.sounds.eat();
  addFloatText(game, p.x, p.y - 30, `+${food} food`, '#ffb3a0');
  return true;
}

export function recipeAffordable(recipe, inv) {
  return inv.wood >= recipe.wood && inv.stone >= recipe.stone && inv.fiber >= recipe.fiber;
}

export function costAffordable(cost, inv) {
  return inv.wood >= (cost.w || 0) && inv.stone >= (cost.s || 0) && inv.fiber >= (cost.f || 0) && inv.berry >= (cost.b || 0);
}

export function payCost(inv, cost) {
  inv.wood -= cost.w || 0;
  inv.stone -= cost.s || 0;
  inv.fiber -= cost.f || 0;
  inv.berry -= cost.b || 0;
}

export function costText(cost) {
  const parts = [];
  if (cost.w) parts.push(`${cost.w} wood`);
  if (cost.s) parts.push(`${cost.s} stone`);
  if (cost.f) parts.push(`${cost.f} fiber`);
  if (cost.b) parts.push(`${cost.b} berry`);
  return parts.join('  ') || 'Free';
}

// --- XP, levels and skins ---

export function grantXp(game, amount, x, y) {
  const p = game.player;
  if (amount <= 0) return;
  if (amount >= 10 && x !== undefined) addFloatText(game, x, y !== undefined ? y : p.y - 34, `+${amount} XP`, '#7ef2e6');
  p.xp += amount;
  while (p.level < LEVELS.length && p.xp >= LEVELS[p.level].xp) {
    p.level += 1;
    p.maxHealth += 10;
    p.health = clamp(p.health + 20, 0, p.maxHealth);
    p.hunger = clamp(p.hunger + 15, 0, HUNGER_MAX);
    p.levelRing = 0.65;
    game.levelFlash = 0.35;
    game.sounds.levelUp();
    game.toast(LEVELS[p.level - 1].toast);
    addFloatText(game, p.x, p.y - 42, `LEVEL UP! Lv ${p.level}`, '#ffd76a');
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const sp = 90 + Math.random() * 70;
      game.particles.push({ x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.55, maxLife: 0.55, color: i % 2 ? '#ffd76a' : '#fff6d6', size: 3 });
    }
  }
  checkSkinUnlocks(game);
}

function skinUnlocked(game, skin) {
  const u = skin.unlock;
  const p = game.player;
  if (!u || Object.keys(u).length === 0) return true;
  if (u.gathered && game.score.gathered >= u.gathered) return true;
  if (u.level && p.level >= u.level) return true;
  if (u.day && game.day >= u.day) return true;
  if (u.built && game.score.built >= u.built) return true;
  if (u.driven && game.score.wolvesDriven >= u.driven) return true;
  if (u.fused && game.score.fused >= u.fused) return true;
  return false;
}

export function checkSkinUnlocks(game) {
  const p = game.player;
  for (const skin of SKINS) {
    if (p.unlockedSkins.includes(skin.id)) continue;
    if (!skinUnlocked(game, skin)) continue;
    p.unlockedSkins.push(skin.id);
    game.sounds.pickup();
    game.toast(`New Skin Unlocked: ${skin.name}! Press V to wear it.`);
  }
}

export function cycleSkin(game) {
  const p = game.player;
  const list = p.unlockedSkins;
  const i = list.indexOf(p.skinId);
  p.skinId = list[(i + 1) % list.length];
  const skin = SKINS.find((s) => s.id === p.skinId);
  game.sounds.click();
  game.toast(`Skin equipped: ${skin.name} (${list.length}/6 unlocked)`);
}

// --- Structures ---

export function placeStructure(game, type, x, y, overrides) {
  const def = BUILDINGS[type];
  if (!def) return null;
  const s = {
    type, x, y,
    hp: def.hp, maxHp: def.hp,
    builtAt: game.clock,
    col: { ...def.col },
    yieldTimer: 0, stored: 0, dartCd: 0, thornCd: 0,
    ...(overrides || {}),
  };
  game.structures.push(s);
  return s;
}

export function ghostPosition(game) {
  const p = game.player;
  const m = game.input.mouse;
  if (m.inside) {
    const zoom = game.zoom || 1;
    const cx = game.view.w / 2;
    const cy = game.view.h / 2;
    const wx = game.camera.x + cx + (m.x - cx) / zoom;
    const wy = game.camera.y + cy + (m.y - cy) / zoom;
    const d = distance(p.x, p.y, wx, wy);
    const cl = clamp(d, 44, 140);
    const a = Math.atan2(wy - p.y, wx - p.x);
    return { x: p.x + Math.cos(a) * cl, y: p.y + Math.sin(a) * cl };
  }
  return { x: p.x + Math.cos(p.facing) * 64, y: p.y + Math.sin(p.facing) * 64 };
}

export function confirmGhost(game) {
  const ghost = game.buildGhost;
  if (!ghost) return false;
  const p = game.player;
  const pos = ghostPosition(game);
  const check = canPlaceBuilding(game, ghost.type, pos.x, pos.y);
  if (!check.ok) {
    game.toast(check.reason);
    game.sounds.denied();
    return false;
  }
  const def = BUILDINGS[ghost.type];
  payCost(p.inv, def.cost);
  const s = placeStructure(game, ghost.type, clampToLand(pos.x, pos.y, 40).x, clampToLand(pos.x, pos.y, 40).y);
  game.sounds.craft();
  addFloatText(game, s.x, s.y - 30, `${def.name} built!`, '#ffd76a');
  game.toast(`${def.name} built!`);
  game.score.built += 1;
  const count = (p.buildCounts[ghost.type] || 0) + 1;
  p.buildCounts[ghost.type] = count;
  if (count <= 6) grantXp(game, XP_REWARDS.building[ghost.type] || 10, s.x, s.y - 34);
  checkSkinUnlocks(game);
  if (!game.input.keys.has('ShiftLeft') && !game.input.keys.has('ShiftRight')) game.buildGhost = null;
  return true;
}

// --- Crafting, weapons, upgrades, fusions ---

export function craftItem(game, kind) {
  const p = game.player;
  const recipe = RECIPES[kind];
  if (!recipe) return false;
  if (kind === 'torch' && p.inv.torch >= 1) {
    game.toast('You already carry a torch. Press T to light it.');
    return false;
  }
  if (kind === 'spear') return craftWeapon(game, 'spear');
  if (!recipeAffordable(recipe, p.inv)) {
    game.toast(`Not enough for a ${recipe.name}: needs ${recipe.wood} wood, ${recipe.stone} stone, ${recipe.fiber} fiber.`);
    game.sounds.denied();
    return false;
  }
  if (kind === 'campfire' || kind === 'shelter') {
    game.buildGhost = { type: kind };
    game.toast(`Place the ${recipe.name} — click, E or Space to build, right-click to cancel.`);
    return true;
  }
  p.inv[kind] += 1;
  game.sounds.craft();
  addFloatText(game, p.x, p.y - 30, `${recipe.name} ready`, '#ffd76a');
  grantXp(game, XP_REWARDS.torch, p.x, p.y - 34);
  game.toast('Torch crafted. Press T to light it.');
  return true;
}

export function craftWeapon(game, id) {
  const p = game.player;
  const def = WEAPONS[id];
  if (!def || def.fused) return false;
  if (p.level < def.lv) {
    game.toast(`${def.name} needs Lv ${def.lv}.`);
    game.sounds.denied();
    return false;
  }
  if (!costAffordable(def.cost, p.inv)) {
    game.toast(`Not enough for ${def.name}: needs ${costText(def.cost)}.`);
    game.sounds.denied();
    return false;
  }
  payCost(p.inv, def.cost);
  p.weapons.push({ id, upgraded: null, legacy: 0 });
  p.equippedIndex = p.weapons.length - 1;
  const first = !p.craftedWeaponKinds.includes(id);
  if (first) p.craftedWeaponKinds.push(id);
  grantXp(game, first ? XP_REWARDS.weaponFirst : XP_REWARDS.weaponRepeat, p.x, p.y - 34);
  game.sounds.craft();
  addFloatText(game, p.x, p.y - 30, `${def.name} ready`, '#ffd76a');
  game.toast(`${def.name} crafted. Press F to switch weapons.`);
  return true;
}

export function upgradeWeapon(game, branch) {
  const p = game.player;
  const inst = equippedWeapon(game);
  if (!inst) {
    game.toast('Craft a weapon first.');
    game.sounds.denied();
    return false;
  }
  if (inst.upgraded) {
    game.toast('This weapon is already upgraded.');
    game.sounds.denied();
    return false;
  }
  const base = WEAPONS[inst.id];
  if (base.fused) {
    game.toast('Fused weapons cannot be upgraded further.');
    game.sounds.denied();
    return false;
  }
  const needLv = base.lv >= 3 ? 3 : 2;
  if (p.level < needLv) {
    game.toast(`Weapon upgrades need Lv ${needLv}.`);
    game.sounds.denied();
    return false;
  }
  const up = UPGRADES[inst.id][branch];
  if (!up) return false;
  if (!costAffordable(up.cost, p.inv)) {
    game.toast(`Not enough for ${up.name}: needs ${costText(up.cost)}.`);
    game.sounds.denied();
    return false;
  }
  payCost(p.inv, up.cost);
  inst.upgraded = branch;
  grantXp(game, XP_REWARDS.upgrade, p.x, p.y - 34);
  game.sounds.craft();
  addFloatText(game, p.x, p.y - 30, `${up.name}!`, '#ffd76a');
  game.toast(`${up.name} forged!`);
  return true;
}

export function fuseWeapon(game, index) {
  const p = game.player;
  const recipe = FUSIONS[index];
  if (!recipe) return false;
  if (p.level < recipe.lv) {
    game.toast(`Fusion needs Lv ${recipe.lv}.`);
    game.sounds.denied();
    return false;
  }
  const nearFire = game.structures.some((s) => s.type === 'campfire' && distance(p.x, p.y, s.x, s.y) < 170);
  if (!nearFire) {
    game.toast('Stand near a campfire to fuse weapons.');
    game.sounds.denied();
    return false;
  }
  const i1 = p.weapons.findIndex((w) => w.id === recipe.a);
  const i2 = p.weapons.findIndex((w) => w.id === recipe.b);
  if (i1 < 0 || i2 < 0) {
    game.toast(`Fusion needs ${WEAPONS[recipe.a].name} + ${WEAPONS[recipe.b].name}.`);
    game.sounds.denied();
    return false;
  }
  if (!costAffordable(recipe.cost, p.inv)) {
    game.toast(`Fusion needs ${costText(recipe.cost)}.`);
    game.sounds.denied();
    return false;
  }
  const w1 = p.weapons[i1];
  const w2 = p.weapons[i2];
  const legacy = (w1.upgraded ? 1 : 0) + (w2.upgraded ? 1 : 0);
  payCost(p.inv, recipe.cost);
  p.weapons = p.weapons.filter((w) => w !== w1 && w !== w2);
  const fused = { id: recipe.result, upgraded: null, legacy };
  p.weapons.push(fused);
  p.equippedIndex = p.weapons.length - 1;
  game.score.fused += 1;
  grantXp(game, XP_REWARDS.fuse, p.x, p.y - 34);
  game.sounds.fuse();
  for (let i = 0; i < 20; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 140;
    game.particles.push({ x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.6, maxLife: 0.6, color: i % 2 ? '#ffd76a' : '#ff7b29', size: 3.5 });
  }
  const name = WEAPONS[recipe.result].name;
  game.toast(`Mythic Fusion! ${name} forged in the embers!`);
  checkSkinUnlocks(game);
  return true;
}

export function cycleWeapon(game, dir) {
  const p = game.player;
  if (!p.weapons.length) {
    game.toast('No weapon. Craft one in the Arms tab.');
    game.sounds.denied();
    return false;
  }
  p.equippedIndex = (p.equippedIndex + dir + p.weapons.length) % p.weapons.length;
  const inst = equippedWeapon(game);
  game.sounds.click();
  game.toast(`Equipped: ${weaponDisplayName(inst)} (${p.equippedIndex + 1}/${p.weapons.length})`);
  return true;
}

export function selectWorkshopSlot(game, slotIndex) {
  const p = game.player;
  const tab = game.ui.tab || 'survival';
  if (tab === 'survival') {
    const kinds = ['campfire', 'shelter', 'torch', 'spear'];
    const kind = kinds[slotIndex];
    if (!kind) return false;
    if (game.buildGhost && game.buildGhost.type === kind) {
      game.buildGhost = null;
      return true;
    }
    return craftItem(game, kind);
  }
  if (tab === 'build') {
    const type = BUILDING_ORDER[slotIndex];
    if (!type) return false;
    if (game.buildGhost && game.buildGhost.type === type) {
      game.buildGhost = null;
      return true;
    }
    const def = BUILDINGS[type];
    if (p.level < def.lv) {
      game.toast(`${def.name} needs Lv ${def.lv}.`);
      game.sounds.denied();
      return false;
    }
    if (!costAffordable(def.cost, p.inv)) {
      game.toast(`Not enough for ${def.name}: needs ${costText(def.cost)}.`);
      game.sounds.denied();
      return false;
    }
    game.buildGhost = { type };
    game.toast(`Place the ${def.name} — click, E or Space to build, right-click to cancel.`);
    return true;
  }
  if (tab === 'arms') {
    const id = WEAPON_ORDER[slotIndex];
    if (!id) return false;
    const owned = p.weapons.findIndex((w) => w.id === id);
    if (owned >= 0) {
      p.equippedIndex = owned;
      game.sounds.click();
      game.toast(`Equipped: ${weaponDisplayName(p.weapons[owned])}`);
      return true;
    }
    return craftWeapon(game, id);
  }
  if (slotIndex === 0) return upgradeWeapon(game, 'A');
  if (slotIndex === 1) return upgradeWeapon(game, 'B');
  return fuseWeapon(game, slotIndex - 2);
}

// --- Combat ---

function addHitParticles(game, x, y, angle, feel) {
  for (let i = 0; i < feel[3]; i++) {
    const a = angle + (Math.random() - 0.5) * 1.6;
    const sp = 70 + Math.random() * 140;
    game.particles.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.28 + Math.random() * 0.2, maxLife: 0.48,
      color: feel[4][i % feel[4].length], size: 2 + Math.random() * 2.5,
    });
  }
}

function applyHitFeel(game, x, y, angle, feel, hitAny) {
  game.shake = { amp: feel[0] * (hitAny ? 1 : 0.25), t: feel[1], dur: feel[1] };
  if (hitAny) {
    game.hitStop = Math.max(game.hitStop, feel[2] / 1000);
    addHitParticles(game, x, y, angle, feel);
    game.hitFlashes.push({ x, y, r: feel[6], color: feel[5], life: 0.16, maxLife: 0.16 });
  }
}

function applyStatus(m, stats) {
  if (stats.burn) m.burn = { dps: stats.burn.dps, t: stats.burn.t };
  if (stats.poison) m.poison = { dps: stats.poison.dps, t: stats.poison.t };
  if (stats.bleed) m.bleed = { dps: stats.bleed.dps, t: stats.bleed.t };
  if (stats.slow) m.slow = { f: stats.slow.f, t: stats.slow.t };
  if (stats.stun) m.stun = Math.max(m.stun || 0, stats.stun);
}

export function damageMonster(game, m, amount, opts) {
  if (!m || m.state === 'dead') return false;
  const o = opts || {};
  let dmg = amount;
  let reduced = false;
  if (m.kind === 'crab' && !o.isDot && !o.armorPierce && !o.blunt) {
    dmg = Math.max(1, Math.round(amount * 0.55));
    reduced = true;
  }
  m.hp -= dmg;
  m.flash = 0.22;
  const ang = o.angle !== undefined ? o.angle : Math.atan2(m.y - game.player.y, m.x - game.player.x);
  const kb = o.kb !== undefined ? o.kb : 0;
  if (kb) {
    m.x += Math.cos(ang) * kb;
    m.y += Math.sin(ang) * kb;
  }
  if (o.slow) m.slow = { f: o.slow.f, t: o.slow.t };
  if (o.stun) m.stun = Math.max(m.stun || 0, o.stun);
  if (o.burn) { m.burn = { dps: o.burn.dps, t: o.burn.t }; addFloatText(game, m.x, m.y - 40, 'BURN', '#ff7b29'); }
  if (o.poison) { m.poison = { dps: o.poison.dps, t: o.poison.t }; addFloatText(game, m.x, m.y - 40, 'VENOM', '#88ff66'); }
  if (o.bleed) { m.bleed = { dps: o.bleed.dps, t: o.bleed.t }; addFloatText(game, m.x, m.y - 40, 'BLEED', '#ff4d6d'); }
  if (o.lifesteal) {
    game.player.health = clamp(game.player.health + o.lifesteal, 0, game.player.maxHealth);
  }
  if (!o.quiet) addFloatText(game, m.x, m.y - 24, `-${dmg}`, reduced ? '#9aa5b4' : '#ff9a8a');
  if (m.hp > 0) return false;
  m.state = 'dead';
  m.fade = 1;
  const def = MONSTERS[m.kind];
  game.score.wolvesDriven += 1;
  grantXp(game, XP_REWARDS.slay[m.kind] || 18, m.x, m.y - 44);
  if (def && def.drop) {
    for (const [item, chance] of Object.entries(def.drop)) {
      if (chance < 1 && Math.random() >= chance) continue;
      const n = chance >= 1 ? Math.round(chance) : 1;
      game.player.inv[item] = Math.min(99, game.player.inv[item] + n);
      addFloatText(game, m.x, m.y - 58, `+${n} ${item}`, '#ffe9a8');
    }
  }
  addFloatText(game, m.x, m.y - 44, '+1 driven off', '#ffd76a');
  game.toast(m.kind === 'wolf' ? 'Wolf driven off!' : `${def ? def.name : 'Monster'} slain!`);
  return true;
}

function meleeHit(game, stats, feel) {
  const p = game.player;
  let hitAny = false;
  for (const m of game.wolves) {
    if (m.state === 'dead' || m.state === 'flee') continue;
    const d = distance(p.x, p.y, m.x, m.y);
    if (d > stats.reach + 12) continue;
    let da = Math.atan2(m.y - p.y, m.x - p.x) - p.facing;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    if (Math.abs(da) > (stats.arc || ATTACK_ARC) / 2) continue;
    hitAny = true;
    let dmg = stats.dmg;
    if (stats.closeBonus && d < stats.closeRange) dmg += stats.closeBonus;
    damageMonster(game, m, dmg, {
      kb: stats.kb, angle: Math.atan2(m.y - p.y, m.x - p.x),
      armorPierce: stats.armorPierce, blunt: stats.blunt,
      slow: stats.slow, stun: stats.stun, burn: stats.burn, poison: stats.poison, bleed: stats.bleed,
      lifesteal: stats.lifesteal,
    });
    if (stats.chain) {
      let chained = 0;
      for (const other of game.wolves) {
        if (chained >= stats.chain.n || other === m || other.state === 'dead' || other.state === 'flee') continue;
        if (distance(m.x, m.y, other.x, other.y) > stats.chain.range) continue;
        chained += 1;
        damageMonster(game, other, stats.chain.dmg, { isDot: false, stun: stats.chain.stun });
        addFloatText(game, other.x, other.y - 40, 'CHAIN', '#63e5ff');
      }
    }
    if (stats.aoe) {
      for (const other of game.wolves) {
        if (other === m || other.state === 'dead' || other.state === 'flee') continue;
        if (distance(m.x, m.y, other.x, other.y) > stats.aoe.r) continue;
        damageMonster(game, other, stats.aoe.dmg, { isDot: false, burn: stats.burn });
      }
    }
  }
  return hitAny;
}

export function spawnProjectile(game, opts) {
  game.projectiles.push({
    x: opts.x, y: opts.y,
    vx: Math.cos(opts.angle) * opts.speed, vy: Math.sin(opts.angle) * opts.speed,
    r: opts.r || 6, dmg: opts.dmg, pierce: opts.pierce || 0, hits: 0,
    hitSet: new Set(), kind: opts.kind, returning: !!opts.returning,
    range: opts.range || 0, traveled: 0, ret: false, apexPause: opts.apexPause || 0,
    color: opts.color, trail: opts.trail || opts.color, aoe: opts.aoe, burn: opts.burn,
    poison: opts.poison, bleed: opts.bleed, slow: opts.slow, stun: opts.stun,
    armorPierce: opts.armorPierce, vortex: opts.vortex || 0, life: 6,
  });
}

export function attackEquippedWeapon(game) {
  const p = game.player;
  const inst = equippedWeapon(game);
  if (!inst) {
    game.toast('No weapon. Craft one — press 4 for a spear.');
    game.sounds.denied();
    return false;
  }
  if (p.swing > 0 || p.attackCooldown > 0) return false;
  const stats = weaponStats(game, inst);
  const feel = game.feelTable[inst.id];
  p.swing = stats.cd;
  p.swingKind = inst.id;
  p.swingArc = stats.arc || 1.9;
  p.attackCooldown = stats.cd;
  game.sounds.weaponSwing(inst.id);
  const a = p.facing;
  let hitAny = false;

  if (stats.mode === 'melee') {
    hitAny = meleeHit(game, stats, feel);
    if (stats.shockBlade) {
      spawnProjectile(game, {
        x: p.x + Math.cos(a) * 20, y: p.y + Math.sin(a) * 20, angle: a,
        speed: 500, r: 8, dmg: stats.shockBlade.dmg, range: stats.shockBlade.range,
        kind: 'shockblade', color: '#ff5945', trail: '#ff5945',
      });
    }
  } else if (stats.mode === 'line') {
    const len = stats.reach;
    const nx = -Math.sin(a);
    const ny = Math.cos(a);
    for (const m of game.wolves) {
      if (m.state === 'dead' || m.state === 'flee') continue;
      const along = (m.x - p.x) * Math.cos(a) + (m.y - p.y) * Math.sin(a);
      if (along < 0 || along > len + 12) continue;
      const perp = Math.abs((m.x - p.x) * nx + (m.y - p.y) * ny);
      if (perp > 13 + 12) continue;
      hitAny = true;
      damageMonster(game, m, stats.dmg, {
        kb: stats.kb, angle: a + Math.PI, armorPierce: stats.armorPierce,
        stun: stats.stun, slow: stats.slow,
      });
    }
    game.beams.push({
      x1: p.x, y1: p.y,
      x2: p.x + Math.cos(a) * len, y2: p.y + Math.sin(a) * len,
      color: stats.main, life: 0.22, maxLife: 0.22,
    });
  } else if (stats.mode === 'burst') {
    hitAny = meleeHit(game, stats, feel);
    for (let i = -1; i <= 1; i++) {
      spawnProjectile(game, {
        x: p.x + Math.cos(a) * 20, y: p.y + Math.sin(a) * 20, angle: a + i * 0.3,
        speed: 420, r: 9, dmg: stats.meteorDmg || 9, range: 210,
        kind: 'meteor', color: '#ff5e2b', trail: '#ffd76a', burn: stats.burn,
      });
    }
  } else if (stats.mode === 'proj') {
    const count = stats.burst || stats.darts || (stats.spread ? stats.spread : 1);
    const spread = stats.spread ? stats.spreadArc : (stats.burst || stats.darts ? 0.22 : 0);
    for (let i = 0; i < count; i++) {
      const off = count === 1 ? 0 : (i - (count - 1) / 2) * (spread / Math.max(1, count - 1)) * 2;
      spawnProjectile(game, {
        x: p.x + Math.cos(a) * 18, y: p.y + Math.sin(a) * 18, angle: a + off,
        speed: stats.projSpeed, r: stats.projR || 6,
        dmg: stats.spread ? stats.spreadDmg : (stats.darts ? stats.dartDmg : stats.dmg),
        pierce: stats.pierce || 0, range: stats.reach,
        kind: inst.id, color: stats.main, trail: stats.accent,
        aoe: stats.aoe, burn: stats.burn, poison: stats.poison, slow: stats.slow,
        armorPierce: stats.armorPierce,
      });
    }
  } else if (stats.mode === 'return') {
    const throws = stats.twin || 1;
    for (let i = 0; i < throws; i++) {
      const off = throws === 1 ? 0 : (i - 0.5) * 2 * (stats.twinArc || 0.18);
      spawnProjectile(game, {
        x: p.x + Math.cos(a + off) * 18, y: p.y + Math.sin(a + off) * 18, angle: a + off,
        speed: stats.projSpeed, r: stats.projR || 14,
        dmg: stats.dmg, pierce: 0, range: stats.reach,
        kind: inst.id, color: stats.main, trail: stats.accent,
        returning: true, apexPause: stats.apexPause || 0, vortex: stats.vortex || 0,
        bleed: stats.bleed, armorPierce: stats.armorPierce,
      });
    }
  }

  applyHitFeel(game, p.x + Math.cos(a) * 40, p.y + Math.sin(a) * 40, a, feel, hitAny);
  if (hitAny) game.sounds.weaponHit(inst.id);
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
  if (regen > 0 && p.health < p.maxHealth) p.health = Math.min(p.maxHealth, p.health + regen * dt);
  p.health = clamp(p.health, 0, p.maxHealth);
  if (p.gatherCooldown > 0) p.gatherCooldown -= dt;
  if (p.swing > 0) p.swing -= dt;
  if (p.attackCooldown > 0) p.attackCooldown -= dt;
  if (p.hurtTimer > 0) p.hurtTimer -= dt;
  if (p.hasteTimer > 0) p.hasteTimer -= dt;
  if (p.slowTimer > 0) p.slowTimer -= dt;
  if (p.levelRing > 0) p.levelRing -= dt;
}

export function addFloatText(game, x, y, text, color) {
  game.floatTexts.push({ x, y, text, color, life: 1.1 });
}

