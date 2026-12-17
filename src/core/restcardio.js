// Rest-day cardio: what to do on a day with no session, decided from the real timeline.
//   • tomorrow is a Lower day  → short easy session (keep legs fresh for jumps)
//   • tomorrow is an Upper day → the week's one interval run (legs get a day before Lower)
//   • otherwise                → easy run at talk-test pace
// Only one interval run per calendar week. Minutes grow ~10% a week, and only after
// weeks where at least 2 rest-day sessions were actually done.
import { addDays, weekdayOf } from './dates.js';
import { isLight } from '../config/program.js';

export const REST_TYPES = {
  easy: {
    title: 'Easy run', base: 25, cap: 40, step: 2,
    why: 'Talk-test pace: you can say full sentences. Builds fitness without draining your legs.',
    steps: ['5 min brisk walk to warm up', 'Easy jog or incline walk: full sentences possible', 'Last 2 min: walk it down'],
  },
  intervals: {
    title: 'Interval run', base: 16, cap: 16, step: 0,
    why: 'Your one hard run this week. Tomorrow is an upper day, so your legs recover before the next lower day.',
    steps: ['5 min walk (3.5 mph, 3% incline)', '2 min each at 4 → 4.5 → 5 mph', '1 min at 6 mph', '30 s at 6.5, then 30 s at 7 mph', '3 min walk to cool down'],
    segments: [['Walk · 3.5 mph', 300], ['Jog · 4 mph', 120], ['Jog · 4.5 mph', 120], ['Run · 5 mph', 120], ['Run · 6 mph', 60], ['Run · 6.5 mph', 30], ['Run · 7 mph', 30], ['Walk · cool down', 180]],
    progress: 'When the last minute feels doable, add 0.5 mph to the top two steps. Same 16 minutes.',
  },
  prelower: {
    title: 'Easy walk or jog', base: 20, cap: 25, step: 1,
    why: 'Tomorrow is a lower day with jumps. Keep it easy so your legs are fresh.',
    steps: ['Walk or very easy jog', 'No hill sprints, no intervals', 'Stop feeling better than when you started'],
  },
};

const mondayOf = (d) => addDays(d, -((weekdayOf(d) + 6) % 7));

/** Weeks before `d` in which ≥2 rest-day sessions were logged: drives the slow progression. */
function consistentWeeks(s, d) {
  const per = {};
  for (const date of Object.keys(s.restCardio || {})) if (date < mondayOf(d) && s.restCardio[date]?.done) per[mondayOf(date)] = (per[mondayOf(date)] || 0) + 1;
  return Object.values(per).filter((n) => n >= 2).length;
}

/**
 * Plan for date `d`, or null if it's a training day.
 * `tl` is the programme timeline; `plannedHard` lets a multi-day preview reserve the week's interval day.
 */
export function restPlanFor(s, d, tl, plannedHard = new Set()) {
  if (tl.some((e) => e.date === d)) return null;
  const next = tl.find((e) => e.date > d && !e.done) || tl.find((e) => e.date > d);
  const tomorrow = addDays(d, 1);
  const mon = mondayOf(d);
  const loggedHard = Object.entries(s.restCardio || {}).some(([date, r]) => date !== d && r?.type === 'intervals' && r.done && mondayOf(date) === mon);
  const hardTaken = loggedHard || plannedHard.has(mon);
  let type = 'easy';
  if (next?.date === tomorrow && next.day.startsWith('lower')) type = 'prelower';
  else if (next?.date === tomorrow && next.day.startsWith('upper') && !hardTaken) type = 'intervals';
  const t = REST_TYPES[type];
  let minutes = Math.min(t.cap, t.base + consistentWeeks(s, d) * t.step);
  if (next && isLight(next.w) && type === 'easy') minutes = Math.max(20, minutes - 5);
  return { type, minutes, ...t, next };
}

/** Upcoming rest days (next `days` days, including today) with their plan. */
export function restPreview(s, tl, from, days = 7) {
  const hard = new Set(), out = [];
  for (let i = 0; i < days; i++) {
    const d = addDays(from, i);
    const p = restPlanFor(s, d, tl, hard);
    if (!p) continue;
    if (p.type === 'intervals') hard.add(mondayOf(d));
    out.push({ date: d, ...p });
  }
  return out;
}

/** Short post-run mobility: only what jumping needs (ankles, hip flexors, hips). ~4 min. */
export const POST_RUN = [['ankle-rock', '8 each side'], ['hip-flexor-stretch', '30 s each side'], ['9090-hip-switch', '8 switches']];
