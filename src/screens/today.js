// Today: block progress, recovery check-in, today's session (or rest day), daily mobility, fuel habits.
import * as store from '../core/store.js';
import { quotes } from '../config/content.js';
import { MOBILITY, BLOCKS, blockOf, TOTAL_WEEKS } from '../config/program.js';
import { exercises } from '../config/exercises.js';
import { dayOfYear, diffDays, fmtDay, today, addDays, weekdayOf } from '../core/dates.js';
import { todayA, programPctA, planFor, weekConsistency, timelineA, isDoneA } from '../core/athletic.js';
import { liftsWithData, liftSeries } from '../core/logic.js';
import { pushBack } from '../core/schedule.js';
import { fmtLen } from '../core/units.js';
import { feature } from '../core/features.js';
import { isConnected, dirtySince, syncSoon } from '../core/sync.js';
import { h, icon, runSegments, tilt, toast } from '../ui/kit.js';
import { createRing } from '../three/scenes.js';
import { renderSession } from './session.js';
import { exerciseThumb, openExercise } from '../ui/exercise-panel.js';
import { sfx } from '../audio/sfx.js';
import { foodSummaryCard } from './fooddiary.js';
import { restPlanFor, POST_RUN } from '../core/restcardio.js';

const MOB_SECONDS = { '9090-hip-switch': [45], 'hip-flexor-stretch': [30, 30], 'banded-hamstring-raise': [40, 40], 'ankle-rock': [30, 30], 'thoracic-rotation': [30, 30], 'wall-slide': [40] };
export const mobilitySegments = () => MOBILITY.flatMap(([id]) => (MOB_SECONDS[id] || [40]).map((sec, i, arr) => ({ label: exercises[id].name, sec, kind: 'hold', round: arr.length === 2 ? (i ? 'Other side' : 'First side') : '', sub: exercises[id].cues[0] })));

export function renderToday(root, cleanups) {
  const s = store.get();
  const now = today();
  const view = todayA(s, now);
  const wrap = h('div', { class: 'screen today' });
  root.append(wrap);

  const name = s.profile.name?.trim();
  const hr = new Date().getHours();
  wrap.append(h('header', { class: 'top' },
    h('div', { class: 'eyebrow' }, fmtDay(now, { weekday: 'long', day: 'numeric', month: 'long' })),
    h('h1', { class: 'display-l' }, `${hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening'}${name ? `, ${name}` : ''}`)));

  // hero
  const w = view.week || TOTAL_WEEKS;
  const pct = programPctA(s);
  const wk = weekConsistency(s, 1, now)[0];
  const mobWeek = Array.from({ length: 7 }, (_, i) => addDays(now, -((weekdayOf(now) + 6) % 7) + i)).filter((d) => d <= now && s.mobility?.[d]).length;
  const ringBox = h('div', { class: 'hero-ring' });
  const hero = h('section', { class: 'hero card' }, ringBox, h('div', { class: 'hero-info' },
    h('div', { class: 'eyebrow' }, view.kind === 'finished' ? 'Programme complete' : `Week ${w} of ${TOTAL_WEEKS}`),
    h('div', { class: 'hero-phase' }, BLOCKS[blockOf(Math.min(w, 12))].name.split(' · ')[1]),
    h('div', { class: 'hero-stats' },
      h('div', { class: 'hstat' }, icon('check', 18), h('b', null, `${wk.done}/${Math.max(wk.planned, 4)}`), h('span', null, 'sessions this week')),
      h('div', { class: 'hstat' }, icon('stretch', 18), h('b', null, `${mobWeek}/7`), h('span', null, 'mobility days')))));
  wrap.append(hero);
  tilt(hero, 4);
  requestAnimationFrame(() => {
    const weeks = Array.from({ length: 12 }, (_, i) => (['lowerA', 'upperA', 'lowerB', 'upperB'].every((d) => isDoneA(s, i + 1, d)) ? 'done' : i + 1 === w ? 'current' : ''));
    const ring = createRing(ringBox, { progress: pct, weeks });
    ringBox.append(h('div', { class: 'ring-center' }, h('span', { class: 'big-num' }, `${Math.round(pct * 100)}`, h('small', null, '%')), h('span', { class: 'muted small' }, 'of plan')));
    cleanups.push(() => ring.dispose());
  });

  if (feature('quote')) wrap.append(h('blockquote', { class: 'quote' }, quotes[(dayOfYear(now) + 3) % quotes.length]));

  const hasData = Object.keys(s.sessions).length;
  if (hasData && !isConnected() && (!s.settings.lastBackup || diffDays(now, s.settings.lastBackup) > 7)) {
    wrap.append(h('div', { class: 'note-card' }, h('b', null, 'Your data is only on this device.'), h('span', null, ' Turn on sync to keep it safe in the cloud.'), h('a', { class: 'link-btn', href: '#/me' }, 'Set up sync')));
  }

  if (isConnected() && dirtySince() && Date.now() - dirtySince() > 2 * 60 * 1000) {
    const note = h('div', { class: 'note-card' }, h('b', null, 'Some changes haven’t uploaded yet.'), h('span', null, ' They’re safe on this phone and retry every 30 s.'),
      h('button', { class: 'link-btn', onclick: () => { syncSoon(); toast('Uploading…'); } }, 'Upload now'));
    wrap.append(note);
  }

  wrap.append(checkinCard(now));

  if (view.kind === 'finished') {
    wrap.append(h('section', { class: 'card' }, h('h2', { class: 'display-l' }, 'All 48 sessions done.'), h('p', { class: 'muted' }, 'Look at Progress for your strength, jump and fitness changes. Keep the daily mobility going.'), h('a', { class: 'btn primary', href: '#/progress' }, 'See progress')));
  } else if (view.entry) {
    const e = view.entry;
    if (!e.done) wrap.append(h('button', { class: 'link-btn move-link', onclick: () => { store.update((x) => pushBack(x, now)); sfx.tick(); toast('Moved to your next training day. Everything after it moves too.', 3500); dispatchEvent(new HashChangeEvent('hashchange')); } }, icon('week', 18), ' Not today? Move it to the next training day'));
    const holder = h('div');
    wrap.append(holder);
    renderSession(holder, e.w, e.day);
  } else {
    wrap.append(restCardioCard(now, view));
  }

  if (view.entry || view.kind === 'finished') wrap.append(mobilityCard(now));
  wrap.append(foodSummaryCard(now));
  if (feature('steps')) wrap.append(stepsRow(now));
  wrap.append(callout(s));
}

