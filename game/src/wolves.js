
import { LIGHT_FIRE, LIGHT_SHELTER, LIGHT_TORCH, LIGHT_TORCH_POST, WOLF_ATTACK_COOLDOWN, WOLF_ATTACK_RANGE } from './config.js';
import { BUILDINGS, MONSTERS } from './content.js';
import { angleTo, clamp, distance, mulberry32 } from './random.js';
import { isLand, solidAt } from './world.js';
import { damageMonster, spawnProjectile } from './player.js';

function scaledHp(kind, level) {
  const base = MONSTERS[kind].hp;
  return Math.round(base * (1 + Math.max(0, level - 2) * 0.12));
}

export function createMonster(kind, x, y, playerLevel) {
  const def = MONSTERS[kind];
  const hp = scaledHp(kind, playerLevel || 1);
  return {
    kind, x, y,
    hp, maxHp: hp,
    state: 'hunt',
    attackCooldown: 0,
    phase: Math.random() * Math.PI * 2,
    fade: 1,
    howled: false,
    flash: 0,
    burn: null, poison: null, bleed: null, slow: null, stun: 0,
    chargeState: 'idle', chargeT: 0, chargeDir: 0, chargeLeft: 0,
    spitCd: 1.5, pounceCd: 3, pounceState: 'idle', pounceT: 0, pounceDir: 0,
    cloaked: kind === 'lurker',
    dotAcc: 0,
  };
}

function spawnEdgePoint(game, rng) {
  const angle = rng() * Math.PI * 2;
  const x = 1200 + Math.cos(angle) * 980;
  const y = 900 + Math.sin(angle) * 700;
  return { x: clamp(x, 80, 2320), y: clamp(y, 80, 1720) };
}

function spawnOuterPoint(game, rng) {
  const angle = rng() * Math.PI * 2;
  const r = 0.7 + rng() * 0.25;
  return {
    x: clamp(1200 + Math.cos(angle) * 1020 * r, 80, 2320),
    y: clamp(900 + Math.sin(angle) * 740 * r, 80, 1720),
  };
}

function spawnKind(game, kind, point, silent) {
  if (!isLand(point.x, point.y)) return null;
  const m = createMonster(kind, point.x, point.y, game.player.level);
  game.wolves.push(m);
  if (!silent) {
    const snd = MONSTERS[kind].sound;
    if (game.sounds[snd]) game.sounds[snd]();
  }
  return m;
}

function spawnWave(game, kinds, pointFn) {
  const rng = mulberry32((game.day * 7919 + game.clock * 131 + 13) >>> 0);
  let spawned = 0;
  for (const kind of kinds) {
    const p = pointFn(game, rng);
    if (spawnKind(game, kind, p, true)) spawned += 1;
  }
  return spawned;
}

export function spawnDayWildlife(game) {
  const day = game.day;
  const kinds = day === 2 ? ['boar', 'boar', 'crab'] : ['boar', 'boar', 'crab', 'crab'];
  const n = spawnWave(game, kinds, spawnOuterPoint);
  if (n > 0) game.toast('Something stirs in the outer groves…');
  return n;
}

export function spawnDuskScouts(game) {
  const day = game.day;
  const kinds = day === 1 ? ['bat'] : day === 2 ? ['bat', 'bat'] : ['bat', 'bat', 'wolf'];
  const n = spawnWave(game, kinds, spawnEdgePoint);
  if (n > 0) game.toast('Wings in the dusk. Night is coming.');
  return n;
}

export function spawnNightWave(game, wave) {
  const day = game.day;
  let kinds;
  if (day === 1) kinds = wave === 'A' ? ['wolf', 'wolf', 'wolf'] : ['wolf', 'bat'];
  else if (day === 2) kinds = wave === 'A' ? ['wolf', 'wolf', 'bat', 'bat', 'boar', 'lurker'] : ['wolf', 'lurker', 'crab'];
  else kinds = wave === 'A' ? ['alpha', 'wolf', 'wolf', 'wolf', 'bat', 'bat', 'lurker'] : ['wolf', 'wolf', 'boar', 'crab'];
  if (wave === 'B' && game.wolves.filter((w) => w.state !== 'dead' && w.state !== 'flee').length >= (day === 1 ? 3 : day === 2 ? 4 : 5)) return 0;
  const n = spawnWave(game, kinds, spawnEdgePoint);
  if (n > 0) {
    game.sounds.howl();
    if (day === 3 && wave === 'A') game.toast('The Hollowhorn Dreadwolf stalks from the mist! Defend your fire!');
    else game.toast(`${n} ${n === 1 ? 'creature' : 'creatures'} stalk out of the dark. Stay near your fire!`);
  }
  return n;
}

