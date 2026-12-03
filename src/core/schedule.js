// Turns the start date + usual training days into a calendar.
// The plan is a sequence: if a core session is not done on its day, it slides to the next day
// and everything after it slides too, until you do it. Nothing is ever "missed" or skipped.
import { addDays, diffDays, today, weekdayOf } from './dates.js';
import { getWeek } from '../config/weeks/index.js';

export const CORE = ['push', 'pull', 'legs'];
export const TOTAL_WEEKS = 12;
export const sessionId = (w, key) => `${w}-${key}`;

export const getSession = (state, w, key) => state.sessions[sessionId(w, key)];
export const isDone = (state, w, key) => !!getSession(state, w, key)?.completedAt;

const baseDates = (state, w) => Array.from({ length: 7 }, (_, i) => addDays(state.profile.startDate, (w - 1) * 7 + i));

/** The original calendar for week w, before any sliding. */
function basePlan(state, w) {
  const { trainDays, optionalDay } = state.profile;
  const train = new Set(trainDays);
  let i = 0;
  const dates = baseDates(state, w);
  const dateOf = {};
  dates.forEach((date) => {
    const wd = weekdayOf(date);
    if (train.has(wd) && i < 3) dateOf[CORE[i++]] = date;
    else if (optionalDay != null && wd === optionalDay) dateOf.cond = date;
  });
  const ov = state.reschedule || {}; // older one-off moves, still honoured
  for (const k of Object.keys(dateOf)) { const o = ov[sessionId(w, k)]; if (o && dates.includes(o)) dateOf[k] = o; }
  return ['push', 'pull', 'legs', 'cond'].filter((k) => dateOf[k]).map((k) => ({ key: k, date: dateOf[k], optional: k === 'cond' })).sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** Every session of the 12 weeks with its real date after sliding. */
export function timeline(state, now = today()) {
  if (!state.profile) return [];
  const skips = state.skips || {};
  const out = [];
  let offset = 0;
  for (let w = 1; w <= TOTAL_WEEKS; w++) {
    for (const e of basePlan(state, w)) {
      const s = getSession(state, w, e.key);
      const doneDate = s?.completedAt ? (s.date || e.date) : null;
      let date;
      if (e.optional) date = doneDate || addDays(e.date, offset);
      else if (doneDate) { offset = Math.max(offset, diffDays(doneDate, e.date)); date = doneDate; }
      else {
        date = addDays(e.date, offset);
        for (let guard = 0; guard < 500; guard++) {
          if (date < now) { offset += diffDays(now, date); date = now; continue; } // not done in time: slides to today
          if (skips[date]) { offset += 1; date = addDays(date, 1); continue; }   // "push back a day"
          break;
        }
      }
      out.push({ week: w, key: e.key, optional: e.optional, baseDate: e.date, date, done: !!doneDate, shifted: diffDays(date, e.date) });
    }
  }
  return out;
}

/** How many days the whole plan has slid so far. */
export const totalShift = (state, now = today()) => {
  const core = timeline(state, now).filter((e) => !e.optional);
  return core.length ? Math.max(0, core[core.length - 1].shifted) : 0;
};

/** 0 = not started yet, 1–12 = the week you are on, 13 = programme finished */
export function currentWeek(state, now = today()) {
  if (!state.profile || now < state.profile.startDate) return 0;
  const next = timeline(state, now).find((e) => !e.optional && !e.done);
  return next ? next.week : TOTAL_WEEKS + 1;
}

/** Days of week w (7 or more if it has slid) with what is on each: [{ date, key|null, optional }] */
export function weekPlan(state, w, now = today()) {
  const tl = timeline(state, now);
  const mine = tl.filter((e) => e.week === w);
  if (!mine.length) return baseDates(state, w).map((date) => ({ date, key: null, optional: false }));
  const start = mine.map((e) => e.date).sort()[0];
  const lastOwn = mine.reduce((a, e) => (e.date > a ? e.date : a), start);
  const nextFirst = tl.find((e) => e.week === w + 1)?.date;
  let end = addDays(start, 6);
  if (lastOwn > end) end = lastOwn;
  if (nextFirst && nextFirst <= end && nextFirst > lastOwn) end = addDays(nextFirst, -1);
  const days = [];
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const e = mine.find((x) => x.date === d && !x.optional) || mine.find((x) => x.date === d);
    days.push(e ? { date: d, key: e.key, optional: e.optional, shifted: e.shifted } : { date: d, key: null, optional: false });
  }
  return days;
}

/** Push the plan back one day from `date` (that day becomes a rest day). */
export function pushBack(s, date) { s.skips ||= {}; s.skips[date] = true; }
export function undoPushBacks(s, now = today()) { for (const d of Object.keys(s.skips || {})) if (d >= now) delete s.skips[d]; }
export const pendingPushBacks = (state, now = today()) => Object.keys(state.skips || {}).filter((d) => d >= now).length;

/** done | today | upcoming | rest | skipped (optional day not done) | missed (never for core now) */
export function entryStatus(state, w, entry, now = today()) {
  if (!entry.key) return 'rest';
  if (isDone(state, w, entry.key)) return 'done';
  if (entry.date === now) return 'today';
  if (entry.date < now) return entry.optional ? 'skipped' : 'missed';
  return 'upcoming';
}

export function weekDoneCount(state, w) {
  return CORE.filter((k) => isDone(state, w, k)).length;
}
export const isWeekDone = (state, w) => weekDoneCount(state, w) === 3;

export function coreSessionsDone(state) {
  let n = 0;
  for (let w = 1; w <= TOTAL_WEEKS; w++) n += weekDoneCount(state, w);
  return n;
}
export function allSessionsDone(state) {
  return Object.values(state.sessions).filter((s) => s.completedAt).length;
}

/** What should the Today screen show? */
export function todayView(state, now = today()) {
  const w = currentWeek(state, now);
  if (w === 0) return { kind: 'before', week: 0 };
  if (w > TOTAL_WEEKS) return { kind: 'finished', week: TOTAL_WEEKS };
  const tl = timeline(state, now);
  const entry = tl.find((e) => e.date === now && !e.optional && !e.done) || tl.find((e) => e.date === now);
  const next = tl.find((e) => !e.done && e.date > now);
  return { kind: 'week', week: entry?.week || w, plan: weekPlan(state, w, now), entry, next };
}

export function weekInfo(w) {
  return getWeek(w);
}
