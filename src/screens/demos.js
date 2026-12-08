// Exercise library: every demo, grouped and searchable. Tap one for the full panel.
// #/demos/review shows key frames of every demo side by side (for checking accuracy).
import { demos } from '../demo/library.js';
import { renderPose } from '../demo/render.js';
import { keyPoses } from '../demo/rig.js';
import { exercises } from '../config/exercises.js';
import { WARMUPS, COOLDOWNS, MOBILITY, buildSession } from '../config/program.js';
import { h } from '../ui/kit.js';
import { openExercise, exerciseThumb } from '../ui/exercise-panel.js';

function groups() {
  const prog = new Set();
  for (let w = 1; w <= 12; w += 4) for (const d of ['lowerA', 'upperA', 'lowerB', 'upperB']) for (const sl of buildSession(w, d, { jumpLevel: 3 }).slots) sl.options.forEach((o) => prog.add(o));
  ['kb-swing', 'split-squat', 'broad-jump'].forEach((x) => prog.add(x));
  const byMode = (m) => [...prog].filter((id) => exercises[id] && m(exercises[id], id));
  const warm = [...new Set([...WARMUPS.lower, ...WARMUPS.upper].map(([id]) => id))].filter((id) => !['bike'].includes(id));
  const cool = [...new Set([...COOLDOWNS.lower, ...COOLDOWNS.upper].map(([id]) => id)), 'childs-pose', 'quad-stretch', 'figure4-stretch'];
  return [
    ['Jumps & landings', byMode((e) => ['jump', 'jumptest'].includes(e.mode))],
    ['Lower body', byMode((e, id) => e.mode !== 'jump' && e.mode !== 'jumptest' && e.mode !== 'cardio' && /quad|glute|ham|calv|hip|grip/i.test(e.muscle) && !/core|abs|oblique/i.test(e.muscle))],
    ['Upper body', byMode((e) => /chest|back|shoulder|delt|tricep|bicep|lats/i.test(e.muscle) && e.mode !== 'cardio')],
    ['Core', byMode((e) => /core|abs|oblique/i.test(e.muscle))],
    ['Cardio', ['bike', 'treadmill-walk', 'stairmaster', 'brisk-walk']],
    ['Warm-up', warm],
    ['Daily mobility', MOBILITY.map(([id]) => id)],
    ['Stretches', [...new Set(cool)]],
  ];
}

export function renderDemos(root, mode) {
  const wrap = h('div', { class: 'screen demos' }, h('header', { class: 'top' }, h('div', { class: 'eyebrow' }, 'Exercise library'), h('h1', { class: 'display-l' }, 'How to do it')));
  root.append(wrap);
  if (mode === 'review') {
    for (const id of Object.keys(demos)) {
      const grid = h('div', { class: 'review-grid' });
      grid.innerHTML = keyPoses(demos[id]).map((p) => renderPose(demos[id], p)).join('');
      wrap.append(h('div', { class: 'review-row' }, h('b', null, id), grid));
    }
    return;
  }
  const q = h('input', { class: 'txt-in', type: 'search', placeholder: 'Search exercises', 'aria-label': 'Search exercises' });
  const list = h('div');
  const paint = () => {
    const term = q.value.trim().toLowerCase();
    list.replaceChildren(...groups().map(([title, ids]) => {
      const hits = ids.filter((id) => exercises[id] && (!term || exercises[id].name.toLowerCase().includes(term) || (exercises[id].muscle || '').toLowerCase().includes(term)));
      if (!hits.length) return null;
      return h('section', { class: 'lib-group' }, h('div', { class: 'sec-head' }, h('h2', null, title), h('span', { class: 'muted small' }, String(hits.length))),
        h('div', { class: 'lib-grid' }, hits.map((id) => h('button', { class: 'lib-item', onclick: () => openExercise(id, { options: exercises[id].swaps?.length ? [id, ...exercises[id].swaps.filter((x) => exercises[x])] : [] }) }, exerciseThumb(id), h('b', null, exercises[id].name), h('span', { class: 'muted small' }, exercises[id].muscle)))));
    }).filter(Boolean));
  };
  q.addEventListener('input', paint);
  wrap.append(q, list);
  paint();
}