function checkinCard(now) {
  const s = store.get();
  const c = { ...(s.checkins?.[now] || {}) };
  const msg = h('p', { class: 'muted small' });
  const paint = () => {
    const low = c.sleep != null && (c.sleep < 7 || c.soreness >= 4 || c.energy <= 2);
    msg.textContent = c.sleep == null ? 'Ten seconds. It helps the app suggest a lighter session when you need one.' : low ? 'Not fully recovered: today’s session will suggest the lighter version. Prioritise sleep tonight.' : 'Good to go.';
  };
  const save = (k, v) => { c[k] = v; store.update((x) => { x.checkins[now] = { ...c }; }); sfx.tick(); paint(); };
  const sleepVal = h('b', { class: 'ci-big' }, c.sleep != null ? `${c.sleep} h` : '– h');
  const sleep = h('div', { class: 'ci-row' }, h('div', { class: 'ci-label' }, icon('today', 20), h('div', null, h('b', null, 'Sleep last night'), h('span', { class: 'muted' }, '8–10 h is the teen target'))),
    h('div', { class: 'mini-step' },
      h('button', { class: 'st-btn', 'aria-label': 'Less sleep', onclick: () => { save('sleep', Math.max(3, (c.sleep ?? 8) - 0.5)); sleepVal.textContent = `${c.sleep} h`; } }, icon('minus', 16)), sleepVal,
      h('button', { class: 'st-btn', 'aria-label': 'More sleep', onclick: () => { save('sleep', Math.min(12, (c.sleep ?? 7.5) + 0.5)); sleepVal.textContent = `${c.sleep} h`; } }, icon('plus', 16))));
  const rate = (k, label, lo, hi) => h('div', { class: 'rate' }, h('div', { class: 'rate-head' }, h('b', null, label), h('span', { class: 'muted small' }, `1 ${lo} · 5 ${hi}`)),
    (() => { const seg = h('div', { class: 'seg five' }); const draw = () => seg.replaceChildren(...[1, 2, 3, 4, 5].map((n) => h('button', { class: `seg-btn${c[k] === n ? ' on' : ''}`, 'aria-pressed': String(c[k] === n), 'aria-label': `${label} ${n}`, onclick: () => { save(k, n); draw(); } }, String(n)))); draw(); return seg; })());
  paint();
  return h('section', { class: 'card checkin' }, h('div', { class: 'sec-head' }, h('h2', null, 'Check-in')), sleep, rate('energy', 'Energy', 'flat', 'great'), rate('soreness', 'Soreness', 'none', 'very sore'), msg);
}

