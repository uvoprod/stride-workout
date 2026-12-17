// Engine for the Athletic Base programme: calendar, progress, equipment choice, cardio, jumps.
import { addDays, diffDays, today, weekdayOf } from './dates.js';
import { ORDER, TOTAL_WEEKS, DEFAULT_DAYS, PROGRAM_ID, blockOf, buildSession, isLight, CARDIO_PLAN } from '../config/program.js';
import { DEFAULT_EQUIP, LOCATIONS, DEFAULT_LOCATION } from '../config/equipment.js';
import { exercises } from '../config/exercises.js';

export const sid = (w, day) => `a:${w}-${day}`;
export const getSess = (s, w, day) => s.sessions[sid(w, day)];
export const isDoneA = (s, w, day) => !!getSess(s, w, day)?.completedAt;
export const hasProgram = (s) => s.program?.id === PROGRAM_ID;
export const trainDays = (s) => s.program?.days?.length === 4 ? s.program.days : DEFAULT_DAYS;

/** One-time upgrade: start the new programme. Nothing old is changed or removed. */
export function migrate(s, now = today()) {
  if (hasProgram(s) || !s.profile) return false;
  const oldDone = Object.entries(s.sessions || {}).filter(([k, v]) => !k.startsWith('a:') && v.completedAt).length;
  s.archive ||= {};
  s.archive.block1 = { program: 'fatloss-v1', label: 'Block 1 · Original 12-week plan', sessions: oldDone, until: now, startDate: s.profile.startDate };
  s.program = { id: PROGRAM_ID, start: now, days: DEFAULT_DAYS.slice(), locs: { 1: DEFAULT_LOCATION, 4: DEFAULT_LOCATION, 6: DEFAULT_LOCATION, 0: DEFAULT_LOCATION } };
  s.settings.features = { ...(s.settings.features || {}), journal: false, deficit: false, body: false };
  return true;
}

// ── calendar ────────────────────────────────────────────────────────────────
const isTrainDay = (s, d) => trainDays(s).includes(weekdayOf(d));
function nextTrainDay(s, from) {
  let d = from;
  for (let i = 0; i < 400; i++) { if (isTrainDay(s, d) && !(s.skips || {})[d]) return d; d = addDays(d, 1); }
  return from;
}

/** Every session in order with its real date. Unfinished sessions slide to your next training day. */
export function timelineA(s, now = today()) {
  if (!hasProgram(s)) return [];
  const out = [];
  let cursor = s.program.start;
  for (let w = 1; w <= TOTAL_WEEKS; w++) {
    for (const day of ORDER) {
      const rec = getSess(s, w, day);
      if (rec?.completedAt) {
        const d = rec.date || cursor;
        out.push({ w, day, date: d, done: true });
        if (d >= cursor) cursor = addDays(d, 1);
      } else {
        const d = nextTrainDay(s, cursor < now ? now : cursor);
        out.push({ w, day, date: d, done: false });
        cursor = addDays(d, 1);
      }
    }
  }
  return out;
}

export function currentWeekA(s, now = today()) {
  if (!hasProgram(s)) return 0;
  const next = timelineA(s, now).find((e) => !e.done);
  return next ? next.w : TOTAL_WEEKS + 1;
}

export function todayA(s, now = today()) {
  if (!hasProgram(s)) return { kind: 'none' };
  const tl = timelineA(s, now);
  const next = tl.find((e) => !e.done);
  if (!next) return { kind: 'finished', tl };
  const doneToday = tl.find((e) => e.done && e.date === now);
  const entry = next.date === now ? next : doneToday || null;
  return { kind: 'active', tl, entry, next, week: next.w };
}

export const doneCount = (s) => Object.entries(s.sessions || {}).filter(([k, v]) => k.startsWith('a:') && v.completedAt).length;
export const programPctA = (s) => doneCount(s) / (TOTAL_WEEKS * 4);

/** Week consistency: sessions done out of sessions scheduled in that calendar week (Mon–Sun). */
export function weekConsistency(s, weeksBack = 8, now = today()) {
  const tl = timelineA(s, now);
  const monday = addDays(now, -((weekdayOf(now) + 6) % 7));
  const out = [];
  for (let i = weeksBack - 1; i >= 0; i--) {
    const start = addDays(monday, -7 * i), end = addDays(start, 6);
    const planned = tl.filter((e) => e.date >= start && e.date <= end).length || (start < s.program.start ? 0 : 0);
    const done = tl.filter((e) => e.done && e.date >= start && e.date <= end).length;
    out.push({ start, planned: Math.max(planned, done), done });
  }
  return out;
}

// ── equipment ───────────────────────────────────────────────────────────────
export const equipStatus = (s, loc, key) => s.equip?.[loc]?.[key] ?? DEFAULT_EQUIP[loc]?.[key] ?? 'unknown';
export function availability(s, loc, exId) {
  const needs = exercises[exId]?.needs || [];
  const st = needs.map((k) => equipStatus(s, loc, k));
  if (st.includes('no')) return 'no';
  if (st.includes('unknown')) return 'unknown';
  return 'yes';
}
/** First option that is definitely there; else first one that might be; else the last fallback. */
export function chooseOption(s, loc, options) {
  return options.find((o) => availability(s, loc, o) === 'yes') || options.find((o) => availability(s, loc, o) === 'unknown') || options[options.length - 1];
}
const validLoc = (l) => (LOCATIONS.some((x) => x.id === l) ? l : DEFAULT_LOCATION);
export const locationFor = (s, date) => validLoc(s.program?.locs?.[weekdayOf(date)]);

