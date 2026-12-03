// main.js — boot, the game loop, and the screen state machine.
//
// Screens: title → select (car + track) → race (countdown, racing,
// finished) → results → back to select or straight into another race.
// The loop runs on a fixed 60 Hz step so the race plays the same on any
// machine; rendering draws the current state every animation frame.

import { CAR_DEFS } from './cars.js';
import { TRACK_DEFS } from './tracks.js';
import { makeCarState, resetCarToTrack, stepCar, TOTAL_LAPS } from './physics.js';
import { aiDrive, assignAiPace, raceDistance } from './ai.js';
import { formatShortTime, makeRace, racePositions, stepLap } from './race.js';
import { drawRace } from './render.js';
import { drawResults, drawSelect, drawTitle } from './menus.js';
import {
  beep, ensureAudio, playFinishFanfare, playLapJingle, startMenuMusic,
  stopMenuMusic, toggleMute, updateEngine,
} from './audio.js';
import {
  buttonHit, consumeClick, installInput, isDown, readDrive, wasPressed,
} from './input.js';
import { applyShot, buildRace, readQuery } from './shots.js';
import { SLIPSTREAM_TOP, slipstreamFor } from './slipstream.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const debugEl = document.getElementById('debug');

const game = {
  screen: 'title', // title | select | race | results
  carIndex: 1,
  trackIndex: 0,
  weatherIndex: 0,
  carDefs: CAR_DEFS,
  race: null,
  buttons: [],
  showHelp: false,
  paused: false,
  flashText: '',
  flashT: 0,
  goT: 0,
  shakeT: 0,
  tyreMarks: [],
  particles: [],
  frozen: false,
  shotWarmup: 0,
  shotHold: false,
  finishDelay: -1,
  autopilot: false,
  testMode: false,
  testDone: false,
  slipstreamT: 0,
  time: 0,
};

installInput(canvas);

function startRace() {
  buildRace(game, game.carIndex, game.trackIndex, game.weatherIndex);
  game.screen = 'race';
  game.race.state = 'countdown';
  game.race.countdownT = 0;
  game.race.lights = 0;
  stopMenuMusic();
  ensureAudio();
}

function openResults() {
  const race = game.race;
  // Any rival still running gets an estimated finish time from the gap.
  const total = race.track.totalLength;
  for (const car of race.cars) {
    if (!car.finished) {
      const remaining = (TOTAL_LAPS - car.lap) * total + (total - car.along);
      car.finished = true;
      car.finishTime = race.raceTime + remaining / Math.max(200, car.def.topSpeed * 0.85);
    }
  }
  game.screen = 'results';
  game.finishDelay = -1;
}

function spawnSparks(car, count, color) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 160;
    game.particles.push({
      x: car.x, y: car.y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.4, maxLife: 0.4, size: 2 + Math.random() * 2.5, color,
    });
  }
}

function spawnDust(car) {
  game.particles.push({
    x: car.x + (Math.random() - 0.5) * 20,
    y: car.y + (Math.random() - 0.5) * 20,
    vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40,
    life: 0.7, maxLife: 0.7, size: 3 + Math.random() * 4, color: '#b8a67a',
  });
}

function spawnSmoke(car) {
  game.particles.push({
    x: car.x - Math.cos(car.angle) * 16 + (Math.random() - 0.5) * 14,
    y: car.y - Math.sin(car.angle) * 16 + (Math.random() - 0.5) * 14,
    vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30,
    life: 0.9, maxLife: 0.9, size: 5 + Math.random() * 6, color: '#d8d8d8',
  });
}

function leaveTyreMarks(car) {
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const lx = -fy;
  const ly = fx;
  for (const side of [-1, 1]) {
    const wx = car.x - fx * 16 + lx * side * 10;
    const wy = car.y - fy * 16 + ly * side * 10;
    const last = game.tyreMarks[game.tyreMarks.length - 1];
    game.tyreMarks.push({ x1: wx, y1: wy, x2: wx, y2: wy, alpha: 0.75, car });
  }
  if (game.tyreMarks.length > 600) game.tyreMarks.splice(0, game.tyreMarks.length - 600);
}

