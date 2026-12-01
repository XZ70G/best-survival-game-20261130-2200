# best-survival-game-20261130-2200

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/xz70g/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/xz70g/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Ember Isle** — a complete original survival game for the [Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200) bounty. You wake on a small island, alone, with the tide coming in. Gather wood, stone and berries by day, build a campfire and a shelter before dark, and survive three nights of wolves until the rescue boat comes.

## Run it

Serve `game/` with any static server and open `index.html` in desktop Chrome. No build step, no network requests: every file the game loads sits under `game/`, and every sound is synthesized with WebAudio at run time.

```sh
cd game && python3 -m http.server 8080
```

Then open http://localhost:8080 in Chrome.

## How to play

- **Move** — WASD / arrow keys (or click to interact)
- **Gather** — E near a tree, rock, berry bush, grass tuft or driftwood (or click it)
- **Eat a berry** — Q (+30 hunger, +5 health)
- **Craft** — 1 Campfire (5 wood, 3 stone), 2 Shelter (8 wood, 4 fiber), 3 Torch (2 wood, 1 fiber), 4 Spear (3 wood, 2 stone)
- **Attack** — Space with a spear (two hits drive a wolf off)
- **Light torch** — T · **Pause** — P · **Mute** — M

Firelight keeps wolves away; standing near a fire or inside a shelter restores health. Hunger drains over time and starving drains health. Wolves hunt at night and flee at dawn. Survive until dawn of Day 4 and reach the rescue boat on the shore to win.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier`
- `game/index.html` — the page, a full-viewport canvas
- `game/src/config.js` — every tuning number and recipe
- `game/src/random.js` — the seeded generator behind the island
- `game/src/world.js` — island generation, resources, gathering rules
- `game/src/player.js` — movement, gathering, eating, crafting, fighting
- `game/src/wolves.js` — the night threat and its light-shy AI
- `game/src/audio.js` — all sounds, synthesized with WebAudio
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — world, lighting, weather and HUD
- `game/src/shots.js` — deterministic scenes for the screenshots
- `game/src/main.js` — the game state, the loop and the day-night clock
- `screenshots/` — four real renders of the game: day gathering, night wolves, dusk crafting, dawn rescue
