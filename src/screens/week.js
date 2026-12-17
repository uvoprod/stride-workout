// Week: 12-week roadmap, the 4 sessions of a programme week on real dates, month calendar, usual days.
import * as store from '../core/store.js';
import { BLOCKS, DAY_INFO, ORDER, TOTAL_WEEKS, blockOf, isLight } from '../config/program.js';
import { LOCATIONS } from '../config/equipment.js';
import { WEEKDAYS, addDays, fmtDay, parse, today } from '../core/dates.js';
import { currentWeekA, timelineA, planFor, estimateA, trainDays, locLabel, isDoneA } from '../core/athletic.js';
import { pushBack, undoPushBacks, pendingPushBacks } from '../core/schedule.js';
import { h, icon, openSheet, toast } from '../ui/kit.js';
import { sfx } from '../audio/sfx.js';
import { restPreview } from '../core/restcardio.js';

let viewWeek = null;
let calMonth = null;
const ORDER_WD = [1, 2, 3, 4, 5, 6, 0];

export function renderWeek(root) {
  const cw = currentWeekA(store.get());
  if (viewWeek == null) viewWeek = Math.min(TOTAL_WEEKS, Math.max(1, cw));
  const wrap = h('div', { class: 'screen week' });
  root.append(wrap);
  draw();

  function draw() {
    const s = store.get();
    wrap.replaceChildren();
    const w = viewWeek, b = blockOf(w), now = today();
    const tl = timelineA(s, now);
    wrap.append(h('header', { class: 'top' }, h('div', { class: 'eyebrow' }, BLOCKS[b].name), h('h1', { class: 'display-l' }, `Week ${w}${isLight(w) ? ' · lighter' : ''}`)));

    wrap.append(h('div', { class: 'roadmap', role: 'tablist', 'aria-label': 'Programme weeks' }, Array.from({ length: 12 }, (_, i) => {
      const n = i + 1, done = ORDER.filter((d) => isDoneA(s, n, d)).length;
      return h('button', { class: `rm${n === w ? ' on' : ''}${n === cw ? ' now' : ''}${done === 4 ? ' full' : ''}${isLight(n) ? ' dl' : ''}`, role: 'tab', 'aria-selected': String(n === w), 'aria-label': `Week ${n}`, onclick: () => { viewWeek = n; sfx.tick(); draw(); } }, h('span', null, String(n)), h('i', { style: { transform: `scaleY(${done / 4})` } }));
    })));
    wrap.append(h('div', { class: 'phase-legend' }, ['Block 1 · 1–4', 'Block 2 · 5–8', 'Block 3 · 9–12'].map((t) => h('span', null, t))));
    wrap.append(h('p', { class: 'muted' }, BLOCKS[b].blurb));

    const shift = pendingPushBacks(s);
    if (shift) wrap.append(h('div', { class: 'note-card' }, h('b', null, `${shift} day${shift === 1 ? '' : 's'} pushed back by you.`), h('span', null, ' Unfinished sessions also wait for you automatically.'), h('button', { class: 'link-btn', onclick: () => { store.update((x) => undoPushBacks(x)); draw(); } }, 'Undo push-backs')));

    wrap.append(h('ul', { class: 'days' }, ORDER.map((day) => {
      const e = tl.find((x) => x.w === w && x.day === day);
      const p = planFor(s, w, day);
      const st = e.done ? 'done' : e.date === now ? 'today' : 'upcoming';
      const label = { done: ['Done', 'good'], today: ['Today', 'accent'], upcoming: ['Planned', ''] }[st];
      const body = [
        h('div', { class: 'day-date' }, h('b', null, fmtDay(e.date, { weekday: 'short' })), h('span', null, fmtDay(e.date, { day: 'numeric', month: 'short' }))),
        h('div', { class: 'day-main' }, h('b', null, p.title), h('span', { class: 'muted' }, `${p.subtitle} · ~${estimateA(p, s)} min · ${locLabel(s.program.locs?.[parse(e.date).getDay()])}`)),
        h('span', { class: `chip ${label[1]}` }, label[0]),
      ];
      return h('li', { class: `day ${st}` }, h('a', { class: 'day-link', href: `#/s/${w}/${day}` }, body),
        !e.done ? h('button', { class: 'day-move', 'aria-label': `Move ${p.title} and everything after it to the next training day`, onclick: () => { store.update((x) => pushBack(x, e.date)); sfx.tick(); toast(`${p.title} and the rest moved to the next training day`, 3000); draw(); } }, 'Later') : null);
    })));

    const rc = restCard(s, tl, now); if (rc) wrap.append(rc);
    wrap.append(h('div', { class: 'row-actions' }, h('button', { class: 'btn', onclick: () => openUsualDays(draw) }, icon('week', 18), ' Training days and locations')));
    wrap.append(calendarCard(s, tl, draw));
  }
}