/** True if any saved location is no longer in the list (pure check, changes nothing). */
export const needsLocationCleanup = (s) => { const ids = new Set(LOCATIONS.map((l) => l.id)); return Object.values(s.program?.locs || {}).some((l) => !ids.has(l)) || Object.keys(s.equip || {}).some((k) => !ids.has(k)) || Object.values(s.sessions || {}).some((r) => r.loc && !ids.has(r.loc)); };

/** Locations that no longer exist (a gym you stopped going to) move to the default. Idempotent: safe to run any number of times. */
export function cleanupLocations(s) {
  const ids = new Set(LOCATIONS.map((l) => l.id));
  let changed = false;
  for (const [d, l] of Object.entries(s.program?.locs || {})) if (!ids.has(l)) { s.program.locs[d] = DEFAULT_LOCATION; changed = true; }
  for (const k of Object.keys(s.equip || {})) if (!ids.has(k)) { delete s.equip[k]; changed = true; }
  for (const r of Object.values(s.sessions || {})) if (r.loc && !ids.has(r.loc)) { r.loc = DEFAULT_LOCATION; changed = true; }
  return changed;
}
export const locLabel = (id) => LOCATIONS.find((l) => l.id === validLoc(id))?.label;

// ── jumps ───────────────────────────────────────────────────────────────────
/** Jump level for week w: the block number, but held back one level unless the last two landing checks were clean. */
export function jumpLevel(s, w) {
  const want = blockOf(w);
  if (want === 1) return 1;
  const checks = [];
  for (let ww = 1; ww < w; ww++) for (const day of ['lowerA', 'lowerB']) {
    const r = getSess(s, ww, day);
    for (const sl of Object.values(r?.slots || {})) if (sl.landing) checks.push(sl.landing === 'clean');
  }
  const last2 = checks.slice(-2);
  return last2.length === 2 && last2.every(Boolean) ? want : want - 1;
}

/** Jump tests. type: 'standing' | 'approach2' (two-foot) | 'approach1' (one-foot). Old entries without a type are standing tests. */
export function jumpTests(s, type = 'standing') {
  return (s.jumpTests || []).filter((t) => (t.type || 'standing') === type).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.week || 0) - (b.week || 0)));
}
export const lastReach = (s) => s.jumpProfile?.reach || (s.jumpTests || []).slice().sort((a, b) => (a.date < b.date ? -1 : 1)).at(-1)?.reach || null;
export const RIM_CM = 304.8; // 10 ft
export const DUNK_MARGIN_CM = 15.24; // about 6 in above the rim for a one-hand dunk (estimate; depends on hands and ball control)

// ── cardio ──────────────────────────────────────────────────────────────────
/** Easy-cardio minutes. Grows only after Sundays where the talk test felt easy. */
export function cardioMinutes(s, w, day) {
  const [base, cap] = CARDIO_PLAN[day];
  if (base === cap) return isLight(w) ? Math.max(8, base - 2) : base;
  let easyWeeks = 0;
  for (let ww = 1; ww < w; ww++) { const c = getSess(s, ww, 'upperB')?.slots?.cardio?.cardio; if (c?.talk === 'yes') easyWeeks++; }
  const step = day === 'upperB' ? 2 : 1;
  const m = Math.min(cap, base + easyWeeks * step);
  return isLight(w) ? Math.max(base, m - 5) : m;
}
export function cardioWeekly(s, weeksBack = 8, now = today()) {
  const monday = addDays(now, -((weekdayOf(now) + 6) % 7));
  return Array.from({ length: weeksBack }, (_, i) => {
    const start = addDays(monday, -7 * (weeksBack - 1 - i)), end = addDays(start, 6);
    let min = 0;
    for (const [k, r] of Object.entries(s.sessions || {})) if (k.startsWith('a:') && r.date >= start && r.date <= end) min += r.slots?.cardio?.cardio?.minutes || 0;
    for (const [d, v] of Object.entries(s.extraCardio || {})) if (d >= start && d <= end) min += v || 0;
    for (const [d, r] of Object.entries(s.restCardio || {})) if (r?.done && d >= start && d <= end) min += r.minutes || 0;
    return { start, min };
  });
}

/** Steady-hard intervals unlock after two Sundays at the top easy duration with an easy talk test. */
export function tempoUnlocked(s) {
  let n = 0;
  for (let w = 1; w <= TOTAL_WEEKS; w++) { const c = getSess(s, w, 'upperB')?.slots?.cardio?.cardio; if (c?.talk === 'yes' && (c.minutes || 0) >= CARDIO_PLAN.upperB[1]) n++; }
  return n >= 2;
}

// ── plan + time ─────────────────────────────────────────────────────────────
export function planFor(s, w, day) {
  return buildSession(w, day, { jumpLevel: jumpLevel(s, w) });
}

/** Rough session length in minutes (warm-up 8, cool-down 4). */
export function estimateA(plan, s, { lighter = false, optional = false } = {}) {
  let sec = 8 * 60 + 4 * 60;
  for (const sl of plan.slots) {
    if (sl.optional && !optional) continue;
    if (sl.kind === 'cardio') { sec += (s ? cardioMinutes(s, plan.week, plan.day) : sl.plan[0]) * 60 - (lighter ? 300 : 0); continue; }
    if (sl.kind === 'jumptest') { sec += 5 * 60; continue; }
    const sets = Math.max(1, sl.sets - (lighter ? 1 : 0));
    const sides = sl.perSide ? 2 : 1;
    const work = sl.kind === 'jump' ? 15 : exercises[sl.options[0]]?.mode === 'time' ? (sl.reps[1] + 5) : 40;
    sec += sets * (work * sides + (sl.rest || 30) + (sl.pair ? 10 : 20));
  }
  return Math.round(sec / 60);
}
