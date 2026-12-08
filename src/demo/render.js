// Draws a solved pose + equipment + highlighted muscles as an SVG string.
import { FLOOR, L, dir, solveFront, solveSide, poseAt, cycleLength } from './rig.js';

const C = { near: '#1D1E22', far: '#A9A79F', mus: '#FF5A1F', musFar: '#F9B597', eq: '#7C7B74', eqFill: '#E4E1D7', eqDark: '#4A4A48', floor: '#CFCBBF' };
const f1 = (n) => Math.round(n * 10) / 10;
const P = (p) => `${f1(p[0])},${f1(p[1])}`;
const line = (a, b, w, c, extra = '') => `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
const circle = (p, r, fill, extra = '') => `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r}" fill="${fill}" ${extra}/>`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const unit = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
const normal = (a, b) => { const u = unit(a, b); return [u[1], -u[0]]; }; // "front" of a limb drawn proximal -> distal
const off = (p, n, k) => [p[0] + n[0] * k, p[1] + n[1] * k];

function band(a, b, t0, t1, n, k, w, c) {
  return line(off(mix(a, b, t0), n, k), off(mix(a, b, t1), n, k), w, c);
}

// ── equipment ───────────────────────────────────────────────────────────────
function propBack(pr, J) {
  switch (pr.type) {
    case 'bench': { const { x, y, w, h = 5 } = pr; const legs = (pr.legs ?? true) ? line([x + 6, y + h], [x + 6, FLOOR], 3, C.eq) + line([x + w - 6, y + h], [x + w - 6, FLOOR], 3, C.eq) : ''; return `${legs}<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${C.eqFill}" stroke="${C.eq}" stroke-width="1.5"/>`; }
    case 'incline': { const { x, y, len, ang } = pr; const end = [x + len * Math.cos(ang * Math.PI / 180), y - len * Math.sin(ang * Math.PI / 180)]; return line([x, y], end, 6, C.eq) + line([x + 4, y], [x + 4, FLOOR], 3, C.eq) + line([x - 18, y + 2], [x - 18, FLOOR], 3, C.eq) + line([x - 24, y + 2], [x + 6, y + 2], 6, C.eq); }
    case 'box': return `<rect x="${pr.x}" y="${pr.y}" width="${pr.w}" height="${FLOOR - pr.y}" rx="2" fill="${C.eqFill}" stroke="${C.eq}" stroke-width="1.5"/>`;
    case 'wall': return `<rect x="${pr.x}" y="4" width="6" height="${FLOOR - 4}" fill="${C.eqFill}" stroke="${C.eq}" stroke-width="1"/>`;
    case 'stack': return `<rect x="${pr.x}" y="${pr.top ?? 20}" width="22" height="${FLOOR - (pr.top ?? 20)}" rx="2" fill="none" stroke="${C.eq}" stroke-width="2"/><rect x="${pr.x + 5}" y="${FLOOR - 40}" width="12" height="34" fill="${C.eqFill}" stroke="${C.eq}" stroke-width="1"/>`;
    case 'pulley': return circle([pr.x, pr.y], 4, '#fff', `stroke="${C.eq}" stroke-width="2"`);
    case 'mat': return `<rect x="${pr.x}" y="${FLOOR - 3}" width="${pr.w}" height="3" rx="1.5" fill="${C.mus}" opacity=".35"/>`;
    case 'plate': return `<rect x="${pr.x}" y="${pr.y}" width="${pr.w}" height="${pr.h}" rx="2" fill="${C.eqFill}" stroke="${C.eq}" stroke-width="1.5" transform="rotate(${pr.rot || 0} ${pr.x} ${pr.y})"/>`;
    case 'line': return line(pr.a, pr.b, pr.w || 5, pr.c || C.eq);
    case 'pad': return `<rect x="${pr.x}" y="${pr.y}" width="${pr.w}" height="${pr.h}" rx="4" fill="${C.eqFill}" stroke="${C.eq}" stroke-width="1.5" transform="rotate(${pr.rot || 0} ${pr.cx ?? pr.x} ${pr.cy ?? pr.y})"/>`;
    case 'post': return line([pr.x, pr.y1], [pr.x, pr.y2], pr.w || 4, C.eq);
    case 'rail': return line(pr.a, pr.b, pr.w || 3, C.eq);
    case 'bike': {
      const s = pr.seat, c = pr.crank;
      return [line([s[0] - 6, s[1] + 2], [s[0] + 8, s[1] + 2], 5, C.eqDark), line([s[0], s[1] + 3], c, 4, C.eq), line(c, [c[0] + 10, FLOOR - 2], 4, C.eq), line([s[0] - 18, FLOOR - 2], [c[0] + 26, FLOOR - 2], 5, C.eq),
        line(c, pr.bars, 4, C.eq), line(pr.bars, [pr.bars[0] + 8, pr.bars[1] - 2], 4, C.eqDark), circle(c, 9, 'none', `stroke="${C.eq}" stroke-width="2"`)].join('');
    }
    case 'treadmill': return line([pr.x, FLOOR - 6], [pr.x + pr.w, FLOOR - 6 - pr.rise], 7, C.eqDark) + line([pr.x + pr.w - 4, FLOOR - 6 - pr.rise], [pr.x + pr.w + 6, 60], 4, C.eq) + line([pr.x + pr.w + 6, 60], [pr.x + pr.w - 18, 72], 4, C.eq) + line([pr.x + 6, FLOOR - 6], [pr.x + 6, FLOOR], 4, C.eq);
    case 'stairs': {
      const { x, n = 4, dx = 9, dy = 10, w = 26, col = 170 } = pr; let out = '';
      for (let i = n - 1; i >= 0; i--) out += `<rect x="${x + i * dx}" y="${FLOOR - 4 - i * dy}" width="${w}" height="5" rx="1.5" fill="${C.eqFill}" stroke="${C.eq}" stroke-width="1.2"/>`;
      return out + line([x - 6, FLOOR - 1], [col + 8, FLOOR - 1], 5, C.eq) + line([col, FLOOR], [col, 34], 6, C.eq) + line([col - 2, 36], [col - 16, 30], 5, C.eqDark) + line([col, 80], [col - 32, 78], 4, C.eq);
    }
    case 'floorRect': return `<rect x="${pr.x}" y="${pr.y}" width="${pr.w}" height="${pr.h}" rx="6" fill="${C.mus}" opacity=".12"/>`;
    default: return '';
  }
}

