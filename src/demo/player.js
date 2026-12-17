// Demo player: looping animation with play/pause, replay, slow motion and a step-by-step view.
import { renderPose } from './render.js';
import { keyPoses, poseAt } from './rig.js';
import { h, icon } from '../ui/kit.js';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createPlayer(spec, { label = '', compact = false } = {}) {
  const stage = h('div', { class: 'demo-stage' });
  const steps = h('div', { class: 'demo-steps', hidden: true });
  let t = 0, last = 0, playing = !reduced(), speed = 1, raf = 0, visible = true, lastDraw = 0;

  const draw = () => { stage.innerHTML = renderPose(spec, poseAt(spec, t).pose, { label }); };
  // The loop only runs while the demo is playing, on screen and the app is in front.
  // Paused/hidden = zero frames scheduled (no background CPU, no phone heat). kick() restarts it.
  let started = false;
  const kick = () => { if (!raf && el.isConnected && playing && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
  const frame = (ts) => {
    raf = 0;
    if (!el.isConnected) { if (started) { io.disconnect(); removeEventListener('visibilitychange', kick); } return; }
    started = true;
    if (!playing || !visible || document.hidden) return; // stop; kick() resumes
    const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0;
    last = ts;
    t += dt * speed;
    if (ts - lastDraw > 30) { lastDraw = ts; draw(); }
    raf = requestAnimationFrame(frame);
  };

  const playBtn = h('button', { class: 'demo-btn', 'aria-label': 'Pause', onclick: () => setPlaying(!playing) }, icon('pause', 18));
  const setPlaying = (v) => {
    playing = v;
    playBtn.replaceChildren(icon(v ? 'pause' : 'play', 18));
    playBtn.setAttribute('aria-label', v ? 'Pause' : 'Play');
    if (v && !steps.hidden) toggleSteps(false);
    if (v) kick();
  };
  const slowBtn = h('button', { class: 'demo-btn txt', 'aria-pressed': 'false', 'aria-label': 'Slow motion', onclick: () => { speed = speed === 1 ? 0.5 : 1; slowBtn.setAttribute('aria-pressed', String(speed !== 1)); slowBtn.classList.toggle('on', speed !== 1); } }, '0.5×');
  const stepBtn = h('button', { class: 'demo-btn txt', 'aria-pressed': 'false', onclick: () => toggleSteps(steps.hidden) }, 'Steps');
  function toggleSteps(show) {
    if (show) {
      const [a, b, c] = keyPoses(spec);
      steps.innerHTML = [[a, '1 Start'], [b, '2 Middle'], [c, '3 Finish']].map(([p, l]) => `<figure>${renderPose(spec, p, { cls: 'demo-svg small', label: l })}<figcaption>${l}</figcaption></figure>`).join('');
      playing = false; playBtn.replaceChildren(icon('play', 18));
    }
    steps.hidden = !show; stage.hidden = show;
    stepBtn.setAttribute('aria-pressed', String(show)); stepBtn.classList.toggle('on', show);
  }
  const el = h('div', { class: `demo${compact ? ' compact' : ''}` }, stage, steps, spec.caption ? h('p', { class: 'demo-cap' }, spec.caption) : null,
    h('div', { class: 'demo-ctrl' }, playBtn, h('button', { class: 'demo-btn', 'aria-label': 'Replay from the start', onclick: () => { t = 0; draw(); setPlaying(true); } }, icon('replay', 18)), slowBtn, stepBtn));

  const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; kick(); });
  io.observe(el);
  addEventListener('visibilitychange', kick);
  draw();
  if (reduced()) toggleSteps(true);
  requestAnimationFrame(() => kick()); // after the element is in the page
  return { el, destroy: () => { cancelAnimationFrame(raf); raf = 0; playing = false; io.disconnect(); removeEventListener('visibilitychange', kick); } };
}

/** A small static thumbnail (first pose) for lists. */
export const thumb = (spec, label) => renderPose(spec, keyPoses(spec)[spec.cycle ? 0 : 2], { cls: 'demo-svg thumb', label });
