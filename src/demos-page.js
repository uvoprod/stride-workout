// Standalone, public demo page: only the exercise animation library.
// No onboarding, no plan, no sync, no personal data. Same demo code as the app (one codebase, two entry points).
import './config/fonts.css';
import './styles/app.css';
import { applyTheme } from './config/theme.js';
import { renderDemos } from './screens/demos.js';
import { demos } from './demo/library.js';
import { h } from './ui/kit.js';

applyTheme();
const app = document.getElementById('app');
const main = h('main', { class: 'main demo-site' });
const body = h('div');
let mode = 'library';

const tab = (id, label) => h('button', { class: `seg-btn${mode === id ? ' on' : ''}`, 'aria-pressed': String(mode === id), onclick: () => { mode = id; draw(); } }, label);
const tabs = h('div', { class: 'seg two' });

function draw() {
  tabs.replaceChildren(tab('library', 'Library'), tab('review', 'Key frames'));
  body.replaceChildren();
  renderDemos(body, mode === 'review' ? 'review' : undefined);
}

main.append(
  h('header', { class: 'top demo-hero' },
    h('div', { class: 'eyebrow' }, 'Stride · animation demo'),
    h('h1', { class: 'display-l' }, `${Object.keys(demos).length} exercises, drawn in code`),
    h('p', { class: 'muted' }, 'No video, no images: every figure is an SVG rig. Each pose is a few target points; two-bone inverse kinematics works out the knees and elbows, and the player eases between key poses. Tap any exercise to play it, slow it down, or see it step by step.'),
    tabs),
  body);
app.append(main);
draw();