function jointOf(J, key) {
  if (key === 'mid') return mix(J.nWrist || J.aWrist, J.fWrist || J.bWrist, 0.5);
  if (key === 'feetMid') return mix(J.nAnkle || J.aAnkle, J.fAnkle || J.bAnkle, 0.5);
  return J[key];
}

function propFront(pr, J) {
  switch (pr.type) {
    case 'db': {
      const p = jointOf(J, pr.at || 'nWrist');
      if (pr.v) return line([p[0], p[1] - 9], [p[0], p[1] + 9], 3.5, C.eqDark) + `<rect x="${f1(p[0] - 6)}" y="${f1(p[1] - 13)}" width="12" height="6" rx="2" fill="${C.eqDark}"/><rect x="${f1(p[0] - 6)}" y="${f1(p[1] + 7)}" width="12" height="6" rx="2" fill="${C.eqDark}"/>`;
      return line([p[0] - 9, p[1]], [p[0] + 9, p[1]], 3.5, C.eqDark) + `<rect x="${f1(p[0] - 13)}" y="${f1(p[1] - 6)}" width="6" height="12" rx="2" fill="${C.eqDark}"/><rect x="${f1(p[0] + 7)}" y="${f1(p[1] - 6)}" width="6" height="12" rx="2" fill="${C.eqDark}"/>`;
    }
    case 'kb': { const p = jointOf(J, pr.at || 'mid'); return `<path d="M${f1(p[0] - 5)} ${f1(p[1] + 3)} q5 -10 10 0" fill="none" stroke="${C.eqDark}" stroke-width="2.5"/>` + circle([p[0], p[1] + 10], 8, C.eqDark); }
    case 'cable': { const a = pr.from, b = jointOf(J, pr.to || 'nWrist'); return line(a, b, 1.6, C.eq, 'stroke-dasharray="1 0"') + `<rect x="${f1(b[0] - 3)}" y="${f1(b[1] - 3)}" width="6" height="6" rx="1" fill="${C.eqDark}"/>`; }
    case 'band': { const a = pr.from, b = jointOf(J, pr.to || 'nWrist'); return line(a, b, 2.4, C.mus, 'opacity=".7"'); }
    case 'bar': { const p = jointOf(J, pr.at || 'mid'); return line([p[0] - (pr.len || 0), p[1]], [p[0] + (pr.len || 0), p[1]], 4, C.eqDark) + circle(p, pr.r || 10, 'none', `stroke="${C.eqDark}" stroke-width="3"`); }
    case 'handle': { const p = jointOf(J, pr.at || 'mid'); return line([p[0] - 6, p[1]], [p[0] + 6, p[1]], 3.5, C.eqDark); }
    case 'rope': { const a = pr.from, b = jointOf(J, pr.to || 'mid'); return line(a, b, 1.6, C.eq) + circle(b, 2.5, C.eqDark); }
    case 'ball': { const p = jointOf(J, pr.at || 'mid'); return circle(p, 7, C.eqDark); }
    case 'bandBetween': { const a = jointOf(J, pr.a || 'nWrist'), b = jointOf(J, pr.b || 'fWrist'); return line(a, b, 2.6, C.mus, 'opacity=".8"'); }
    case 'arrow': { const { a, b } = pr; const u = unit(a, b); const n = [-u[1], u[0]]; const h1 = off(off(b, u, -6), n, 4), h2 = off(off(b, u, -6), n, -4); return line(a, b, 1.6, C.mus) + `<path d="M${P(h1)} L${P(b)} L${P(h2)}" fill="none" stroke="${C.mus}" stroke-width="1.6" stroke-linecap="round"/>`; }
    default: return '';
  }
}