function restCard(s, tl, now) {
  const list = restPreview(s, tl, now, 7);
  if (!list.length) return null;
  return h('section', { class: 'card' },
    h('div', { class: 'sec-head' }, h('h2', null, 'Rest-day cardio'), h('span', { class: 'muted small' }, 'next 7 days')),
    h('ul', { class: 'rest-week' }, list.map((r) => {
      const done = s.restCardio?.[r.date]?.done;
      return h('li', null,
        h('div', { class: 'rw-day' }, h('b', null, fmtDay(r.date, { weekday: 'short' })), h('span', { class: 'muted small' }, fmtDay(r.date, { day: 'numeric', month: 'short' }))),
        h('div', null, h('b', null, r.title), h('span', { class: 'muted small' }, ` · ${r.minutes} min`)),
        h('span', { class: `chip ${done ? 'good' : r.type === 'intervals' ? 'accent' : ''}` }, done ? 'Done' : r.type === 'intervals' ? 'Hard' : 'Easy'));
    })),
    h('p', { class: 'muted small' }, 'One hard run a week, on a day before an upper session. The day before a lower session stays easy so your jumps stay fresh.'));
}

function calendarCard(s, tl, redraw) {
  const now = today();
  if (!calMonth) calMonth = now.slice(0, 7);
  const byDate = {};
  tl.forEach((e) => { (byDate[e.date] ||= []).push(e); });
  const first = `${calMonth}-01`;
  const lead = (parse(first).getDay() + 6) % 7;
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(h('span', { class: 'cal-cell empty' }));
  for (let d = first; d.slice(0, 7) === calMonth; d = addDays(d, 1)) {
    const e = (byDate[d] || [])[0];
    const cls = ['cal-cell', d === now ? 'now' : '', e ? (e.done ? 'done' : 'plan') : '', s.mobility?.[d] || s.restCardio?.[d]?.done ? 'mob' : ''].join(' ');
    const lab = h('span', { class: 'cal-d' }, String(Number(d.slice(8))));
    cells.push(e ? h('a', { class: cls, href: `#/s/${e.w}/${e.day}`, 'aria-label': `${fmtDay(d)}: week ${e.w} ${DAY_INFO[e.day].title}${e.done ? ', done' : ''}` }, lab, h('span', { class: 'cal-s' }, DAY_INFO[e.day].title.replace('Lower ', 'L').replace('Upper ', 'U'))) : h('span', { class: cls }, lab));
  }
  const shiftMonth = (n) => { const dt = parse(first); dt.setMonth(dt.getMonth() + n); calMonth = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`; redraw(); };
  const last = tl.at(-1);
  return h('section', { class: 'card cal' },
    h('div', { class: 'week-nav' },
      h('button', { class: 'icon-btn', 'aria-label': 'Previous month', onclick: () => shiftMonth(-1) }, icon('back', 20)),
      h('div', { class: 'center' }, h('b', null, parse(first).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }))),
      h('button', { class: 'icon-btn', 'aria-label': 'Next month', onclick: () => shiftMonth(1) }, icon('chev', 20))),
    h('div', { class: 'cal-grid' }, ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => h('span', { class: 'cal-h' }, x)), cells),
    h('p', { class: 'muted small' }, `Filled = done, outlined = planned, dot = rest-day cardio or stretch done. Tap a day to open it.${last ? ` At this pace you finish on ${fmtDay(last.date, { weekday: 'short', day: 'numeric', month: 'short' })}.` : ''}`));
}

/** Pick the 4 training weekdays and where you usually train on each. */
export function openUsualDays(after) {
  const p = store.get().program;
  const sel = trainDays(store.get()).slice();
  const locs = { ...(p.locs || {}) };
  const pick = h('div', { class: 'wd-pick' });
  const locBox = h('div', { class: 'loc-days' });
  const draw = () => {
    pick.replaceChildren(...ORDER_WD.map((d) => h('button', { class: `wd${sel.includes(d) ? ' core' : ''}`, 'aria-pressed': String(sel.includes(d)), onclick: () => { const i = sel.indexOf(d); if (i >= 0) sel.splice(i, 1); else if (sel.length < 4) sel.push(d); else toast('Pick exactly 4 days. Tap one to turn it off first.'); sfx.tick(); draw(); } }, WEEKDAYS[d])));
    const sorted = ORDER_WD.filter((d) => sel.includes(d));
    locBox.replaceChildren(...sorted.map((d) => h('div', { class: 'loc-day' }, h('b', null, WEEKDAYS[d]), h('div', { class: 'seg two' }, LOCATIONS.map((l) => h('button', { class: `seg-btn${(locs[d] || 'school') === l.id ? ' on' : ''}`, onclick: () => { locs[d] = l.id; draw(); } }, l.label.replace(' gym', '')))))));
  };
  draw();
  const sh = openSheet('Training days', [
    h('p', { class: 'muted' }, 'Pick 4 days. Sessions always alternate lower and upper, so back-to-back days work. A missed session waits for your next training day.'),
    pick,
    h('div', { class: 'eyebrow' }, 'Where do you usually train?'), locBox,
    h('button', { class: 'btn primary big', onclick: () => {
      if (sel.length !== 4) { toast('Pick exactly 4 training days.'); return; }
      store.update((x) => { x.program.days = ORDER_WD.filter((d) => sel.includes(d)); x.program.locs = { ...locs }; });
      sfx.set(2); sh.close(); toast('Saved'); after?.();
    } }, 'Save'),
  ]);
}
