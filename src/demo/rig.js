// A tiny 2D figure rig for exercise demonstrations. Pure SVG, no images.
// Coordinates: viewBox 0 0 240 180, floor at y = FLOOR. Figure faces RIGHT in side view.
// Angles are absolute "pointing directions" in degrees: 0 = straight down, 90 = forward (+x), 180 = up, -90 = back.
export const FLOOR = 170;
export const L = { torso: 50, neck: 8, head: 9, upper: 28, fore: 27, thigh: 42, shin: 40, foot: 13, shoulderHalf: 15, hipHalf: 9 };

const rad = (d) => (d * Math.PI) / 180;
export const dir = (a) => [Math.sin(rad(a)), Math.cos(rad(a))];
const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const angleOf = (from, to) => { const dx = to[0] - from[0], dy = to[1] - from[1]; return (Math.atan2(dx, dy) * 180) / Math.PI; };

/** Two-bone IK. Returns the middle joint (knee/elbow). pref: 'fwd' | 'back' | 'up' | 'down' | 'left' | 'right' */
export function ik(p, t, l1, l2, pref = 'fwd') {
  const dx = t[0] - p[0], dy = t[1] - p[1];
  let d = Math.hypot(dx, dy);
  d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, d));
  const a = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  const base = Math.atan2(dy, dx);
  const c1 = [p[0] + l1 * Math.cos(base + a), p[1] + l1 * Math.sin(base + a)];
  const c2 = [p[0] + l1 * Math.cos(base - a), p[1] + l1 * Math.sin(base - a)];
  const score = { fwd: (c) => c[0], right: (c) => c[0], back: (c) => -c[0], left: (c) => -c[0], up: (c) => -c[1], down: (c) => c[1], fd: (c) => c[0] + c[1], bd: (c) => c[1] - c[0], fu: (c) => c[0] - c[1], bu: (c) => -c[0] - c[1] }[pref] || ((c) => c[0]);
  const mid = score(c1) >= score(c2) ? c1 : c2;
  // if the target is out of reach, end point is on the line towards the target
  const end = add(mid, dir(angleOf(mid, t)), l2);
  return { mid, end };
}

function limb(from, spec, l1, l2, defPref) {
  // spec: { to:[x,y], bend } (IK) or { a:[upper, lower] } (angles), optional s: foreshortening scale
  const s = spec.s ?? 1;
  const [s1, s2] = spec.sc || [s, s];
  if (spec.to) {
    const { mid, end } = ik(from, spec.to, l1 * s1, l2 * s2, spec.bend || defPref);
    return [from, mid, end];
  }
  const [a1, a2] = spec.a || [0, 0];
  const mid = add(from, dir(a1), l1 * s1);
  return [from, mid, add(mid, dir(a2), l2 * s2)];
}

/** Solve a side-view pose into joint points. */
export function solveSide(p) {
  const hip = p.hip;
  const sh = add(hip, dir(p.torso ?? 180), L.torso * (p.tl ?? 1));
  const neckTop = add(sh, dir(p.head ?? p.torso ?? 180), L.neck);
  const head = add(neckTop, dir(p.head ?? p.torso ?? 180), L.head);
  const out = { hip, sh, neckTop, head, torsoA: p.torso ?? 180 };
  for (const side of ['n', 'f']) {
    const leg = p.legs?.[side] || { a: [0, 0] };
    const [h, k, an] = limb(hip, leg, L.thigh, L.shin, 'fwd');
    out[side + 'Knee'] = k; out[side + 'Ankle'] = an;
    out[side + 'Toe'] = add(an, dir(leg.foot ?? 90), L.foot * (leg.s ?? 1));
    const arm = p.arms?.[side] || { a: [5, 5] };
    const [s, e, w] = limb(sh, arm, L.upper, L.fore, 'back');
    out[side + 'Elbow'] = e; out[side + 'Wrist'] = w;
    void h; void s;
  }
  return out;
}

/** Solve a front-view pose (figure faces the viewer). Limbs: a = screen-left, b = screen-right. */
export function solveFront(p) {
  const hip = p.hip;
  const tilt = p.torso ?? 180; // direction hip -> neck
  const up = dir(tilt), side = [-up[1], up[0]]; // perpendicular
  const sh = add(hip, up, L.torso * (p.tl ?? 1));
  const neckTop = p.top ? sh : add(sh, dir(p.head ?? tilt), L.neck);
  const head = p.top ? sh : add(neckTop, dir(p.head ?? tilt), L.head);
  const shA = add(sh, side, -L.shoulderHalf), shB = add(sh, side, L.shoulderHalf);
  const hipA = add(hip, side, -L.hipHalf), hipB = add(hip, side, L.hipHalf);
  const out = { front: true, hip, sh, neckTop, head, shA, shB, hipA, hipB, torsoA: tilt };
  for (const k of ['a', 'b']) {
    const leg = p.legs?.[k] || { a: [0, 0] };
    const [, kn, an] = limb(k === 'a' ? hipA : hipB, leg, L.thigh, L.shin, k === 'a' ? 'left' : 'right');
    out[k + 'Knee'] = kn; out[k + 'Ankle'] = an;
    out[k + 'Toe'] = add(an, dir(leg.foot ?? (k === 'a' ? -100 : 100)), L.foot * 0.55);
    const arm = p.arms?.[k] || { a: [k === 'a' ? -8 : 8, k === 'a' ? -5 : 5] };
    const [, e, w] = limb(k === 'a' ? shA : shB, arm, L.upper, L.fore, 'down');
    out[k + 'Elbow'] = e; out[k + 'Wrist'] = w;
  }
  return out;
}

// ── interpolation ───────────────────────────────────────────────────────────
export function lerp(a, b, t) {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => lerp(v, b[i], t));
  if (a && b && typeof a === 'object') {
    const o = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = k in a && k in b ? lerp(a[k], b[k], t) : (t < 0.5 ? a[k] ?? b[k] : b[k] ?? a[k]);
    return o;
  }
  return t < 0.5 ? a : b;
}
export const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** Pose at time t (seconds) for a demo spec. Returns { pose, phase } */
export function poseAt(spec, t) {
  if (spec.cycle) { const T = spec.period || 1.6; return { pose: spec.cycle((t % T) / T), phase: (t % T) / T }; }
  const f = spec.frames;
  const segs = f.map((fr) => [fr.hold ?? 0.45, fr.move ?? 1.1]);
  const total = segs.reduce((a, [h, m]) => a + h + m, 0);
  let x = t % total;
  for (let i = 0; i < f.length; i++) {
    const [h, m] = segs[i];
    if (x < h) return { pose: f[i].p, phase: i };
    x -= h;
    if (x < m) return { pose: lerp(f[i].p, f[(i + 1) % f.length].p, ease(x / m)), phase: i + x / m };
    x -= m;
  }
  return { pose: f[0].p, phase: 0 };
}
export const cycleLength = (spec) => (spec.cycle ? spec.period || 1.6 : spec.frames.reduce((a, fr) => a + (fr.hold ?? 0.45) + (fr.move ?? 1.1), 0));

/** Three representative poses for the step-by-step view. */
export function keyPoses(spec) {
  if (spec.cycle) return [spec.cycle(0), spec.cycle(0.25), spec.cycle(0.5)];
  const f = spec.frames.map((x) => x.p);
  if (spec.keys) return spec.keys.map((i) => f[i]);
  if (f.length >= 3) return [f[0], f[1], f[2]];
  return [f[0], lerp(f[0], f[1], 0.5), f[1]];
}
