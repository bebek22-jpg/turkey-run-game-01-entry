# turkey-run-game-01-entry
[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/bebek22-jpg/turkey-run-game-01-entry/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/bebek22-jpg/turkey-run-game-01-entry/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Dash — A Turkey's Great Escape.** Thanksgiving is coming and the farmer is coming faster. You are the turkey: outrun the farmer from the farmyard, down the barn lane and through the kitchen — jump the fences and the oven, slide under the washing line, dodge the falling carving knives, hide in a haystack when he gets close, and grab corn, pie and golden feathers on the way. Reach 1200m to escape. Three stumbles and the farmer grabs you.

## How to play

Open `game/index.html` in desktop Chrome (or serve the `game/` folder with any static server), then:

- **SPACE / ↑ / W / click** — jump
- **↓ / S** — slide under the washing line
- **← → / A D** — sidestep to dodge falling knives
- **H** — hide in a haystack when one is beside you
- **P** — pause, **M** — mute, **R** — run again after the end screen

The HUD shows your score, distance to freedom, lives, the stage, and how close the farmer is behind you. Sound is synthesized live with WebAudio — no audio files, no network requests.

## Layout

- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` + `game/styles.css` — the page shell.
- `game/src/config.js` — tuning, stages and the autumn palette.
- `game/src/rng.js` — the seeded random generator behind deterministic runs.
- `game/src/audio.js` — every sound, synthesized with WebAudio.
- `game/src/input.js` — keyboard and mouse input.
- `game/src/world.js` — the simulation: the turkey, the farmer's chase, obstacles, pickups and stages.
- `game/src/render.js` — everything drawn on the canvas.
- `game/src/shots.js` — the autopilot that stages the screenshot scenes.
- `game/src/main.js` — the fixed-step loop and the screen state machine.
- `screenshots/` — real renders of the game in a browser: the run in play, the title screen, and the end screen.

<sub>Entered on [make.fun](https://make.fun/?ref=bebek22&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
