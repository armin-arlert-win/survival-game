# ASHEN TIDE — a lighthouse survival game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/armin-arlert-win/survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/armin-arlert-win/survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

You are the keeper of a lighthouse on a tidal island. By day, gather wood,
stone, berries and fish, and build campfires, a hut and snare traps. By
night, shadow wisps crawl out of the dark — and the only thing they fear is
your firelight. Rain can kill an unroofed fire. Hunger drains your health.
Every log is a choice: firewood, or a spear?

## How to play

| Input | Action |
|---|---|
| WASD / arrows | Move |
| Click / Space | Gather, chop, fish — and attack with a spear |
| E | Interact: relight a fire, cook fish, stoke the fire |
| Q | Eat the selected food |
| B | Build & craft menu |
| 1–5 | Select hotbar slot |

## Survival loop

1. **Day** — chop pines (+3 wood), mine rocks (+3 stone), pick berries,
   fish the pond. Bushes fruit again at dawn.
2. **Build** — campfire (3 wood + 2 stone) for light and warmth, hut
   (6 wood + 2 stone) to roof fires against rain, snare trap
   (2 wood + 1 stone) to catch wisps, spear (2 wood + 1 stone) to kill
   them, torch (2 wood) to carry light.
3. **Night** — wisps spawn at the dark's edge and hunt you. Firelight
   slows and burns them; traps hold them; a spear finishes them.
4. **Hunger** — eat berries (+22) or grill fish on a fire (+40). An empty
   stomach drains health; a fed keeper resting by the fire recovers.

## Tech

Vanilla JavaScript on a 2D canvas — no libraries, no network, no assets.
All sound is synthesized with WebAudio. The world is seeded, so the same
seed grows the same island.

- `game/main.js` — game loop and state
- `game/world.js` — seeded island, day/night clock, weather
- `game/player.js` — movement, hunger, health, hotbar
- `game/creatures.js` — shadow wisp AI, firelight, traps
- `game/items.js` — gatherable nodes and floating pickups
- `game/craft.js` — recipes, fires, huts, traps, cooking
- `game/render.js` — canvas drawing, night lighting, HUD
- `game/input.js` — keyboard and mouse
- `game/audio.js` — synthesized WebAudio sounds
- `game/shots.js` — screenshot scene staging

## Run it

```sh
node serve.ts        # http://localhost:8123/game/
```

Build the entry output (copies `game/` + `screenshots/`, writes `dossier.json`):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

<sub>Entered on [make.fun](https://make.fun/?ref=r8j1sy7t&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
