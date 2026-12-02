// cars.js — the three race cars: their stats and their silhouettes.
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
];

/** The AI field: the three cars the player did not pick, in race order. */
export function aiCarDefs(playerCarId) {
  const rest = CAR_DEFS.filter((c) => c.id !== playerCarId);
  // A fourth rival so the field is four cars: the spare slot runs a second
  // Falcon GT in a different livery.
  const fourth = { ...CAR_DEFS[1], id: 'falcon-2', name: 'Falcon GT', color: '#7b5cff', dark: '#46319e', accent: '#ffffff' };
  return [rest[0], rest[1], fourth];
}

export function carDefById(id) {
  return CAR_DEFS.find((c) => c.id === id) ?? CAR_DEFS[1];
}
