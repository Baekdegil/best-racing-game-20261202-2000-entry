// feats.js — ten unlockable feats, shown on the title menu and toasted
// in-race when one unlocks. Unlocked feats persist in localStorage, so a
// player's trophy shelf survives a reload. The game never reads the
// network for this; it is all local.

const STORAGE_KEY = 'emberline-gp-feats-v1';

/** A lap fast enough to count as a flying lap. Autopilot laps run
 * ~8.3–9.7 s depending on track and car, so 9 s is quick but earnable
 * with a fast car and a clean lap. */
export const FAST_LAP_THRESHOLD = 9.0;

export const FEAT_DEFS = [
  { id: 'first-win', name: 'First Victory', desc: 'Win a race' },
  { id: 'rain-win', name: 'Rain Master', desc: 'Win a race in the rain' },
  { id: 'ember-win', name: 'Ember Champion', desc: 'Win on Ember Ring' },
  { id: 'docks-win', name: 'Dock Master', desc: 'Win on Cinder Docks' },
  { id: 'coast-win', name: 'Coast Champion', desc: 'Win on Sunset Coast' },
  { id: 'draft-10', name: 'Slipstream Artist', desc: 'Draft for 10 s in one race' },
  { id: 'champ-win', name: 'Grand Champion', desc: 'Win a championship' },
  { id: 'fast-lap', name: 'Flying Lap', desc: `Set a lap under ${FAST_LAP_THRESHOLD.toFixed(1)} s` },
  { id: 'last-to-first', name: 'Last to First', desc: 'Win starting last on the grid' },
  { id: 'clean-race', name: 'Clean Sheet', desc: 'Finish a race without touching a wall' },
];

export function featById(id) {
  return FEAT_DEFS.find((f) => f.id === id);
}

/** The set of unlocked feat ids, loaded from localStorage (empty on a
 * fresh profile or when storage is unavailable). */
export function loadFeats() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((id) => FEAT_DEFS.some((f) => f.id === id)));
  } catch {
    return new Set();
  }
}

export function saveFeats(unlocked) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...unlocked]));
  } catch {
    // Storage unavailable (private mode, file://): feats still work
    // for the session, they just do not persist.
  }
}

/**
 * Unlock a feat if it is new. Returns the feat def when it just
 * unlocked, so the caller can toast it — or null when it was already
 * unlocked or unknown.
 */
export function unlockFeat(unlocked, id) {
  const feat = featById(id);
  if (!feat || unlocked.has(id)) return null;
  unlocked.add(id);
  saveFeats(unlocked);
  return feat;
}
