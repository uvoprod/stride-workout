import * as store from './store.js';

/** Saves { date: steps }. Returns days saved. */
export function applySteps(map) {
  let n = 0;
  store.update((s) => { for (const [d, v] of Object.entries(map)) { s.steps[d] = v; n++; } });
  return n;
}
