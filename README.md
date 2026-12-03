# Emberline GP

[![make.fun bounty](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![make.fun rank](https://make.fun/badge/best-racing-game-20261202-2000/Baekdegil/best-racing-game-20261202-2000-entry/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![make.fun reward](https://make.fun/badge/best-racing-game-20261202-2000/Baekdegil/best-racing-game-20261202-2000-entry/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A complete, original top-down 2D racing game for the [make.fun best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000). It plays offline in a desktop browser from its own static files — no network request, no build step.

## The game

**Emberline GP** — three laps around a hand-drawn circuit against seven AI rivals who stay on your bumper for the whole race.

- **Three tracks that play differently:** *Ember Ring*, a fast flowing loop with a hairpin and an S-curve; *Cinder Docks*, a tight, narrow switchback circuit where braking early is everything; and *Sunset Coast*, a coastal climb with a long sea straight, a cliff hairpin and a sweeping S back down to the sand.
- **Eight cars that play differently:** the *Vortex V9* open-wheeler (fastest top speed, twitchy), the *Falcon GT* coupe (balanced), the *Mudskipper Rally* hatch (grippy, quick off the line, lower top speed), the *Terra Hauler* pickup truck (heavy, grippy, hard to push around), the *Comet R2* roadster (low, wide, near-Vortex speed with a steadier tail), the *Ironclad V8* muscle car (big launch, wide shoulders, brakes late), the *Dartling K1* kart (featherweight, rocket launch, turns on a coin) and the *Atlas GT* (heavy grand tourer, huge grip, rock-steady flat out). Pickable with mouse or keyboard, told apart by silhouette and colour.
- **Championship mode:** race all three tracks in order, 25-18-15-12-10-8-6-4 points per finish, and a champion standings screen at the end. Pick it from the title screen.
- **Car setups:** Balanced, Top Speed (+7% top speed, softer grip and launch) and Grip (+8% grip, sharper steering, lower top speed) — the numbers change on every car card and the handling really changes on track. The AI runs a spread of setups too.
- **Feats:** ten unlockable feats — first win, wins in the rain and on each track, 10 s of drafting in one race, a flying lap under 9 s, winning from last on the grid, a clean race with no wall touch, and the championship. They toast in-race when they unlock, live on the title menu, and persist in localStorage.
- **Slipstream:** tuck in behind the car ahead and you pick up speed — wind streaks and a SLIPSTREAM callout show it working. The AI drafts too, so a tow is a race, not a cheat.
- **Weather that changes the race:** pick **Clear** for dry asphalt or **Rain** for a slick track — less grip and a lower top speed, so you brake earlier, with rain streaking across the frame. The AI brakes earlier and slower for corners in the rain too, and a wedge-recovery puts a car that gets stuck on a wall back on the centreline.
- **A real race:** 3 laps, live positions, race timer, best-lap time, a 3-2-1-GO light start with revving engines and a camera sweep, and a finish-line gantry — laps only count when you cross it after every checkpoint. Start on pole or last on the grid (P8) — winning from last is a feat of its own.
- **Feel:** drift with tyre marks, smoke and sparks, screen shake on scrapes, speed lines and a chasing camera that zooms out as you go faster, and a WebAudio engine hum, skid and countdown beeps synthesised live (no audio files).

## Controls

- **Drive:** Arrow keys or WASD — Up/W accelerate, Down/S brake and reverse, Left/Right or A/D steer
- **Space:** handbrake / drift
- **R:** reset to the track · **P:** pause · **M:** mute · **V:** toggle weather on the select screen · **C:** cycle setup · **G:** toggle grid (pole / last) · **F:** feats panel on the title screen
- **Mouse:** every menu button, car card, setup, track card and grid toggle is clickable; **Enter** confirms

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `game/` — the game itself: `index.html` plus one-job modules under `game/src/` (`tracks.js`, `cars.js`, `weather.js`, `physics.js`, `ai.js`, `race.js`, `render.js`, `audio.js`, `input.js`, `menus.js`, `shots.js`, `slipstream.js`, `feats.js`, `main.js`)
- `screenshots/` — real renders of the game's own code, taken in desktop Chrome
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Entry

Built for the make.fun bounty **best-racing-game-20261202-2000** — [$100 shared by the top 50](https://make.fun/bounty/best-racing-game-20261202-2000).
