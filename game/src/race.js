// race.js — the race itself: laps, checkpoints, positions, timing.
//
// Laps only count at the start/finish line, and only after the car has
// passed the three checkpoints around the lap — cutting the track cannot
// fake a lap. Positions come from total race distance, so the field is
// always ordered honestly.

import { TOTAL_LAPS } from './physics.js';

export const CHECKPOINT_FRACTIONS = [0.25, 0.5, 0.75];

/** A fresh race: cars, timers and the countdown state. */
export function makeRace(cars, track, weather = null) {
  return {
    cars,
    track,
    weather,
    state: 'countdown', // countdown | racing | finished
    countdownT: 0,
    lights: 0,
    raceTime: 0,
    startedAt: 0,
    finishedCount: 0,
    results: null,
  };
}

/**
 * Step the race clock and lap logic for one car. `now` is race seconds.
 * Returns 'lap' when the car completes a lap, 'finish' when it finishes.
 */
export function stepLap(car, track, now) {
  const total = track.totalLength;
  const frac = car.along / total;
  if (car.prevFrac !== undefined) {
    const prev = car.prevFrac;
    // A checkpoint counts only when the car drives through it in order.
    if (car.checkpoints < CHECKPOINT_FRACTIONS.length) {
      const nextCp = CHECKPOINT_FRACTIONS[car.checkpoints];
      if (prev < nextCp && frac >= nextCp) car.checkpoints++;
    }
    // Crossing the line: progress wrapped from near the end to near the start.
    const wrapped = prev > 0.92 && frac < 0.08;
    if (wrapped && car.checkpoints >= CHECKPOINT_FRACTIONS.length) {
      const lapTime = now - car.lapStartTime;
      car.lapTimes.push(lapTime);
      car.lastLapTime = lapTime;
      if (car.bestLap === null || lapTime < car.bestLap) car.bestLap = lapTime;
      car.lap++;
      car.checkpoints = 0;
      car.lapStartTime = now;
      if (car.lap > TOTAL_LAPS) {
        car.finished = true;
        car.finishTime = now;
        return 'finish';
      }
      return 'lap';
    }
    if (wrapped) {
      // Crossed the line without the checkpoints: no lap, re-arm nothing.
      car.checkpoints = 0;
    }
  }
  car.prevFrac = frac;
  return null;
}

/** Current positions: 1st is furthest along the race distance. */
export function racePositions(race) {
  const total = race.track.totalLength;
  const ranked = [...race.cars].sort((a, b) => {
    const da = (a.finished ? TOTAL_LAPS : a.lap - 1) * total + (a.finished ? total : a.along);
    const db = (b.finished ? TOTAL_LAPS : b.lap - 1) * total + (b.finished ? total : b.along);
    if (a.finished && b.finished) return (a.finishTime ?? 0) - (b.finishTime ?? 0);
    return db - da;
  });
  return ranked;
}

/** Format seconds as M:SS.mmm. */
export function formatTime(t) {
  if (t === null || t === undefined || !Number.isFinite(t)) return '--:--.---';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

/** Format seconds as M:SS.m for the small HUD timer. */
export function formatShortTime(t) {
  if (t === null || t === undefined || !Number.isFinite(t)) return '--:--.-';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
