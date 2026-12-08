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
  const frame = (ts) => {
    if (!el.isConnected && last) { cancelAnimationFrame(raf); io.disconnect(); return; }
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0;
    last = ts;
    if (!playing || !visible || document.hidden) return;
    t += dt * speed;
    if (ts - lastDraw > 30) { lastDraw = ts; draw(); }
  };

  const playBtn = h('button', { class: 'demo-btn', 'aria-label': 'Pause', onclick: () => setPlaying(!playing) }, icon('pause', 18));
  const setPlaying = (v) => {
    playing = v;
    playBtn.replaceChildren(icon(v ? 'pause' : 'play', 18));
    playBtn.setAttribute('aria-label', v ? 'Pause' : 'Play');
    if (v && !steps.hidden) toggleSteps(false);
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

  const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; });
  io.observe(el);
  draw();
  if (reduced()) toggleSteps(true);
  raf = requestAnimationFrame(frame);
  return { el, destroy: () => { cancelAnimationFrame(raf); io.disconnect(); } };
}

/** A small static thumbnail (first pose) for lists. */
export const thumb = (spec, label) => renderPose(spec, keyPoses(spec)[spec.cycle ? 0 : 2], { cls: 'demo-svg thumb', label });