function alphaNearFire(game, fx, fy) {
  for (const w of game.wolves) {
    if (w.kind === 'alpha' && w.state !== 'dead' && distance(w.x, w.y, fx, fy) < 300) return true;
  }
  return false;
}

function safeRadiusAt(game, m, x, y) {
  for (const s of game.structures) {
    const d = distance(x, y, s.x, s.y);
    if (s.type === 'shelter' && d < LIGHT_SHELTER) return { cx: s.x, cy: s.y, r: LIGHT_SHELTER };
  }
  if (m.kind === 'crab') return null;
  for (const s of game.structures) {
    const d = distance(x, y, s.x, s.y);
    if (s.type === 'campfire' && d < LIGHT_FIRE) {
      const r = alphaNearFire(game, s.x, s.y) ? LIGHT_FIRE * 0.65 : LIGHT_FIRE;
      if (d < r) return { cx: s.x, cy: s.y, r };
    }
    if (s.type === 'torchPost' && d < LIGHT_TORCH_POST) {
      const r = m.kind === 'bat' ? LIGHT_TORCH_POST * 0.45 : 145;
      if (d < r) return { cx: s.x, cy: s.y, r };
    }
  }
  const p = game.player;
  if (p.torchLit && p.inv.torch > 0) {
    const d = distance(x, y, p.x, p.y);
    const r = m.kind === 'bat' ? LIGHT_TORCH * 0.45 : LIGHT_TORCH;
    if (d < r) return { cx: p.x, cy: p.y, r };
  }
  return null;
}

function damageStructure(game, s, dmg) {
  s.hp -= dmg;
  if (s.hp > 0) return;
  game.structures = game.structures.filter((o) => o !== s);
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2;
    game.particles.push({ x: s.x, y: s.y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, life: 0.5, maxLife: 0.5, color: '#8a5a33', size: 3 });
  }
  game.sounds.hurt();
  game.toast('A structure collapsed!');
}

function biteStructure(game, m, dt) {
  if (m.attackCooldown > 0) return;
  let best = null;
  let bestD = Infinity;
  for (const s of game.structures) {
    const d = distance(m.x, m.y, s.x, s.y) - (s.col.monster + 12);
    if (d < bestD) {
      best = s;
      bestD = d;
    }
  }
  if (!best || bestD > 0) return;
  m.attackCooldown = WOLF_ATTACK_COOLDOWN;
  damageStructure(game, best, MONSTERS[m.kind].dmg);
  if (best.type === 'spikeWall' && best.thornCd <= 0) {
    best.thornCd = 0.6;
    damageMonster(game, m, 8, { isDot: false });
    addThornFloat(game, m);
  }
}

function addThornFloat(game, m) {
  game.floatTexts.push({ x: m.x, y: m.y - 40, text: 'THORNS', color: '#8fb573', life: 1.1 });
}

function tickDots(game, m, dt) {
  let dps = 0;
  for (const key of ['burn', 'poison', 'bleed']) {
    const dot = m[key];
    if (!dot) continue;
    dot.t -= dt;
    dps += dot.dps;
    if (dot.t <= 0) m[key] = null;
  }
  if (dps <= 0) return;
  m.dotAcc += dps * dt;
  if (m.dotAcc >= 1) {
    const n = Math.floor(m.dotAcc);
    m.dotAcc -= n;
    damageMonster(game, m, n, { isDot: true, quiet: true });
  }
}

