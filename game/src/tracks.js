// tracks.js — the three circuits: their shapes, centreline sampling, and the
// nearest-point lookups the physics, AI and lap counting all share.
//
// A track is a closed loop of control points. Catmull-Rom sampling turns it
// into a dense centreline (one point every few pixels) with a cumulative
// length table, so "how far along the lap" is a single number and corners
// can be read from the centreline's curvature.

/** Sample a closed Catmull-Rom spline through `points`, `perSegment` samples per span. */
export function sampleLoop(points, perSegment) {
  const n = points.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let j = 0; j < perSegment; j++) {
      const t = j / perSegment;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push({
        x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  return out;
}

/** Build the lookup tables for one sampled centreline. */
export function buildTrack(def) {
  const samples = sampleLoop(def.points, def.samplesPerSegment ?? 10);
  const cum = [0];
  for (let i = 1; i <= samples.length; i++) {
    const a = samples[i - 1];
    const b = samples[i % samples.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const totalLength = cum[samples.length];
  // Curvature at each sample, from the turn between its neighbours.
  const curve = samples.map((_, i) => {
    const a = samples[(i - 3 + samples.length) % samples.length];
    const b = samples[(i + 3) % samples.length];
    const headingA = Math.atan2(samples[(i + 1) % samples.length].y - a.y, samples[(i + 1) % samples.length].x - a.x);
    const headingB = Math.atan2(b.y - samples[(i - 1 + samples.length) % samples.length].y, b.x - samples[(i - 1 + samples.length) % samples.length].x);
    let d = headingB - headingA;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  });
  return {
    id: def.id,
    name: def.name,
    blurb: def.blurb,
    width: def.width,
    samples,
    cum,
    totalLength,
    curve,
    startAngle: def.startAngle,
    grass: def.grass,
    stripe: def.stripe ?? 0.05,
    sea: def.sea ?? false,
    kerb: def.kerb,
  };
}

/** Distance along the lap (0..totalLength) of the centreline sample nearest (x, y). */
export function nearestProgress(track, x, y) {
  const s = track.samples;
  const n = s.length;
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < n; i++) {
    const dx = s[i].x - x;
    const dy = s[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  // Smooth the along value: project onto the two segments touching the
  // nearest sample and take the closer projection, so `along` advances
  // steadily instead of jumping a whole sample spacing (up to ~65 px on
  // the long straights) each time the nearest sample changes. A jumpy
  // along makes along-track gaps — the slipstream check, the positions —
  // read tens of pixels wrong from one frame to the next.
  let along = track.cum[best];
  let distance = Math.sqrt(bestD);
  for (const [a, b] of [[(best - 1 + n) % n, best], [best, (best + 1) % n]]) {
    const ax = s[a].x;
    const ay = s[a].y;
    const bx = s[b].x;
    const by = s[b].y;
    const abx = bx - ax;
    const aby = by - ay;
    const len2 = abx * abx + aby * aby;
    if (len2 === 0) continue;
    let t = ((x - ax) * abx + (y - ay) * aby) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = ax + abx * t;
    const py = ay + aby * t;
    const d = Math.hypot(x - px, y - py);
    if (d < distance) {
      distance = d;
      const segLen = Math.sqrt(len2);
      along = (track.cum[a] + t * segLen) % track.totalLength;
    }
  }
  return { index: best, distance, along };
}

/** Heading of the centreline at sample `index`. */
export function sampleHeading(track, index) {
  const s = track.samples;
  const a = s[(index - 1 + s.length) % s.length];
  const b = s[(index + 1) % s.length];
  return Math.atan2(b.y - a.y, b.x - a.x);
}

/** Centreline point `ahead` pixels along the lap from `along`. */
export function pointAhead(track, along, ahead) {
  const target = (along + ahead) % track.totalLength;
  const cum = track.cum;
  let lo = 0;
  let hi = cum.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] < target) lo = mid + 1; else hi = mid;
  }
  const i = Math.max(0, lo - 1);
  return track.samples[i % track.samples.length];
}

/** Average signed curvature over the next `ahead` pixels from `along`. */
export function curvatureAhead(track, along, ahead) {
  const n = track.samples.length;
  const start = Math.floor((along / track.totalLength) * n) % n;
  const steps = Math.max(1, Math.floor(ahead / 40));
  let sum = 0;
  for (let k = 0; k < steps; k++) sum += track.curve[(start + k) % n];
  return sum / steps;
}

/** Sharpest curvature anywhere in the next `ahead` pixels from `along`.
 * Unlike the average, one tight hairpin inside the window is enough to
 * make the AI brake for it — the average diluted a single sharp corner
 * into a gentle one, and the car arrived too fast and wedged itself
 * against the outside wall (the final corner, about once a lap). */
export function maxCurvatureAhead(track, along, ahead) {
  const n = track.samples.length;
  const start = Math.floor((along / track.totalLength) * n) % n;
  const steps = Math.max(1, Math.floor(ahead / 40));
  let max = 0;
  for (let k = 0; k < steps; k++) {
    const c = Math.abs(track.curve[(start + k) % n]);
    if (c > max) max = c;
  }
  return max;
}

export const TRACK_DEFS = [
  {
    id: 'ember-ring',
    name: 'Ember Ring',
    blurb: 'Fast and flowing — a hairpin, an S-curve, and one long straight to stretch the V9’s legs.',
    width: 116,
    samplesPerSegment: 10,
    startAngle: 0,
    grass: '#3d9e57',
    kerb: true,
    points: [
      { x: 420, y: 820 }, { x: 1150, y: 860 }, { x: 1620, y: 760 },
      { x: 1760, y: 520 }, { x: 1620, y: 300 }, { x: 1240, y: 210 },
      { x: 940, y: 300 }, { x: 760, y: 470 }, { x: 560, y: 360 },
      { x: 330, y: 480 }, { x: 280, y: 660 },
    ],
  },
  {
    id: 'cinder-docks',
    name: 'Cinder Docks',
    blurb: 'Tight and narrow — switchbacks where braking early wins the race and the wall is always close.',
    width: 100,
    samplesPerSegment: 10,
    startAngle: 0,
    grass: '#4a8f5f',
    kerb: true,
    points: [
      { x: 300, y: 760 }, { x: 900, y: 810 }, { x: 1480, y: 750 },
      { x: 1800, y: 560 }, { x: 1760, y: 330 }, { x: 1400, y: 210 },
      { x: 920, y: 230 }, { x: 600, y: 360 }, { x: 640, y: 590 },
      { x: 420, y: 640 },
    ],
  },
  {
    id: 'sunset-coast',
    name: 'Sunset Coast',
    blurb: 'A coastal climb — a long sea straight, a hairpin up the cliff, and a sweeping S back down to the sand.',
    width: 108,
    samplesPerSegment: 10,
    startAngle: 0,
    grass: '#c9a86a',
    stripe: 0.09,
    sea: true,
    kerb: true,
    points: [
      { x: 400, y: 800 }, { x: 980, y: 840 }, { x: 1520, y: 800 },
      { x: 1800, y: 620 }, { x: 1740, y: 360 }, { x: 1420, y: 240 },
      { x: 1060, y: 280 }, { x: 880, y: 400 }, { x: 760, y: 520 },
      { x: 560, y: 520 }, { x: 380, y: 620 }, { x: 300, y: 720 },
    ],
  },
];

export function allTracks() {
  return TRACK_DEFS.map(buildTrack);
}
