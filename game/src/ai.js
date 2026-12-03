// ai.js — the rival drivers: follow the racing line, brake for corners,
// and rubber-band so the field stays close for the whole race.
//
// An AI car steers at a point ahead on the centreline and picks a target
// speed from the curvature ahead of it. Rubber-banding nudges that target:
// a rival falling behind the player gets faster, one pulling away gets
// slower, so nobody ever disappears up the road.

import { maxCurvatureAhead, nearestProgress, pointAhead, sampleHeading } from './tracks.js';

/** Drive inputs for one AI car this frame. `weather` is the race weather
 * ({ grip, top }) or null; in the rain the AI brakes earlier and slows
 * more for corners — the old code aimed at dry corner speeds on a slick
 * track and overshot the final corner about once a lap. */
export function aiDrive(car, track, player, dt, weather = null) {
  const rain = weather && weather.grip < 1;
  const speedNow = Math.abs(car.speed);
  // Corner speed, from the road geometry. A corner's radius follows from
  // its curvature (the heading change over a ~224 px window), and the
  // fastest the car can hold it solves v = steerRate(v) x radius, where
  // the steering rate itself falls off with speed — so v = K / (1 +
  // 0.45K/top) with K = steer x 224 / curve. The old average-curvature
  // formula let a single hairpin (curve up to 1.37 on Cinder Docks)
  // average away into a gentle bend, so the car arrived at full speed,
  // ran wide, and wedged itself against the outside wall — laps 2 and 3
  // ran ~2.5 s slower than lap 1 on Cinder Docks and Sunset Coast, in
  // the dry as well as the rain. The window ahead is the braking
  // distance at the car's speed, so it brakes for the corner it is
  // about to meet and accelerates hard everywhere else. The 0.88 factor
  // is margin for the steering that speed itself eats (below ~320 px/s
  // the steering bite falls off), and in the rain the window is wider
  // and the speed lower still, so the car is already slow when it
  // reaches the corner instead of arriving too fast and sliding wide.
  const cornerWindow = rain ? 140 + speedNow * 0.35 : 100 + speedNow * 0.3;
  const maxCurve = maxCurvatureAhead(track, car.along, cornerWindow);
  let targetSpeed = car.def.topSpeed;
  if (maxCurve > 0.02) {
    const k = car.def.steer * 224 / maxCurve;
    targetSpeed = Math.min(
      car.def.topSpeed,
      (k / (1 + 0.45 * k / car.def.topSpeed)) * (rain ? 0.85 : 0.92),
    );
  }
  if (rain) targetSpeed *= 0.96;
  // Look ahead along the racing line — but not too far: on a tight track
  // a far lookahead aims past the corner, so the car turns in late and
  // runs wide off the exit. A short look follows the centreline through
  // the corner instead. In the rain it grows a little, so the car starts
  // turning — and braking — earlier for the corner it is about to meet.
  // Near the start/finish line the look shortens: every track's final
  // corner sits just before the line, and aiming past it is what wedged
  // cars against the outside wall there, about once a lap.
  let look = rain
    ? Math.min(280, 120 + speedNow * 0.65)
    : Math.min(240, 90 + speedNow * 0.55);
  if (car.along > track.totalLength * 0.8) look = Math.min(look, 130);
  const target = pointAhead(track, car.along, look);
  const desired = Math.atan2(target.y - car.y, target.x - car.x);
  let diff = desired - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;

  // Stay on the racing line: if the car has drifted off the centreline,
  // bias the steering back toward it. The further off line, the harder
  // the correction — this is what stops AI cars cutting tight corners
  // across the infield instead of following the road around them.
  const near = nearestProgress(track, car.x, car.y);
  const centre = track.samples[near.index];
  const centreHeading = sampleHeading(track, near.index);
  const lateral = -(car.x - centre.x) * Math.sin(centreHeading)
    + (car.y - centre.y) * Math.cos(centreHeading);
  const lineCorrection = Math.max(-0.55, Math.min(0.55, -lateral * 0.004));
  diff += lineCorrection;

  // Ease off while well off the racing line: rejoining at full throttle
  // is how a car ends up cutting the next corner too.
  if (Math.abs(lateral) > track.width * 0.3) targetSpeed *= 0.92;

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
  // Brake earlier in the rain: the slick track needs the speed off
  // before the corner, not in it.
  const brakeMargin = rain ? 10 : 25;
  return {
    throttle: forward < targetSpeed ? 1 : 0,
    brake: forward > targetSpeed + brakeMargin ? 1 : 0,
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
  const paces = [0.99, 1.0, 0.97, 1.01, 0.98, 1.0, 0.99];
  cars.forEach((car, i) => {
    car.aiPace = paces[i % paces.length];
  });
}
