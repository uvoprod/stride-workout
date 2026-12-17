// Single JSON blob in localStorage. Everything the app knows lives here.
// Every change is time-stamped per record (stamps) so two devices can be merged without losing data.
const KEY = 'stride.v1';

// Record collections keyed by date or id. Merged key by key.
export const COLLECTIONS = ['weights', 'waist', 'sessions', 'journal', 'habits', 'steps', 'food', 'ate', 'badges', 'swaps', 'reschedule', 'skips', 'checkins', 'mobility', 'fuel', 'extraCardio', 'restCardio'];
// Whole values merged as one unit (newest wins).
export const UNITS = ['profile', 'jumps', 'prLog', 'myMeals', 'program', 'equip', 'jumpTests', 'mobilityTests', 'archive', 'jumpProfile'];
// Settings that follow you between devices. Sound/vibration stay per device.
export const SHARED_SETTINGS = ['deficit', 'foodModel', 'features', 'reviewFood', 'units'];

export const DEFAULT_FEATURES = { journal: false, quote: true, badges: true, deficit: false, body: false, steps: true };

const defaults = () => ({
  v: 1,
  profile: null, // { name, startDate, startWeight, heightCm, age, trainDays:[1,3,5], optionalDay:6 }
  weights: {},   // 'YYYY-MM-DD' -> kg
  waist: {},     // 'YYYY-MM-DD' -> cm
  jumps: [],     // { date, cm, week }
  sessions: {},  // `${week}-${key}` -> session (see screens/workout.js)
  journal: {},   // date -> { energy, sleep, mood, note, wentWell, prompt }
  habits: {},    // date -> { water:bool, protein:bool, sleep:bool, veg:bool }
  steps: {},     // date -> number
  food: {},      // date -> [{ id, meal, name, portion, kcal, protein, carbs, fat, source, confidence }]
  myMeals: [],   // [{ label, items, uses, last }] one-tap re-logging
  ate: {},       // date -> true  ("ate too much" reset used)
  badges: {},    // id -> date unlocked
  prLog: [],     // { date, ex, kg, reps }
  swaps: {},     // `${week}-${key}-${slot}` -> exercise id
  reschedule: {},// older one-off moves (kept for old data)
  skips: {},     // date -> true: plan pushed back one day from here
  program: null,  // { id, start, days:[weekdays], locs:{weekday: location} } — Athletic Base
  equip: {},      // { location: { equipmentKey: 'yes'|'no'|'unknown' } }
  jumpTests: [],  // { date, week, type: standing|approach2|approach1, reach (cm), touches:[cm], jump (cm) }
  jumpProfile: null, // { reach (cm), height (cm), date }
  mobilityTests: [], // { date, ktwL, ktwR (cm), reach (cm, + past toes), shoulder: 'pass'|'not yet' }
  checkins: {},   // date -> { sleep (h), energy 1-5, soreness 1-5 }
  mobility: {},   // date -> true (daily routine done)
  fuel: {},       // date -> { protein, carbs, produce, water }
  extraCardio: {},// date -> minutes of extra easy cardio (walks etc.)
  restCardio: {}, // date -> { type: easy|intervals|prelower, minutes, done } rest-day cardio
  archive: {},    // { block1: { program, label, sessions, until } }
  stamps: {},    // 'collection|key' or unit name -> ms timestamp of last change
  settings: { sound: true, haptics: true, features: { ...DEFAULT_FEATURES } },
});

function normalise(data) {
  const d = defaults();
  const out = { ...d, ...data };
  out.settings = { ...d.settings, ...(data.settings || {}) };
  out.settings.features = { ...DEFAULT_FEATURES, ...((data.settings || {}).features || {}) };
  for (const c of COLLECTIONS) if (!out[c] || typeof out[c] !== 'object') out[c] = {};
  out.stamps ||= {};
  return out;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? normalise(JSON.parse(raw)) : defaults();
  } catch {
    return defaults();
  }
}

let state = load();
const listeners = new Set();
let timer = null;

function persist() {
  clearTimeout(timer);
  timer = null;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
}

// ── change stamping ─────────────────────────────────────────────────────────
const shared = (s) => JSON.stringify(SHARED_SETTINGS.map((k) => s.settings?.[k]));
function snapshot(s) {
  const snap = { c: {}, u: {}, set: shared(s) };
  for (const c of COLLECTIONS) { snap.c[c] = {}; for (const [k, v] of Object.entries(s[c] || {})) snap.c[c][k] = JSON.stringify(v); }
  for (const u of UNITS) snap.u[u] = JSON.stringify(s[u] ?? null);
  return snap;
}
function stampChanges(before, s) {
  const now = Date.now();
  let changed = false;
  for (const c of COLLECTIONS) {
    const after = s[c] || {};
    const keys = new Set([...Object.keys(before.c[c]), ...Object.keys(after)]);
    for (const k of keys) {
      const was = before.c[c][k];
      const is = k in after ? JSON.stringify(after[k]) : undefined;
      if (was !== is) { s.stamps[`${c}|${k}`] = now; changed = true; }
    }
  }
  for (const u of UNITS) if (before.u[u] !== JSON.stringify(s[u] ?? null)) { s.stamps[u] = now; changed = true; }
  if (before.set !== shared(s)) { s.stamps.settings = now; changed = true; }
  return changed;
}