export function updateWolves(game, dt) {
  const p = game.player;
  const alpha = game.wolves.find((w) => w.kind === 'alpha' && w.state !== 'dead');
  for (const m of game.wolves) {
    if (m.flash > 0) m.flash -= dt;
    if (m.state === 'dead') {
      m.fade -= dt * 1.4;
      continue;
    }
    m.phase += dt * 9;
    if (m.attackCooldown > 0) m.attackCooldown -= dt;
    if (m.slow) {
      m.slow.t -= dt;
      if (m.slow.t <= 0) m.slow = null;
    }
    if (m.stun > 0) {
      m.stun -= dt;
      tickDots(game, m, dt);
      continue;
    }
    tickDots(game, m, dt);
    if (m.state === 'dead') continue;
    const def = MONSTERS[m.kind];
    const dPlayer = distance(m.x, m.y, p.x, p.y);
    const isDay = game.phase === 'day' || game.phase === 'dusk';

    if (isDay) {
      if (m.kind === 'boar' || m.kind === 'crab') {
        if (dPlayer < 220) {
          m.state = 'hunt';
        } else {
          m.state = 'idle';
          continue;
        }
      } else {
        m.state = 'flee';
      }
    }

    if (m.state === 'flee') {
      const angle = angleTo(p.x, p.y, m.x, m.y);
      m.x += Math.cos(angle) * def.speed * 1.25 * dt;
      m.y += Math.sin(angle) * def.speed * 1.25 * dt;
      if (!isLand(m.x, m.y) || dPlayer > 900) m.fade -= dt * 2;
      continue;
    }

    if (m.kind === 'lurker') {
      const safe = safeRadiusAt(game, m, m.x, m.y);
      if (safe) {
        const d = distance(m.x, m.y, safe.cx, safe.cy);
        const want = safe.r + 22;
        if (d > want + 6) {
          const a = angleTo(m.x, m.y, safe.cx, safe.cy);
          m.x += Math.cos(a) * def.speed * 0.5 * dt;
          m.y += Math.sin(a) * def.speed * 0.5 * dt;
        } else {
          m.spitCd -= dt;
          if (m.spitCd <= 0 && dPlayer < 230) {
            m.spitCd = 2.5;
            const a = angleTo(m.x, m.y, p.x, p.y);
            game.enemyProjectiles.push({
              x: m.x, y: m.y, vx: Math.cos(a) * 270, vy: Math.sin(a) * 270,
              r: 7, dmg: 11, life: 1.2, kind: 'acid',
            });
            game.sounds.croak();
          }
        }
        continue;
      }
      m.cloaked = dPlayer > 260;
    }

    if (m.kind === 'boar' && m.chargeState !== 'idle') {
      if (m.chargeState === 'tele') {
        m.chargeT -= dt;
        if (m.chargeT <= 0) {
          m.chargeState = 'charge';
          m.chargeLeft = 260;
          m.chargeDir = angleTo(m.x, m.y, p.x, p.y);
        }
        continue;
      }
      const step = 340 * dt;
      const nx = m.x + Math.cos(m.chargeDir) * step;
      const ny = m.y + Math.sin(m.chargeDir) * step;
      const hit = solidAt(game.world, game.structures, nx, ny, 14, true);
      if (hit && hit.type === 'spikeWall') {
        m.chargeState = 'idle';
        m.stun = 0.7;
        damageStructure(game, hit, 0);
        game.floatTexts.push({ x: m.x, y: m.y - 40, text: 'STUNNED', color: '#ffd76a', life: 1.1 });
        continue;
      }
      m.x = nx;
      m.y = ny;
      m.chargeLeft -= step;
      if (m.chargeLeft <= 0) m.chargeState = 'idle';
      if (dPlayer < WOLF_ATTACK_RANGE && m.attackCooldown <= 0) {
        m.attackCooldown = WOLF_ATTACK_COOLDOWN;
        hurtPlayer(game, m, def.dmg);
      }
      continue;
    }
    if (m.kind === 'boar' && dPlayer < 190 && m.state === 'hunt') {
      m.chargeState = 'tele';
      m.chargeT = 0.55;
      game.sounds.snort();
      continue;
    }

    if (m.kind === 'alpha') {
      m.pounceCd -= dt;
      if (m.pounceState === 'tele') {
        m.pounceT -= dt;
        if (m.pounceT <= 0) {
          m.pounceState = 'leap';
          m.pounceDir = angleTo(m.x, m.y, p.x, p.y);
          m.x += Math.cos(m.pounceDir) * 180;
          m.y += Math.sin(m.pounceDir) * 180;
          m.pounceState = 'idle';
          m.pounceCd = 5.5;
        }
        continue;
      }
      if (m.pounceCd <= 0 && dPlayer < 320) {
        m.pounceState = 'tele';
        m.pounceT = 0.6;
        game.sounds.dreadHowl();
        continue;
      }
    }

    const safe = safeRadiusAt(game, m, m.x, m.y);
    if (safe && m.kind !== 'boar') {
      const angle = angleTo(safe.cx, safe.cy, m.x, m.y);
      const want = safe.r + 26;
      const d = distance(m.x, m.y, safe.cx, safe.cy);
      const radial = d < want ? 1 : -0.4;
      const speed = def.speed * (alpha && m.kind === 'wolf' && distance(m.x, m.y, alpha.x, alpha.y) < 200 ? 1.2 : 1);
      m.x += (Math.cos(angle) * radial + Math.cos(angle + Math.PI / 2) * 0.7) * speed * 0.55 * dt;
      m.y += (Math.sin(angle) * radial + Math.sin(angle + Math.PI / 2) * 0.7) * speed * 0.55 * dt;
      continue;
    }

    let angle = angleTo(m.x, m.y, p.x, p.y);
    if (m.kind === 'bat') angle += Math.sin(game.time * 4.5) * 1.13;
    let speed = def.speed * (m.slow ? m.slow.f : 1);
    if (alpha && m.kind === 'wolf' && distance(m.x, m.y, alpha.x, alpha.y) < 200) speed *= 1.2;
    const nx = m.x + Math.cos(angle) * speed * dt;
    const ny = m.y + Math.sin(angle) * speed * dt;
    if (m.kind !== 'bat') {
      const hit = solidAt(game.world, game.structures, nx, ny, 14, true);
      if (hit && hit.type) {
        biteStructure(game, m, dt);
        continue;
      }
    }
    m.x = nx;
    m.y = ny;
    if (dPlayer < WOLF_ATTACK_RANGE && m.attackCooldown <= 0) {
      m.attackCooldown = WOLF_ATTACK_COOLDOWN;
      hurtPlayer(game, m, def.dmg);
      if (m.kind === 'lurker') p.slowTimer = 1.4;
    }
  }
  game.wolves = game.wolves.filter((w) => w.fade > 0);
}