function restCardioCard(now, view) {
  const s = store.get();
  const p = restPlanFor(s, now, view.tl);
  const n = view.next, np = planFor(s, n.w, n.day);
  const r = { ...(s.restCardio?.[now] || {}) };
  const type = r.type || p.type;
  const minIn = h('input', { class: 'num-in', type: 'text', inputmode: 'numeric', 'aria-label': 'Minutes done', value: String(r.minutes ?? p.minutes) });
  const save = (patch = {}) => { Object.assign(r, { type, minutes: parseInt(minIn.value, 10) || 0 }, patch); store.update((x) => { x.restCardio[now] = { ...r }; }); };
  minIn.addEventListener('change', () => save());
  const doneBtn = h('button', { class: 'check-row', 'aria-pressed': String(!!r.done), onclick: () => { const v = doneBtn.getAttribute('aria-pressed') !== 'true'; doneBtn.setAttribute('aria-pressed', String(v)); v ? sfx.set(3) : sfx.unset(); save({ done: v }); if (v) toast(`${minIn.value} min logged`); } }, h('span', { class: 'box' }, icon('check', 18)), h('span', null, 'Cardio done'));
  const segs = p.segments ? p.segments.map(([label, sec]) => ({ label, sec, kind: 'hold', sub: p.title })) : [{ label: p.title, sec: p.minutes * 60, kind: 'hold', sub: 'Talk test: you can say full sentences' }];
  const timer = () => { sfx.unlock(); runSegments(p.title, segs, { onDone: () => { minIn.value = String(Math.round(segs.reduce((a, x) => a + x.sec, 0) / 60)); save({ done: true }); doneBtn.setAttribute('aria-pressed', 'true'); toast('Cardio logged'); } }); };
  const mobDone = !!s.mobility?.[now];
  const postSegs = POST_RUN.flatMap(([id]) => (MOB_SECONDS[id] || [40]).map((sec, i, arr) => ({ label: exercises[id].name, sec, kind: 'hold', round: arr.length === 2 ? (i ? 'Other side' : 'First side') : '', sub: exercises[id].cues[0] })));
  return h('section', { class: 'card rest rest-cardio' },
    h('div', { class: 'eyebrow' }, `Rest day · ${type === 'intervals' ? 'hard' : 'easy'} cardio`),
    h('div', { class: 'sec-head' }, h('h2', { class: 'display-l' }, p.title), h('span', { class: 'fin-min' }, `${p.minutes} min`)),
    h('p', { class: 'muted' }, p.why),
    h('ol', { class: 'rc-steps' }, p.steps.map((t) => h('li', null, t))),
    p.progress ? h('p', { class: 'muted small' }, p.progress) : null,
    h('div', { class: 'row-actions' }, h('button', { class: 'btn primary', onclick: timer }, icon('timer', 18), ' Start timer')),
    h('div', { class: 'ci-row' }, h('div', { class: 'ci-label' }, h('b', null, 'Minutes done')), minIn, h('span')),
    doneBtn,
    h('div', { class: 'rc-after' },
      h('div', { class: 'sec-head' }, h('h3', null, 'After: 4-min stretch'), h('span', { class: 'muted small' }, mobDone ? 'done' : 'ankles + hips')),
      h('ul', { class: 'drill-list' }, POST_RUN.map(([id, dose]) => h('li', null, h('button', { class: 'drill', onclick: () => openExercise(id, { dose }) }, exerciseThumb(id), h('div', null, h('b', null, exercises[id].name), h('span', { class: 'muted small' }, dose)), icon('info', 18))))),
      h('div', { class: 'row-actions' }, h('button', { class: 'btn', onclick: () => { sfx.unlock(); runSegments('After-run stretch', postSegs, { onDone: () => { store.update((x) => { x.mobility[now] = true; }); toast('Stretch done'); } }); } }, icon('stretch', 18), ' Guided · 4 min'))),
    h('p', { class: 'muted small' }, `Next session: ${np.title} (week ${n.w}) on ${fmtDay(n.date, { weekday: 'long', day: 'numeric', month: 'short' })}.`),
    h('div', { class: 'row-actions' }, h('a', { class: 'btn', href: `#/s/${n.w}/${n.day}` }, `Do ${np.title} today instead`)));
}