// ── muscles ─────────────────────────────────────────────────────────────────
function sideMuscles(J, list, which) {
  const out = [];
  const tFront = (() => { const n = normal(J.hip, J.sh); return [-n[0], -n[1]]; })();
  const tBack = [-tFront[0], -tFront[1]];
  const c = which === 'f' ? C.musFar : C.mus;
  const knee = J[which + 'Knee'], ank = J[which + 'Ankle'], el = J[which + 'Elbow'], wr = J[which + 'Wrist'];
  const has = (m) => list.includes(m);
  if (has('quads')) out.push(band(J.hip, knee, 0.2, 0.85, normal(J.hip, knee), 3.5, 6, c));
  if (has('hams')) out.push(band(J.hip, knee, 0.2, 0.85, normal(J.hip, knee), -3.5, 6, c));
  if (has('adductors')) out.push(band(J.hip, knee, 0.2, 0.6, normal(J.hip, knee), 0, 5, c));
  if (has('calves')) out.push(band(knee, ank, 0.12, 0.55, normal(knee, ank), -3, 6, c));
  if (has('shins')) out.push(band(knee, ank, 0.15, 0.7, normal(knee, ank), 2.5, 4, c));
  if (has('biceps')) out.push(band(J.sh, el, 0.25, 0.85, normal(J.sh, el), 2.5, 5, c));
  if (has('triceps')) out.push(band(J.sh, el, 0.2, 0.85, normal(J.sh, el), -2.5, 5, c));
  if (has('forearms')) out.push(band(el, wr, 0.15, 0.7, normal(el, wr), 0, 4.5, c));
  if (which === 'n') {
    if (has('glutes')) out.push(circle(off(off(J.hip, tBack, 6), [0, 1], 2), 6, C.mus));
    if (has('hipflexors')) out.push(circle(off(J.hip, tFront, 6), 4, C.mus));
    if (has('abs')) out.push(band(J.hip, J.sh, 0.16, 0.56, tFront, 7, 6, C.mus));
    if (has('obliques')) out.push(band(J.hip, J.sh, 0.15, 0.5, tFront, 2, 7, C.mus));
    if (has('chest')) out.push(band(J.hip, J.sh, 0.62, 0.9, tFront, 7, 7, C.mus));
    if (has('lowback')) out.push(band(J.hip, J.sh, 0.08, 0.42, tBack, 7, 6, C.mus));
    if (has('lats')) out.push(band(J.hip, J.sh, 0.38, 0.78, tBack, 5, 8, C.mus));
    if (has('upperback')) out.push(band(J.hip, J.sh, 0.68, 0.98, tBack, 7, 7, C.mus));
    if (has('delts')) out.push(circle(J.sh, 6.5, C.mus));
    if (has('reardelts')) out.push(circle(off(J.sh, tBack, 3), 5.5, C.mus));
    if (has('frontdelts')) out.push(circle(off(J.sh, tFront, 3), 5.5, C.mus));
  }
  return out.join('');
}

