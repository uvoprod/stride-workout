import * as store from './store.js';

// Parts of the app you can switch off in Me, "What to show". Data is kept either way.
export const FEATURE_DEFS = [
  { id: 'quote', label: 'Daily quote', sub: 'A short line on the Today screen' },
  { id: 'steps', label: 'Steps', sub: 'An optional steps box on Today' },
  { id: 'badges', label: 'Milestones', sub: 'Consistency and performance milestones on Progress' },
  { id: 'body', label: 'Body weight (optional)', sub: 'A long-term trend in Progress. Off by default; never a target' },
  { id: 'journal', label: 'Journal & habits', sub: 'Old daily journal tab' },
];
export const feature = (id) => (store.get().settings.features || store.DEFAULT_FEATURES)[id] ?? store.DEFAULT_FEATURES[id];
export const setFeature = (id, v) => store.update((s) => { s.settings.features = { ...store.DEFAULT_FEATURES, ...(s.settings.features || {}), [id]: v }; });
