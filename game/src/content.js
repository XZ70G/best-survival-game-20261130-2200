
export const LEVELS = [
  { xp: 0, toast: null },
  { xp: 140, toast: 'Level 2! +10 Max HP — Weapon Upgrades & mid-tier arms unlocked!' },
  { xp: 360, toast: 'Level 3! +10 Max HP — Campfire Weapon Fusion & Watchtower unlocked!' },
  { xp: 680, toast: 'Level 4! +10 Max HP — Master island weapons unlocked!' },
  { xp: 1080, toast: 'Level 5! +10 Max HP — Castaway Legend! +8% weapon mastery.' },
  { xp: 1550, toast: 'Level 6! +10 Max HP — Maximum mastery of Ember Isle!' },
];

export const XP_REWARDS = {
  gather: { tree: 6, rock: 7, driftwood: 4, grass: 3, bush: 3 },
  trap: 4,
  torch: 8,
  weaponFirst: 15,
  weaponRepeat: 5,
  upgrade: 25,
  fuse: 40,
  surviveNight: 30,
  slay: { wolf: 18, bat: 20, boar: 28, lurker: 32, crab: 40, alpha: 85 },
  building: { campfire: 20, shelter: 25, watchtower: 28, fishTrap: 18, dryingRack: 16, torchPost: 10, spikeWall: 8 },
};

export const SKINS = [
  {
    id: 'drifter', name: 'Drifter', unlock: {},
    cloak: '#3f6fb5', trim: '#cbb070', head: 'hat', hat: '#e3c98f', crown: '#d1b272',
    accessory: null, aura: null, auraR: 0,
  },
  {
    id: 'stalker', name: 'Palm Stalker', unlock: { gathered: 35, level: 2 },
    cloak: '#3b7a47', trim: '#77b25e', sash: '#c0392b', head: 'visor', hat: '#5d9b4a',
    accessory: 'quiver', aura: 'rgba(155, 235, 110, 0.18)', auraR: 18,
  },
  {
    id: 'warden', name: 'Ember Warden', unlock: { day: 2, built: 3 },
    cloak: '#2d2930', trim: '#ff9a2e', head: 'cowl', hat: '#3d353e',
    accessory: 'clasp', aura: 'rgba(255, 154, 46, 0.24)', auraR: 22,
  },
  {
    id: 'wolfbane', name: 'Wolfbane Hunter', unlock: { driven: 4 },
    cloak: '#484f5c', trim: '#b8c0cc', head: 'wolfhood', hat: '#3a3f4a',
    accessory: 'fangs', aura: null, auraR: 0, eyeGlint: '#ff6b57',
  },
  {
    id: 'corsair', name: 'Coral Corsair', unlock: { level: 3 },
    cloak: '#1d6f7a', trim: '#9fe8df', head: 'bandana', hat: '#2eb5c4',
    accessory: 'pauldron', aura: 'rgba(80, 225, 235, 0.22)', auraR: 20,
  },
  {
    id: 'sovereign', name: 'Tempest Sovereign', unlock: { level: 4, fused: 1 },
    cloak: '#3a2c5e', trim: '#ffd76a', head: 'crown', hat: '#231f2e',
    accessory: 'sparks', aura: 'rgba(130, 215, 255, 0.28)', auraR: 24,
  },
];