function frontMuscles(J, list) {
  const out = [];
  const has = (m) => list.includes(m);
  const up = dir(J.torsoA), side = [-up[1], up[0]];
  for (const k of ['a', 'b']) {
    const hp = J[k === 'a' ? 'hipA' : 'hipB'], sp = J[k === 'a' ? 'shA' : 'shB'], s = k === 'a' ? -1 : 1;
    if (has('quads')) out.push(band(hp, J[k + 'Knee'], 0.15, 0.85, [0, 0], 0, 7, C.mus));
    if (has('adductors')) out.push(band(hp, J[k + 'Knee'], 0.15, 0.6, side, -s * 3, 4, C.mus));
    if (has('gluteMed')) out.push(circle(off(hp, side, s * 4), 4.5, C.mus));
    if (has('delts')) out.push(circle(sp, 6, C.mus));
    if (has('biceps')) out.push(band(sp, J[k + 'Elbow'], 0.2, 0.85, [0, 0], 0, 5, C.mus));
    if (has('calves')) out.push(band(J[k + 'Knee'], J[k + 'Ankle'], 0.15, 0.55, [0, 0], 0, 5, C.mus));
    if (has('obliques')) out.push(band(hp, sp, 0.15, 0.6, side, -s * 2, 5, C.mus));
    if (has('lats')) out.push(band(hp, sp, 0.5, 0.85, side, -s * 2, 6, C.mus));
    if (has('chest')) out.push(circle(mix(J.sh, sp, 0.5), 6, C.mus, `transform="translate(${f1(-up[0] * 7)} ${f1(-up[1] * 7)})"`));
  }
  if (has('abs')) out.push(band(J.hip, J.sh, 0.12, 0.6, [0, 0], 0, 9, C.mus));
  if (has('upperback')) out.push(band(J.hip, J.sh, 0.7, 0.95, [0, 0], 0, 14, C.mus));
  return out.join('');
}

// ── body ────────────────────────────────────────────────────────────────────
function sideBody(J, spec, pose = {}) {
  const m = spec.muscles || [];
  const back = (spec.props || []).filter((p) => !['db', 'kb', 'cable', 'band', 'bar', 'handle', 'rope', 'ball', 'arrow', 'bandBetween'].includes(p.type));
  const front = (spec.props || []).filter((p) => !back.includes(p));
  const farProps = front.filter((p) => (p.at || '').startsWith('f') || p.to === 'fWrist');
  const nearProps = front.filter((p) => !farProps.includes(p));
  const limbs = (s, col) => line(J.hip, J[s + 'Knee'], 14, col) + line(J[s + 'Knee'], J[s + 'Ankle'], 11, col) + line(J[s + 'Ankle'], J[s + 'Toe'], 6, col);
  const arm = (s, col) => line(J.sh, J[s + 'Elbow'], 10.5, col) + line(J[s + 'Elbow'], J[s + 'Wrist'], 9, col) + circle(J[s + 'Wrist'], 4.5, col);
  return [
    back.map((p) => propBack(p, J)).join(''),
    farProps.map((p) => propFront(p, J)).join(''),
    arm('f', C.far), limbs('f', C.far), sideMuscles(J, m, 'f'),
    pose.arch ? (() => { const m = mix(J.hip, J.sh, 0.5), n = normal(J.hip, J.sh), c = off(m, n, pose.arch); return `<path d="M${P(J.hip)} Q${P(c)} ${P(J.sh)}" fill="none" stroke="${C.near}" stroke-width="21" stroke-linecap="round"/>`; })() : line(J.hip, J.sh, 21, C.near), line(J.sh, J.neckTop, 8, C.near), circle(J.head, L.head, C.near),
    limbs('n', C.near), sideMuscles(J, m, 'n'),
    arm('n', C.near),
    // arm muscles need to sit on top of the near arm
    m.some((x) => ['biceps', 'triceps', 'forearms'].includes(x)) ? sideMuscles(J, m.filter((x) => ['biceps', 'triceps', 'forearms'].includes(x)), 'n') : '',
    nearProps.map((p) => propFront(p, J)).join(''),
  ].join('');
}

function frontBody(J, spec) {
  const m = spec.muscles || [];
  const back = (spec.props || []).filter((p) => !['db', 'kb', 'cable', 'band', 'bar', 'handle', 'rope', 'ball', 'arrow', 'bandBetween'].includes(p.type));
  const front = (spec.props || []).filter((p) => !back.includes(p));
  const leg = (k) => line(J[k === 'a' ? 'hipA' : 'hipB'], J[k + 'Knee'], 13, C.near) + line(J[k + 'Knee'], J[k + 'Ankle'], 10, C.near) + line(J[k + 'Ankle'], J[k + 'Toe'], 6, C.near);
  const arm = (k) => line(J[k === 'a' ? 'shA' : 'shB'], J[k + 'Elbow'], 9.5, C.near) + line(J[k + 'Elbow'], J[k + 'Wrist'], 8.5, C.near) + circle(J[k + 'Wrist'], 4.2, C.near);
  const torso = `<path d="M${P(J.shA)} L${P(J.shB)} L${P(J.hipB)} L${P(J.hipA)} Z" fill="${C.near}" stroke="${C.near}" stroke-width="9" stroke-linejoin="round"/>`;
  return [back.map((p) => propBack(p, J)).join(''), leg('a'), leg('b'), torso, line(J.sh, J.neckTop, 8, C.near), circle(J.head, L.head, C.near), arm('a'), arm('b'), frontMuscles(J, m), front.map((p) => propFront(p, J)).join('')].join('');
}

