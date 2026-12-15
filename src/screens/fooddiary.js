// Food diary: shows what Claude logged from chat. Numbers for awareness; the only goal is protein.
import * as store from '../core/store.js';
import { addDays, fmtDay, fmtShort, today } from '../core/dates.js';
import { dayItems, dayTotals, removeItem } from '../core/food.js';
import { isConnected, syncNow, getStatus } from '../core/sync.js';
import { h, icon, barChart, toast } from '../ui/kit.js';
import { sfx } from '../audio/sfx.js';

const MEALS = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];
let fdate = null;

/** Protein goal in grams: your setting, else about 1.4 g per kg of body weight, else 120 g. */
export function proteinGoal(s = store.get()) {
  if (s.settings.proteinGoal) return s.settings.proteinGoal;
  const kg = s.profile?.startWeight;
  return kg ? Math.round((kg * 1.4) / 5) * 5 : 120;
}

export function foodSummaryCard(now) {
  const s = store.get();
  const t = dayTotals(s, now), goal = proteinGoal(s);
  return h('a', { class: 'card food-sum-link', href: '#/food' },
    h('div', { class: 'sec-head' }, h('h2', null, 'Food today'), icon('chev', 20)),
    t.n ? h('div', { class: 'fd-row' },
      h('div', null, h('span', { class: 'display-l' }, String(Math.round(t.protein))), h('span', { class: 'muted small' }, ` / ${goal} g protein`)),
      h('div', null, h('span', { class: 'display-l' }, t.kcal.toLocaleString()), h('span', { class: 'muted small' }, ' kcal'))) : null,
    t.n ? h('div', { class: 'steps-track' }, h('div', { class: 'steps-fill', style: { transform: `scaleX(${Math.min(1, t.protein / goal)})` } })) : null,
    h('span', { class: 'muted small' }, t.n ? `${t.n} item${t.n === 1 ? '' : 's'} logged` : 'Tell Claude what you ate in chat; it shows up here.'));
}