export const WEAPONS = {
  spear: {
    id: 'spear', name: 'Flint Spear', short: 'Spear', lv: 1, cost: { w: 3, s: 2 },
    dmg: 10, reach: 86, arc: 1.5, mode: 'melee', cd: 0.32, kb: 26,
    main: '#dfe6ee', accent: '#8a5a33',
  },
  dagger: {
    id: 'dagger', name: 'Shell Shiv', short: 'Shiv', lv: 1, cost: { w: 1, s: 2, f: 1 },
    dmg: 7, reach: 54, arc: 1.2, mode: 'melee', cd: 0.17, kb: 10,
    main: '#7ef2e6', accent: '#ffffff', closeBonus: 4, closeRange: 38,
  },
  club: {
    id: 'club', name: 'Driftwood Club', short: 'Club', lv: 1, cost: { w: 5, s: 1 },
    dmg: 14, reach: 68, arc: 2.1, mode: 'melee', cd: 0.52, kb: 46,
    main: '#d99b52', accent: '#cbb070', blunt: true, stun: 0.25,
  },
  axe: {
    id: 'axe', name: 'Stone Handaxe', short: 'Handaxe', lv: 1, cost: { w: 3, s: 3, f: 1 },
    dmg: 12, reach: 72, arc: 2.2, mode: 'melee', cd: 0.4, kb: 28,
    main: '#cfd6e0', accent: '#ff9a2e', gatherHits: 2,
  },
  whip: {
    id: 'whip', name: 'Vine Lash', short: 'Lash', lv: 2, cost: { w: 1, f: 5, b: 1 },
    dmg: 8, reach: 124, arc: 2.4, mode: 'melee', cd: 0.38, kb: 18,
    main: '#5cd66f', accent: '#e05252', slow: { f: 0.7, t: 1.2 },
  },
  sling: {
    id: 'sling', name: 'Pebble Sling', short: 'Sling', lv: 2, cost: { w: 2, s: 2, f: 3 },
    dmg: 9, reach: 230, mode: 'proj', projSpeed: 460, projR: 8, cd: 0.36, kb: 20,
    main: '#f2d06b', accent: '#cbb070',
  },
  bow: {
    id: 'bow', name: 'Hunting Shortbow', short: 'Bow', lv: 2, cost: { w: 5, s: 1, f: 4 },
    dmg: 13, reach: 280, mode: 'proj', projSpeed: 560, projR: 6, pierce: 2, cd: 0.55, kb: 16,
    main: '#e8f7ff', accent: '#77b25e',
  },
  boomerang: {
    id: 'boomerang', name: 'Carved Boomerang', short: 'Boomerang', lv: 3, cost: { w: 6, f: 2, b: 1 },
    dmg: 9, reach: 195, mode: 'return', projSpeed: 370, projR: 14, cd: 0.62, kb: 14,
    main: '#d98a3c', accent: '#ffd76a',
  },
  blowgun: {
    id: 'blowgun', name: 'Thorn Blowpipe', short: 'Blowpipe', lv: 3, cost: { w: 3, f: 3, b: 4 },
    dmg: 6, reach: 250, mode: 'proj', projSpeed: 520, projR: 6, cd: 0.34, kb: 6,
    main: '#b65cff', accent: '#88ff66', poison: { dps: 4, t: 3 },
  },
  hammer: {
    id: 'hammer', name: 'Basalt Maul', short: 'Maul', lv: 4, cost: { w: 6, s: 8, f: 3 },
    dmg: 24, reach: 84, arc: 2.6, mode: 'melee', cd: 0.78, kb: 62,
    main: '#4e4e57', accent: '#ff6b3d', blunt: true, aoe: { r: 58, dmg: 10 },
  },
  harpoon: {
    id: 'harpoon', name: 'Harpoon Tether', short: 'Harpoon', lv: 3, fused: true, cost: { w: 0 },
    dmg: 22, reach: 155, mode: 'line', cd: 0.42, kb: -20,
    main: '#4ef2b8', accent: '#ffffff', armorPierce: true, stun: 0.35,
  },
  chakram: {
    id: 'chakram', name: 'Cyclone Chakram', short: 'Chakram', lv: 3, fused: true, cost: { w: 0 },
    dmg: 16, reach: 220, mode: 'return', projSpeed: 420, projR: 22, cd: 0.54, kb: 18,
    main: '#ff9a2e', accent: '#fff0b3', vortex: 8, apexPause: 0.25,
  },
  flail: {
    id: 'flail', name: 'Meteor Flail', short: 'Flail', lv: 3, fused: true, cost: { w: 0 },
    dmg: 26, reach: 118, arc: 2.8, mode: 'burst', cd: 0.56, kb: 54,
    main: '#ff5e2b', accent: '#ffd76a', blunt: true, meteorStones: 3, meteorDmg: 9, burn: { dps: 3, t: 2 },
  },
  repeater: {
    id: 'repeater', name: 'Venomstorm Repeater', short: 'Repeater', lv: 3, fused: true, cost: { w: 0 },
    dmg: 9, reach: 290, mode: 'proj', projSpeed: 640, projR: 6, pierce: 2, cd: 0.48, kb: 10, burst: 3,
    main: '#d96bff', accent: '#7bf1a8', poison: { dps: 6, t: 3 }, slow: { f: 0.65, t: 2 },
  },
  sawblade: {
    id: 'sawblade', name: 'Obsidian Sawblade', short: 'Sawblade', lv: 4, fused: true, cost: { w: 0 },
    dmg: 21, reach: 78, arc: 2.3, mode: 'melee', cd: 0.26, kb: 32,
    main: '#ff2e63', accent: '#ffd76a', armorPierce: true, lifesteal: 3,
  },
};

