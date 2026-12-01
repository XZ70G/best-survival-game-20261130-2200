# best-survival-game-20261130-2200

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/xz70g/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/xz70g/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Ember Isle** — a complete original survival game for the [Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200) bounty. You wake on a small island, alone, with the tide coming in. Gather wood, stone and berries by day, build a campfire and a shelter before dark, and survive three nights of wolves — and worse — until the rescue boat comes. Level up, unlock six skins, craft and fuse ten weapon types, and build a base that fights back.

## Run it

Serve `game/` with any static server and open `index.html` in desktop Chrome. No build step, no network requests: every file the game loads sits under `game/`, and every sound is synthesized with WebAudio at run time.

```sh
cd game && python3 -m http.server 8080
```

Then open http://localhost:8080 in Chrome.

## How to play

- **Move** — WASD / arrow keys (or click to interact)
- **Gather** — E near a tree, rock, berry bush, grass tuft or driftwood (or click it); trees give 2 wood, rocks 2 stone; depleted nodes regrow
- **Eat a berry** — Q (+30 hunger, +5 health; +40 hunger near a drying rack)
- **Workshop** — C or Tab cycles the tabs; 1–0 trigger the active tab's slots
  - **Survival** — 1 Campfire (5 wood, 3 stone), 2 Shelter (8 wood, 4 fiber), 3 Torch (2 wood, 1 fiber), 4 Spear (3 wood, 2 stone)
  - **Build** — B jumps here: campfire, shelter, thorn palisade, ember brazier, fish trap, drying rack, watchtower. Click or E/Space to place the ghost, right-click/B/X/Esc to cancel; damaged structures are repaired by gathering them with 1 wood
  - **Arms** — ten weapons (spear, shiv, club, handaxe, lash, sling, shortbow, boomerang, blowpipe, maul), each with its own reach, arc, swing and sound; F or [ ] cycles owned weapons
  - **Forge** — two upgrade branches per weapon, and five campfire fusions that consume two different weapons into a new one (+15% per upgraded parent)
- **Attack** — Space with the equipped weapon (a Lv 1 Flint Spear kills a Day 1 wolf in two hits)
- **Skin** — V cycles unlocked skins (six total, unlocked by surviving, building, slaying and crafting)
- **Light torch** — T · **Pause** — P · **Mute** — M

XP comes from gathering, crafting, building, slaying and surviving nights; level up to raise max health and unlock stronger weapons and structures. Firelight keeps wolves away; standing near a fire or inside a shelter restores health. Hunger drains over time and starving drains health. Six monster kinds hunt at night — wolves, duskbats, tuskboars, bog lurkers, reef carapaces and, on Night 3, the Hollowhorn Dreadwolf — and they get tougher as you level. Survive until dawn of Day 4 and reach the rescue boat on the shore to win.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier`
- `game/index.html` — the page, a full-viewport canvas
- `game/src/config.js` — every tuning number and recipe
- `game/src/random.js` — the seeded generator behind the island
- `game/src/world.js` — island generation, resources, gathering rules
- `game/src/content.js` — the data tables: XP levels, skins, weapons, upgrades, fusions, hit-feel, monsters, buildings
- `game/src/player.js` — movement, gathering, eating, crafting, fighting, XP, skins, weapons, upgrades, fusions, building
- `game/src/wolves.js` — the night threat: six monster kinds, day-escalation waves, light-shy AI, structure attacks
- `game/src/audio.js` — all sounds, synthesized with WebAudio, one distinct swing/hit voice per weapon
- `game/src/input.js` — keyboard and mouse, Workshop tabs and ghost placement
- `game/src/render.js` — canvas rendering, skins, Workshop panel, monsters, structures, lighting, weather and HUD
- `game/src/shots.js` — deterministic staged scenes for the screenshots
- `game/src/main.js` — the game state, the loop and the day-night clock
- `screenshots/` — four real renders of the game: day gathering, night wolves, dusk crafting, dawn rescue
