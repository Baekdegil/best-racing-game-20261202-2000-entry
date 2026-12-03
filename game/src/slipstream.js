// slipstream.js — drafting: sit in the car ahead's wake and go faster.
//
// A car is slipstreaming when another car is directly in front of it:
// close ahead along the track, nearly in line laterally, and travelling
// the same way. The draft grants a small top-speed boost — for the player
// and for the AI alike, so it is a real racing mechanic, not a cheat —
// and the game draws wind streaks and a SLIPSTREAM callout while it lasts.

/** Top-speed multiplier while slipstreaming. */
export const SLIPSTREAM_TOP = 1.07;

/** How far ahead (px along the track) the car in front may be. */
export const SLIPSTREAM_RANGE = 170;

/** How far sideways (px) the car in front may be off your line. */
export const SLIPSTREAM_LANE = 46;

/**
 * Is `car` drafting behind any other car in `cars`?
 * Uses the along-track gap so a car on the far side of a hairpin does
 * not count, and the lateral offset so a car in the next lane does not.
 */
export function slipstreamFor(car, cars, track) {
  if (!car || car.speed < 200) return false;
  const total = track.totalLength;
  for (const other of cars) {
    if (other === car || other.finished) continue;
    let gap = other.along - car.along;
    while (gap < 0) gap += total;
    while (gap >= total) gap -= total;
    if (gap < 12 || gap > SLIPSTREAM_RANGE) continue;
    // Same direction: the other car's heading must roughly match ours.
    let dh = other.angle - car.angle;
    while (dh > Math.PI) dh -= Math.PI * 2;
    while (dh < -Math.PI) dh += Math.PI * 2;
    if (Math.abs(dh) > 0.55) continue;
    // Lateral offset from our heading line.
    const dx = other.x - car.x;
    const dy = other.y - car.y;
    const lateral = Math.abs(-dx * Math.sin(car.angle) + dy * Math.cos(car.angle));
    if (lateral > SLIPSTREAM_LANE) continue;
    return true;
  }
  return false;
}
