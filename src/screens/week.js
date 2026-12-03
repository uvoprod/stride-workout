import * as store from '../core/store.js';
import { phaseOfWeek } from '../config/phases.js';
import { getWeek } from '../config/weeks/index.js';
import { WEEKDAYS, addDays, fmtDay, parse, today } from '../core/dates.js';
import { TOTAL_WEEKS, currentWeek, entryStatus, isDone, pendingPushBacks, pushBack, timeline, totalShift, undoPushBacks, weekDoneCount, weekPlan } from '../core/schedule.js';
import { h, icon, openSheet, toast } from '../ui/kit.js';
import { estimateMinutes } from './workout.js';
import { sfx } from '../audio/sfx.js';

let viewWeek = null;
let calMonth = null; // 'YYYY-MM'
const STATUS = { done: ['Done', 'good'], missed: ['Missed', 'warn'], today: ['Today', 'accent'], upcoming: ['Planned', ''], skipped: ['Skipped', ''], rest: ['Rest', 'ghost'] };

export function renderWeek(root) {
  const cw = currentWeek(store.get());
  if (viewWeek == null) viewWeek = Math.min(TOTAL_WEEKS, Math.max(1, cw));
  const wrap = h('div', { class: 'screen week' });
  root.append(wrap);
  draw();

  function draw() {
    const state = store.get();
    wrap.replaceChildren();
    const w = viewWeek, wk = getWeek(w), phase = phaseOfWeek(w);
    const plan = weekPlan(state, w);

    wrap.append(h('header', { class: 'top' }, h('div', { class: 'eyebrow' }, `Phase ${phase.index} · ${phase.name}`), h('h1', { class: 'display-l' }, `Week ${w}`)));

    wrap.append(h('div', { class: 'roadmap', role: 'tablist', 'aria-label': 'Programme weeks' }, Array.from({ length: 12 }, (_, i) => {
      const n = i + 1, done = weekDoneCount(state, n);
      return h('button', { class: `rm${n === w ? ' on' : ''}${n === cw ? ' now' : ''}${done === 3 ? ' full' : ''}${[4, 8].includes(n) ? ' dl' : ''}`, role: 'tab', 'aria-selected': String(n === w), 'aria-label': `Week ${n}`, onclick: () => { viewWeek = n; sfx.tick(); draw(); } },
        h('span', null, String(n)), h('i', { style: { transform: `scaleY(${done / 3})` } }));
    })));
    wrap.append(h('div', { class: 'phase-legend' }, ['Foundation 1–4', 'Build 5–8', 'Peak 9–12'].map((t) => h('span', null, t))));

    wrap.append(h('div', { class: 'week-nav' },
      h('button', { class: 'icon-btn', 'aria-label': 'Previous week', disabled: w <= 1, onclick: () => { viewWeek--; draw(); } }, icon('back', 20)),
      h('div', { class: 'center' }, h('b', null, wk.focus), h('span', { class: 'muted small' }, `${weekDoneCount(state, w)}/3 core sessions${wk.deload ? ' · Deload' : ''}`)),
      h('button', { class: 'icon-btn', 'aria-label': 'Next week', disabled: w >= TOTAL_WEEKS, onclick: () => { viewWeek++; draw(); } }, icon('chev', 20))));

    wrap.append(h('div', { class: 'coach card flat' }, h('p', null, wk.coach)));
    const shift = totalShift(state), pend = pendingPushBacks(state);
    if (shift > 0) wrap.append(h('div', { class: 'note-card' }, h('b', null, `Plan pushed back ${shift} day${shift === 1 ? '' : 's'}.`), h('span', null, ' Sessions you have not done slide forward until you do them, so you still finish every one.'),
      pend ? h('button', { class: 'link-btn', onclick: () => { store.update((s) => undoPushBacks(s)); sfx.tick(); draw(); } }, `Undo ${pend} manual push-back${pend === 1 ? '' : 's'}`) : null));

    const now = today();
    wrap.append(h('ul', { class: 'days' }, plan.map((e) => {
      const st = entryStatus(state, w, e, now);
      const [label, tone] = STATUS[st];
      const d = e.key ? wk.days[e.key] : null;
      const body = [
        h('div', { class: 'day-date' }, h('b', null, fmtDay(e.date, { weekday: 'short' })), h('span', null, fmtDay(e.date, { day: 'numeric', month: 'short' }))),
        h('div', { class: 'day-main' }, h('b', null, d ? d.title : 'Rest day'), h('span', { class: 'muted' }, d ? `${d.subtitle} · ~${estimateMinutes(d)} min${e.optional ? ' · optional' : ''}` : 'Walk, stretch, recover')),
        h('span', { class: `chip ${tone}` }, e.optional && st === 'upcoming' ? 'Optional' : label),
      ];
      if (!e.key) return h('li', { class: `day ${st}` }, h('div', { class: 'day-link' }, body));
      return h('li', { class: `day ${st}` },
        h('a', { class: 'day-link', href: `#/session/${w}/${e.key}` }, body),
        !isDone(state, w, e.key) && !e.optional && e.date >= now ? h('button', { class: 'day-move', 'aria-label': `Push ${d.title} and everything after it back one day`, onclick: () => { store.update((s) => pushBack(s, e.date)); sfx.tick(); toast(`${d.title} and everything after moved back a day`, 3000); draw(); } }, 'Later') : null);
    })));

    wrap.append(h('div', { class: 'row-actions' }, h('button', { class: 'btn', onclick: () => openUsualDays(draw) }, icon('week', 18), ' Change my usual days')));
    wrap.append(calendarCard(state, draw));

    wrap.append(h('section', { class: 'card' }, h('div', { class: 'eyebrow' }, `${phase.name} rules`), h('p', { class: 'muted' }, phase.blurb), h('ul', { class: 'tips' }, phase.rules.map((r) => h('li', null, r))), h('p', { class: 'muted small' }, `Sessions run about ${phase.minutes} minutes, finisher included.`)));
  }
}

