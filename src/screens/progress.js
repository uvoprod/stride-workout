// Progress: consistency, strength, jump, conditioning, mobility, recovery. Body weight only if switched on.
import * as store from '../core/store.js';
import { exercises } from '../config/exercises.js';
import { badges } from '../config/badges.js';
import { addDays, diffDays, fmtShort, fmtDay, today } from '../core/dates.js';
import { fmtNum } from '../core/util.js';
import { liftSeries, liftsWithData, weightSummary, history } from '../core/logic.js';
import { weekConsistency, cardioWeekly, jumpTests, doneCount, getSess } from '../core/athletic.js';
import { getWeek } from '../config/weeks/index.js';
import { kgToU, uToKg, wU, lU, cmToU, uToCm, fmtLen, fmtLoad } from '../core/units.js';
import { feature } from '../core/features.js';
import { h, icon, lineChart, barChart, tilt, toast } from '../ui/kit.js';
import { openBadge } from '../ui/badgeview.js';
import { sfx } from '../audio/sfx.js';

let lift = null;

export function renderProgress(root) {
  const s = store.get();
  const wrap = h('div', { class: 'screen progress' });
  root.append(wrap);
  const rerender = () => { const p = wrap.parentElement; const y = scrollY; wrap.remove(); renderProgress(p); scrollTo(0, y); };
  const start = s.program?.start || s.profile.startDate;
  const xDay = (d) => diffDays(d, start);
  const ticks = (max) => { const t = []; for (let d = 0; d <= max; d += 14) t.push({ x: d, label: `W${Math.floor(d / 7) + 1}` }); return t; };
  wrap.append(h('header', { class: 'top' }, h('div', { class: 'eyebrow' }, 'Progress'), h('h1', { class: 'display-l' }, 'Getting athletic')));

  // consistency
  const wc = weekConsistency(s, 8);
  wrap.append(card('Consistency', [
    h('div', { class: 'metric' }, h('span', { class: 'display-xl' }, String(doneCount(s)), h('small', null, ' / 48')), h('span', { class: 'muted' }, 'sessions done in this plan')),
    barChart({ values: wc.map((x) => x.done), max: 4, labels: wc.map((x, i) => (i % 2 === 1 || i === wc.length - 1 ? fmtShort(x.start) : '')) }),
    h('p', { class: 'muted small' }, 'Sessions per week. Showing up most weeks matters more than any single workout.'),
  ]));

  // strength
  const lifts = liftsWithData(s);
  const sc = card('Strength', []);
  if (!lifts.length) sc.append(h('p', { class: 'muted' }, 'Log weights in your sessions and each lift gets a trend here.'));
  else {
    if (!lift || !lifts.includes(lift)) lift = lifts[0];
    sc.append(h('div', { class: 'lift-chips' }, lifts.slice(0, 14).map((id) => h('button', { class: `chip-btn${id === lift ? ' on' : ''}`, onclick: () => { lift = id; rerender(); } }, exercises[id].name.replace(/ \(.*\)/, '')))));
    const ser = liftSeries(s, lift);
    const best = ser.reduce((a, x) => (x.e1rm > a.e1rm ? x : a), ser[0]);
    const lastS = ser.at(-1);
    sc.append(h('div', { class: 'metric' }, h('span', { class: 'display-xl' }, `${fmtNum(kgToU(lastS.kg), 0)}`, h('small', null, ` ${wU()} × ${lastS.reps}`)), h('span', { class: 'muted' }, `best set ${fmtLoad(best.kg, exercises[lift])} × ${best.reps}`)));
    if (ser.length > 1) {
      const pts = ser.map((x) => ({ x: xDay(x.date), y: kgToU(x.e1rm) }));
      sc.append(lineChart({ points: pts, xTicks: ticks(Math.max(14, ...pts.map((p) => p.x))), yFmt: (v) => fmtNum(v, 0), height: 150, xMin: Math.min(0, ...pts.map((p) => p.x)) }));
      sc.append(h('p', { class: 'muted small' }, 'Line = estimated strength from your best set each session (weight and reps together), so adding reps counts as progress too.'));
    } else sc.append(h('p', { class: 'muted small' }, 'One more session with this lift and the trend appears.'));
  }
  wrap.append(sc);

  // jump
  const jt = jumpTests(s);
  const jc = card('Vertical jump', []);
  if (!jt.length) jc.append(h('p', { class: 'muted' }, 'Tested on Lower A in weeks 1, 4, 8 and 12: best touch minus standing reach.'));
  else {
    const first = jt[0], lastT = jt.at(-1);
    jc.append(h('div', { class: 'metric' }, h('span', { class: 'display-xl' }, fmtNum(cmToU(lastT.jump), 1), h('small', null, ` ${lU()}`)), jt.length > 1 ? h('span', { class: `delta ${lastT.jump >= first.jump ? 'good' : ''}` }, `${lastT.jump >= first.jump ? '+' : '−'}${fmtLen(Math.abs(lastT.jump - first.jump))} since your first test`) : h('span', { class: 'muted' }, 'Baseline set')));
    jc.append(h('ul', { class: 'jump-list' }, jt.map((t) => h('li', null, h('span', null, `Week ${t.week}`), h('span', { class: 'muted' }, `reach ${fmtLen(t.reach)} · touch ${fmtLen(Math.max(...t.touches))}`), h('b', null, fmtLen(t.jump))))));
  }
  wrap.append(jc);

  // conditioning
  const cw = cardioWeekly(s, 8);
  const checks = [];
  for (let w = 1; w <= 12; w++) { const c = getSess(s, w, 'upperB')?.slots?.cardio?.cardio; if (c?.distance) checks.push({ w, ...c }); }
  wrap.append(card('Conditioning', [
    h('div', { class: 'metric' }, h('span', { class: 'display-xl' }, String(cw.at(-1).min), h('small', null, ' min')), h('span', { class: 'muted' }, 'easy cardio this week')),
    barChart({ values: cw.map((x) => x.min), max: Math.max(60, ...cw.map((x) => x.min)), labels: cw.map((x, i) => (i % 2 === 1 || i === cw.length - 1 ? fmtShort(x.start) : '')) }),
    checks.length ? h('ul', { class: 'jump-list' }, checks.map((c) => h('li', null, h('span', null, `Bike check · week ${c.w}`), h('span', { class: 'muted' }, `level ${c.level || '?'}`), h('b', null, `${c.distance} in 10 min`)))) : h('p', { class: 'muted small' }, 'Bike checks happen on Upper B in weeks 1, 4, 8 and 12: the same level, 10 minutes, further each time.'),
  ]));

  // mobility
  const mobW = Array.from({ length: 8 }, (_, i) => { const st = cw[i].start; return Array.from({ length: 7 }, (_, k) => addDays(st, k)).filter((d) => s.mobility?.[d]).length; });
  const mt = (s.mobilityTests || []).slice().sort((a, b) => (a.date < b.date ? -1 : 1));
  const ktwL = h('input', { class: 'num-in', type: 'text', inputmode: 'decimal', placeholder: lU(), 'aria-label': 'Knee to wall left' });
  const ktwR = h('input', { class: 'num-in', type: 'text', inputmode: 'decimal', placeholder: lU(), 'aria-label': 'Knee to wall right' });
  const reach = h('input', { class: 'num-in', type: 'text', inputmode: 'decimal', placeholder: '±', 'aria-label': 'Toe touch reach' });
  let shoulder = null;
  const shSeg = h('div', { class: 'seg two' }, ['pass', 'not yet'].map((v) => h('button', { class: 'seg-btn', onclick: (e) => { shoulder = v; shSeg.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); } }, v === 'pass' ? 'Arms flat on wall' : 'Not yet')));
  wrap.append(card('Mobility', [
    h('div', { class: 'metric' }, h('span', { class: 'display-xl' }, String(mobW.at(-1)), h('small', null, ' / 7')), h('span', { class: 'muted' }, 'days this week')),
    barChart({ values: mobW, max: 7, labels: cw.map((x, i) => (i % 2 === 1 || i === cw.length - 1 ? fmtShort(x.start) : '')) }),
    h('details', { class: 'mob-tests' }, h('summary', null, 'Monthly self-tests'),
      h('p', { class: 'muted small' }, `Knee-to-wall: furthest your toes can be from a wall with the knee still touching it, heel down (${lU()}). Toe touch: fingertips past your toes (+) or short (−). Shoulder: back to a wall, can your straight arms reach the wall overhead?`),
      h('div', { class: 'three' }, h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Ankle L'), ktwL), h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Ankle R'), ktwR), h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Toe touch'), reach)),
      shSeg,
      h('button', { class: 'btn', onclick: () => {
        const n = (i) => { const v = parseFloat(i.value.replace(',', '.')); return Number.isNaN(v) ? null : uToCm(v); };
        const rec = { date: today(), ktwL: n(ktwL), ktwR: n(ktwR), reach: n(reach), shoulder };
        if (rec.ktwL == null && rec.ktwR == null && rec.reach == null && !shoulder) { toast('Fill in at least one test.'); return; }
        store.update((x) => { x.mobilityTests = [...(x.mobilityTests || []), rec]; }); sfx.set(2); toast('Saved'); rerender();
      } }, 'Save tests'),
      mt.length ? h('ul', { class: 'jump-list' }, mt.map((t) => h('li', null, h('span', null, fmtShort(t.date)), h('span', { class: 'muted' }, `ankle ${t.ktwL != null ? fmtLen(t.ktwL) : '–'} / ${t.ktwR != null ? fmtLen(t.ktwR) : '–'} · toes ${t.reach != null ? `${t.reach >= 0 ? '+' : '−'}${fmtLen(Math.abs(t.reach))}` : '–'}`), h('b', null, t.shoulder || '')))) : null),
  ]));

  // recovery
  const days14 = Array.from({ length: 14 }, (_, i) => addDays(today(), i - 13));
  const sl = days14.map((d) => s.checkins?.[d]?.sleep || 0);
  const logged = sl.filter(Boolean);
  wrap.append(card('Recovery', [
    h('div', { class: 'metric' }, h('span', { class: 'display-xl' }, logged.length ? fmtNum(logged.slice(-7).reduce((a, b) => a + b, 0) / Math.min(7, logged.slice(-7).length), 1) : '–', h('small', null, ' h')), h('span', { class: 'muted' }, 'average sleep (last 7 check-ins)')),
    barChart({ values: sl, max: 10, labels: days14.map((d, i) => (i % 7 === 0 || i === 13 ? fmtShort(d) : '')) }),
    h('p', { class: 'muted small' }, 'Teens recover and grow best on 8–10 hours. Log it in the Today check-in.'),
  ]));

  // body (optional)
  if (feature('body')) {
    const ws = weightSummary(s);
    const win = h('input', { class: 'num-in', type: 'text', inputmode: 'decimal', placeholder: wU(), 'aria-label': `Weight in ${wU()}` });
    wrap.append(card('Body (optional)', [
      h('p', { class: 'muted small' }, 'A long-term trend only. Strength and fitness are the main measures; weight changes as you grow and build muscle.'),
      ws.enough ? lineChart({ points: ws.trend.map((t) => ({ x: xDay(t.date), y: kgToU(t.trend) })), xTicks: ticks(Math.max(14, xDay(ws.trend.at(-1).date))), yFmt: (v) => fmtNum(v, 0), dots: false, height: 130 }) : h('p', { class: 'muted small' }, 'A few weigh-ins (once a week is plenty) and a smooth trend appears.'),
      h('div', { class: 'ci-row' }, h('div', { class: 'ci-label' }, h('b', null, 'Weigh-in')), win, h('button', { class: 'btn small', onclick: () => { const v = parseFloat(win.value.replace(',', '.')); if (!v) return; store.update((x) => { x.weights[today()] = uToKg(v); }); sfx.tick(); rerender(); } }, 'Save')),
    ]));
  }

  // milestones
  if (feature('badges')) {
    const grid = h('div', { class: 'badge-grid' });
    badges.forEach((b) => { const got = !!s.badges[b.id]; const t = h('button', { class: `badge${got ? ' got' : ''}`, onclick: () => openBadge(b, got) }, h('span', { class: 'bg-glyph' }, got ? b.glyph : icon('lock', 20)), h('b', null, b.name), h('small', null, got ? 'Unlocked' : b.desc)); if (got) tilt(t, 9); grid.append(t); });
    wrap.append(h('section', null, h('div', { class: 'sec-head pad' }, h('h2', null, 'Milestones'), h('span', { class: 'muted' }, `${badges.filter((b) => s.badges[b.id]).length}/${badges.length}`)), grid));
  }

  wrap.append(archiveCard(s));
}

