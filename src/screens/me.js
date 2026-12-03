import * as store from '../core/store.js';
import { WEEKDAYS, today } from '../core/dates.js';
import { safetyNote } from '../config/content.js';
import { h, icon, toast } from '../ui/kit.js';
import { setSound } from '../audio/sfx.js';
import { parseSteps } from '../core/importSteps.js';
import { applySteps } from '../core/stepsApply.js';
import { syncCard } from '../ui/syncview.js';
import { FEATURE_DEFS, feature, setFeature } from '../core/features.js';
import { openUsualDays } from './week.js';
import { imperial, kgToU, uToKg, wU } from '../core/units.js';

export function renderMe(root) {
  const state = store.get();
  const p = state.profile;
  const wrap = h('div', { class: 'screen me' });
  root.append(wrap);
  wrap.append(h('header', { class: 'top' }, h('div', { class: 'eyebrow' }, 'Settings'), h('h1', { class: 'display-l' }, 'Me')));
  const rerender = () => { const p0 = wrap.parentElement; wrap.remove(); renderMe(p0); };
  wrap.append(syncCard(rerender));

  // profile
  const name = h('input', { class: 'txt-in', type: 'text', value: p.name || '', placeholder: 'Your name (optional)', 'aria-label': 'Name' });
  const startDate = h('input', { class: 'txt-in', type: 'date', value: p.startDate, 'aria-label': 'Programme start date' });
  const startW = h('input', { class: 'txt-in', type: 'text', inputmode: 'decimal', value: p.startWeight ? String(Number(kgToU(p.startWeight).toFixed(1))) : '', 'aria-label': `Starting weight in ${wU()}` });
  const save = () => store.update((s) => {
    s.profile.name = name.value.trim();
    if (startDate.value) s.profile.startDate = startDate.value;
    const w = parseFloat(startW.value.replace(',', '.'));
    if (w) s.profile.startWeight = uToKg(w);
  });
  [name, startDate, startW].forEach((i) => i.addEventListener('change', () => { save(); toast('Saved'); }));
  wrap.append(h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, 'Profile')),
    h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Name'), name),
    h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Programme start date'), startDate),
    h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, `Starting weight (${wU()})`), startW),
    h('p', { class: 'muted small' }, 'Changing the start date shifts every week of the plan. Your logged sessions stay.')));

  // training days
  const order = [1, 2, 3, 4, 5, 6, 0];
  const td = [...p.trainDays].sort((x, y) => order.indexOf(x) - order.indexOf(y));
  wrap.append(h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, 'Training days')),
    h('p', null, `${td.map((d) => WEEKDAYS[d]).join(' · ')}${p.optionalDay != null ? ` · optional ${WEEKDAYS[p.optionalDay]}` : ''}`, h('span', { class: 'muted small' }, ' (Push, Pull, Legs in that order each week)')),
    h('p', { class: 'muted small' }, 'Need a different day just this week? Use Move on the Week screen or on Today.'),
    h('button', { class: 'btn', onclick: () => openUsualDays(rerender) }, icon('week', 18), ' Change my usual days')));

  // what to show
  wrap.append(h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, 'What to show')),
    FEATURE_DEFS.map((f) => toggleRow(f.label, f.sub, feature(f.id), (v) => { setFeature(f.id, v); dispatchEvent(new CustomEvent('stride:nav')); })),
    h('p', { class: 'muted small' }, 'Turning something off only hides it. Nothing you logged is deleted.')));

  // units
  const unitSeg = h('div', { class: 'seg two' }, [['imperial', 'lb · inches'], ['metric', 'kg · cm']].map(([k, l]) => h('button', { class: `seg-btn${(imperial() ? 'imperial' : 'metric') === k ? ' on' : ''}`, 'aria-pressed': String((imperial() ? 'imperial' : 'metric') === k), onclick: () => { store.update((s) => { s.settings.units = k; }); rerender(); } }, l)));
  wrap.append(h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, 'Units')), unitSeg, h('p', { class: 'muted small' }, 'Only changes how numbers are shown. Your logged data stays exactly the same.')));

  // sound
  const sound = toggleRow('Sounds', 'Check-off blips, timer beeps, finish chime', state.settings.sound, (v) => setSound(v));
  const haptics = toggleRow('Vibration', 'Small buzz on set check-offs (phones)', state.settings.haptics, (v) => store.update((s) => { s.settings.haptics = v; }));
  wrap.append(h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, 'Feel')), sound, haptics));


  // steps from a watch
  const stepFile = h('input', { type: 'file', accept: '.csv,.json,.txt,application/json,text/csv', hidden: true, 'aria-label': 'Choose a steps file' });
  stepFile.addEventListener('change', async () => {
    const f = stepFile.files?.[0]; if (!f) return;
    try { const n = applySteps(parseSteps(await f.text())); toast(`Imported steps for ${n} day${n === 1 ? '' : 's'}`); } catch (e) { toast(e.message || 'Could not import that file.', 4000); }
    stepFile.value = '';
  });
  const link = `${location.origin}${location.pathname}#/import?steps=NUMBER`;
  wrap.append(h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, 'Steps from your watch')),
    h('p', { class: 'muted' }, 'Fitbit\u2019s old data connection was switched off in November 2026, so live watch sync is not possible. You can type steps on Today, or:'),
    h('div', { class: 'eyebrow' }, '1. Import a file'),
    h('p', { class: 'muted small' }, 'Export your steps from Fitbit / Google Health (or any spreadsheet with Date and Steps columns, CSV or JSON), then pick the file. Days in the file replace the steps already saved for those days.'),
    h('div', { class: 'row-actions' }, h('button', { class: 'btn', onclick: () => stepFile.click() }, icon('upload', 18), ' Import steps file'), stepFile),
    h('div', { class: 'eyebrow' }, '2. Automate it'),
    h('p', { class: 'muted small' }, 'Any phone automation (iPhone Shortcuts, Android Tasker or Routines) can open this link with your step count in place of NUMBER. The app asks you to confirm before saving.'),
    h('button', { class: 'btn', onclick: async () => { try { await navigator.clipboard.writeText(link); toast('Link copied'); } catch { toast(link, 6000); } } }, 'Copy link')));

  // data
  const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, 'aria-label': 'Choose backup file' });
  file.addEventListener('change', async () => {
    const f = file.files?.[0]; if (!f) return;
    try {
      store.importJSON(await f.text());
      toast('Backup imported'); location.hash = '#/today'; location.reload();
    } catch (e) { toast(e.message || 'Could not import that file.'); }
  });
  const lastB = h('p', { class: 'muted small' }, state.settings.lastBackup ? `Last backup: ${state.settings.lastBackup}` : 'You have not made a backup yet.');
  wrap.append(h('section', { class: 'card' }, h('div', { class: 'sec-head' }, h('h2', null, 'Your data')), lastB,
    h('p', { class: 'muted' }, 'Export a file copy any time. Importing a file merges it in: it never deletes what is already here.'),
    h('div', { class: 'row-actions' },
      h('button', { class: 'btn', onclick: () => {
        const blob = new Blob([store.exportJSON()], { type: 'application/json' });
        const a = h('a', { href: URL.createObjectURL(blob), download: `stride-backup-${today()}.json` });
        document.body.append(a); a.click(); a.remove(); store.update((st) => { st.settings.lastBackup = today(); }); toast('Backup downloaded'); lastB.textContent = 'Last backup: today';
      } }, icon('download', 18), ' Export JSON'),
      h('button', { class: 'btn', onclick: () => file.click() }, icon('upload', 18), ' Import JSON'), file),
    h('button', { class: 'link-btn danger', onclick: () => {
      if (prompt('This erases all your data on this device. Type RESET to confirm.') === 'RESET') { store.resetAll(); location.hash = '#/today'; location.reload(); }
    } }, 'Reset everything')));

  wrap.append(h('section', { class: 'card flat' }, h('div', { class: 'eyebrow' }, 'Stay safe'), h('p', { class: 'muted' }, safetyNote)));
  wrap.append(h('p', { class: 'muted small center' }, 'Colours, fonts and the whole programme live in src/config. See the README to edit them.'));
}

function toggleRow(title, sub, on, onChange) {
  const b = h('button', { class: 'switch', role: 'switch', 'aria-checked': String(on), 'aria-label': title, onclick: () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); onChange(v); } }, h('i'));
  return h('div', { class: 'toggle-row' }, h('div', null, h('b', null, title), h('span', { class: 'muted small' }, sub)), b);
}