function hurtPlayer(game, m, dmg) {
  const p = game.player;
  if (p.hurtTimer > 0) return;
  p.health = Math.max(0, p.health - dmg);
  p.hurtTimer = 0.9;
  const angle = angleTo(m.x, m.y, p.x, p.y);
  p.x += Math.cos(angle) * 22;
  p.y += Math.sin(angle) * 22;
  game.sounds.hurt();
  game.toast(m.kind === 'boar' ? 'A boar charged you! Keep moving!' : 'You were bitten! Get to your fire or fight back.');
  if (p.health <= 0) game.die();
}

export function updateProjectiles(game, dt) {
  const p = game.player;
  for (const pr of game.projectiles) {
    pr.life -= dt;
    if (pr.life <= 0) continue;
    if (pr.apexPause > 0) {
      pr.apexPause -= dt;
      if (pr.apexPause <= 0 && pr.vortex) {
        for (const m of game.wolves) {
          if (m.state === 'dead' || m.state === 'flee') continue;
          if (distance(pr.x, pr.y, m.x, m.y) < 50) damageMonster(game, m, pr.vortex, { isDot: false });
        }
      }
      continue;
    }
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.traveled += Math.hypot(pr.vx, pr.vy) * dt;
    if (pr.returning && !pr.ret && pr.traveled >= pr.range) {
      pr.ret = true;
      pr.hitSet.clear();
      if (pr.vortex) pr.apexPause = 0.25;
    }
    if (pr.ret) {
      const a = angleTo(pr.x, pr.y, p.x, p.y);
      const sp = Math.hypot(pr.vx, pr.vy);
      pr.vx = Math.cos(a) * sp;
      pr.vy = Math.sin(a) * sp;
      if (distance(pr.x, pr.y, p.x, p.y) < 24) {
        pr.life = 0;
        continue;
      }
    }
    if (!pr.returning && pr.traveled >= pr.range) {
      pr.life = 0;
      continue;
    }
    for (const m of game.wolves) {
      if (m.state === 'dead' || m.state === 'flee') continue;
      if (pr.hitSet.has(m)) continue;
      if (distance(pr.x, pr.y, m.x, m.y) > pr.r + 16) continue;
      pr.hitSet.add(m);
      pr.hits += 1;
      damageMonster(game, m, pr.dmg, {
        kb: 14, angle: Math.atan2(pr.vy, pr.vx),
        armorPierce: pr.armorPierce, burn: pr.burn, poison: pr.poison,
        bleed: pr.bleed, slow: pr.slow, stun: pr.stun,
      });
      game.sounds.weaponHit(pr.kind);
      if (pr.aoe) {
        for (const other of game.wolves) {
          if (other === m || other.state === 'dead' || other.state === 'flee') continue;
          if (distance(m.x, m.y, other.x, other.y) > pr.aoe.r) continue;
          damageMonster(game, other, pr.aoe.dmg, { isDot: false, burn: pr.burn });
        }
      }
      if (pr.hits > pr.pierce) pr.life = 0;
      break;
    }
  }
  game.projectiles = game.projectiles.filter((pr) => pr.life > 0);

  for (const pr of game.enemyProjectiles) {
    pr.life -= dt;
    if (pr.life <= 0) continue;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    if (distance(pr.x, pr.y, p.x, p.y) < pr.r + 14) {
      pr.life = 0;
      if (p.hurtTimer <= 0) {
        p.health = Math.max(0, p.health - pr.dmg);
        p.hurtTimer = 0.9;
        p.slowTimer = 1.4;
        game.sounds.hurt();
        game.toast('Acid spit! It slows you down.');
        if (p.health <= 0) game.die();
      }
      continue;
    }
    for (const s of game.structures) {
      if (distance(pr.x, pr.y, s.x, s.y) < s.col.monster) {
        pr.life = 0;
        damageStructure(game, s, pr.dmg);
        break;
      }
    }
  }
  game.enemyProjectiles = game.enemyProjectiles.filter((pr) => pr.life > 0);
}