const card = (title, kids) => h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, title)), ...kids);

function archiveCard(s) {
  const a = s.archive?.block1;
  const old = Object.entries(s.sessions).filter(([k, v]) => !k.startsWith('a:') && v.completedAt).sort((x, y) => (x[1].date < y[1].date ? -1 : 1));
  if (!a && !old.length) return h('span');
  const oldBadges = Object.keys(s.badges).filter((k) => !k.startsWith('a-')).length;
  const list = h('ul', { class: 'jump-list', hidden: true }, old.map(([k, v]) => {
    const [w, key] = k.split('-');
    const title = getWeek(Number(w))?.days?.[key]?.title || key;
    return h('li', null, h('span', null, fmtDay(v.date || '2026-01-01', { day: 'numeric', month: 'short' })), h('span', { class: 'muted' }, `Week ${w} · ${title}`), h('b', null, `${Object.values(v.slots || {}).reduce((n, sl) => n + (sl.sets || []).filter((x) => x.done).length, 0)} sets`));
  }));
  return h('section', { class: 'card flat archive' },
    h('div', { class: 'eyebrow' }, 'Archive'),
    h('b', null, a?.label || 'Block 1 · Original plan'),
    h('p', { class: 'muted small' }, `${old.length} sessions${oldBadges ? `, ${oldBadges} badges` : ''}${Object.keys(s.food || {}).length ? `, ${Object.keys(s.food).length} days of food notes` : ''} kept safely. Lifts from it still count in your strength trends. Nothing was deleted.`),
    old.length ? h('button', { class: 'link-btn', onclick: (e) => { list.hidden = !list.hidden; e.currentTarget.textContent = list.hidden ? 'Show old sessions' : 'Hide old sessions'; } }, 'Show old sessions') : null,
    list);
}
