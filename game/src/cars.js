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
];

/** The AI field: the five cars the player did not pick, in race order. */
export function aiCarDefs(playerCarId) {
  return CAR_DEFS.filter((c) => c.id !== playerCarId);
}

export function carDefById(id) {
  return CAR_DEFS.find((c) => c.id === id) ?? CAR_DEFS[1];
}
