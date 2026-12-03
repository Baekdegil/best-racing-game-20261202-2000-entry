# Emberline GP

[![make.fun bounty](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![make.fun rank](https://make.fun/badge/best-racing-game-20261202-2000/Baekdegil/best-racing-game-20261202-2000-entry/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![make.fun reward](https://make.fun/badge/best-racing-game-20261202-2000/Baekdegil/best-racing-game-20261202-2000-entry/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A complete, original top-down 2D racing game for the [make.fun best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000). It plays offline in a desktop browser from its own static files — no network request, no build step.

## The game

**Emberline GP** — three laps around a hand-drawn circuit against three AI rivals who stay on your bumper for the whole race.

- **Three tracks that play differently:** *Ember Ring*, a fast flowing loop with a hairpin and an S-curve; *Cinder Docks*, a tight, narrow switchback circuit where braking early is everything; and *Sunset Coast*, a coastal climb with a long sea straight, a cliff hairpin and a sweeping S back down to the sand.
- **Four cars that play differently:** the *Vortex V9* open-wheeler (fastest top speed, twitchy), the *Falcon GT* coupe (balanced), the *Mudskipper Rally* hatch (grippy, quick off the line, lower top speed), and the *Terra Hauler* pickup truck (heavy, grippy, hard to push around). Pickable with mouse or keyboard, told apart by silhouette and colour.
- **Weather that changes the race:** pick **Clear** for dry asphalt or **Rain** for a slick track — less grip and a lower top speed, so you brake earlier, with rain streaking across the frame.
- **A real race:** 3 laps, live positions, race timer, best-lap time, a 3-2-1-GO light start with revving engines and a camera sweep, and a finish-line gantry — laps only count when you cross it after every checkpoint.
- **Feel:** drift with tyre marks, smoke and sparks, screen shake on scrapes, speed lines and a chasing camera that zooms out as you go faster, and a WebAudio engine hum, skid and countdown beeps synthesised live (no audio files).

## Controls

- **Drive:** Arrow keys or WASD — Up/W accelerate, Down/S brake and reverse, Left/Right or A/D steer
- **Space:** handbrake / drift
- **R:** reset to the track · **P:** pause · **M:** mute · **V:** toggle weather on the select screen
- **Mouse:** every menu button, car card and track card is clickable; **Enter** confirms

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `game/` — the game itself: `index.html` plus one-job modules under `game/src/` (`tracks.js`, `cars.js`, `weather.js`, `physics.js`, `ai.js`, `race.js`, `render.js`, `audio.js`, `input.js`, `menus.js`, `shots.js`, `main.js`)
- `screenshots/` — real renders of the game's own code, taken in desktop Chrome
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Entry

Built for the make.fun bounty **best-racing-game-20261202-2000** — [$100 shared by the top 50](https://make.fun/bounty/best-racing-game-20261202-2000).