function updateRace(dt) {
  const race = game.race;
  if (!race) return;

  if (race.state === 'countdown') {
    race.countdownT += dt;
    const lights = Math.min(3, Math.floor(race.countdownT / 0.8));
    if (lights > race.lights) {
      race.lights = lights;
      beep(440, 0.12);
    }
    // Rev the engines on the grid while the lights count down.
    updateEngine(200 + Math.sin(race.countdownT * 9) * 140, 720, 1, false, false);
    if (race.countdownT >= 2.4) {
      race.state = 'racing';
      race.raceTime = 0;
      for (const car of race.cars) car.lapStartTime = 0;
      game.goT = 1;
      beep(880, 0.3, 'sine', 0.2);
    }
    return;
  }
  if (race.state !== 'racing') return;

  race.raceTime += dt;
  const player = race.cars[0];
  const drive = game.autopilot ? aiDrive(player, race.track, player, dt) : readDrive();
  const mods = race.weather ?? { grip: 1, top: 1 };

  for (let i = 0; i < race.cars.length; i++) {
    const car = race.cars[i];
    if (car.finished) continue;
    const input = i === 0 ? drive : aiDrive(car, race.track, player, dt);
    // Slipstream: drafting the car ahead grants a small top-speed boost,
    // for the player and the AI alike.
    const drafting = slipstreamFor(car, race.cars, race.track);
    car.slipstream = drafting;
    if (drafting && i === 0) game.slipstreamT += dt;
    const carMods = drafting
      ? { grip: mods.grip, top: mods.top * SLIPSTREAM_TOP }
      : mods;
    const events = stepCar(car, input, race.track, dt, carMods);
    // Stuck recovery: a car wedged against a wall at near-zero speed while
    // trying to drive gets put back on the centreline (AI and autopilot
    // only — a human driver presses R for the same).
    if (i > 0 || game.autopilot) {
      if (car.speed < 30 && input.throttle > 0) {
        car.stuckT = (car.stuckT ?? 0) + dt;
        if (car.stuckT > 1.5) {
          resetCarToTrack(car, race.track);
          car.stuckT = 0;
        }
      } else {
        car.stuckT = 0;
      }
      // No-progress recovery: a car that crawls along a wall without
      // advancing — the pile-up past a sharp corner, where it is moving
      // too fast for the speed-based check but its race distance never
      // grows — is put back on the centreline after 2.5 s. A car racing
      // normally covers 40 px in a fraction of a second, so this only
      // ever fires on a genuinely wedged car.
      const dist = raceDistance(car, race.track);
      if (dist - (car.progressMark ?? 0) > 40) {
        car.progressMark = dist;
        car.progressTime = race.raceTime;
      } else if (race.raceTime - (car.progressTime ?? 0) > 2.5 && !car.finished) {
        resetCarToTrack(car, race.track);
        car.progressMark = raceDistance(car, race.track);
        car.progressTime = race.raceTime;
        car.stuckT = 0;
      }
    }
    if (car.drifting) {
      leaveTyreMarks(car);
      if (Math.random() < 0.6) spawnSmoke(car);
    }
    if (events.scraped) {
      spawnSparks(car, 3, '#ffb347');
      if (i === 0) game.shakeT = 0.22;
    }
    if (car.offTrack && Math.random() < 0.3) spawnDust(car);
    const lapEvent = stepLap(car, race.track, race.raceTime);
    if (lapEvent === 'lap' && i === 0) {
      game.flashText = car.lap === TOTAL_LAPS ? 'FINAL LAP' : `LAP ${car.lap}`;
      game.flashT = 1.6;
      playLapJingle();
    }
    if (lapEvent === 'finish') {
      if (i === 0) {
        game.flashText = 'FINISH!';
        game.flashT = 2;
        playFinishFanfare();
        game.finishDelay = 1.6;
      }
    }
  }

  if (wasPressed('KeyR') && player.resetCooldown <= 0) {
    resetCarToTrack(player, race.track);
  }
  updateEngine(
    player.speed, player.def.topSpeed,
    drive.throttle, player.drifting, player.scraping,
  );
}