function mobilityCard(now) {
  const s = store.get();
  const done = !!s.mobility?.[now];
  const btn = h('button', { class: 'check-row', 'aria-pressed': String(done), onclick: () => { const v = btn.getAttribute('aria-pressed') !== 'true'; btn.setAttribute('aria-pressed', String(v)); v ? sfx.set(3) : sfx.unset(); store.update((x) => { if (v) x.mobility[now] = true; else delete x.mobility[now]; }); } }, h('span', { class: 'box' }, icon('check', 18)), h('span', null, 'Mobility done today'));
  return h('section', { class: 'card' },
    h('div', { class: 'sec-head' }, h('h2', null, 'Daily mobility · 8 min'), h('span', { class: 'muted small' }, 'every day')),
    h('ul', { class: 'drill-list' }, MOBILITY.map(([id, dose]) => h('li', null, h('button', { class: 'drill', onclick: () => openExercise(id, { dose }) }, exerciseThumb(id), h('div', null, h('b', null, exercises[id].name), h('span', { class: 'muted small' }, dose)), icon('info', 18))))),
    h('div', { class: 'row-actions' }, h('button', { class: 'btn primary', onclick: () => { sfx.unlock(); runSegments('Daily mobility', mobilitySegments(), { onDone: () => { store.update((x) => { x.mobility[now] = true; }); btn.setAttribute('aria-pressed', 'true'); toast('Mobility done'); } }); } }, icon('stretch', 18), ' Guided · 8 min')),
    btn);
}

export const FUEL = [['protein', 'Protein with each meal', 'e.g. dal, paneer, eggs, yogurt, chicken, milk, tofu'], ['carbs', 'Carbs before training', 'roti, rice, oats, fruit or toast 1–3 h before'], ['produce', 'Fruit and vegetables', 'with most meals'], ['water', 'Water through the day', 'carry a bottle; pale urine is the target']];

export function fuelCard(now) {
  const s = store.get();
  const f = { ...(s.fuel?.[now] || {}) };
  return h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, 'Fuel'), h('span', { class: 'muted small' }, 'habits, not numbers')),
    ...FUEL.map(([k, label, sub]) => {
      const b = h('button', { class: 'check-row big', 'aria-pressed': String(!!f[k]), onclick: () => { f[k] = !f[k]; b.setAttribute('aria-pressed', String(f[k])); f[k] ? sfx.set(1) : sfx.unset(); store.update((x) => { x.fuel[now] = { ...f }; }); } }, h('span', { class: 'box' }, icon('check', 18)), h('span', { class: 'fuel-txt' }, h('b', null, label), h('span', { class: 'muted small' }, sub)));
      return b;
    }));
}

function stepsRow(now) {
  const s = store.get();
  const v = s.steps[now] || 0;
  const inp = h('input', { class: 'num-in', type: 'text', inputmode: 'numeric', 'aria-label': 'Steps today', placeholder: '0', value: v ? String(v) : '' });
  const save = () => { const n = parseInt(inp.value.replace(/[^\d]/g, ''), 10) || 0; store.update((x) => { x.steps[now] = n; }); sfx.tick(); toast('Steps saved'); };
  inp.addEventListener('change', save);
  return h('section', { class: 'card checkin' }, h('div', { class: 'ci-row' }, h('div', { class: 'ci-label' }, icon('steps', 20), h('div', null, h('b', null, 'Steps'), h('span', { class: 'muted' }, 'optional, from your watch'))), inp, h('button', { class: 'btn small', onclick: save }, 'Save')));
}

function callout(s) {
  let big, text;
  let best = null;
  for (const id of liftsWithData(s)) {
    const ser = liftSeries(s, id).filter((x) => !s.program?.start || x.date >= s.program.start);
    if (ser.length > 1) { const g = (ser.at(-1).e1rm - ser[0].e1rm) / ser[0].e1rm; if (g > 0 && (!best || g > best.g)) best = { id, g }; }
  }
  const tests = (s.jumpTests || []).filter((t) => (t.type || 'standing') === 'standing').sort((a, b) => (a.date < b.date ? -1 : 1));
  if (tests.length > 1 && tests.at(-1).jump > tests[0].jump) { big = `+${fmtLen(tests.at(-1).jump - tests[0].jump)}`; text = 'on your vertical jump since your first test'; }
  else if (best) { big = `+${Math.round(best.g * 100)}%`; text = `estimated strength on ${exercises[best.id].name.toLowerCase()}`; }
  else { const n = timelineA(s).filter((e) => e.done).length; big = String(n); text = n === 1 ? 'session done in this plan. The habit has started.' : 'sessions done in this plan. Keep showing up.'; }
  return h('section', { class: 'callout card good' }, h('div', { class: 'eyebrow' }, 'Your progress'), h('div', { class: 'callout-row' }, h('span', { class: 'display-xl' }, big), h('span', { class: 'callout-text' }, text)));
}
