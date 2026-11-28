# Gobble or Gone — A Turkey's Thanksgiving Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/promanusia37/turkey-escape-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/promanusia37/turkey-escape-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Built for the [make.fun bounty](https://make.fun/bounty/turkey-run-game-01) — “Make the best turkey escape game”.


Thanksgiving dinner is at 6. Pip the turkey has other plans.

**Gobble or Gone** is a complete, original 2D canvas runner that plays
offline in a desktop browser from static files — no network requests, no
libraries, no build step. Open `game/index.html` (or serve `game/` with any
static server) and run.

## The game

Pip the turkey sprints 1800 metres from the farmyard, through the barn, and
across the kitchen to the woods — and a pardon. Farmer Jed chases from
behind; every stumble lets him close in, and if he catches Pip, dinner is
served.

- **Jump** (Space / ↑ / W / click) over hay bales, fences and glowing ovens.
- **Slide** (↓ / S) under falling carving knives in the kitchen.
- **Grab corn** (+100, pushes the farmer back) and **golden feathers**
  (+250, speed burst). Mud slows you down.
- **3 lives**, a farmer-gap meter, near-miss bonuses, and a difficulty ramp
  across three zones: Farmyard → The Barn → The Kitchen.
- **HUD**: score, distance, lives, farmer gap, zone, progress bar.
- **Screens**: animated title screen, pause, and two end screens —
  CAUGHT and PARDONED (escaped) — each with restart (R / button).
- **Sound**: everything is synthesised live with WebAudio — gobbles, jumps,
  pickups, the farmer's warning stomps, a sad trombone for being caught and
  a fanfare for escaping. M mutes.

## Layout

- `main.ts` — the hand-in program (Node 22): copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json` with the vendored
  make.fun library.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `game/index.html` — page shell; `game/src/` holds the game, one job per
  file: `main.js` (loop, states, collisions, HUD), `turkey.js` (Pip),
  `farmer.js` (Farmer Jed), `hazards.js` (obstacles & pickups),
  `world.js` (parallax scenery), `audio.js` (synth sounds),
  `screens.js` (title / end / pause overlays).
- `screenshots/` — real renders of the game's own code (title, farmyard run,
  kitchen run, caught end screen).

## Play-test

```sh
# serve game/ however you like, e.g.
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Built for the make.fun bounty **turkey-run-game-01** ("Make the best turkey
escape game"). MIT licensed.