/** Pick the 3 weekdays for Push, Pull, Legs (in that order) and the optional conditioning day. */
export function openUsualDays(after) {
  const p = store.get().profile;
  const sel = { trainDays: [...p.trainDays], optionalDay: p.optionalDay };
  const order = [1, 2, 3, 4, 5, 6, 0];
  const pick = h('div', { class: 'wd-pick' });
  const summary = h('p', { class: 'muted' });
  const draw = () => {
    pick.replaceChildren(...order.map((d) => h('button', { class: `wd${sel.trainDays.includes(d) ? ' core' : ''}${sel.optionalDay === d ? ' opt' : ''}`, 'aria-pressed': String(sel.trainDays.includes(d) || sel.optionalDay === d), onclick: () => {
      if (sel.trainDays.includes(d)) sel.trainDays = sel.trainDays.filter((x) => x !== d);
      else if (sel.optionalDay === d) sel.optionalDay = null;
      else if (sel.trainDays.length < 3) sel.trainDays = [...sel.trainDays, d];
      else sel.optionalDay = d;
      sfx.tick();
      draw();
    } }, WEEKDAYS[d])));
    const sorted = [...sel.trainDays].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    summary.textContent = sel.trainDays.length === 3
      ? `Training ${sorted.map((d) => WEEKDAYS[d]).join(', ')}${sel.optionalDay != null ? `, optional conditioning ${WEEKDAYS[sel.optionalDay]}` : ''}. Push, Pull, Legs go in that order each week.`
      : `Pick ${3 - sel.trainDays.length} more training day${3 - sel.trainDays.length === 1 ? '' : 's'}.`;
  };
  draw();
  const sh = openSheet('Usual training days', [
    h('p', { class: 'muted' }, 'Tap days to turn them on or off. Dark = core sessions (Push, Pull, Legs in week order). Orange outline = optional conditioning. Tapping a 4th day makes it the optional one.'),
    pick, summary,
    h('button', { class: 'btn primary big', onclick: () => {
      if (sel.trainDays.length !== 3) { toast('Pick exactly 3 core training days.'); return; }
      store.update((s) => { s.profile.trainDays = [...sel.trainDays].sort((a, b) => order.indexOf(a) - order.indexOf(b)); s.profile.optionalDay = sel.optionalDay; });
      sfx.set(2); sh.close(); toast('Usual days saved'); after?.();
    } }, 'Save'),
  ]);
}

const TITLES = { push: 'Push', pull: 'Pull', legs: 'Legs', cond: 'Cond' };

/** Month calendar with every session on its real date (after any push-backs). */
function calendarCard(state, redraw) {
  const now = today();
  if (!calMonth) calMonth = now.slice(0, 7);
  const tl = timeline(state, now);
  const byDate = {};
  tl.forEach((e) => { (byDate[e.date] ||= []).push(e); });
  const first = `${calMonth}-01`;
  const lead = (parse(first).getDay() + 6) % 7; // Monday first
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(h('span', { class: 'cal-cell empty' }));
  for (let d = first; d.slice(0, 7) === calMonth; d = addDays(d, 1)) {
    const es = byDate[d] || [];
    const e = es.find((x) => !x.optional) || es[0];
    const cls = ['cal-cell', d === now ? 'now' : '', e ? (e.done ? 'done' : e.optional ? 'opt' : 'plan') : '', d < now && e && !e.done ? 'past' : ''].join(' ');
    const label = h('span', { class: 'cal-d' }, String(Number(d.slice(8))));
    cells.push(e ? h('a', { class: cls, href: `#/session/${e.week}/${e.key}`, 'aria-label': `${fmtDay(d)}: week ${e.week} ${TITLES[e.key]}${e.done ? ', done' : ''}` }, label, h('span', { class: 'cal-s' }, TITLES[e.key]))
      : h('span', { class: cls }, label));
  }
  const shiftMonth = (n) => { const dt = parse(first); dt.setMonth(dt.getMonth() + n); calMonth = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`; redraw(); };
  const monthName = parse(first).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const last = tl.filter((e) => !e.optional).at(-1);
  return h('section', { class: 'card cal' },
    h('div', { class: 'week-nav' },
      h('button', { class: 'icon-btn', 'aria-label': 'Previous month', onclick: () => shiftMonth(-1) }, icon('back', 20)),
      h('div', { class: 'center' }, h('b', null, monthName)),
      h('button', { class: 'icon-btn', 'aria-label': 'Next month', onclick: () => shiftMonth(1) }, icon('chev', 20))),
    h('div', { class: 'cal-grid' }, ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => h('span', { class: 'cal-h' }, x)), cells),
    h('p', { class: 'muted small' }, `Filled = done, outlined = planned. Tap a day to open it.${last ? ` At this pace you finish on ${fmtDay(last.date, { weekday: 'short', day: 'numeric', month: 'short' })}.` : ''}`));
}
