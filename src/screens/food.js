// Food: type or snap what you ate, tap "Log it". The AI estimate goes straight into the log (undo/edit after).
import * as store from '../core/store.js';
import { foods, models, targets } from '../config/foods.js';
import { resetMessages } from '../config/content.js';
import { addDays, fmtDay, today } from '../core/dates.js';
import { fmtNum } from '../core/util.js';
import { addItems, dailyTargets, dayItems, dayTotals, estimateMeal, fileToJpeg, forgetMeal, getDeficit, getKey, getModel, mealForNow, mealKcal, rememberMeal, removeItem, removeItems, setKey, updateItem } from '../core/food.js';
import { h, icon, openSheet, toast } from '../ui/kit.js';
import { sfx } from '../audio/sfx.js';
import { imperial, kgToU, parseHeight, showHeight, uToKg, wU } from '../core/units.js';

const MEALS = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];
const WHERE = [['home', 'Home'], ['restaurant', 'Restaurant'], ['street', 'Street / packaged']];
let fdate = null, meal = null, where = 'home', manage = false;

export function renderFood(root) {
  if (!fdate) fdate = today();
  if (!meal) meal = mealForNow();
  const wrap = h('div', { class: 'screen food' });
  root.append(wrap);
  draw();
  if (!dailyTargets().ready && !sessionStorage.getItem('stride.foodSetup')) { sessionStorage.setItem('stride.foodSetup', '1'); setTimeout(() => openSettings(draw), 300); }

  function draw() {
    const state = store.get();
    wrap.replaceChildren();
    const isToday = fdate === today();
    const tg = dailyTargets(state);
    const tot = dayTotals(state, fdate);

    wrap.append(h('header', { class: 'top row-between' },
      h('div', null, h('div', { class: 'eyebrow' }, 'Food'), h('h1', { class: 'display-l' }, isToday ? 'Today' : fmtDay(fdate, { weekday: 'long' }))),
      h('button', { class: 'btn small', onclick: () => openSettings(draw) }, 'Targets & AI')));
    wrap.append(h('div', { class: 'week-nav' },
      h('button', { class: 'icon-btn', 'aria-label': 'Previous day', onclick: () => { fdate = addDays(fdate, -1); draw(); } }, icon('back', 20)),
      h('div', { class: 'center' }, h('b', null, fmtDay(fdate, { weekday: 'short', day: 'numeric', month: 'long' }))),
      h('button', { class: 'icon-btn', 'aria-label': 'Next day', disabled: isToday, onclick: () => { fdate = addDays(fdate, 1); draw(); } }, icon('chev', 20))));

    // ── log box: the main thing on this screen ──
    const text = h('textarea', { class: 'txt', rows: 2, placeholder: 'What did you eat? e.g. 2 roti, 1 katori rajma, small bowl dahi', 'aria-label': 'Describe what you ate' });
    let image = null;
    const preview = h('div', { class: 'photo-prev', hidden: true });
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true, 'aria-label': 'Add a photo of your meal' });
    file.addEventListener('change', async () => {
      const f = file.files?.[0]; if (!f) return;
      try { image = await fileToJpeg(f); preview.hidden = false; preview.replaceChildren(h('img', { src: image, alt: 'Meal photo' }), h('button', { class: 'icon-btn', 'aria-label': 'Remove photo', onclick: () => { image = null; preview.hidden = true; file.value = ''; } }, icon('close', 18))); } catch (e) { toast(e.message); }
    });
    const go = h('button', { class: 'btn primary log-btn', onclick: logIt }, 'Log it');
    text.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); logIt(); } });

    async function logIt() {
      if (!text.value.trim() && !image) { toast('Type what you ate or add a photo.'); text.focus(); return; }
      if (!getKey()) { toast('Add your Claude API key once to use AI logging.'); openSettings(draw); return; }
      go.disabled = true; go.textContent = 'Logging…'; go.classList.add('busy');
      try {
        const items = await estimateMeal({ text: text.value, image, where });
        const label = text.value.trim() || items.map((i) => i.name).join(', ');
        if (store.get().settings.reviewFood) { openResults(items, label, draw); return; }
        commit(items, label);
      } catch (e) {
        toast(e.message, 4200);
        if (e.code === 'NO_KEY' || e.code === 401) openSettings(draw);
      } finally { go.disabled = false; go.textContent = 'Log it'; go.classList.remove('busy'); }
    }

    const mine = state.myMeals || [];
    const box = h('section', { class: 'card logbox' },
      mealChips(),
      h('div', { class: 'logbox-row' }, text),
      preview,
      h('div', { class: 'seg mini' }, WHERE.map(([k, l]) => h('button', { class: `seg-btn${where === k ? ' on' : ''}`, 'aria-pressed': String(where === k), onclick: (e) => { where = k; e.currentTarget.parentElement.querySelectorAll('.seg-btn').forEach((b) => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }); e.currentTarget.classList.add('on'); e.currentTarget.setAttribute('aria-pressed', 'true'); } }, l))),
      h('div', { class: 'logbox-actions' },
        h('button', { class: 'icon-btn framed', 'aria-label': 'Add a photo', onclick: () => file.click() }, icon('camera', 22)), file,
        go),
      !getKey() ? h('p', { class: 'muted small' }, 'AI logging needs your Claude API key (Targets & AI). Until then, use your saved meals, the food list, or enter by hand.') : null);
    if (mine.length) {
      box.append(h('div', { class: 'row-between' }, h('span', { class: 'eyebrow' }, 'Your meals · tap to log again'), h('button', { class: 'link-btn small-link', onclick: () => { manage = !manage; draw(); } }, manage ? 'Done' : 'Edit')),
        h('div', { class: 'meal-chips' }, mine.map((m) => h('button', { class: `meal-chip${manage ? ' manage' : ''}`, onclick: () => {
          if (manage) { forgetMeal(m.label); draw(); return; }
          commit(m.items.map((i) => ({ ...i })), m.label);
        } }, h('span', null, m.label), h('b', null, manage ? '×' : `${mealKcal(m)}`)))));
    }
    box.append(h('div', { class: 'row-actions tight' },
      h('button', { class: 'link-btn', onclick: openSearch }, 'Search food list'),
      h('button', { class: 'link-btn', onclick: () => openEditor(null, draw) }, 'Enter by hand')));
    wrap.append(box);

    // ── summary ──
    if (!tg.ready) {
      wrap.append(h('section', { class: 'card food-sum' },
        h('div', { class: 'eyebrow' }, 'Logged'),
        h('div', { class: 'metric' }, h('span', { class: 'display-xl' }, tot.kcal.toLocaleString(), h('small', null, ' kcal')), h('span', { class: 'muted' }, `P ${Math.round(tot.protein)} g · C ${Math.round(tot.carbs)} g · F ${Math.round(tot.fat)} g`)),
        h('p', { class: 'muted' }, `To see a daily target, add your ${tg.missing.join(', ')} under Targets & AI. Nothing is assumed about you.`)));
    } else {
      const left = tg.kcal - tot.kcal;
      const over = left < 0;
      wrap.append(h('section', { class: `card food-sum${over ? ' over' : ''}` },
        h('div', { class: 'eyebrow' }, over ? 'Over target' : 'Left'),
        h('div', { class: 'metric' }, h('span', { class: 'display-xl' }, Math.abs(left).toLocaleString(), h('small', null, ' kcal')), h('span', { class: 'muted' }, `${tot.kcal.toLocaleString()} of about ${tg.kcal.toLocaleString()}`)),
        h('div', { class: 'steps-track' }, h('div', { class: 'steps-fill', style: { transform: `scaleX(${Math.min(1, tot.kcal / tg.kcal)})` } })),
        h('div', { class: 'macros' }, macro('Protein', tot.protein, tg.protein), macro('Carbs', tot.carbs), macro('Fat', tot.fat)),
        over ? h('p', { class: 'muted small' }, resetMessages[0].title + ' Back on plan with your next meal. No skipping meals.') : null));
    }

    // ── log ──
    const items = dayItems(state, fdate);
    const log = h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, 'Logged'), h('span', { class: 'muted' }, `${items.length} item${items.length === 1 ? '' : 's'}`)));
    if (!items.length) log.append(h('p', { class: 'muted' }, 'Nothing yet. Log as you eat: one line, one tap.'));
    MEALS.forEach((m) => {
      const mi = items.filter((i) => (i.meal || 'Snack') === m);
      if (!mi.length) return;
      log.append(h('div', { class: 'meal-head' }, h('b', null, m), h('span', { class: 'muted' }, `${mi.reduce((a, i) => a + i.kcal, 0)} kcal`)));
      mi.forEach((i) => log.append(h('button', { class: 'food-row', onclick: () => openEditor(i, draw) },
        h('div', null, h('b', null, i.name), h('span', { class: 'muted small' }, [i.portion, i.source === 'ai' && i.confidence === 'low' ? 'rough guess, tap to fix' : ''].filter(Boolean).join(' · '))),
        h('span', { class: 'kcal' }, String(i.kcal)))));
    });
    if (items.length) log.append(h('p', { class: 'muted small' }, 'Tap an item to fix its numbers or delete it. AI estimates are usually within 15–25%.'));
    wrap.append(log);
  }

  function commit(items, label) {
    const ids = addItems(fdate, items, meal);
    rememberMeal(label, items);
    const total = items.reduce((a, i) => a + (i.kcal || 0), 0);
    sfx.set(2);
    draw();
    toast(`Logged ${total} kcal to ${meal}`, 5000, { label: 'Undo', fn: () => { removeItems(fdate, ids); draw(); } });
  }

  function mealChips() {
    return h('div', { class: 'lift-chips wrapchips' }, MEALS.map((m) => h('button', { class: `chip-btn${meal === m ? ' on' : ''}`, onclick: (e) => { meal = m; e.currentTarget.parentElement.querySelectorAll('.chip-btn').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); } }, m)));
  }

  function macro(label, v, target) {
    return h('div', { class: 'macro' }, h('span', { class: 'muted small' }, label), h('b', null, `${Math.round(v)} g`), target ? h('span', { class: 'muted small' }, `goal ~${target} g`) : null);
  }

  function openSearch() {
    const q = h('input', { class: 'txt-in', type: 'search', placeholder: 'roti, dal, biryani, samosa…', 'aria-label': 'Search common foods' });
    const list = h('div', { class: 'qa-list' });
    const paint = () => {
      const s = q.value.trim().toLowerCase();
      const res = (s ? foods.filter((f) => f.name.toLowerCase().includes(s)) : foods).slice(0, 25);
      list.replaceChildren(...(res.length ? res.map((f) => h('button', { class: 'qa-item', onclick: () => { sh.close(); openServings(f); } }, h('div', null, h('b', null, f.name), h('span', { class: 'muted small' }, f.unit)), h('span', { class: 'kcal' }, String(f.kcal))))
        : [h('p', { class: 'muted small' }, 'Not in the list. Type it in the box and tap Log it.')]));
    };
    q.addEventListener('input', paint);
    const sh = openSheet('Food list', [q, list]);
    paint();
    setTimeout(() => q.focus(), 300);
  }

  function openServings(f) {
    let n = 1;
    const out = h('div', { class: 'big-num' });
    const sub = h('div', { class: 'muted' });
    const num = h('b', null, '1 serving');
    const upd = () => { num.textContent = `${n} serving${n === 1 ? '' : 's'}`; out.textContent = `${Math.round(f.kcal * n)} kcal`; sub.textContent = `P ${fmtNum(f.protein * n, 0)} g · C ${fmtNum(f.carbs * n, 0)} g · F ${fmtNum(f.fat * n, 0)} g`; };
    const sh = openSheet(f.name, [
      h('p', { class: 'muted' }, `Per serving: ${f.unit}. Approximate.`),
      h('div', { class: 'stepper wide' },
        h('button', { class: 'st-btn', 'aria-label': 'Fewer servings', onclick: () => { n = Math.max(0.5, n - 0.5); upd(); } }, icon('minus', 18)),
        h('div', { class: 'st-mid' }, num),
        h('button', { class: 'st-btn', 'aria-label': 'More servings', onclick: () => { n += 0.5; upd(); } }, icon('plus', 18))),
      out, sub,
      h('button', { class: 'btn primary big', onclick: () => {
        sh.close();
        commit([{ name: f.name, portion: `${n} × ${f.unit}`, kcal: Math.round(f.kcal * n), protein: Math.round(f.protein * n), carbs: Math.round(f.carbs * n), fat: Math.round(f.fat * n), source: 'db' }], n === 1 ? f.name : `${n} × ${f.name}`);
      } }, `Log to ${meal}`),
    ]);
    upd();
  }

  function openResults(items, label, after) {
    const total = h('b', { class: 'display-l' });
    const list = h('div', { class: 'res-list' });
    const upd = () => { total.textContent = `${items.reduce((a, i) => a + (i.kcal || 0), 0)} kcal`; };
    const paint = () => {
      list.replaceChildren(...items.map((it, idx) => {
        const kcal = h('input', { class: 'num-in', type: 'text', inputmode: 'numeric', value: String(it.kcal), 'aria-label': `Calories for ${it.name}` });
        kcal.addEventListener('input', () => { it.kcal = parseInt(kcal.value, 10) || 0; upd(); });
        return h('div', { class: 'res-item' },
          h('div', { class: 'res-top' }, h('b', null, it.name), h('button', { class: 'icon-btn', 'aria-label': `Remove ${it.name}`, onclick: () => { items.splice(idx, 1); paint(); upd(); } }, icon('close', 18))),
          h('div', { class: 'muted small' }, it.portion),
          h('div', { class: 'res-nums' }, h('label', null, h('span', { class: 'muted small' }, 'kcal'), kcal), h('span', { class: 'muted small' }, `P ${it.protein} g · C ${it.carbs} g · F ${it.fat} g`), h('span', { class: `chip ${it.confidence === 'high' ? 'good' : it.confidence === 'low' ? 'warn' : ''}` }, it.confidence)),
          it.note ? h('p', { class: 'muted small' }, it.note) : null);
      }));
    };
    paint(); upd();
    const sh = openSheet('Check the estimate', [
      list,
      h('div', { class: 'row-between' }, h('span', { class: 'muted' }, `Logging to ${meal}`), total),
      h('button', { class: 'btn primary big', onclick: () => { sh.close(); if (items.length) commit(items, label); else after(); } }, 'Log it'),
    ]);
  }

  function openEditor(item, after) {
    const f = { name: item?.name || '', kcal: item?.kcal ?? '', protein: item?.protein ?? '', carbs: item?.carbs ?? '', fat: item?.fat ?? '' };
    const inp = (k, label, mode) => h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, label), h('input', { class: 'txt-in', type: 'text', inputmode: mode, value: String(f[k]), oninput: (e) => { f[k] = e.target.value; } }));
    const sh = openSheet(item ? 'Edit item' : 'Enter by hand', [
      inp('name', 'Name', 'text'), inp('kcal', 'Calories (kcal)', 'numeric'),
      h('div', { class: 'three' }, inp('protein', 'Protein g', 'decimal'), inp('carbs', 'Carbs g', 'decimal'), inp('fat', 'Fat g', 'decimal')),
      h('button', { class: 'btn primary big', onclick: () => {
        const rec = { name: f.name.trim() || 'Food', kcal: Math.round(parseFloat(f.kcal) || 0), protein: Math.round(parseFloat(f.protein) || 0), carbs: Math.round(parseFloat(f.carbs) || 0), fat: Math.round(parseFloat(f.fat) || 0) };
        if (!rec.kcal) { toast('Enter the calories.'); return; }
        sh.close();
        if (item) { updateItem(fdate, item.id, { ...rec, confidence: 'high' }); after(); } else commit([{ ...rec, portion: '', source: 'manual' }], rec.name);
      } }, item ? 'Save' : `Log to ${meal}`),
      item ? h('button', { class: 'link-btn danger', onclick: () => { removeItem(fdate, item.id); sh.close(); after(); } }, 'Delete this item') : null,
    ]);
  }
}

