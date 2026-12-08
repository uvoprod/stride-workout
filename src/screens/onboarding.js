import * as store from '../core/store.js';
import { WEEKDAYS, today } from '../core/dates.js';
import { h, openSheet, toast } from '../ui/kit.js';
import { sfx } from '../audio/sfx.js';
import { theme } from '../config/theme.js';
import { connectForm } from '../ui/syncview.js';
import { DEFAULT_DAYS, PROGRAM_ID } from '../config/program.js';

const ORDER_WD = [1, 2, 3, 4, 5, 6, 0];

export function renderOnboarding(root, done) {
  const sel = DEFAULT_DAYS.slice();
  const name = h('input', { class: 'txt-in', type: 'text', placeholder: 'Your name (optional)', 'aria-label': 'Name' });
  const days = h('div', { class: 'wd-pick' });
  const draw = () => days.replaceChildren(...ORDER_WD.map((d) => h('button', { class: `wd${sel.includes(d) ? ' core' : ''}`, 'aria-pressed': String(sel.includes(d)), onclick: () => {
    const i = sel.indexOf(d);
    if (i >= 0) sel.splice(i, 1); else if (sel.length < 4) sel.push(d); else toast('Pick exactly 4 days. Turn one off first.');
    draw();
  } }, WEEKDAYS[d])));
  draw();
  const screen = h('div', { class: 'onboard' },
    h('div', { class: 'ob-brand' }, theme.brand),
    h('h1', { class: 'display-xl' }, '12 weeks.', h('br'), 'Stronger, fitter,', h('br'), 'higher jump.'),
    h('p', { class: 'muted' }, 'Athletic Base: four sessions a week (upper and lower body, twice each), short easy cardio, low-volume jump training and 8 minutes of daily mobility. Every exercise has an animated demo.'),
    h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Name'), name),
    h('div', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Your 4 training days'), days, h('p', { class: 'muted small' }, 'Sessions alternate lower and upper body, so back-to-back days are fine. Missed sessions wait for your next training day.')),
    h('div', { class: 'note-card' }, h('b', null, 'Already using Stride on another device?'), h('span', null, ' Connect sync and your stats come straight over.'),
      h('button', { class: 'link-btn', onclick: () => {
        const sh = openSheet('Connect sync', [connectForm(() => { sh.close(); if (store.get().profile) { screen.remove(); done(); } })]);
      } }, 'Connect sync instead')),
    h('button', { class: 'btn primary big', onclick: () => {
      if (sel.length !== 4) { toast('Pick exactly 4 training days.'); return; }
      sfx.unlock(); sfx.set(3);
      const days4 = ORDER_WD.filter((d) => sel.includes(d));
      store.update((s) => {
        s.profile = { name: name.value.trim(), startDate: today(), startWeight: null, trainDays: [1, 3, 5], optionalDay: null };
        s.program = { id: PROGRAM_ID, start: today(), days: days4, locs: Object.fromEntries(days4.map((d) => [d, 'goodlife'])) };
      });
      screen.remove();
      done();
    } }, 'Start'));
  root.append(screen);
}
