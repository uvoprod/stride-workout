// Jump dashboard: baseline, standing vs approach vertical, distance to the rim, history, testing rules.
import * as store from '../core/store.js';
import { exercises } from '../config/exercises.js';
import { JUMP_TEST_WEEKS, blockOf, buildSession } from '../config/program.js';
import { fmtDay, fmtShort, today } from '../core/dates.js';
import { fmtNum } from '../core/util.js';
import { jumpTests, lastReach, currentWeekA, jumpLevel, RIM_CM, DUNK_MARGIN_CM, timelineA } from '../core/athletic.js';
import { fmtFtIn, fmtLen, lU, imperial, parseLen } from '../core/units.js';
import { h, lineChart, toast } from '../ui/kit.js';
import { jumpTestForm } from '../ui/jumptest.js';
import { openExercise, exerciseThumb } from '../ui/exercise-panel.js';
import { sfx } from '../audio/sfx.js';

const TYPES = [['standing', 'Standing'], ['approach2', 'Two-foot approach'], ['approach1', 'One-foot approach']];
const toU = (cm) => (imperial() ? cm / 2.54 : cm);

export function renderJump(root) {
  const s = store.get();
  const wrap = h('div', { class: 'screen jumpdash' });
  root.append(wrap);
  const rerender = () => { const p = wrap.parentElement; const y = scrollY; wrap.remove(); renderJump(p); scrollTo(0, y); };
  const reach = lastReach(s);
  const series = Object.fromEntries(TYPES.map(([t]) => [t, jumpTests(s, t)]));
  const latest = (t) => series[t].at(-1);
  const bestTouch = (t) => series[t].reduce((m, x) => Math.max(m, x.reach + x.jump), 0) || null;

  wrap.append(h('header', { class: 'top' }, h('div', { class: 'eyebrow' }, 'Dunk project'), h('h1', { class: 'display-l' }, 'Jump')));

  // headline numbers
  wrap.append(h('section', { class: 'jd-tiles' }, TYPES.map(([t, label]) => {
    const l = latest(t), f = series[t][0];
    return h('div', { class: 'tile' }, h('span', { class: 'muted small' }, label),
      h('span', { class: 'display-l' }, l ? fmtNum(toU(l.jump), 1) : '–', h('small', { class: 'muted' }, ` ${lU()}`)),
      h('span', { class: `small ${l && f && l !== f ? (l.jump >= f.jump ? 'delta good' : 'delta') : 'muted'}` }, l && f && l !== f ? `${l.jump >= f.jump ? '+' : '−'}${fmtLen(Math.abs(l.jump - f.jump))} since first` : l ? `touch ${fmtFtIn(l.reach + l.jump)}` : 'not tested yet'));
  })));

  // rim gauge
  if (reach) wrap.append(rimCard(reach, bestTouch('standing'), Math.max(bestTouch('approach2') || 0, bestTouch('approach1') || 0) || null));

  // baseline / profile
  const prof = s.jumpProfile || {};
  const hIn = h('input', { class: 'txt-in', type: 'text', placeholder: imperial() ? `e.g. 6'1"` : 'cm', 'aria-label': 'Height', value: prof.height ? fmtFtIn(prof.height).replace(' cm', '') : '' });
  hIn.addEventListener('change', () => { const c = parseLen(hIn.value); if (!c) return; store.update((x) => { x.jumpProfile = { ...(x.jumpProfile || {}), height: c }; }); hIn.value = fmtFtIn(c).replace(' cm', ''); sfx.tick(); toast('Saved'); });
  const hasBase = series.standing.length || series.approach2.length || series.approach1.length;
  wrap.append(h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, hasBase ? 'Log a test' : 'Set your baseline')),
    h('p', { class: 'muted small' }, hasBase ? 'Planned tests happen inside your sessions (weeks 1, 4, 8, 12). Use this only if you tested somewhere else under the same rules.' : 'Enter what you measured. Heights from the floor, e.g. 8\'3.5". You only need one touch per row; add more if you have them.'),
    h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Height'), hIn),
    h('div', { class: 'eyebrow' }, 'Standing'),
    jumpTestForm({ kind: 'standing', attempts: 3, week: 0, onSaved: rerender }),
    h('div', { class: 'eyebrow jd-gap' }, 'Approach'),
    jumpTestForm({ kind: 'approach', attempts: 3, week: 0, onSaved: rerender })));

  // history
  const hist = h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, 'History')));
  const all = (s.jumpTests || []).slice().sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!all.length) hist.append(h('p', { class: 'muted' }, 'Your tests will appear here.'));
  else {
    const start = all[0].date;
    for (const [t, label] of TYPES) {
      const ser = series[t];
      if (ser.length > 1) hist.append(h('div', { class: 'eyebrow' }, label), lineChart({ points: ser.map((x, i) => ({ x: i, y: toU(x.jump) })), xTicks: ser.map((x, i) => ({ x: i, label: x.week ? `W${x.week}` : fmtShort(x.date) })), yFmt: (v) => fmtNum(v, 1), height: 120 }));
    }
    hist.append(h('ul', { class: 'jump-list' }, all.slice().reverse().map((x) => h('li', null,
      h('span', null, `${TYPES.find(([t]) => t === (x.type || 'standing'))[1]}`),
      h('span', { class: 'muted' }, `${x.week ? `Week ${x.week}` : 'Baseline'} · ${fmtDay(x.date, { day: 'numeric', month: 'short' })} · touch ${fmtFtIn(x.reach + x.jump)}`),
      h('b', null, fmtLen(x.jump))))));
    void start;
  }
  wrap.append(hist);

  // this week's jump work
  const w = Math.min(12, Math.max(1, currentWeekA(s)));
  const lvl = jumpLevel(s, w);
  const work = [];
  for (const d of ['lowerA', 'lowerB']) for (const sl of buildSession(w, d, { jumpLevel: lvl }).slots) if (sl.kind === 'jump' || sl.kind === 'jumptest') work.push([d, sl]);
  const hi = work.reduce((n, [, sl]) => n + (['vertical-jump', 'broad-jump', 'approach-jump-2', 'approach-jump-1'].includes(sl.options[0]) ? sl.sets * sl.reps[1] : 0), 0);
  wrap.append(h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, `Week ${w} jump work`), h('span', { class: 'muted small' }, `level ${lvl} of 3`)),
    h('ul', { class: 'drill-list' }, work.map(([d, sl]) => {
      const id = sl.options[0];
      const dose = sl.kind === 'jumptest' ? 'Test (fresh, best of 3)' : `${sl.sets} × ${sl.reps[1]}${sl.perSide ? ' each side' : ''}${sl.max ? ' · full effort' : ''}`;
      return h('li', null, h('button', { class: 'drill', onclick: () => openExercise(id, { dose }) }, exerciseThumb(id), h('div', null, h('b', null, exercises[id].name), h('span', { class: 'muted small' }, `${d === 'lowerA' ? 'Lower A' : 'Lower B'} · ${dose}`))));
    })),
    h('p', { class: 'muted small' }, `${hi} hard jumps this week${JUMP_TEST_WEEKS.includes(w) ? ' (test week)' : ''}. Pogos, snap-downs and stick landings are low-intensity. Volume moves up a level only after two clean landing checks in a row, and blocks start at ${blockOf(w)}.`)));

  // how the plan builds the jump
  wrap.append(h('section', { class: 'card flat' }, h('div', { class: 'eyebrow' }, 'How the plan builds your jump'),
    h('ul', { class: 'tips' },
      h('li', null, h('b', null, 'Relative strength: '), 'squats, RDLs, split squats and step-ups, lifted with a fast way up.'),
      h('li', null, h('b', null, 'Explosive power: '), 'countermovement and broad jumps on Lower A, approach jumps on Lower B, few reps at full rest.'),
      h('li', null, h('b', null, 'Ankle reactivity: '), 'pogo hops every Lower A plus single-leg calf raises.'),
      h('li', null, h('b', null, 'One- and two-foot coordination: '), 'both approach styles every Lower B; lateral hop-and-stick for single-leg control.'),
      h('li', null, h('b', null, 'Landing: '), 'snap-downs and stuck landings; volume only rises when landings stay clean.'))));

  // testing rules
  wrap.append(h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, 'Testing rules')),
    h('ol', { class: 'xp-list' },
      h('li', null, 'Test only in weeks 1, 4, 8 and 12, at the start of the session after the warm-up. Never tired.'),
      h('li', null, 'Same place (same wall or hoop), same shoes, same time of day if you can.'),
      h('li', null, 'Standing reach: flat-footed, side-on to the wall, one arm straight up as high as it goes. Re-measure each test day.'),
      h('li', null, 'Standing jump: no step. Dip and jump, touch with the same hand as your reach. Best of 3, 60 s rest.'),
      h('li', null, 'Approach: the same 3–5 step run-up every time. Best of 3 two-foot, then best of 3 one-foot, 60 s rest.'),
      h('li', null, 'Mark touches with chalk or a sticky note and measure from the floor. Jump = touch − standing reach.')),
    h('div', { class: 'row-actions' }, h('button', { class: 'btn', onclick: () => openExercise('jump-test') }, 'Standing test demo'), h('button', { class: 'btn', onclick: () => openExercise('approach-test') }, 'Approach test demo'))));
}

