// Motion specs for every demo. Side view faces right; floor y = 170; standing hip ≈ y 86.
// frames: [{ p: pose, hold, move }] loop through in order. cycle: (u in 0..1) => pose for continuous motion.
import { lowerDemos } from './lib-lower.js';
import { upperDemos } from './lib-upper.js';
import { mobilityDemos } from './lib-mobility.js';
const A = 167; // ankle height when standing on the floor
const stand = (x = 119) => ({ hip: [x, 86], torso: 180, legs: { n: { to: [x + 2, A] }, f: { to: [x + 5, A] } } });

export const demos = {
  // ── sample 1: goblet squat ────────────────────────────────────────────────
  'goblet-squat': {
    muscles: ['quads', 'glutes'],
    props: [{ type: 'db', at: 'mid', v: true }],
    frames: [
      { p: { ...stand(), arms: { n: { to: [137, 50], bend: 'fd' }, f: { to: [139, 49], bend: 'fd' } } }, hold: 0.5, move: 1.4 },
      { p: { hip: [98, 133], torso: 158, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [127, 106], bend: 'fd' }, f: { to: [129, 105], bend: 'fd' } } }, hold: 0.35, move: 1.0 },
    ],
  },
  // ── sample 2: dumbbell Romanian deadlift ──────────────────────────────────
  'db-rdl': {
    muscles: ['hams', 'glutes', 'lowback'],
    props: [{ type: 'db', at: 'fWrist' }, { type: 'db', at: 'nWrist' }],
    frames: [
      { p: { hip: [117, 89], torso: 180, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [120, 95] }, f: { to: [122, 95] } } }, hold: 0.5, move: 1.6 },
      { p: { hip: [90, 95], torso: 125, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [127, 118] }, f: { to: [129, 118] } } }, hold: 0.35, move: 1.1 },
    ],
  },
  // ── sample 3: seated cable row ────────────────────────────────────────────
  'seated-cable-row': {
    muscles: ['lats', 'upperback', 'reardelts', 'biceps'],
    props: [{ type: 'bench', x: 60, y: 127, w: 58 }, { type: 'plate', x: 168, y: 108, w: 5, h: 32 }, { type: 'stack', x: 214, top: 18 }, { type: 'pulley', x: 212, y: 112 }, { type: 'cable', from: [212, 112], to: 'mid' }, { type: 'handle', at: 'mid' }],
    frames: [
      { p: { hip: [90, 122], torso: 166, legs: { n: { to: [165, 126], bend: 'up', foot: 168 }, f: { to: [165, 124], bend: 'up', foot: 168 } }, arms: { n: { to: [156, 98], bend: 'down' }, f: { to: [157, 97], bend: 'down' } } }, hold: 0.45, move: 1.0 },
      { p: { hip: [90, 122], torso: 183, legs: { n: { to: [165, 126], bend: 'up', foot: 168 }, f: { to: [165, 124], bend: 'up', foot: 168 } }, arms: { n: { to: [104, 104], bend: 'back' }, f: { to: [105, 103], bend: 'back' } } }, hold: 0.5, move: 1.4 },
    ],
  },
  // ── sample 4: 90/90 hip switch (front view) ───────────────────────────────
  '9090-hip-switch': {
    view: 'front', noFloor: true, caption: 'Seen from above, sitting on the floor',
    muscles: ['gluteMed', 'adductors'],
    props: [{ type: 'floorRect', x: 52, y: 60, w: 136, h: 110 }],
    frames: (() => {
      const base = { top: true, hip: [120, 112], torso: 180, tl: 0.32, arms: { a: { to: [100, 92], bend: 'left' }, b: { to: [140, 92], bend: 'right' } } };
      const L = { ...base, torso: 183, legs: { a: { a: [2, -88], sc: [1, 1] }, b: { a: [88, 178], sc: [1, 1] } } };
      const M = { ...base, legs: { a: { a: [-22, -8], sc: [0.5, 0.85] }, b: { a: [22, 8], sc: [0.5, 0.85] } } };
      const R = { ...base, torso: 177, legs: { a: { a: [-88, -178], sc: [1, 1] }, b: { a: [-2, 88], sc: [1, 1] } } };
      return [{ p: L, hold: 0.8, move: 0.8 }, { p: M, hold: 0.1, move: 0.8 }, { p: R, hold: 0.8, move: 0.8 }, { p: M, hold: 0.1, move: 0.8 }];
    })(),
  },
  // ── sample 5: StairMaster ─────────────────────────────────────────────────
  stairmaster: {
    muscles: ['quads', 'glutes', 'calves'],
    props: [{ type: 'stairs', x: 112, n: 4, dx: 9, dy: 10, w: 26, col: 172 }],
    period: 1.4,
    cycle: (u) => {
      const foot = (ph) => {
        const p = (u + ph) % 1;
        if (p < 0.55) { const k = p / 0.55; return { to: [141 - k * 16, 143 + k * 20], foot: 90 }; } // the step carries the foot down
        const k = (p - 0.55) / 0.45; return { to: [125 + k * 16, 163 - k * 20 - Math.sin(k * Math.PI) * 8], foot: 75 }; // lift onto the next step
      };
      return { hip: [119, 84 + Math.sin(u * Math.PI * 4) * 1.2], torso: 176, legs: { n: foot(0), f: foot(0.5) }, arms: { n: { to: [142, 79], bend: 'down' }, f: { to: [143, 78], bend: 'down' } } };
    },
  },
};
Object.assign(demos, lowerDemos, upperDemos, mobilityDemos);
demos['calf-raise-standing'] = demos['single-leg-calf-raise'];
