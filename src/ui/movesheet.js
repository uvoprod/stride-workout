// "Move this session to another day" — one-off, this week only. The usual days stay as they are.
import * as store from '../core/store.js';
import { getWeek } from '../config/weeks/index.js';
import { fmtDay, today } from '../core/dates.js';
import { isDone, moveSession, sessionId, weekPlan } from '../core/schedule.js';
import { h, openSheet, toast } from './kit.js';
import { sfx } from '../audio/sfx.js';

export function openMoveSheet(w, key, after) {
  const state = store.get();
  const wk = getWeek(w);
  const plan = weekPlan(state, w);
  const from = plan.find((e) => e.key === key)?.date;
  const now = today();
  const list = h('div', { class: 'move-list' }, plan.map((e) => {
    const here = e.date === from;
    const other = e.key && e.key !== key ? wk.days[e.key].title : null;
    const otherDone = e.key && isDone(state, w, e.key);
    return h('button', {
      class: `move-day${here ? ' here' : ''}`, disabled: here || otherDone,
      onclick: () => {
        store.update((s) => moveSession(s, w, key, e.date));
        sfx.set(1); sheet.close();
        toast(`${wk.days[key].title} moved to ${fmtDay(e.date, { weekday: 'long' })}${other ? `, ${other} swapped to ${fmtDay(from, { weekday: 'long' })}` : ''}`, 3500);
        after ? after() : dispatchEvent(new HashChangeEvent('hashchange'));
      },
    },
    h('div', null, h('b', null, fmtDay(e.date, { weekday: 'long' })), h('span', { class: 'muted small' }, `${fmtDay(e.date, { day: 'numeric', month: 'short' })}${e.date === now ? ' · today' : ''}`)),
    h('span', { class: 'muted small' }, here ? 'Current day' : otherDone ? `${other} (done)` : other ? `Swap with ${other}` : 'Rest day'));
  }));
  const moved = Object.keys(state.reschedule || {}).some((k) => k.startsWith(`${w}-`));
  const sheet = openSheet(`Move ${wk.days[key].title}`, [
    h('p', { class: 'muted' }, 'Pick a day this week. If another session is on that day, they swap. Your usual training days do not change.'),
    list,
    moved ? h('button', { class: 'link-btn', onclick: () => {
      store.update((s) => { for (const k of Object.keys(s.reschedule || {})) if (k.startsWith(`${w}-`)) delete s.reschedule[k]; });
      sheet.close(); toast('Week reset to your usual days');
      after ? after() : dispatchEvent(new HashChangeEvent('hashchange'));
    } }, 'Reset this week to my usual days') : null,
  ]);
  void sessionId;
}
