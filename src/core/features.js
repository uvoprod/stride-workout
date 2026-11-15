import * as store from './store.js';

// Parts of the app you can switch off in Me, "What to show". Data is kept either way.
export const FEATURE_DEFS = [
  { id: 'journal', label: 'Journal & habits', sub: 'Daily ratings, notes and a habit checklist (adds a Journal tab)' },
  { id: 'quote', label: 'Daily quote', sub: 'A short line on the Today screen' },
  { id: 'badges', label: 'Badges', sub: 'Milestone badges on Progress' },
  { id: 'deficit', label: 'Calorie check', sub: '"Does it add up?" on Progress: food vs what you burn' },
];
export const feature = (id) => (store.get().settings.features || store.DEFAULT_FEATURES)[id] ?? store.DEFAULT_FEATURES[id];
export const setFeature = (id, v) => store.update((s) => { s.settings.features = { ...store.DEFAULT_FEATURES, ...(s.settings.features || {}), [id]: v }; });