/** Crop the view to the figure + equipment across the whole motion, at 4:3. */
export function fitView(spec) {
  if (spec._vb) return spec._vb;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const addPt = (p, r = 0) => { if (!p || !isFinite(p[0])) return; x0 = Math.min(x0, p[0] - r); y0 = Math.min(y0, p[1] - r); x1 = Math.max(x1, p[0] + r); y1 = Math.max(y1, p[1] + r); };
  const T = cycleLength(spec);
  for (let i = 0; i <= 24; i++) {
    const J = spec.view === 'front' ? solveFront(poseAt(spec, (T * i) / 24).pose) : solveSide(poseAt(spec, (T * i) / 24).pose);
    for (const [k, v] of Object.entries(J)) if (Array.isArray(v) && typeof v[0] === 'number') addPt(v, k === 'head' ? 11 : 8);
  }
  for (const pr of spec.props || []) {
    if ('x' in pr && 'w' in pr) { addPt([pr.x, pr.y ?? FLOOR]); addPt([pr.x + pr.w, (pr.y ?? FLOOR) + (pr.h ?? 0)]); }
    if (pr.type === 'stack') { addPt([pr.x, pr.top ?? 20]); addPt([pr.x + 22, FLOOR]); }
    if (pr.type === 'pulley') addPt([pr.x, pr.y], 5);
    if (pr.from) addPt(pr.from, 4);
    if (pr.type === 'wall') addPt([pr.x + 6, FLOOR]);
    if (pr.type === 'stairs') { addPt([pr.x - 8, FLOOR]); addPt([(pr.col || 170) + 10, 30]); }
    if (pr.type === 'treadmill') { addPt([pr.x, FLOOR]); addPt([pr.x + pr.w + 6, 60]); }
    if (pr.type === 'bike') { addPt([pr.seat[0] - 20, pr.seat[1]]); addPt([pr.crank[0] + 28, FLOOR]); addPt(pr.bars, 6); }
    if (pr.type === 'incline') { addPt([pr.x - 26, FLOOR]); addPt([pr.x + pr.len * Math.cos(pr.ang * Math.PI / 180), pr.y - pr.len * Math.sin(pr.ang * Math.PI / 180)], 4); }
    if (pr.type === 'post') { addPt([pr.x, pr.y1]); addPt([pr.x, pr.y2]); }
    if (pr.type === 'rail' || pr.type === 'line') { addPt(pr.a); addPt(pr.b); }
  }
  if (!spec.noFloor) y1 = Math.max(y1, FLOOR + 3);
  const pad = 8;
  x0 -= pad; y0 -= pad; x1 += pad; y1 += pad * 0.5;
  let w = x1 - x0, hgt = y1 - y0;
  if (w / hgt < 4 / 3) { const nw = (hgt * 4) / 3; x0 -= (nw - w) / 2; w = nw; } else { const nh = (w * 3) / 4; y0 -= nh - hgt; hgt = nh; }
  spec._vb = [x0, y0, w, hgt].map((n) => Math.round(n * 10) / 10);
  return spec._vb;
}

export function renderPose(spec, pose, opts = {}) {
  const J = spec.view === 'front' ? solveFront(pose) : solveSide(pose);
  const [vx, vy, vw, vh] = fitView(spec);
  const vb = `${vx} ${vy} ${vw} ${vh}`;
  const floor = spec.noFloor ? '' : line([vx + 4, FLOOR + 1.5], [vx + vw - 4, FLOOR + 1.5], 2, C.floor);
  const extra = typeof spec.overlay === 'function' ? spec.overlay(pose, J) : '';
  return `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" class="${opts.cls || 'demo-svg'}" role="img" aria-label="${opts.label || ''}">${floor}${spec.view === 'front' ? frontBody(J, spec) : sideBody(J, spec, pose)}${extra}</svg>`;
}