function openSettings(after) {
  const p = store.get().profile;
  const key = h('input', { class: 'txt-in', type: 'password', autocomplete: 'off', placeholder: 'sk-ant-…', value: getKey(), 'aria-label': 'Claude API key' });
  const height = h('input', { class: 'txt-in', type: 'text', inputmode: imperial() ? 'text' : 'numeric', placeholder: imperial() ? `e.g. 5'10` : 'Height in cm', value: showHeight(p.heightCm), 'aria-label': 'Height' });
  const age = h('input', { class: 'txt-in', type: 'text', inputmode: 'numeric', placeholder: 'Age in years', value: p.age || '', 'aria-label': 'Age in years' });
  const needWeight = !p.startWeight && !Object.keys(store.get().weights).length;
  const wt = h('input', { class: 'txt-in', type: 'text', inputmode: 'decimal', placeholder: `Weight in ${wU()}`, 'aria-label': `Weight in ${wU()}` });
  const model = h('select', { class: 'txt-in', 'aria-label': 'AI model' }, models.map((m) => h('option', { value: m.id, selected: m.id === getModel() }, m.label)));
  const def = h('b', { class: 'display-l' }, `${getDeficit()}`);
  const slider = h('input', { type: 'range', min: targets.deficitMin, max: targets.deficitMax, step: 50, value: getDeficit(), 'aria-label': 'Daily calorie deficit', class: 'range' });
  const review = h('button', { class: 'switch', role: 'switch', 'aria-checked': String(!!store.get().settings.reviewFood), 'aria-label': 'Check AI estimates before logging', onclick: () => { const v = review.getAttribute('aria-checked') !== 'true'; review.setAttribute('aria-checked', String(v)); store.update((s) => { s.settings.reviewFood = v; }); } }, h('i'));
  const prev = h('p', { class: 'muted' });
  const calc = () => {
    store.update((s) => { s.settings.deficit = Number(slider.value); const hh = parseHeight(height.value); if (hh >= 120 && hh <= 230) s.profile.heightCm = Math.round(hh); const aa = parseInt(age.value, 10); if (aa >= 10 && aa <= 90) s.profile.age = aa; const ww = uToKg(parseFloat(wt.value.replace(',', '.')) || 0); if (needWeight && ww >= 30 && ww <= 250) s.profile.startWeight = ww; });
    const t = dailyTargets();
    def.textContent = slider.value;
    prev.textContent = t.ready ? `Estimated maintenance ${t.maintenance.toLocaleString()} kcal. Your daily target: about ${t.kcal.toLocaleString()} kcal, protein about ${t.protein} g.` : `Add your ${t.missing.join(', ')} to see your daily target.`;
  };
  slider.addEventListener('input', calc); [height, age, wt].forEach((i) => i.addEventListener('change', calc));
  calc();
  const sh = openSheet('Targets & AI', [
    h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, imperial() ? `Height (feet'inches)` : 'Height (cm)'), height),
    h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Age'), age),
    needWeight ? h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, `Weight (${wU()})`), wt) : null,
    h('div', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Daily deficit (kcal below maintenance)'), h('div', { class: 'row-between' }, slider, def)),
    prev,
    h('p', { class: 'muted small' }, `Capped at ${targets.deficitMax} kcal, and the target never goes below your resting needs. A steady ${imperial() ? '0.5–1 lb' : '0.25–0.5 kg'} a week is the goal. Teens are still growing: eat enough protein and never skip meals.`),
    h('div', { class: 'sec-head' }, h('h2', null, 'AI logging')),
    h('p', { class: 'muted' }, 'Type or photograph what you ate and tap Log it: Claude estimates it and it goes straight into your log. Needs an API key from console.anthropic.com. The key stays on this device only (not synced, not in backups) and is sent only to Anthropic.'),
    h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Claude API key'), key),
    h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Model'), model),
    h('div', { class: 'toggle-row' }, h('div', null, h('b', null, 'Check estimates before logging'), h('span', { class: 'muted small' }, 'Off = one tap. You can always tap an item to fix it.')), review),
    h('button', { class: 'btn primary big', onclick: () => { setKey(key.value); store.update((s) => { s.settings.foodModel = model.value; }); calc(); sh.close(); toast('Saved'); after(); } }, 'Save'),
    getKey() ? h('button', { class: 'link-btn danger', onclick: () => { setKey(''); key.value = ''; toast('Key removed from this device'); } }, 'Remove saved key') : null,
  ]);
}
