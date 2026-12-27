// Standalone, public demo page: nothing but the exercise animations, all playing.
// No onboarding, no plan, no cues, no sync, no personal data. Same demo code as the app (one codebase, two entry points).
import './config/fonts.css';
import './styles/app.css';
import { applyTheme } from './config/theme.js';
import { demos } from './demo/library.js';
import { createPlayer } from './demo/player.js';
import { exercises } from './config/exercises.js';
import { h } from './ui/kit.js';

applyTheme();
const ids = Object.keys(demos).filter((id) => id !== 'calf-raise-standing'); // alias of single-leg-calf-raise
// Each player only animates while it is on screen (IntersectionObserver), so 80 of them stay cheap.
const grid = h('div', { class: 'anim-grid' }, ids.map((id) => {
  const name = exercises[id]?.name || id;
  return h('figure', { class: 'anim-cell' }, createPlayer(demos[id], { label: name, compact: true }).el, h('figcaption', null, name));
}));
document.getElementById('app').append(h('main', { class: 'demo-site' }, grid));
