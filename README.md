# DRIFTWARD — A survey of the far reaches

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/agus-hermant0/driftward/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/agus-hermant0/driftward/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete space exploration game that runs offline in desktop Chrome from
static files. Pilot the survey skiff **SSV Kestrel** across a hand-charted
nowhere: scan sites, spend fuel and time on the routes you choose, find the
three Star-Chart Fragments, and dock at the Terminus Beacon before your
window closes.

## How to play

- **WASD / arrow keys** — thrust (the ship drifts; fuel burns while you burn)
- **E** — scan a site in range (costs a little fuel; the sweep answers)
- **Click a site** — plot a course to it, with distance on the line
- **P** — pause, **M** — mute, **R** — fly again after the mission ends

Fuel and the 12-minute mission clock make every route a decision. The
Whisper Relay marks the fragment sites; the Ice Wells refuel frozen worlds;
the Choir Stone lays every site bare; the Solar Sail halves your burn. Run
dry and you coast on a 10-second drift to the nearest refuel — or go dark.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: every file the game loads lives under `game/`.

## Layout

- `game/index.html`, `game/styles.css` — the page
- `game/src/config.js` — tuning, palette, names
- `game/src/random.js` — seeded random
- `game/src/chart.js` — the star chart: sites, secrets, the hidden Beacon
- `game/src/ship.js` — thrust, drift, fuel
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised sound (WebAudio, no files)
- `game/src/log.js` — the mission log
- `game/src/render.js` — everything drawn on the canvas
- `game/src/game.js` — the rules: clock, scan, discoveries, winning, losing
- `game/src/shots.js` — deterministic staged states for screenshots
- `game/src/main.js` — boot and the fixed-step loop
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes the dossier)
- `screenshots/` — four renders of the game's own code (cover first)

## License

MIT — see `LICENSE`.
