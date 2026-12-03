// physics.js — one car's motion: throttle, braking, steering, drift, and
// the track edge. Arcade, not simulation: a velocity vector that the car's
// heading pulls toward, with lateral grip deciding how much slide survives.

import { nearestProgress, sampleHeading } from './tracks.js';

export const TOTAL_LAPS = 3;

/** A fresh car state, placed on the start grid. */
export function makeCarState(def, track, gridSlot, gridTotal) {
  const start = track.samples[0];
  const heading = sampleHeading(track, 0);
  // Grid: two columns, rows behind the line, facing along the track.
  const row = Math.floor(gridSlot / 2);
  const col = gridSlot % 2;
  const back = 46 + row * 52;
  const side = (col === 0 ? -1 : 1) * (track.width * 0.22);
  const nx = -Math.sin(heading);
  const ny = Math.cos(heading);
  return {
    def,
    x: start.x - Math.cos(heading) * back + nx * side,
    y: start.y - Math.sin(heading) * back + ny * side,
    angle: heading,
    vx: 0,
    vy: 0,
    speed: 0,
    offTrack: false,
    scraping: false,
    drifting: false,
    slipstream: false,
    lap: 1,
    progress: 0,
    along: 0,
    checkpoints: 0,
    finished: false,
    finishTime: null,
    lapStartTime: 0,
    lastLapTime: null,
    bestLap: null,
    lapTimes: [],
    resetCooldown: 0,
  };
}

/**
 * Step one car for `dt` seconds.
 * `drive` is { throttle: 0..1, brake: 0..1, steer: -1..1, handbrake: bool }.
 * `mods` is the weather: { grip, top } multipliers on grip and top speed.
 * Returns events the race layer cares about: { scraped, drifted, offTrack }.
 */
export function stepCar(car, drive, track, dt, mods = { grip: 1, top: 1 }) {
  const def = car.def;
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const lx = -fy;
  const ly = fx;

  let forwardSpeed = car.vx * fx + car.vy * fy;
  let lateralSpeed = car.vx * lx + car.vy * ly;

  // --- track position: distance from the centreline decides the surface ---
  const near = nearestProgress(track, car.x, car.y);
  const halfW = track.width / 2;
  car.offTrack = near.distance > halfW;
  car.along = near.along;

  // --- longitudinal: throttle, brake, drag, surface limits ---
  const top = def.topSpeed * mods.top * (car.offTrack ? 0.52 : 1);
  if (drive.throttle > 0 && forwardSpeed < top) {
    forwardSpeed += def.accel * drive.throttle * dt * (car.offTrack ? 0.55 : 1);
  }
  if (drive.brake > 0) {
    if (forwardSpeed > 30) forwardSpeed -= def.brake * drive.brake * dt;
    else forwardSpeed -= 220 * drive.brake * dt; // reverse
    if (forwardSpeed < -190) forwardSpeed = -190;
  }
  // Drag and rolling resistance, harsher off the asphalt.
  forwardSpeed -= forwardSpeed * (car.offTrack ? 0.9 : 0.22) * dt;
  if (Math.abs(forwardSpeed) < 4 && drive.throttle === 0) forwardSpeed = 0;
  if (forwardSpeed > top) forwardSpeed = Math.max(top, forwardSpeed - 500 * dt);

  // --- steering: bite falls off at very high speed, rises when crawling ---
  const speedFactor = Math.min(1, Math.abs(forwardSpeed) / 320);
  const steerAuthority = (0.55 + 0.45 * (1 - Math.min(1, Math.abs(forwardSpeed) / def.topSpeed))) * speedFactor;
  const direction = forwardSpeed >= 0 ? 1 : -1;
  car.angle += drive.steer * def.steer * steerAuthority * direction * dt;

  // --- lateral grip: the handbrake (and high speed) lets the tail out ---
  const gripRate = drive.handbrake ? 1.6 : 8.5 * def.grip * mods.grip;
  const gripKeep = Math.exp(-gripRate * dt);
  lateralSpeed *= gripKeep;
  car.drifting = drive.handbrake && Math.abs(forwardSpeed) > 180 && Math.abs(lateralSpeed) > 40;
  // Steering at speed throws the tail sideways a little: that is the drift.
  lateralSpeed += drive.steer * Math.abs(forwardSpeed) * 0.28 * dt * (drive.handbrake ? 1.6 : 0.5);

  // Recompose the velocity from the new heading.
  const nfx = Math.cos(car.angle);
  const nfy = Math.sin(car.angle);
  const nlx = -nfy;
  const nly = nfx;
  car.vx = nfx * forwardSpeed + nlx * lateralSpeed;
  car.vy = nfy * forwardSpeed + nly * lateralSpeed;
  car.speed = Math.hypot(car.vx, car.vy);

  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // --- the edge: past the kerb the car is pushed back and scrubbed ---
  const after = nearestProgress(track, car.x, car.y);
  car.scraping = false;
  const limit = halfW + 16;
  if (after.distance > limit) {
    const s = track.samples[after.index];
    let dx = car.x - s.x;
    let dy = car.y - s.y;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d; dy /= d;
    car.x = s.x + dx * limit;
    car.y = s.y + dy * limit;
    // Kill the outward part of the velocity and scrub speed.
    const outward = car.vx * dx + car.vy * dy;
    if (outward > 0) {
      car.vx -= dx * outward * 1.4;
      car.vy -= dy * outward * 1.4;
    }
    car.vx *= 0.94;
    car.vy *= 0.94;
    car.speed = Math.hypot(car.vx, car.vy);
    car.scraping = true;
  }

  car.progress = car.along;
  car.resetCooldown = Math.max(0, car.resetCooldown - dt);
  return { scraped: car.scraping, drifted: car.drifting, offTrack: car.offTrack };
}

/** Put a spun-out car back on the centreline, facing the right way. */
export function resetCarToTrack(car, track) {
  const near = nearestProgress(track, car.x, car.y);
  const s = track.samples[near.index];
  car.x = s.x;
  car.y = s.y;
  car.angle = sampleHeading(track, near.index);
  car.vx = 0;
  car.vy = 0;
  car.speed = 0;
  car.resetCooldown = 1;
}
