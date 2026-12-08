// Athletic Base workout screen: warm-up, lifts with reps-in-reserve, jumps with landing checks,
// jump test, easy cardio with talk test, cool-down. Exercise panel opens over it without losing anything.
import * as store from '../core/store.js';
import { exercises } from '../config/exercises.js';
import { LOCATIONS } from '../config/equipment.js';
import { BLOCKS } from '../config/program.js';
import { today, fmtDay } from '../core/dates.js';
import { clamp, fmtNum } from '../core/util.js';
import { suggest, detectPRs, checkBadges } from '../core/logic.js';
import { sid, getSess, planFor, chooseOption, availability, locationFor, locLabel, cardioMinutes, estimateA, lastReach, tempoUnlocked, programPctA, timelineA } from '../core/athletic.js';
import { kgToU, uToKg, wU, lU, cmToU, uToCm, fmtLen, loadStep } from '../core/units.js';
import { sfx } from '../audio/sfx.js';
import { h, icon, openSheet, toast, restStart, restStop, runSegments, countUp } from '../ui/kit.js';
import { openExercise, exerciseThumb } from '../ui/exercise-panel.js';
import { createRing } from '../three/scenes.js';

const RIR_OPTS = [0, 1, 2, 3, 4];
const app = (el, ...kids) => el.append(...kids.flat().filter((x) => x != null && x !== false));

function stepper({ value, step, min = 0, max = 999, label, onChange, unit }) {
  let cur = value;
  const input = h('input', { class: 'st-in', type: 'text', inputmode: 'decimal', 'aria-label': label, value: fmtNum(cur, 1) });
  const set = (v, silent) => { v = clamp(Math.round(v * 2) / 2, min, max); cur = v; input.value = fmtNum(cur, 1); if (!silent) onChange(cur); };
  input.addEventListener('focus', () => input.select());
  input.addEventListener('change', () => { const v = parseFloat(input.value.replace(',', '.')); set(Number.isNaN(v) ? cur : v); });
  return h('div', { class: 'stepper' },
    h('button', { class: 'st-btn', 'aria-label': `Less ${label}`, onclick: () => { sfx.tick(); set(cur - step); } }, icon('minus', 18)),
    h('div', { class: 'st-mid' }, input, unit && h('span', { class: 'st-unit' }, unit)),
    h('button', { class: 'st-btn', 'aria-label': `More ${label}`, onclick: () => { sfx.tick(); set(cur + step); } }, icon('plus', 18)));
}

const segSel = (opts, cur, onPick, cls = '') => {
  const wrap = h('div', { class: `seg ${cls}` });
  const draw = (v) => wrap.replaceChildren(...opts.map(([k, l]) => h('button', { class: `seg-btn${v === k ? ' on' : ''}`, 'aria-pressed': String(v === k), onclick: () => { sfx.tick(); onPick(k); draw(k); } }, l)));
  draw(cur);
  return wrap;
};