export const WEAPON_ORDER = ['spear', 'dagger', 'club', 'axe', 'whip', 'sling', 'bow', 'boomerang', 'blowgun', 'hammer'];

export const UPGRADES = {
  spear: {
    A: { name: 'Emberpike', cost: { w: 4, s: 3, f: 2 }, dmg: 14, reach: 94, burn: { dps: 4, t: 2.5 }, light: 95, main: '#ff7b29', accent: '#ffd76a' },
    B: { name: 'Tideglass Lance', cost: { w: 3, s: 4, b: 3 }, dmg: 13, reach: 102, cd: 0.28, slow: { f: 0.55, t: 2.2 }, main: '#7ce8ff', accent: '#ffffff' },
  },
  dagger: {
    A: { name: 'Mantis Twinblades', cost: { w: 2, s: 3, f: 3 }, dmg: 10, closeBonus: 4, cd: 0.13, moveSpeed: 18, main: '#6effc8', accent: '#ffffff' },
    B: { name: 'Leechfang Dirk', cost: { w: 2, s: 2, b: 4 }, dmg: 9, bleed: { dps: 4, t: 2 }, lifesteal: 2, main: '#ff4d6d', accent: '#ffd76a' },
  },
  club: {
    A: { name: 'Ironwood Cudgel', cost: { w: 6, s: 2, f: 2 }, dmg: 20, kb: 68, stun: 0.45, main: '#e8a948', accent: '#cbb070' },
    B: { name: 'Cinderhead Mace', cost: { w: 4, s: 4, b: 2 }, dmg: 17, aoe: { r: 45, dmg: 6 }, burn: { dps: 3, t: 2 }, main: '#ff6a2b', accent: '#ffd76a' },
  },
  axe: {
    A: { name: 'Timbercleaver', cost: { w: 5, s: 4, f: 2 }, dmg: 17, arc: 2.7, gatherHits: 1, bonusYield: 0.35, main: '#d8f5d0', accent: '#8a5a33' },
    B: { name: 'Bloodstone Tomahawk', cost: { w: 3, s: 5, b: 3 }, dmg: 16, cd: 0.3, shockBlade: { dmg: 8, range: 150 }, main: '#ff5945', accent: '#ffd76a' },
  },
  whip: {
    A: { name: 'Briar Thornwhip', cost: { w: 2, f: 6, b: 3 }, dmg: 12, reach: 140, bleed: { dps: 5, t: 2.5 }, slow: { f: 0.65, t: 2.5 }, main: '#e84a7f', accent: '#5cd66f' },
    B: { name: 'Eel-Shock Tendril', cost: { w: 3, s: 3, f: 5 }, dmg: 11, chain: { dmg: 6, n: 2, range: 95, stun: 0.2 }, main: '#63e5ff', accent: '#ffffff' },
  },
  sling: {
    A: { name: 'Scattershot Sling', cost: { w: 2, s: 5, f: 4 }, spread: 3, spreadArc: 0.36, spreadDmg: 7, main: '#ffd166', accent: '#cbb070' },
    B: { name: 'Firepot Sling', cost: { w: 3, s: 4, b: 4 }, dmg: 12, aoe: { r: 52, dmg: 8 }, burn: { dps: 3, t: 2 }, main: '#ff7f2a', accent: '#ffd76a' },
  },
  bow: {
    A: { name: 'Gale Recurve', cost: { w: 6, s: 1, f: 6 }, dmg: 15, cd: 0.36, projSpeed: 720, pierce: 3, main: '#a8f9ff', accent: '#ffffff' },
    B: { name: 'Sunflare Longbow', cost: { w: 5, s: 4, b: 3 }, dmg: 21, reach: 340, burn: { dps: 4, t: 2.5 }, main: '#ffe066', accent: '#ff9a2e' },
  },
  boomerang: {
    A: { name: 'Twin Windblades', cost: { w: 6, s: 2, f: 4 }, twin: 2, twinArc: 0.18, dmg: 8, main: '#5ce1e6', accent: '#ffd76a' },
    B: { name: 'Razor-Shell Glaive', cost: { w: 4, s: 5, f: 3 }, dmg: 14, armorPierce: true, bleed: { dps: 3, t: 2 }, main: '#ff8fab', accent: '#ffffff' },
  },
  blowgun: {
    A: { name: 'Nightshade Spitter', cost: { w: 3, f: 4, b: 6 }, dmg: 8, poison: { dps: 8, t: 3.5 }, deathCloud: 42, main: '#c77dff', accent: '#88ff66' },
    B: { name: 'Frostspore Reed', cost: { w: 4, f: 4, b: 4 }, darts: 2, dartDmg: 7, slow: { f: 0.4, t: 2.5 }, main: '#90e0ef', accent: '#ffffff' },
  },
  hammer: {
    A: { name: 'Volcano Greathammer', cost: { w: 6, s: 8, b: 4 }, dmg: 34, aoe: { r: 85, dmg: 14 }, burn: { dps: 5, t: 2.5 }, main: '#ff4500', accent: '#ffd76a' },
    B: { name: 'Tidebreaker Anchor', cost: { w: 5, s: 9, f: 4 }, dmg: 30, cd: 0.58, stun: 0.6, armorPierce: true, main: '#00b4d8', accent: '#ffffff' },
  },
};

