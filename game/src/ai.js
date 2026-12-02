// ai.js — the rival drivers: follow the racing line, brake for corners,
// and rubber-band so the field stays close for the whole race.
//
// An AI car steers at a point ahead on the centreline and picks a target
// speed from the curvature ahead of it. Rubber-banding nudges that target:
// a rival falling behind the player gets faster, one pulling away gets
// slower, so nobody ever disappears up the road.

import { curvatureAhead, pointAhead, sampleHeading } from './tracks.js';

/** Drive inputs for one AI car this frame. */
export function aiDrive(car, track, player, dt) {
  const look = 90 + Math.abs(car.speed) * 0.55;
  const target = pointAhead(track, car.along, look);
  const desired = Math.atan2(target.y - car.y, target.x - car.x);
  let diff = desired - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;

  // Corner speed: the sharper the road ahead, the slower the target.
  const curve = Math.abs(curvatureAhead(track, car.along, 320));
  const cornerFactor = 1 / (1 + curve * 9);
  let targetSpeed = car.def.topSpeed * (0.55 + 0.45 * cornerFactor);

  // Rubber-band against the player: keep the gap inside a window.
  if (player && !player.finished) {
    const gap = playerRaceDistance(player, track) - raceDistance(car, track);
    if (gap > 260) targetSpeed *= 1.14; // rival is behind: catch up
    else if (gap > 120) targetSpeed *= 1.06;
    else if (gap < -420) targetSpeed *= 0.88; // rival is ahead: ease off
    else if (gap < -260) targetSpeed *= 0.94;
  }

  // Small per-car wobble so the field does not drive in lockstep.
  targetSpeed *= car.aiPace ?? 1;

  const forward = car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle);
  const steer = Math.max(-1, Math.min(1, diff * 2.4));
  return {
    throttle: forward < targetSpeed ? 1 : 0,
    brake: forward > targetSpeed + 25 ? 1 : 0,
    steer,
    handbrake: false,
  };
}

/** Total race distance covered: laps completed plus progress this lap. */
export function raceDistance(car, track) {
  return (car.lap - 1) * track.totalLength + car.along;
}

export function playerRaceDistance(player, track) {
  return raceDistance(player, track);
}

/** Give each AI car a slightly different pace so the field spreads a little. */
export function assignAiPace(cars) {
  const paces = [0.99, 1.0, 0.97];
  cars.forEach((car, i) => {
    car.aiPace = paces[i % paces.length];
  });
}