export function renderSession(root, w, day, opts = {}) {
  const id = sid(w, day);
  const plan = planFor(store.get(), w, day);
  const rec = () => store.get().sessions[id];
  const mut = (fn) => store.update((s) => {
    const se = (s.sessions[id] ||= { w, day, program: 'athletic-v1', date: today(), startedAt: Date.now(), slots: {} });
    fn(se, s);
  });
  const loc = () => rec()?.loc || locationFor(store.get(), today());
  const lighter = () => !!rec()?.lighter;

  const wrap = h('div', { class: 'workout session' });
  root.append(wrap);
  draw();

  function draw() {
    wrap.replaceChildren();
    const s = store.get();
    const r = rec();
    const done = !!r?.completedAt;
    const mins = estimateA(plan, s, { lighter: lighter() });
    const block = BLOCKS[plan.block];

    // header
    const locBtn = h('button', { class: 'chip-btn on loc-btn', onclick: pickLocation }, icon('dumbbell', 16), ` ${locLabel(loc())}`);
    app(wrap, h('header', { class: 'wk-head' },
      h('div', { class: 'eyebrow' }, `Week ${w} · ${block.name.split(' · ')[0]}${plan.light ? ' · Lighter week' : ''}`),
      h('h1', { class: 'display-xl' }, plan.title),
      h('p', { class: 'sub' }, plan.subtitle),
      h('div', { class: 'chips' }, h('span', { class: 'chip' }, `~${mins} min`), h('span', { class: 'chip' }, `Reps in reserve ${plan.slots.find((x) => x.rir && x.rir !== '—')?.rir || '2–3'}`), locBtn, done ? h('span', { class: 'chip good' }, 'Completed') : null)));
    app(wrap, h('div', { class: 'coach card flat' }, h('p', null, plan.coach)));

    // recovery-based lighter version
    const ci = s.checkins?.[today()];
    const suggestLight = ci && (ci.sleep < 7 || ci.soreness >= 4 || ci.energy <= 2);
    app(wrap, h('div', { class: `toggle-row lighter${suggestLight && !lighter() ? ' nudge' : ''}` },
      h('div', null, h('b', null, 'Lighter version'), h('span', { class: 'muted small' }, suggestLight ? 'Your check-in says you are not fully recovered. One fewer set, no max-effort jumps, shorter cardio.' : 'One fewer set per exercise, no max-effort jumps, shorter cardio.')),
      h('button', { class: 'switch', role: 'switch', 'aria-checked': String(lighter()), 'aria-label': 'Lighter version', onclick: () => { mut((se) => { se.lighter = !se.lighter; }); draw(); } }, h('i'))));

    const progFill = h('div', { class: 'prog-fill' });
    const progNum = h('span', { class: 'prog-num' });
    app(wrap, h('div', { class: 'prog-bar sticky', role: 'status' }, h('div', { class: 'prog-track' }, progFill), progNum));
    const refresh = () => { const { a, b } = totals(); progNum.textContent = `${a}/${b}`; progFill.style.transform = `scaleX(${b ? a / b : 0})`; };

    let n = 1;
    const section = (title, ...kids) => h('section', { class: 'sec' }, h('div', { class: 'sec-head' }, h('span', { class: 'sec-n' }, String(n++).padStart(2, '0')), h('h2', null, title)), ...kids);
    const listOf = (items, field, label) => {
      const btn = h('button', { class: 'check-row', 'aria-pressed': String(!!r?.[field]), onclick: () => { const v = btn.getAttribute('aria-pressed') !== 'true'; btn.setAttribute('aria-pressed', String(v)); v ? sfx.set(0) : sfx.unset(); mut((se) => { se[field] = v; }); refresh(); } }, h('span', { class: 'box' }, icon('check', 18)), h('span', null, label));
      return [h('ul', { class: 'drill-list' }, items.map(([ex, dose]) => h('li', null, h('button', { class: 'drill', onclick: () => openExercise(ex, { dose }) }, exerciseThumb(ex), h('div', null, h('b', null, exercises[ex]?.name || ex), h('span', { class: 'muted small' }, dose)), icon('info', 18))))), btn];
    };

    app(wrap, section('Warm-up · 8 min', ...listOf(plan.warmup, 'warmupDone', 'Warm-up done')));
    const train = section('Training');
    for (const sl of plan.slots) app(train, slotCard(sl, refresh));
    app(wrap, train);
    const cdTimer = h('button', { class: 'btn', onclick: () => { sfx.unlock(); runSegments('Cool-down', plan.cooldown.flatMap(([ex, dose]) => { const ex2 = exercises[ex]; const sides = /each side/.test(dose) ? 2 : 1; const secs = parseInt(dose, 10) || 30; return Array.from({ length: sides }, (_, i) => ({ label: ex2.name, sec: secs, kind: 'hold', round: sides === 2 ? (i ? 'Other side' : 'First side') : '', sub: ex2.cues[0] })); }), { onDone: () => { mut((se) => { se.cooldownDone = true; }); draw(); } }); } }, icon('stretch', 18), ' Guided stretch');
    app(wrap, section('Cool-down · 4 min', ...listOf(plan.cooldown, 'cooldownDone', 'Cool-down done'), cdTimer));

    app(wrap, h('div', { class: 'finish-area' }, done ? h('p', { class: 'muted center' }, `Finished ${fmtDay(r.date)}. Nice work.`) : [h('button', { class: 'btn primary big', onclick: finish }, 'Finish session'), h('p', { class: 'muted center small' }, 'You can finish with things left undone.')]));
    refresh();
  }

  function totals() {
    const r = rec(); let a = 0, b = 0;
    for (const sl of plan.slots) {
      if (sl.optional && !r?.slots?.[sl.slot]) continue;
      const d = r?.slots?.[sl.slot];
      if (sl.kind === 'lift' || sl.kind === 'jump') { const n = Math.max(1, sl.sets - (lighter() ? 1 : 0)); b += n; a += Math.min(n, (d?.sets || []).filter((x) => x.done).length); }
      else { b += 1; a += d?.done ? 1 : 0; }
    }
    return { a, b };
  }

  function pickLocation() {
    const sh = openSheet('Where are you training?', [
      h('p', { class: 'muted' }, 'Exercises switch to versions your location has. Anything you already logged stays.'),
      ...LOCATIONS.map((l) => h('button', { class: `swap-item${loc() === l.id ? ' on' : ''}`, onclick: () => { mut((se) => { se.loc = l.id; }); sh.close(); draw(); } }, h('b', null, l.label), h('span', { class: 'muted small' }, l.note))),
    ]);
  }

  // ── cards ─────────────────────────────────────────────────────────────────
  function slotCard(sl, refresh) {
    if (sl.kind === 'jumptest') return jumpTestCard(sl, refresh);
    if (sl.kind === 'cardio') return cardioCard(sl, refresh);
    return liftCard(sl, refresh);
  }

  function chosen(sl) {
    const d = rec()?.slots?.[sl.slot];
    return d?.ex || chooseOption(store.get(), loc(), sl.options);
  }

  function liftCard(sl, refresh) {
    const s = store.get();
    const exId = chosen(sl);
    const ex = exercises[exId];
    const isJump = sl.kind === 'jump';
    const nSets = Math.max(1, sl.sets - (lighter() ? 1 : 0)) - (lighter() && sl.max ? Math.max(0, sl.sets - 1) : 0);
    const card = h('article', { class: `card ex${sl.optional ? ' optional' : ''}` });
    if (sl.optional && !rec()?.slots?.[sl.slot]) {
      app(card, h('div', { class: 'ex-title' }, exerciseThumb(exId), h('h3', null, ex.name), h('span', { class: 'chip' }, 'Optional')), h('p', { class: 'muted small' }, sl.note), h('button', { class: 'btn small', onclick: () => { mut((se) => { se.slots[sl.slot] = { ex: exId, sets: [] }; }); draw(); } }, 'Add it'));
      return card;
    }
    if (lighter() && sl.max) {
      app(card, h('div', { class: 'ex-title' }, exerciseThumb(exId), h('h3', null, ex.name)), h('p', { class: 'muted' }, 'Skipped in the lighter version. Landing practice is enough today.'));
      return card;
    }
    const st = availability(s, loc(), exId);
    const unit = ex.mode === 'time' ? 's' : isJump ? 'jumps' : 'reps';
    const showW = ex.mode === 'kg' || ex.optionalWeight;
    const sg = isJump ? null : suggest(s, exId, { reps: sl.reps, sets: sl.sets }, plan.light);
    const saved = rec()?.slots?.[sl.slot];
    let sets = saved?.ex === exId && saved.sets?.length ? saved.sets.map((x) => ({ ...x })) : Array.from({ length: nSets }, () => ({ kg: sg?.kg ?? 0, reps: isJump ? sl.reps[0] : sg?.reps ?? sl.reps[0], done: false }));
    while (sets.length < nSets) sets.push({ ...sets[sets.length - 1], done: false });
    const persist = () => mut((se) => { se.slots[sl.slot] = { ...(se.slots[sl.slot] || {}), ex: exId, sets: sets.map((x) => ({ ...x })) }; });
    const ctx = { loc: loc(), options: sl.options, onSwap: (a) => { if (sets.some((x) => x.done)) { toast('Untick your logged sets first.'); return; } mut((se) => { se.slots[sl.slot] = { ex: a, sets: [] }; }); draw(); } };
    const rir = sl.rir && sl.rir !== '—' ? ` · ${sl.rir} reps in reserve` : '';
    const range = sl.reps[0] === sl.reps[1] ? sl.reps[0] : `${sl.reps[0]}–${sl.reps[1]}`;
    app(card, 
      h('div', { class: 'ex-title' },
        sl.pair ? h('span', { class: 'ss-tag' }, sl.pair) : null,
        h('button', { class: 'ex-name', onclick: () => openExercise(exId, ctx) }, exerciseThumb(exId), h('h3', null, ex.name)),
        h('div', { class: 'ex-actions' },
          h('button', { class: 'icon-btn', 'aria-label': `How to do ${ex.name}`, onclick: () => openExercise(exId, ctx) }, icon('info', 20)),
          sl.options.length > 1 ? h('button', { class: 'icon-btn', 'aria-label': 'Alternatives', onclick: () => openExercise(exId, ctx) }, icon('swap', 20)) : null)),
      h('div', { class: 'target' }, h('b', null, `${nSets} × ${range}`), ` ${unit === 's' ? 'seconds' : unit}${sl.perSide ? ' each side' : ''}`, sl.rest ? ` · rest ${sl.rest >= 90 ? `${fmtNum(sl.rest / 60, 1)} min` : `${sl.rest} s`}` : '', rir),
      st === 'unknown' ? h('p', { class: 'eq-note' }, `Not sure ${locLabel(loc())} has this? Tap the swap button for alternatives.`) : null,
      sl.note ? h('p', { class: 'muted small' }, sl.note) : null,
      sg ? h('p', { class: `sug ${sg.action}` }, sg.reason) : null);
    const box = h('div', { class: 'sets' });
    const drawSets = () => {
      box.replaceChildren(h('div', { class: `set-row hdr${showW ? '' : ' now'}` }, h('span', null, 'Set'), showW ? h('span', null, `${wU()}${ex.each ? ' each' : ''}`) : h('span'), h('span', null, unit === 's' ? 'seconds' : unit), h('span')));
      sets.forEach((x, k) => {
        const row = h('div', { class: `set-row${x.done ? ' done' : ''}` });
        const wSt = showW ? stepper({ value: Number(kgToU(x.kg || 0).toFixed(1)), step: loadStep(ex), label: `set ${k + 1} weight`, onChange: (v) => { x.kg = uToKg(v); persist(); } }) : h('div', { class: 'st-na' }, isJump ? '—' : 'BW');
        const rSt = stepper({ value: x.reps, step: ex.mode === 'time' ? 5 : 1, label: `set ${k + 1} ${unit}`, onChange: (v) => { x.reps = v; persist(); } });
        const chk = h('button', { class: 'chk', 'aria-label': `Set ${k + 1} done`, 'aria-pressed': String(x.done), onclick: () => {
          x.done = !x.done;
          if (x.done) { if (x.rir == null && !isJump && sl.rir !== '—') x.rir = parseInt(sl.rir, 10) || 2; sfx.set(k); persist(); if (sl.rest) restStart(sl.rest); }
          else { sfx.unset(); persist(); }
          drawSets(); refresh();
        } }, icon('check', 22));
        row.append(h('span', { class: 'set-n' }, String(k + 1)), wSt, rSt, chk);
        app(box, row);
        if (x.done && !isJump && sl.rir !== '—') {
          app(box, h('div', { class: 'rir-row' }, h('span', { class: 'muted small' }, 'Reps left in the tank'), segSel(RIR_OPTS.map((v) => [v, v === 4 ? '4+' : String(v)]), x.rir, (v) => { x.rir = v; persist(); }, 'rir')));
        }
      });
      if (isJump && sets.some((x) => x.done)) {
        const cur = rec()?.slots?.[sl.slot]?.landing;
        app(box, h('div', { class: 'rir-row' }, h('span', { class: 'muted small' }, 'Were your landings quiet, knees over toes, held 2 s?'), segSel([['clean', 'Clean'], ['notyet', 'Not yet']], cur, (v) => { mut((se) => { se.slots[sl.slot] = { ...(se.slots[sl.slot] || {}), landing: v }; }); })));
      }
    };
    drawSets();
    app(card, box);
    return card;
  }

  function jumpTestCard(sl, refresh) {
    const saved = rec()?.slots?.[sl.slot]?.test;
    let reach = saved?.reach ?? lastReach(store.get());
    const touches = saved?.touches?.slice() || Array(sl.attempts).fill(0);
    const out = h('div', { class: 'jt-best' });
    const calc = () => { const best = Math.max(0, ...touches); const j = reach && best ? best - reach : 0; out.replaceChildren(h('span', { class: 'big-num' }, j > 0 ? fmtNum(cmToU(j), 1) : '–'), h('span', { class: 'muted' }, `${lU()} jump (best touch − reach)`)); return j; };
    const inp = (v, label, on) => { const i = h('input', { class: 'jt-in', type: 'text', inputmode: 'decimal', placeholder: lU(), 'aria-label': label, value: v ? String(Number(cmToU(v).toFixed(1))) : '' }); i.addEventListener('input', () => { on(uToCm(parseFloat(i.value.replace(',', '.')) || 0)); calc(); }); return i; };
    const card = h('article', { class: 'card ex' },
      h('div', { class: 'ex-title' }, h('span', { class: 'ss-tag' }, 'TEST'), h('button', { class: 'ex-name', onclick: () => openExercise('jump-test') }, exerciseThumb('jump-test'), h('h3', null, 'Vertical jump test')), h('button', { class: 'icon-btn', 'aria-label': 'How to test', onclick: () => openExercise('jump-test') }, icon('info', 20))),
      h('p', { class: 'muted small' }, 'Measure from the floor. Reach: flat-footed, arm straight up. Then three jump touches with 45 s rest.'),
      h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, `Standing reach (${lU()})`), inp(reach, 'Standing reach', (v) => { reach = v; })),
      h('div', { class: 'eyebrow' }, `Jump touch heights (${lU()})`),
      h('div', { class: 'jt-grid' }, touches.map((t, k) => inp(t, `Touch ${k + 1}`, (v) => { touches[k] = v; }))),
      out,
      h('button', { class: 'btn primary', onclick: () => {
        const j = calc();
        if (!reach || j <= 0) { toast('Enter your reach and at least one touch higher than it.'); return; }
        const best = Math.max(...touches);
        store.update((s) => {
          s.jumpTests = (s.jumpTests || []).filter((t) => t.week !== w);
          s.jumpTests.push({ date: today(), week: w, reach, touches: touches.slice(), jump: j });
          const se = (s.sessions[id] ||= { w, day, program: 'athletic-v1', date: today(), startedAt: Date.now(), slots: {} });
          se.slots[sl.slot] = { ex: 'jump-test', test: { reach, touches: touches.slice(), best, jump: j }, done: true };
        });
        sfx.set(3); refresh();
        const first = (store.get().jumpTests || []).filter((t) => t.week !== w).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
        toast(first ? `Saved: ${fmtLen(j)} (${j >= first.jump ? '+' : '−'}${fmtLen(Math.abs(j - first.jump))} vs your first test)` : `Saved: ${fmtLen(j)}. That's your baseline.`, 3500);
      } }, 'Save test'));
    calc();
    return card;
  }

  function cardioCard(sl, refresh) {
    const s = store.get();
    const saved = rec()?.slots?.[sl.slot];
    const c = { ...(saved?.cardio || {}) };
    const target = Math.max(8, cardioMinutes(s, w, day) - (lighter() ? 5 : 0));
    const mode = c.mode || chooseOption(s, loc(), sl.options);
    c.mode = mode; c.minutes ??= target;
    const tempo = day === 'upperB' && !sl.check && tempoUnlocked(s);
    const save = (patch, toastMsg) => { Object.assign(c, patch); mut((se) => { se.slots[sl.slot] = { ...(se.slots[sl.slot] || {}), ex: c.mode, cardio: { ...c } }; }); if (toastMsg) toast(toastMsg); };
    const modes = h('div', { class: 'lift-chips wrapchips' }, sl.options.map((o) => h('button', { class: `chip-btn${o === mode ? ' on' : ''}`, onclick: () => { save({ mode: o }); draw(); } }, exercises[o].name.replace('Treadmill incline walk', 'Incline walk').replace('Stationary bike', 'Bike'))));
    const minIn = h('input', { class: 'num-in', type: 'text', inputmode: 'numeric', 'aria-label': 'Minutes done', value: String(c.minutes) });
    minIn.addEventListener('change', () => save({ minutes: parseInt(minIn.value, 10) || 0 }));
    const doneBtn = h('button', { class: 'check-row', 'aria-pressed': String(!!saved?.done), onclick: () => { const v = doneBtn.getAttribute('aria-pressed') !== 'true'; doneBtn.setAttribute('aria-pressed', String(v)); v ? sfx.set(2) : sfx.unset(); save({ minutes: parseInt(minIn.value, 10) || target }); mut((se) => { se.slots[sl.slot].done = v; }); refresh(); } }, h('span', { class: 'box' }, icon('check', 18)), h('span', null, 'Cardio done'));
    const card = h('article', { class: 'card ex cardio' },
      h('div', { class: 'ex-title' }, h('button', { class: 'ex-name', onclick: () => openExercise(mode, { loc: loc(), options: sl.options }) }, exerciseThumb(mode), h('h3', null, sl.check ? 'Bike check + easy cardio' : 'Easy cardio')), h('span', { class: 'fin-min' }, `${target} min`)),
      sl.check ? h('p', { class: 'muted small' }, 'Every 4 weeks: ride 10 minutes at the same resistance level as last time, at a pace where you can just about talk. Note the distance. Then ride easy for the rest.') : h('p', { class: 'muted small' }, 'Easy pace: you can speak in full sentences. It grows a little each week only while it still feels easy.'),
      modes,
      h('div', { class: 'row-actions' }, h('button', { class: 'btn primary', onclick: () => { sfx.unlock(); runSegments('Easy cardio', [{ label: exercises[c.mode].name, sec: target * 60, kind: 'hold', sub: 'Talk test: you can say full sentences' }], { onDone: () => { save({ minutes: target }, 'Cardio logged'); minIn.value = String(target); } }); } }, icon('timer', 18), ' Start timer')),
      h('div', { class: 'ci-row' }, h('div', { class: 'ci-label' }, h('b', null, 'Minutes done')), minIn, h('span')),
      sl.check ? h('div', { class: 'three two' },
        h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Resistance level'), (() => { const i = h('input', { class: 'txt-in', type: 'text', inputmode: 'numeric', value: c.level ?? '' }); i.addEventListener('change', () => save({ level: i.value })); return i; })()),
        h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Distance in 10 min'), (() => { const i = h('input', { class: 'txt-in', type: 'text', inputmode: 'decimal', placeholder: 'e.g. 3.1', value: c.distance ?? '' }); i.addEventListener('change', () => save({ distance: i.value })); return i; })())) : null,
      h('div', { class: 'rir-row' }, h('span', { class: 'muted small' }, 'Could you talk in full sentences?'), segSel([['yes', 'Yes'], ['no', 'Not really']], c.talk, (v) => save({ talk: v }))),
      tempo ? h('p', { class: 'muted small' }, 'Unlocked: you can swap today for steady-hard intervals (3 × 4 min where you can only manage short phrases, 2 min easy between). Only if you want to.') : null,
      doneBtn);
    return card;
  }

  // ── finish ────────────────────────────────────────────────────────────────
  function finish() {
    const { a } = totals();
    if (!a) { toast('Log at least one thing first.'); return; }
    const before = programPctA(store.get());
    let prs = [], fresh = [], sets = 0;
    store.update((s) => {
      const se = (s.sessions[id] ||= { w, day, program: 'athletic-v1', date: today(), startedAt: Date.now(), slots: {} });
      se.completedAt = Date.now();
      se.date = today();
      Object.values(se.slots).forEach((x) => (x.sets || []).forEach((y) => { if (y.done) sets++; }));
      prs = detectPRs(s, se);
      prs.forEach((p) => s.prLog.push({ date: today(), ...p }));
      se.summary = { sets, prs: prs.length, minutes: Math.max(1, Math.round((Date.now() - (se.startedAt || Date.now())) / 60000)) };
      fresh = checkBadges(s);
    });
    restStop();
    sfx.done();
    complete(before, programPctA(store.get()), sets, prs, fresh);
  }

  function complete(before, after, sets, prs, fresh) {
    const ringBox = h('div', { class: 'cel-ring' });
    const next = timelineA(store.get()).find((e) => !e.done);
    const overlay = h('div', { class: 'celebrate', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Session complete' },
      h('div', { class: 'eyebrow center' }, `Week ${w} · ${plan.title}`),
      h('h1', { class: 'display-xl center' }, 'Session done'),
      ringBox,
      h('div', { class: 'cel-stats' },
        h('div', { class: 'cel-stat' }, h('span', { class: 'big-num', dataset: { to: sets } }, '0'), h('span', { class: 'muted' }, 'sets')),
        h('div', { class: 'cel-stat' }, h('span', { class: 'big-num', dataset: { to: Math.round(after * 48) } }, '0'), h('span', { class: 'muted' }, 'of 48 sessions')),
        h('div', { class: 'cel-stat' }, h('span', { class: 'big-num', dataset: { to: prs.length } }, '0'), h('span', { class: 'muted' }, 'personal bests'))),
      prs.length ? h('div', { class: 'cel-pr' }, h('b', null, 'New best'), h('span', null, prs.map((p) => exercises[p.ex].name).join(' · '))) : null,
      fresh.length ? h('div', { class: 'cel-badges' }, h('span', { class: 'eyebrow' }, 'Milestone'), fresh.map((b) => h('span', { class: 'badge-chip' }, h('span', { class: 'bg-glyph' }, b.glyph), h('span', null, b.name)))) : null,
      next ? h('p', { class: 'center muted' }, `Next: ${planFor(store.get(), next.w, next.day).title} on ${fmtDay(next.date, { weekday: 'long', day: 'numeric', month: 'short' })}. Do your 8-minute mobility on the days in between.`) : null,
      h('button', { class: 'btn primary big', onclick: () => { ring?.dispose(); overlay.remove(); document.body.classList.remove('no-scroll'); location.hash = '#/today'; dispatchEvent(new HashChangeEvent('hashchange')); } }, 'Done'));
    document.body.append(overlay);
    document.body.classList.add('no-scroll');
    let ring;
    requestAnimationFrame(() => {
      overlay.classList.add('in');
      ring = createRing(ringBox, { progress: before, weeks: Array.from({ length: 12 }, (_, i) => (i + 1 < w ? 'done' : i + 1 === w ? 'current' : '')) });
      app(ringBox, h('div', { class: 'ring-center' }, h('span', { class: 'big-num' }, `${Math.round(after * 100)}%`), h('span', { class: 'muted small' }, 'of the plan')));
      setTimeout(() => { ring.setProgress(after); ring.celebrate(); }, 300);
      overlay.querySelectorAll('[data-to]').forEach((el) => countUp(el, Number(el.dataset.to), 800));
      if (fresh.length) setTimeout(() => sfx.badge(), 900);
    });
  }
}