export const FUSIONS = [
  { key: '3', a: 'spear', b: 'whip', cost: { w: 3, s: 3, b: 2 }, result: 'harpoon', lv: 3 },
  { key: '4', a: 'axe', b: 'boomerang', cost: { w: 4, s: 3, f: 2 }, result: 'chakram', lv: 3 },
  { key: '5', a: 'club', b: 'sling', cost: { w: 4, s: 5, b: 2 }, result: 'flail', lv: 3 },
  { key: '6', a: 'bow', b: 'blowgun', cost: { w: 4, f: 4, b: 5 }, result: 'repeater', lv: 3 },
  { key: '7', a: 'dagger', b: 'hammer', cost: { w: 4, s: 6, b: 3 }, result: 'sawblade', lv: 4 },
];

export const WEAPON_FEEL = {
  spear: [3.5, 0.11, 24, 6, ['#ffffff', '#c8ccd4'], '#ffffff', 24,
    [['n', 0.09, 0.15, 'highpass', 2200]],
    [['t', 'square', 340, 95, 0.11, 0.2], ['n', 0.08, 0.2, 'lowpass', 800]]],
  dagger: [1.8, 0.07, 12, 5, ['#7ef2e6', '#ffffff'], '#9bfcf3', 18,
    [['t', 'triangle', 920, 1480, 0.05, 0.12], ['n', 0.04, 0.1, 'highpass', 3800]],
    [['t', 'sawtooth', 680, 240, 0.06, 0.16]]],
  club: [7.5, 0.2, 48, 9, ['#d99b52', '#cbb070'], '#ffe0a3', 34,
    [['t', 'sine', 150, 65, 0.16, 0.2], ['n', 0.14, 0.18, 'lowpass', 550]],
    [['t', 'triangle', 125, 42, 0.2, 0.28], ['n', 0.14, 0.26, 'lowpass', 380]]],
  axe: [5, 0.14, 32, 7, ['#cfd6e0', '#ff9a2e'], '#ffd7a8', 28,
    [['n', 0.11, 0.18, 'bandpass', 1600]],
    [['t', 'sawtooth', 260, 78, 0.13, 0.22], ['n', 0.09, 0.22, 'lowpass', 950]]],
  whip: [3, 0.1, 18, 8, ['#5cd66f', '#e05252'], '#a8ff8e', 26,
    [['n', 0.13, 0.16, 'bandpass', 2800], ['t', 'sine', 380, 1250, 0.07, 0.14]],
    [['n', 0.06, 0.22, 'highpass', 3200], ['t', 'square', 520, 190, 0.07, 0.18]]],
  sling: [2.5, 0.09, 16, 6, ['#f2d06b', '#cbb070'], '#ffe89e', 20,
    [['t', 'sine', 290, 640, 0.08, 0.14]],
    [['t', 'triangle', 480, 140, 0.08, 0.2], ['n', 0.05, 0.18, 'bandpass', 1800]]],
  bow: [2.8, 0.1, 22, 6, ['#e8f7ff', '#77b25e'], '#d8f8ff', 22,
    [['t', 'triangle', 195, 410, 0.09, 0.16], ['n', 0.06, 0.12, 'highpass', 3000]],
    [['t', 'sawtooth', 420, 150, 0.09, 0.19]]],
  boomerang: [3.2, 0.1, 18, 6, ['#ffd76a', '#d98a3c'], '#ffe28a', 24,
    [['t', 'sine', 340, 510, 0.11, 0.13], ['t', 'sine', 340, 480, 0.11, 0.13, 0.12]],
    [['t', 'triangle', 390, 180, 0.08, 0.18]]],
  blowgun: [1.5, 0.06, 10, 7, ['#b65cff', '#88ff66'], '#c87eff', 19,
    [['n', 0.06, 0.16, 'bandpass', 2400], ['t', 'sine', 620, 980, 0.05, 0.13]],
    [['t', 'sine', 540, 220, 0.09, 0.15]]],
  hammer: [11.5, 0.28, 68, 14, ['#ff6b3d', '#ffd76a', '#6e6e75'], '#ff8c42', 52,
    [['t', 'sawtooth', 110, 45, 0.22, 0.22], ['n', 0.18, 0.2, 'lowpass', 400]],
    [['t', 'sine', 88, 28, 0.3, 0.34], ['t', 'square', 140, 48, 0.18, 0.22], ['n', 0.22, 0.3, 'lowpass', 320]]],
  harpoon: [6, 0.16, 38, 10, ['#4ef2b8', '#ffffff'], '#6effd2', 34,
    [['t', 'sawtooth', 440, 880, 0.1, 0.18]],
    [['t', 'square', 580, 130, 0.14, 0.24], ['t', 'sine', 880, 440, 0.12, 0.18]]],
  chakram: [4.8, 0.14, 26, 9, ['#ff9a2e', '#fff0b3'], '#ffd166', 30,
    [['t', 'triangle', 520, 780, 0.14, 0.16], ['n', 0.12, 0.14, 'bandpass', 2600]],
    [['t', 'sawtooth', 620, 260, 0.09, 0.2]]],
  flail: [9.5, 0.24, 54, 12, ['#ff5e2b', '#ffd76a'], '#ff7b29', 44,
    [['n', 0.18, 0.2, 'lowpass', 650], ['t', 'sawtooth', 180, 70, 0.18, 0.18]],
    [['t', 'triangle', 105, 36, 0.25, 0.3], ['n', 0.16, 0.25, 'bandpass', 900]]],
  repeater: [3.2, 0.11, 18, 9, ['#d96bff', '#7bf1a8'], '#e08aff', 24,
    [['t', 'triangle', 740, 360, 0.05, 0.14], ['t', 'triangle', 740, 360, 0.05, 0.14, 0.05], ['t', 'triangle', 740, 360, 0.05, 0.14, 0.1]],
    [['t', 'sawtooth', 510, 190, 0.08, 0.18]]],
  sawblade: [6.5, 0.15, 34, 11, ['#ff2e63', '#b5179e', '#ffd76a'], '#ff3b6f', 34,
    [['t', 'sawtooth', 310, 620, 0.08, 0.19]],
    [['t', 'square', 240, 68, 0.14, 0.26], ['n', 0.1, 0.24, 'bandpass', 1400]]],
};