function updateParticles(dt) {
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const m of game.tyreMarks) m.alpha -= dt * 0.12;
  game.tyreMarks = game.tyreMarks.filter((m) => m.alpha > 0.02);
}

function handleMenuClick() {
  if (!consumeClick()) return;
  ensureAudio();
  for (const b of game.buttons) {
    if (!buttonHit(b).clicked) continue;
    if (b.id === 'race') { game.screen = 'select'; startMenuMusic(); }
    else if (b.id === 'how') game.showHelp = !game.showHelp;
    else if (b.id === 'back') game.screen = 'title';
    else if (b.id === 'go') startRace();
    else if (b.id === 'again') startRace();
    else if (b.id === 'change') game.screen = 'select';
    else if (b.weather !== undefined) game.weatherIndex = b.weather;
    else if (b.car !== undefined) game.carIndex = b.car;
    else if (b.track !== undefined) game.trackIndex = b.track;
    return;
  }
  if (game.screen === 'title' && game.showHelp) game.showHelp = false;
}

function update(dt) {
  game.time += dt;
  game.flashT = Math.max(0, game.flashT - dt);
  game.goT = Math.max(0, game.goT - dt);
  game.shakeT = Math.max(0, game.shakeT - dt);

  if (game.frozen || game.shotHold) return;
  if (game.shotWarmup > 0) {
    game.shotWarmup -= dt;
    if (game.shotWarmup <= 0) {
      game.frozen = true;
      return;
    }
  }

  if (wasPressed('KeyM')) toggleMute();

  if (game.screen === 'title') {
    handleMenuClick();
    if (wasPressed('Enter')) { game.screen = 'select'; startMenuMusic(); ensureAudio(); }
    if (wasPressed('KeyH')) game.showHelp = !game.showHelp;
    return;
  }
  if (game.screen === 'select') {
    handleMenuClick();
    if (wasPressed('ArrowLeft') || wasPressed('KeyA')) game.carIndex = (game.carIndex + CAR_DEFS.length - 1) % CAR_DEFS.length;
    if (wasPressed('ArrowRight') || wasPressed('KeyD')) game.carIndex = (game.carIndex + 1) % CAR_DEFS.length;
    if (wasPressed('ArrowUp') || wasPressed('KeyW')) game.trackIndex = (game.trackIndex + TRACK_DEFS.length - 1) % TRACK_DEFS.length;
    if (wasPressed('ArrowDown') || wasPressed('KeyS')) game.trackIndex = (game.trackIndex + 1) % TRACK_DEFS.length;
    if (wasPressed('KeyV')) game.weatherIndex = (game.weatherIndex + 1) % 2;
    if (wasPressed('Enter')) startRace();
    if (wasPressed('Escape')) game.screen = 'title';
    return;
  }
  if (game.screen === 'results') {
    handleMenuClick();
    if (wasPressed('Enter')) startRace();
    if (wasPressed('Escape')) game.screen = 'select';
    return;
  }

  // Race screen.
  if (wasPressed('KeyP')) game.paused = !game.paused;
  if (game.paused) return;
  updateRace(dt);
  updateParticles(dt);

  // In play-test mode the race keeps running after the player finishes, so
  // every rival has to drive to the line for real — the results screen's
  // estimated finish times would fake the test.
  if (game.finishDelay > 0 && !game.testMode) {
    game.finishDelay -= dt;
    if (game.finishDelay <= 0) openResults();
  }

  // Play-test mode: report once every car has finished, or the race times
  // out (180 s) — a car that never finishes is a stuck car, and the report
  // must say so instead of silently passing on the player's finish alone.
  if (game.testMode && !game.testDone) {
    const allFinished = game.race.cars.every((c) => c.finished);
    const timedOut = game.race.raceTime > 180;
    if (allFinished || timedOut) {
      game.testDone = true;
      const player = game.race.cars[0];
      const positions = racePositions(game.race);
      const outcome = {
        test: 'lap',
        finished: allFinished,
        timedOut,
        position: positions.indexOf(player) + 1,
        laps: player.lap,
        lapTimes: player.lapTimes,
        raceTime: game.race.raceTime,
        bestLap: player.bestLap,
        slipstreamTime: Number(game.slipstreamT.toFixed(1)),
        track: game.race.track.name,
        weather: game.race.weather ? game.race.weather.id : 'clear',
        cars: game.race.cars.map((c) => ({
          name: c.def.name,
          finished: c.finished,
          finishTime: c.finishTime,
          lap: c.lap,
          frac: Number((c.along / game.race.track.totalLength).toFixed(3)),
        })),
      };
      debugEl.textContent = JSON.stringify(outcome);
      document.title = `TEST DONE pos=${outcome.position}`;
      game.frozen = true;
    }
  }
}

