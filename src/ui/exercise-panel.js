// Compact exercise panel: animated demo, cues, mistakes, alternatives. Opens over the workout,
// so logged sets, inputs and the rest timer stay exactly as they are.
import * as store from '../core/store.js';
import { exercises } from '../config/exercises.js';
import { demos } from '../demo/library.js';
import { createPlayer, thumb } from '../demo/player.js';
import { availability, locLabel } from '../core/athletic.js';
import { h, openSheet } from './kit.js';

export const demoFor = (id) => demos[exercises[id]?.demo || id] || null;

const AVAIL = { yes: ['Here', 'good'], unknown: ['Check it’s there', ''], no: ['Not here', 'warn'] };

export function exerciseThumb(id) {
  const spec = demoFor(id);
  const el = h('span', { class: 'ex-thumb', 'aria-hidden': 'true' });
  if (spec) el.innerHTML = thumb(spec, '');
  return el;
}

/** ctx: { loc, options: [ids], current, onSwap(id), dose } */
export function openExercise(id, ctx = {}) {
  const ex = exercises[id];
  if (!ex) return;
  const spec = demoFor(id);
  const player = spec ? createPlayer(spec, { label: ex.name }) : null;
  const s = store.get();
  const alts = (ctx.options || []).filter((o) => o !== id);
  const body = [
    player ? player.el : h('p', { class: 'muted' }, 'No animation for this one yet: follow the cues below.'),
    h('div', { class: 'xp-meta' }, h('span', { class: 'chip' }, ex.muscle), ctx.dose ? h('span', { class: 'chip accent' }, ctx.dose) : null, ex.perSide ? h('span', { class: 'chip' }, 'Each side') : null),
    h('div', { class: 'xp-sec' }, h('div', { class: 'eyebrow' }, 'How to do it'), h('ol', { class: 'xp-list' }, (ex.cues || []).map((c) => h('li', null, c)))),
    ex.mistakes?.length ? h('div', { class: 'xp-sec' }, h('div', { class: 'eyebrow' }, 'Common mistakes'), h('ul', { class: 'xp-list bad' }, ex.mistakes.map((c) => h('li', null, c)))) : null,
  ];
  if (alts.length) {
    body.push(h('div', { class: 'xp-sec' }, h('div', { class: 'eyebrow' }, ctx.loc ? `Alternatives at ${locLabel(ctx.loc)}` : 'Alternatives'),
      h('div', { class: 'xp-alts' }, alts.map((a) => {
        const st = ctx.loc ? availability(s, ctx.loc, a) : 'yes';
        const [lbl, tone] = AVAIL[st];
        return h('div', { class: 'xp-alt' }, exerciseThumb(a),
          h('div', { class: 'xp-alt-txt' }, h('b', null, exercises[a].name), ctx.loc ? h('span', { class: `chip ${tone}` }, lbl) : null),
          h('div', { class: 'xp-alt-act' },
            h('button', { class: 'btn small ghost', onclick: () => { sheet.close(); setTimeout(() => openExercise(a, ctx), 280); } }, 'View'),
            ctx.onSwap ? h('button', { class: 'btn small', onclick: () => { ctx.onSwap(a); sheet.close(); } }, 'Use') : null));
      }))));
  }
  const sheet = openSheet(ex.name, body, { onClose: () => player?.destroy() });
  sheet.sheet.classList.add('xp');
  return sheet;
}
