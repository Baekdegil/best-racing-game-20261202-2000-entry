// shots.js — screenshot and test hooks, driven by the URL query.
//
//   ?shot=race     mid-race action, just before the finish line
//                  (&track=N &car=N &weather=0|1 &lap=N to choose the scene)
//   ?shot=start    the countdown lights, cars on the grid
//   ?shot=select   the car and track select screen
//   ?shot=results  the results screen after a finished race
//   ?shot=feats    the title screen with the feats panel open
//   ?shot=champ    the championship standings screen
//   ?auto=1        autopilot drives the player's car (play-testing)
//   ?test=lap      autopilot + writes the race outcome into #debug
//                  (&track=N &car=N &weather=0|1 to choose the race)
//   ?test=champ   autopilot a whole 3-race championship; writes the
//                  standings into #debug when the champion screen opens
//
// These are part of the game's own code: they only set up states the game
// can reach by playing, so the screenshots are real renders of the game.

import { aiCarDefs, applySetup, carDefById, CHAMP_POINTS, SETUPS } from './cars.js';
import { makeCarState } from './physics.js';
import { assignAiPace } from './ai.js';
import { makeRace } from './race.js';
import { allTracks } from './tracks.js';
import { weatherByIndex } from './weather.js';
import { slipstreamFor } from './slipstream.js';

export function readQuery() {
  return new URLSearchParams(window.location.search);
}

/** Build a race with the chosen car, track and weather, cars on the grid.
 * `setupIndex` picks the player's setup (each rival runs a setup too);
 * `gridLast` puts the player last on the grid (P8) instead of on pole.
 * The field is eight cars in a 2x4 grid. */
export function buildRace(game, carIndex, trackIndex, weatherIndex = 0, setupIndex = 0, gridLast = false) {
  const tracks = allTracks();
  const track = tracks[trackIndex % tracks.length];
  const baseDef = game.carDefs[carIndex % game.carDefs.length];
  const playerDef = applySetup(baseDef, setupIndex % SETUPS.length);
  const playerSlot = gridLast ? 7 : 0;
  const cars = [makeCarState(playerDef, track, playerSlot, 8)];
  const rivals = aiCarDefs(baseDef.id);
  let slot = 0;
  rivals.forEach((def, i) => {
    // The player takes slot 0 (pole) or slot 7 (last); rivals fill the rest.
    if (slot === playerSlot) slot++;
    const rivalDef = applySetup(def, i % SETUPS.length);
    cars.push(makeCarState(rivalDef, track, slot, 8));
    slot++;
  });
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
  game.playerScraped = false;
  game.draftToastShown = false;
  game.playerGridSlot = playerSlot;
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
  if (shot === 'feats') {
    game.screen = 'title';
    game.showFeats = true;
    return 'title';
  }
  if (shot === 'champ') {
    // A finished championship: three rounds raced, points tallied.
    buildRace(game, 1, 0);
    const race = game.race;
    game.champ = {
      round: 2,
      points: {},
      rounds: [
        ['vortex', 'falcon', 'comet', 'ironclad', 'mudskipper', 'hauler', 'dartling', 'atlas'],
        ['falcon', 'vortex', 'ironclad', 'comet', 'atlas', 'mudskipper', 'hauler', 'dartling'],
        ['vortex', 'comet', 'falcon', 'ironclad', 'mudskipper', 'atlas', 'hauler', 'dartling'],
      ],
    };
    game.champ.rounds.forEach((order) => {
      order.forEach((id, pos) => {
        game.champ.points[id] = (game.champ.points[id] ?? 0) + CHAMP_POINTS[pos];
      });
    });
    game.screen = 'champion';
    return 'champion';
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
    race.raceTime = 30.2;
    race.cars.forEach((car, i) => {
      car.finished = true;
      car.lap = 4;
      car.finishTime = 27.5 + i * 1.1 + (i === 0 ? -1.2 : 0);
      car.bestLap = 8.9 + i * 0.35;
      car.lapTimes = [9.4, 9.1, 8.9];
    });
    race.cars[0].finishTime = 26.3;
    race.cars[0].bestLap = 8.9;
    game.screen = 'results';
    return 'results';
  }
  if (shot === 'race') {
    // Mid-race on lap 2, just before the finish line, at speed, rivals close.
    buildRace(game, Number(query.get('car') || 1), Number(query.get('track') || 0), Number(query.get('weather') || 0));
    const race = game.race;
    race.state = 'racing';
    race.raceTime = 19.4;
    const track = race.track;
    const lap = Number(query.get('lap') || 2);
    // The cars sit just past the finish line on the long straight, at speed:
    // the gantry stays in frame behind them and nobody has to brake for the
    // closing curve in the shot's short roll. The player sits just behind
    // the lead rival, in its slipstream, so the draft reads in the shot.
    const fracBase = Number(query.get('frac') || 0.1);
    race.cars.forEach((car, i) => {
      car.lap = lap;
      car.checkpoints = 3;
      car.lapStartTime = 0;
      car.bestLap = 9.3 + i * 0.3;
      // Single file down the straight, all on the same line, so the player
      // sits squarely in the lead rival's slipstream for the shot. The
      // eight-car field spans further back than six did, so the base
      // fraction is further past the line and each car's fraction is
      // clamped on the straight.
      const frac = Math.max(0.005, i === 0 ? fracBase - 0.014 : fracBase - (i - 1) * 0.012);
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
    // The draft flags, so the slipstream streaks and callout draw from
    // the first frame: the player sits in the lead rival's wake.
    race.cars.forEach((car) => {
      car.slipstream = slipstreamFor(car, race.cars, track);
    });
    game.screen = 'race';
    game.autopilot = true; // the shot drives itself, so the cars stay at speed
    game.shotWarmup = 0.05; // a brief roll, then freeze the moment: the cars
    // are still at speed on the road, just short of the finish line
    return 'race';
  }
  return null;
}