export const get = () => state;

export function update(fn) {
  const before = snapshot(state);
  fn(state);
  const changed = stampChanges(before, state);
  clearTimeout(timer);
  timer = setTimeout(persist, 120);
  listeners.forEach((l) => l(state, { local: true, changed }));
}

export const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn));

export function flush() { if (timer) persist(); }
addEventListener('pagehide', flush);
addEventListener('visibilitychange', () => document.hidden && flush());

// ── merging two copies (this device + the cloud) ────────────────────────────
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const isEmpty = (v) => v == null || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);

/** Merge remote into local. Newest change wins per record; nothing that exists on only one side is lost. */
export function mergeStates(localIn, remoteIn) {
  const a = normalise(localIn), b = normalise(remoteIn);
  const out = clone(a);
  const st = (x, k) => x.stamps[k] || 0;
  for (const c of COLLECTIONS) {
    const keys = new Set([...Object.keys(a[c]), ...Object.keys(b[c])]);
    for (const sk of Object.keys(b.stamps)) if (sk.startsWith(c + '|')) keys.add(sk.slice(c.length + 1));
    for (const k of keys) {
      const sa = st(a, `${c}|${k}`), sb = st(b, `${c}|${k}`);
      if (sb > sa) {
        if (k in b[c]) out[c][k] = clone(b[c][k]); else delete out[c][k];
        out.stamps[`${c}|${k}`] = sb;
      } else if (sb === sa && !(k in a[c]) && k in b[c]) {
        out[c][k] = clone(b[c][k]); // old unstamped data: keep both sides
      }
    }
  }
  for (const u of UNITS) {
    const sa = st(a, u), sb = st(b, u);
    if (sb > sa || (sb === sa && isEmpty(a[u]) && !isEmpty(b[u]))) { out[u] = clone(b[u]); if (sb) out.stamps[u] = sb; }
  }
  if (st(b, 'settings') > st(a, 'settings')) {
    for (const k of SHARED_SETTINGS) if (k in b.settings) out.settings[k] = clone(b.settings[k]);
    out.stamps.settings = st(b, 'settings');
  }
  return out;
}

/** Copy that goes to the cloud: device-only settings removed. */
export function cloudCopy(s = state) {
  const c = clone(s);
  c.settings = Object.fromEntries(SHARED_SETTINGS.filter((k) => k in s.settings).map((k) => [k, s.settings[k]]));
  return c;
}

/** Replace local data with a merged copy (no new stamps). */
export function applyMerged(next) {
  const changed = JSON.stringify(cloudCopy(next)) !== JSON.stringify(cloudCopy(state));
  state = normalise({ ...next, settings: { ...state.settings, ...Object.fromEntries(SHARED_SETTINGS.filter((k) => k in next.settings).map((k) => [k, next.settings[k]])) } });
  persist();
  if (changed) listeners.forEach((l) => l(state, { remote: true, changed }));
  return changed;
}

// ── Export / import ─────────────────────────────────────────────────────────
export function exportJSON() {
  return JSON.stringify({ app: 'stride', version: 1, exportedAt: new Date().toISOString(), data: state }, null, 2);
}

export function importJSON(text) {
  let parsed;
  try { parsed = JSON.parse(text); } catch { throw new Error('That file is not valid JSON.'); }
  const data = parsed && parsed.app === 'stride' ? parsed.data : parsed;
  if (!data || typeof data !== 'object' || typeof data.sessions !== 'object' || !('weights' in data)) {
    throw new Error('This does not look like a Stride backup.');
  }
  // merge rather than overwrite, so importing never wipes what is already here
  const merged = mergeStates(state, data);
  merged.settings = { ...state.settings, ...merged.settings };
  state = normalise(merged);
  const now = Date.now();
  for (const c of COLLECTIONS) for (const k of Object.keys(state[c])) state.stamps[`${c}|${k}`] ||= now;
  persist();
  listeners.forEach((l) => l(state, { local: true, changed: true }));
}

export function resetAll() {
  state = defaults();
  persist();
  listeners.forEach((l) => l(state, { local: true, changed: true }));
}