export const MONSTERS = {
  wolf: { name: 'Shadow Wolf', hp: 20, speed: 138, dmg: 12, drop: { fiber: 0.25 }, sound: 'howl',
  },
  bat: { name: 'Cinder Duskbat', hp: 16, speed: 185, dmg: 8, drop: { berry: 0.35 }, sound: 'screech',
  },
  boar: { name: 'Razorback Tuskboar', hp: 42, speed: 112, dmg: 20, drop: { wood: 2, berry: 0.5 }, ridge: '#3b251b', sound: 'snort',
  },
  lurker: { name: 'Bog Lurker', hp: 48, speed: 96, dmg: 11, drop: { fiber: 2, berry: 0.4 }, sound: 'croak',
  },
  crab: { name: 'Reef Carapace', hp: 76, speed: 82, dmg: 18, drop: { stone: 2, berry: 0.5 }, shell: '#6e7b8b', sound: 'clack',
  },
  alpha: { name: 'Hollowhorn Dreadwolf', hp: 165, speed: 146, dmg: 24, drop: { wood: 3, stone: 3, berry: 2 }, sound: 'dreadHowl',
  },
};

export const BUILDINGS = {
  campfire: {
    id: 'campfire', name: 'Campfire', cost: { w: 5, s: 3 }, lv: 1, xp: 20, hp: 90,
    spacing: 68, terrain: 'land', col: { player: 22, monster: 22 }, light: 235, regen: 1.6, role: 'Light 235 · heals',
  },
  shelter: {
    id: 'shelter', name: 'Palm Shelter', cost: { w: 8, f: 4 }, lv: 1, xp: 25, hp: 140,
    spacing: 76, terrain: 'land', col: { player: 26, monster: 26 }, light: 130, regen: 2.6, role: 'Safe ring 130',
  },
  spikeWall: {
    id: 'spikeWall', name: 'Thorn Palisade', cost: { w: 3, s: 1, f: 1 }, lv: 1, xp: 8, hp: 85,
    spacing: 34, terrain: 'land', col: { player: 10, monster: 24 }, reflect: 8, role: 'Thorns 8 · blocks monsters',
  },
  torchPost: {
    id: 'torchPost', name: 'Ember Brazier', cost: { w: 2, s: 2, f: 1 }, lv: 1, xp: 10, hp: 55,
    spacing: 56, terrain: 'land', col: { player: 12, monster: 16 }, light: 165, repel: 145, role: 'Light 165 · road haste',
  },
  fishTrap: {
    id: 'fishTrap', name: 'Tide Fish Trap', cost: { w: 4, f: 3 }, lv: 1, xp: 18, hp: 60,
    spacing: 64, terrain: 'shore', col: { player: 16, monster: 16 }, yieldEvery: 28, yieldMax: 3, role: 'Passive food',
  },
  dryingRack: {
    id: 'dryingRack', name: 'Sun-Drying Rack', cost: { w: 4, s: 1, f: 3 }, lv: 1, xp: 16, hp: 70,
    spacing: 60, terrain: 'land', col: { player: 18, monster: 18 }, yieldEvery: 35, yieldMax: 2, role: 'Cures food · Q +40',
  },
  watchtower: {
    id: 'watchtower', name: 'Bamboo Watchtower', cost: { w: 7, s: 4, f: 4 }, lv: 3, xp: 28, hp: 130,
    spacing: 84, terrain: 'land', col: { player: 22, monster: 26 }, max: 2, role: 'Auto-dart 10 dmg',
  },
};

export const BUILDING_ORDER = ['campfire', 'shelter', 'spikeWall', 'torchPost', 'fishTrap', 'dryingRack', 'watchtower'];
