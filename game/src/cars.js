// cars.js — the four race cars: their stats and their silhouettes.
//
// Each car plays differently: top speed, acceleration, grip and steering
// are the levers, and each body is drawn a different shape in its own
// colour so the field is readable at a glance.

export const CAR_DEFS = [
  {
    id: 'vortex',
    name: 'Vortex V9',
    tag: 'Open-wheeler',
    color: '#e53238',
    dark: '#8f1d20',
    accent: '#ffd23e',
    // Fastest in a straight line, twitchy in the corners.
    topSpeed: 720,
    accel: 430,
    brake: 760,
    grip: 0.86,
    steer: 2.55,
    body: 'openwheel',
    blurb: 'Top speed 720 · Nervous in corners, untouchable on the straight.',
  },
  {
    id: 'falcon',
    name: 'Falcon GT',
    tag: 'Grand tourer',
    color: '#19b8c4',
    dark: '#0d6f78',
    accent: '#ffffff',
    // The balanced pick: quick everywhere, best nowhere.
    topSpeed: 660,
    accel: 480,
    brake: 800,
    grip: 0.92,
    steer: 2.35,
    body: 'coupe',
    blurb: 'Top speed 660 · Balanced. The safe pick for a first win.',
  },
  {
    id: 'mudskipper',
    name: 'Mudskipper',
    tag: 'Rally hatch',
    color: '#f5a623',
    dark: '#a86e08',
    accent: '#22252b',
    // Grips and launches hardest, runs out of breath at the top end.
    topSpeed: 600,
    accel: 560,
    brake: 860,
    grip: 0.97,
    steer: 2.15,
    body: 'hatch',
    blurb: 'Top speed 600 · Launches hardest, brakes latest, grips everywhere.',
  },
  {
    id: 'hauler',
    name: 'Terra Hauler',
    tag: 'Pickup truck',
    color: '#ff7a1a',
    dark: '#8f3d05',
    accent: '#22252b',
    // A truck, not a car: heavy, grippy, launches hard and shrugs off the kerbs.
    topSpeed: 630,
    accel: 520,
    brake: 840,
    grip: 0.95,
    steer: 2.25,
    body: 'pickup',
    blurb: 'Top speed 630 · A truck with a bed full of grip. Hard to push around.',
  },
  {
    id: 'comet',
    name: 'Comet R2',
    tag: 'Roadster',
    color: '#a259e6',
    dark: '#5b2a8f',
    accent: '#ffd23e',
    // Low, wide and slippery: near-Vortex speed with a steadier tail.
    topSpeed: 690,
    accel: 450,
    brake: 780,
    grip: 0.88,
    steer: 2.45,
    body: 'roadster',
    blurb: 'Top speed 690 · Low and wide. Fast, planted, and hard to shake off.',
  },
  {
    id: 'ironclad',
    name: 'Ironclad V8',
    tag: 'Muscle car',
    color: '#2fae6e',
    dark: '#145c36',
    accent: '#ffffff',
    // Big V8 grunt off the line, wide body, brakes late and muscles past.
    topSpeed: 640,
    accel: 540,
    brake: 820,
    grip: 0.93,
    steer: 2.3,
    body: 'muscle',
    blurb: 'Top speed 640 · Big V8 launch, wide shoulders, brakes late.',
  },
  {
    id: 'dartling',
    name: 'Dartling K1',
    tag: 'Kart',
    color: '#f2e33c',
    dark: '#8f7a08',
    accent: '#e53238',
    // A featherweight kart: launches like a rocket, turns on a coin,
    // but runs out of speed on the long straight.
    topSpeed: 610,
    accel: 600,
    brake: 900,
    grip: 0.99,
    steer: 2.7,
    body: 'kart',
    blurb: 'Top speed 610 · Featherweight kart. Rocket launch, turns on a coin.',
  },
  {
    id: 'atlas',
    name: 'Atlas GT',
    tag: 'Heavy GT',
    color: '#2b4fd8',
    dark: '#16297a',
    accent: '#ffd23e',
    // A heavy grand tourer: huge grip and a big wing, slow to get going
    // but rock-steady flat out through the fast corners.
    topSpeed: 680,
    accel: 470,
    brake: 790,
    grip: 0.96,
    steer: 2.2,
    body: 'gt',
    blurb: 'Top speed 680 · Heavy GT. Huge grip, rock-steady flat out.',
  },
];

/** The AI field: the seven cars the player did not pick, in race order. */
export function aiCarDefs(playerCarId) {
  return CAR_DEFS.filter((c) => c.id !== playerCarId);
}

export function carDefById(id) {
  return CAR_DEFS.find((c) => c.id === id) ?? CAR_DEFS[1];
}

// --- Car setups ---------------------------------------------------------
// Three setups per car, picked on the select screen. Each one visibly
// changes the car's numbers and really changes how it drives: Top Speed
// trades grip and launch for straight-line pace, Grip trades top speed
// for cornering bite and braking. Balanced is the car's factory numbers.

export const SETUPS = [
  {
    id: 'balanced', name: 'Balanced',
    top: 1.0, accel: 1.0, grip: 1.0, brake: 1.0, steer: 1.0,
    blurb: 'Factory numbers. No surprises.',
  },
  {
    id: 'topspeed', name: 'Top Speed',
    top: 1.07, accel: 0.93, grip: 0.94, brake: 0.97, steer: 0.97,
    blurb: '+7% top speed, softer grip and launch.',
  },
  {
    id: 'grip', name: 'Grip',
    top: 0.95, accel: 1.05, grip: 1.08, brake: 1.05, steer: 1.05,
    blurb: '+8% grip, sharper steering, lower top speed.',
  },
];

/** A copy of a car def with one setup's multipliers applied. */
export function applySetup(def, setup) {
  const s = SETUPS[setup % SETUPS.length];
  return {
    ...def,
    setupId: s.id,
    setupName: s.name,
    topSpeed: Math.round(def.topSpeed * s.top),
    accel: Math.round(def.accel * s.accel),
    brake: Math.round(def.brake * s.brake),
    grip: def.grip * s.grip,
    steer: def.steer * s.steer,
  };
}

/** Championship points for finishing positions 1st..8th. */
export const CHAMP_POINTS = [25, 18, 15, 12, 10, 8, 6, 4];