export function updateStructures(game, dt) {
  const p = game.player;
  for (const s of game.structures) {
    if (s.thornCd > 0) s.thornCd -= dt;
    if (s.type === 'fishTrap' || s.type === 'dryingRack') {
      const def = BUILDINGS[s.type];
      s.yieldTimer += dt;
      if (s.yieldTimer >= def.yieldEvery && s.stored < def.yieldMax) {
        s.stored += 1;
        s.yieldTimer = 0;
      }
      if (s.stored > 0 && distance(p.x, p.y, s.x, s.y) < 56) {
        s.stored -= 1;
        p.inv.berry = Math.min(99, p.inv.berry + 1);
        game.sounds.pickup();
        game.floatTexts.push({ x: s.x, y: s.y - 24, text: '+1 berry', color: '#ffe9a8', life: 1.1 });
      }
    }
    if (s.type === 'watchtower') {
      s.dartCd -= dt;
      if (s.dartCd <= 0) {
        let best = null;
        let bestD = 245;
        for (const m of game.wolves) {
          if (m.state === 'dead' || m.state === 'flee') continue;
          const d = distance(s.x, s.y, m.x, m.y);
          if (d < bestD) {
            best = m;
            bestD = d;
          }
        }
        if (best) {
          s.dartCd = 1.35;
          const a = angleTo(s.x, s.y, best.x, best.y);
          spawnProjectile(game, { x: s.x, y: s.y - 40, angle: a, speed: 480, r: 5, dmg: 10, range: 245, kind: 'dart', color: '#ffd76a' });
          game.sounds.weaponSwing('bow');
        }
      }
    }
    if (s.type === 'torchPost' && distance(p.x, p.y, s.x, s.y) < 90) {
      p.hasteTimer = 2;
    }
  }
}

export function nearestWolfDistance(game) {
  let best = Infinity;
  for (const m of game.wolves) {
    if (m.state === 'dead' || m.state === 'flee') continue;
    best = Math.min(best, distance(m.x, m.y, game.player.x, game.player.y));
  }
  return best;
}