export function renderFoodDiary(root) {
  if (!fdate) fdate = today();
  const wrap = h('div', { class: 'screen food' });
  root.append(wrap);
  draw();

  function draw() {
    const s = store.get();
    wrap.replaceChildren();
    const isToday = fdate === today();
    const t = dayTotals(s, fdate), goal = proteinGoal(s);
    wrap.append(h('header', { class: 'top' }, h('div', { class: 'eyebrow' }, 'Food'), h('h1', { class: 'display-l' }, isToday ? 'Today' : fmtDay(fdate, { weekday: 'long' }))));
    wrap.append(h('div', { class: 'week-nav' },
      h('button', { class: 'icon-btn', 'aria-label': 'Previous day', onclick: () => { fdate = addDays(fdate, -1); draw(); } }, icon('back', 20)),
      h('div', { class: 'center' }, h('b', null, fmtDay(fdate, { weekday: 'short', day: 'numeric', month: 'long' }))),
      h('button', { class: 'icon-btn', 'aria-label': 'Next day', disabled: isToday, onclick: () => { fdate = addDays(fdate, 1); draw(); } }, icon('chev', 20))));

    wrap.append(h('section', { class: 'card' },
      h('div', { class: 'eyebrow' }, 'Protein'),
      h('div', { class: 'metric' }, h('span', { class: 'display-xl' }, String(Math.round(t.protein)), h('small', null, ` / ${goal} g`)), h('span', { class: `delta ${t.protein >= goal ? 'good' : ''}` }, t.protein >= goal ? 'Goal reached' : `${Math.max(0, Math.round(goal - t.protein))} g to go`)),
      h('div', { class: 'steps-track' }, h('div', { class: 'steps-fill', style: { transform: `scaleX(${Math.min(1, t.protein / goal)})` } })),
      h('div', { class: 'macros' },
        h('div', { class: 'macro' }, h('span', { class: 'muted small' }, 'Calories'), h('b', null, t.kcal.toLocaleString())),
        h('div', { class: 'macro' }, h('span', { class: 'muted small' }, 'Carbs'), h('b', null, `${Math.round(t.carbs)} g`)),
        h('div', { class: 'macro' }, h('span', { class: 'muted small' }, 'Fat'), h('b', null, `${Math.round(t.fat)} g`))),
      h('p', { class: 'muted small' }, 'Estimates from what you told Claude. Calories are shown for awareness only: there is no calorie target.')));

    const items = dayItems(s, fdate);
    const log = h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, 'Logged'), h('span', { class: 'muted small' }, String(items.length))));
    if (!items.length) log.append(h('p', { class: 'muted' }, isToday ? 'Nothing yet. Message Claude something like "lunch: 2 roti, dal, paneer" and it lands here.' : 'Nothing logged this day.'));
    for (const m of MEALS) {
      const mi = items.filter((i) => (i.meal || 'Snack') === m);
      if (!mi.length) continue;
      const sub = mi.reduce((a, i) => ({ k: a.k + (i.kcal || 0), p: a.p + (i.protein || 0) }), { k: 0, p: 0 });
      log.append(h('div', { class: 'meal-head' }, h('b', null, m), h('span', { class: 'muted' }, `${Math.round(sub.p)} g protein · ${sub.k} kcal`)));
      mi.forEach((i) => log.append(h('div', { class: 'food-row' },
        h('div', null, h('b', null, i.name), h('span', { class: 'muted small' }, [i.portion, i.confidence === 'low' ? 'rough estimate' : ''].filter(Boolean).join(' · '))),
        h('span', { class: 'fd-nums' }, h('b', null, `${Math.round(i.protein || 0)} g`), h('span', { class: 'muted small' }, `${i.kcal} kcal`)),
        h('button', { class: 'icon-btn', 'aria-label': `Remove ${i.name}`, onclick: () => { removeItem(fdate, i.id); sfx.unset(); toast('Removed'); draw(); } }, icon('close', 18)))));
    }
    wrap.append(log);

    const days = Array.from({ length: 7 }, (_, i) => addDays(fdate, i - 6));
    const tot = days.map((d) => dayTotals(s, d));
    const logged = tot.filter((x) => x.n);
    wrap.append(h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, 'Last 7 days')),
      h('div', { class: 'eyebrow' }, `Protein (goal ${goal} g)`), barChart({ values: tot.map((x) => Math.round(x.protein)), max: Math.max(goal, ...tot.map((x) => x.protein)), labels: days.map((d) => fmtShort(d).split(' ')[0]) }),
      h('div', { class: 'eyebrow' }, 'Calories'), barChart({ values: tot.map((x) => x.kcal), max: Math.max(2500, ...tot.map((x) => x.kcal)), labels: days.map((d) => fmtShort(d).split(' ')[0]) }),
      h('p', { class: 'muted small' }, logged.length ? `Average on logged days: ${Math.round(logged.reduce((a, x) => a + x.protein, 0) / logged.length)} g protein, ${Math.round(logged.reduce((a, x) => a + x.kcal, 0) / logged.length).toLocaleString()} kcal.` : 'Averages appear after a few logged days.')));

    const gIn = h('input', { class: 'num-in', type: 'text', inputmode: 'numeric', value: String(goal), 'aria-label': 'Protein goal in grams' });
    gIn.addEventListener('change', () => { const v = parseInt(gIn.value, 10); if (v >= 40 && v <= 300) { store.update((x) => { x.settings.proteinGoal = v; }); toast('Saved'); draw(); } });
    wrap.append(h('section', { class: 'card flat' },
      h('div', { class: 'ci-row' }, h('div', { class: 'ci-label' }, h('div', null, h('b', null, 'Protein goal (g)'), h('span', { class: 'muted small' }, 'about 1.4 g per kg of body weight'))), gIn, h('span')),
      isConnected() ? h('button', { class: 'btn', onclick: async () => { await syncNow(); const st = getStatus(); toast(st.state === 'ok' ? 'Up to date' : st.message || 'Could not sync'); draw(); } }, icon('cloud', 18), ' Get latest from Claude') : h('p', { class: 'muted small' }, 'Turn on sync (Me) so meals Claude logs reach this device.')));
  }
}