function rimCard(reach, standTouch, apprTouch) {
  const lo = Math.min(reach, 243.84) - 10, hi = RIM_CM + DUNK_MARGIN_CM + 20; // from ~8 ft to above the dunk zone
  const Y = (cm) => 200 - ((cm - lo) / (hi - lo)) * 190;
  // lines at their true height; labels nudged apart so they never overlap
  const marks = [[reach, 'Standing reach', 'g1'], [standTouch, 'Best standing touch', 'g2'], [apprTouch, 'Best approach touch', 'g3'], [RIM_CM, 'Rim (10 ft)', 'grim'], [RIM_CM + DUNK_MARGIN_CM, 'Dunk zone (approx.)', 'gd']].filter(([cm]) => cm).sort((a, b) => b[0] - a[0]);
  let lastY = -99;
  const lines = marks.map(([cm, label, cls]) => {
    const y = Y(cm); const ty = Math.max(y + 4, lastY + 13); lastY = ty;
    return `<line x1="70" x2="206" y1="${y}" y2="${y}" class="${cls}"/><text x="212" y="${ty}" class="gl">${label}</text><text x="64" y="${ty}" text-anchor="end" class="gv">${fmtFtIn(cm)}</text>`;
  }).join('');
  const svg = `<svg viewBox="0 0 330 220" class="rim-gauge" role="img" aria-label="Your reach and touches compared with the rim">
    <rect x="70" y="${Y(RIM_CM + DUNK_MARGIN_CM + 15)}" width="136" height="${Y(RIM_CM + DUNK_MARGIN_CM) - Y(RIM_CM + DUNK_MARGIN_CM + 15)}" class="gz"/>
    <line x1="138" x2="138" y1="${Y(reach)}" y2="${Y(Math.max(reach, apprTouch || 0, standTouch || 0))}" class="gbar"/>
    ${lines}
  </svg>`;
  const best = Math.max(standTouch || 0, apprTouch || 0);
  const toRim = best ? RIM_CM - best : null, toDunk = best ? RIM_CM + DUNK_MARGIN_CM - best : null;
  const box = h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, 'To the rim')));
  const g = h('div'); g.innerHTML = svg; box.append(g);
  box.append(h('p', null, best ? (toRim > 0 ? `${fmtLen(toRim)} below the rim with your best touch. About ${fmtLen(toDunk)} to a one-hand dunk.` : toDunk > 0 ? `Touching the rim. About ${fmtLen(toDunk)} more for a one-hand dunk.` : 'You are in the dunk zone. Now it is ball control.') : 'Log a test to see the gap.'),
    h('p', { class: 'muted small' }, 'The dunk zone is an estimate: about 6 in above the rim for a one-hand dunk. It depends on your hand size and how well you palm the ball. Approach touches are usually higher than standing ones, so log both.'));
  return box;
}
