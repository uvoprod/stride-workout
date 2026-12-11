// Shared jump-test form (used in sessions on test weeks and on the Jump dashboard).
import * as store from '../core/store.js';
import { today } from '../core/dates.js';
import { fmtNum } from '../core/util.js';
import { lastReach, jumpTests } from '../core/athletic.js';
import { parseLen, fmtFtIn, fmtLen, lU, imperial } from '../core/units.js';
import { h, toast } from './kit.js';
import { sfx } from '../audio/sfx.js';

const ROWS = { standing: [['standing', 'Standing (no step)']], approach: [['approach2', 'Two-foot approach'], ['approach1', 'One-foot approach']] };
const ph = () => (imperial() ? `e.g. 9'11"` : 'cm');

/** kind: 'standing' | 'approach'. onSaved(entries) is called after saving. week: programme week or 0. */
export function jumpTestForm({ kind, attempts = 3, week = 0, onSaved, saved }) {
  let reach = saved?.reach ?? lastReach(store.get());
  const rows = ROWS[kind].map(([type, label]) => ({ type, label, touches: saved?.[type]?.touches?.slice() || Array(attempts).fill(null) }));
  const out = h('div', { class: 'jt-results' });
  const calc = () => {
    out.replaceChildren(...rows.map((r) => {
      const best = Math.max(0, ...r.touches.filter(Boolean));
      const j = reach && best > reach ? best - reach : null;
      return h('div', { class: 'jt-best' }, h('span', { class: 'big-num' }, j ? fmtNum(imperial() ? j / 2.54 : j, 1) : '–'), h('span', { class: 'muted' }, `${lU()} · ${r.label}${best ? ` · touch ${fmtFtIn(best)}` : ''}`));
    }));
  };
  const inp = (v, label, on) => {
    const i = h('input', { class: 'jt-in', type: 'text', inputmode: imperial() ? 'text' : 'decimal', placeholder: ph(), 'aria-label': label, value: v ? fmtFtIn(v).replace(' cm', '') : '' });
    i.addEventListener('change', () => { const c = parseLen(i.value); on(c); if (c) i.value = fmtFtIn(c).replace(' cm', ''); calc(); });
    return i;
  };
  const save = () => {
    if (!reach) { toast('Enter your standing reach first.'); return; }
    const entries = rows.map((r) => {
      const t = r.touches.filter(Boolean);
      const best = t.length ? Math.max(...t) : 0;
      return best > reach ? { date: today(), week, type: r.type, reach, touches: t, jump: best - reach } : null;
    }).filter(Boolean);
    if (!entries.length) { toast('Enter at least one touch higher than your reach.'); return; }
    store.update((s) => {
      s.jumpTests = (s.jumpTests || []).filter((t) => !(week && t.week === week && entries.some((e) => e.type === (t.type || 'standing'))));
      s.jumpTests.push(...entries);
      s.jumpProfile = { ...(s.jumpProfile || {}), reach, date: today() };
    });
    sfx.set(3);
    const msg = entries.map((e) => {
      const first = jumpTests(store.get(), e.type)[0];
      const d = first && first !== e && first.date !== e.date ? e.jump - first.jump : null;
      return `${ROWS[kind].find(([t]) => t === e.type)[1]}: ${fmtLen(e.jump)}${d != null ? ` (${d >= 0 ? '+' : '−'}${fmtLen(Math.abs(d))})` : ''}`;
    }).join(' · ');
    toast(`Saved. ${msg}`, 4000);
    onSaved?.(entries);
  };
  calc();
  return h('div', { class: 'jt-form' },
    h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Standing reach (flat-footed, arm straight up)'), inp(reach, 'Standing reach', (v) => { reach = v; })),
    ...rows.map((r) => h('div', { class: 'field' }, h('span', { class: 'eyebrow' }, `${r.label}: touch heights`), h('div', { class: 'jt-grid' }, r.touches.map((t, k) => inp(t, `${r.label} touch ${k + 1}`, (v) => { r.touches[k] = v; }))))),
    out,
    h('button', { class: 'btn primary', onclick: save }, 'Save test'));
}