let debugTick = 0;
function updateDebug() {
  if (game.testDone) return;
  debugTick++;
  if (debugTick % 20 !== 0) return;
  const race = game.race;
  const player = race ? race.cars[0] : null;
  const positions = race ? racePositions(race) : [];
  debugEl.textContent = JSON.stringify({
    screen: game.screen,
    state: race ? race.state : null,
    lap: player ? player.lap : null,
    position: player ? positions.indexOf(player) + 1 : null,
    speedKmh: player ? Math.round(Math.abs(player.speed) * 0.32) : null,
    raceTime: race ? Number(race.raceTime.toFixed(2)) : null,
    bestLap: player ? player.bestLap : null,
    slipstream: player ? player.slipstream : null,
    slipAll: race ? race.cars.map((c) => (c.slipstream ? 1 : 0)).join('') : null,
    carsXY: race ? race.cars.map((c) => `${Math.round(c.x)},${Math.round(c.y)}`).join(' ') : null,
    carsAlong: race ? race.cars.map((c) => Math.round(c.along)).join(',') : null,
    carsAng: race ? race.cars.map((c) => Number(c.angle.toFixed(2))).join(',') : null,
    track: race ? race.track.name : null,
    car: player ? player.def.name : null,
    frac: player && race ? Number((player.along / race.track.totalLength).toFixed(3)) : null,
    checkpoints: player ? player.checkpoints : null,
  });
}

function render() {
  ctx.clearRect(0, 0, 1280, 800);
  if (game.screen === 'title') {
    game.buttons = drawTitle(ctx, game, game.time);
  } else if (game.screen === 'select') {
    game.buttons = drawSelect(ctx, game, game.time);
  } else if (game.screen === 'results') {
    game.buttons = drawResults(ctx, game);
  } else if (game.race) {
    drawRace(ctx, game, game.time);
  }
}

// Fixed-step loop.
let last = performance.now();
let acc = 0;
const STEP = 1 / 60;
function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  acc += elapsed;
  while (acc >= STEP) {
    update(STEP);
    acc -= STEP;
  }
  render();
  updateDebug();
  requestAnimationFrame(frame);
}

// --- boot ---
const query = readQuery();
game.autopilot = query.get('auto') === '1' || query.get('test') === 'lap';
game.testMode = query.get('test') === 'lap';
const shotScreen = applyShot(game, query);
if (shotScreen) {
  if (shotScreen === 'race' && query.get('shot') === 'race') {
    // The race shot already placed the cars; nothing else to do.
  }
} else {
  startMenuMusic();
}
if (game.testMode && !game.race) {
  // ?test=lap with no shot: start a race and let the autopilot drive it.
  const testTrack = Number(query.get('track') || 0);
  const testCar = Number(query.get('car') || 1);
  const testWeather = Number(query.get('weather') || 0);
  buildRace(game, testCar, testTrack, testWeather);
  game.screen = 'race';
  game.race.state = 'racing';
  game.race.raceTime = 0;
}
requestAnimationFrame(frame);
