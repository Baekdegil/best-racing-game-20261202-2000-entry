// shots.js — screenshot and test hooks, driven by the URL query.
//
//   ?shot=race     mid-race action, just before the finish line
//                  (&track=N &car=N &weather=0|1 &lap=N to choose the scene)
//   ?shot=start    the countdown lights, cars on the grid
//   ?shot=select   the car and track select screen
//   ?shot=results  the results screen after a finished race
//   ?auto=1        autopilot drives the player's car (play-testing)
//   ?test=lap      autopilot + writes the race outcome into #debug
//                  (&track=N &car=N &weather=0|1 to choose the race)
//
// These are part of the game's own code: they only set up states the game
// can reach by playing, so the screenshots are real renders of the game.

import { aiCarDefs, carDefById } from './cars.js';
import { makeCarState } from './physics.js';
import { assignAiPace } from './ai.js';
import { makeRace } from './race.js';
import { allTracks } from './tracks.js';
import { weatherByIndex } from './weather.js';

export function readQuery() {
  return new URLSearchParams(window.location.search);
}

/** Build a race with the chosen car, track and weather, cars on the grid. */
export function buildRace(game, carIndex, trackIndex, weatherIndex = 0) {
  const tracks = allTracks();
  const track = tracks[trackIndex % tracks.length];
  const playerDef = game.carDefs[carIndex % game.carDefs.length];
  const cars = [makeCarState(playerDef, track, 0, 6)];
  const rivals = aiCarDefs(playerDef.id);
  rivals.forEach((def, i) => cars.push(makeCarState(def, track, i + 1, 6)));
  assignAiPace(cars.slice(1));
  game.race = makeRace(cars, track, weatherByIndex(weatherIndex ?? 0));
  game.race.cars.forEach((car) => {
    car.lapStartTime = 0;
  });
  game.tyreMarks = [];
  game.particles = [];
  game.flashT = 0;
  game.flashText = '';
  game.shakeT = 0;
  game.goT = 0;
  game.paused = false;
  game.slipstreamT = 0;
  return game.race;
}

/** Apply a ?shot= hook. Returns the screen the game should open on. */
export function applyShot(game, query) {
  const shot = query.get('shot');
  if (!shot) return null;
  if (shot === 'select') {
    game.screen = 'select';
    return 'select';
  }
  if (shot === 'start') {
    buildRace(game, Number(query.get('car') || 1), Number(query.get('track') || 0), Number(query.get('weather') || 0));
    game.screen = 'race';
    game.race.state = 'countdown';
    game.race.countdownT = 1.6;
    game.race.lights = 2;
    game.shotHold = true; // freeze the countdown for the screenshot
    return 'race';
  }
  if (shot === 'results') {
    buildRace(game, 1, 0);
    const race = game.race;
    race.state = 'finished';
    race.raceTime = 154.382;
    race.cars.forEach((car, i) => {
      car.finished = true;
      car.lap = 4;
      car.finishTime = 148.2 + i * 3.7 + (i === 0 ? -6.4 : 0);
      car.bestLap = 47.1 + i * 1.3;
      car.lapTimes = [49.2, 48.1, 47.3];
    });
    race.cars[0].finishTime = 148.2;
    race.cars[0].bestLap = 47.1;
    game.screen = 'results';
    return 'results';
  }
  if (shot === 'race') {
    // Mid-race on lap 2, just before the finish line, at speed, rivals close.
    buildRace(game, Number(query.get('car') || 1), Number(query.get('track') || 0), Number(query.get('weather') || 0));
    const race = game.race;
    race.state = 'racing';
    race.raceTime = 52.4;
    const track = race.track;
    const lap = Number(query.get('lap') || 2);
    // The cars sit just past the finish line on the long straight, at speed:
    // the gantry stays in frame behind them and nobody has to brake for the
    // closing curve in the shot's short roll. The player sits just behind
    // the lead rival, in its slipstream, so the draft reads in the shot.
    const fracBase = Number(query.get('frac') || 0.06);
    race.cars.forEach((car, i) => {
      car.lap = lap;
      car.checkpoints = 3;
      car.lapStartTime = 0;
      car.bestLap = 47.8 + i * 0.9;
      const frac = i === 0 ? fracBase - 0.014 : fracBase - (i - 1) * 0.012;
      const idx = Math.floor(frac * track.samples.length);
      const p = track.samples[idx % track.samples.length];
      const heading = Math.atan2(
        track.samples[(idx + 1) % track.samples.length].y - track.samples[(idx - 1 + track.samples.length) % track.samples.length].y,
        track.samples[(idx + 1) % track.samples.length].x - track.samples[(idx - 1 + track.samples.length) % track.samples.length].x,
      );
      // Single file down the straight, all on the same line, so the player
      // sits squarely in the lead rival's slipstream for the shot.
      const side = -18;
      car.x = p.x - Math.sin(heading) * side;
      car.y = p.y + Math.cos(heading) * side;
      car.angle = heading;
      car.along = track.cum[idx % track.samples.length];
      car.prevFrac = frac;
      const speed = 520 - i * 24;
      car.vx = Math.cos(heading) * speed;
      car.vy = Math.sin(heading) * speed;
      car.speed = speed;
    });
    game.screen = 'race';
    game.autopilot = true; // the shot drives itself, so the cars stay at speed
    game.shotWarmup = 0.35; // a brief roll, then freeze the moment: the cars
    // are still at speed on the road, just short of the finish line
    return 'race';
  }
  return null;
}
