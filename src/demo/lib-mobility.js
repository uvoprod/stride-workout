// Cardio machines, warm-ups, mobility drills and stretches.
import { walk } from './lib-lower.js';
const A = 167;
const LIGHT = '#E4E1D7';
const SUP = { hip: [110, 159], torso: -90 };
const kneel = (x, foot = -95) => ({ to: [x - 40, 164], foot, bend: 'down' });

export const mobilityDemos = {
  bike: {
    muscles: ['quads', 'glutes'],
    props: [{ type: 'bike', seat: [104, 92], crank: [128, 140], bars: [150, 70] }],
    period: 1.0,
    cycle: (u) => {
      const ped = (ph) => { const t = 2 * Math.PI * (u + ph); return { to: [128 + 13 * Math.cos(t), 137 + 13 * Math.sin(t)], foot: 95 + 15 * Math.sin(t) }; };
      return { hip: [104, 88], torso: 158, legs: { n: ped(0), f: ped(0.5) }, arms: { n: { to: [150, 70], bend: 'down' }, f: { to: [151, 69], bend: 'down' } } };
    },
  },
  'treadmill-walk': {
    muscles: ['quads', 'glutes', 'calves'],
    caption: 'Incline walk: brisk, but you can still talk in sentences',
    props: [{ type: 'treadmill', x: 50, w: 130, rise: 9 }],
    period: 1.1,
    cycle: (u) => {
      const p = walk(u, { x: 112 });
      const y = (x) => 160 - 9 * (x - 50) / 130;
      for (const s of ['n', 'f']) { const t = p.legs[s].to; p.legs[s].to = [t[0], y(t[0]) - (A - t[1])]; }
      p.hip = [p.hip[0], p.hip[1] - 9];
      return p;
    },
  },
  'leg-swing': {
    muscles: ['hipflexors', 'hams'],
    props: [{ type: 'wall', x: 168 }],
    frames: [
      { p: { hip: [119, 86], torso: 180, legs: { n: { a: [-32, -28] }, f: { to: [124, A] } }, arms: { n: { a: [5, 5] }, f: { to: [166, 62] } } }, hold: 0.05, move: 0.7 },
      { p: { hip: [119, 86], torso: 180, legs: { n: { a: [58, 52] }, f: { to: [124, A] } }, arms: { n: { a: [5, 5] }, f: { to: [166, 62] } } }, hold: 0.05, move: 0.7 },
    ],
  },
  'arm-circle': {
    muscles: ['delts'],
    period: 1.6,
    cycle: (u) => ({ hip: [119, 86], torso: 180, legs: { n: { to: [121, A] }, f: { to: [125, A] } }, arms: { n: { a: [360 * u, 360 * u] }, f: { a: [360 * u - 8, 360 * u - 8] } } }),
  },
  'cat-cow': {
    muscles: ['lowback', 'upperback'],
    frames: [
      { p: { hip: [100, 121], torso: 90, head: 25, arch: 14, legs: { n: { a: [0, -90], foot: -95 }, f: { a: [2, -88], foot: -95 } }, arms: { n: { to: [151, 165] }, f: { to: [153, 165] } } }, hold: 0.6, move: 1.4 },
      { p: { hip: [100, 121], torso: 90, head: 150, arch: -12, legs: { n: { a: [0, -90], foot: -95 }, f: { a: [2, -88], foot: -95 } }, arms: { n: { to: [151, 165] }, f: { to: [153, 165] } } }, hold: 0.6, move: 1.4 },
    ],
  },
  'thoracic-rotation': {
    muscles: ['upperback'],
    caption: 'Follow your hand with your eyes; turn through the upper back',
    frames: [
      { p: { hip: [100, 121], torso: 90, head: 40, legs: { n: { a: [0, -90], foot: -95 }, f: { a: [2, -88], foot: -95 } }, arms: { n: { to: [124, 156], bend: 'down' }, f: { to: [153, 165] } } }, hold: 0.4, move: 1.4 },
      { p: { hip: [100, 121], torso: 92, head: 150, legs: { n: { a: [0, -90], foot: -95 }, f: { a: [2, -88], foot: -95 } }, arms: { n: { to: [154, 70], bend: 'down' }, f: { to: [153, 165] } } }, hold: 0.8, move: 1.4 },
    ],
  },
  'wall-slide': {
    view: 'front',
    muscles: ['upperback', 'delts'],
    caption: 'Back, head and arms stay against the wall',
    frames: [
      { p: { hip: [120, 88], torso: 180, legs: { a: { to: [112, A] }, b: { to: [128, A] } }, arms: { a: { a: [-104, -184] }, b: { a: [104, 184] } } }, hold: 0.4, move: 1.4 },
      { p: { hip: [120, 88], torso: 180, legs: { a: { to: [112, A] }, b: { to: [128, A] } }, arms: { a: { a: [-152, -162] }, b: { a: [152, 162] } } }, hold: 0.5, move: 1.4 },
    ],
  },
  'hip-flexor-stretch': {
    muscles: ['hipflexors', 'quads'],
    caption: 'Squeeze the back glute and tuck the tailbone',
    frames: [
      { p: { hip: [100, 123], torso: 180, legs: { n: kneel(100), f: { to: [150, A] } }, arms: { n: { a: [8, 30] }, f: { a: [10, 40] } } }, hold: 0.5, move: 1.4 },
      { p: { hip: [112, 125], torso: 182, legs: { n: kneel(100), f: { to: [150, A] } }, arms: { n: { a: [176, 178] }, f: { a: [10, 40] } } }, hold: 1.4, move: 1.2 },
    ],
  },
  'banded-hamstring-raise': {
    muscles: ['hams'],
    props: [{ type: 'bandBetween', a: 'nWrist', b: 'nToe' }],
    frames: [
      { p: { ...SUP, legs: { n: { a: [92, 92], foot: 175 }, f: { a: [90, 90], foot: 175 } }, arms: { n: { to: [84, 140], bend: 'down' }, f: { a: [90, 90] } } }, hold: 0.4, move: 1.3 },
      { p: { ...SUP, legs: { n: { a: [158, 158], foot: 245 }, f: { a: [90, 90], foot: 175 } }, arms: { n: { to: [84, 140], bend: 'down' }, f: { a: [90, 90] } } }, hold: 1.0, move: 1.2 },
    ],
  },
  'ankle-rock': {
    muscles: ['calves'],
    caption: 'Front heel stays down; knee travels over the toes toward the wall',
    props: [{ type: 'line', a: [173, 20], b: [173, 170], w: 6, c: LIGHT }],
    frames: [
      { p: { hip: [102, 123], torso: 180, legs: { n: kneel(102), f: { to: [146, A] } }, arms: { n: { a: [20, 60] }, f: { to: [170, 90] } } }, hold: 0.3, move: 1.1 },
      { p: { hip: [116, 124], torso: 176, legs: { n: kneel(102), f: { to: [146, A] } }, arms: { n: { a: [20, 60] }, f: { to: [170, 90] } } }, hold: 0.6, move: 1.0 },
    ],
  },
  'hamstring-stretch': {
    muscles: ['hams'],
    props: [{ type: 'box', x: 164, y: 147, w: 36 }],
    frames: [
      { p: { hip: [116, 86], torso: 180, legs: { n: { to: [177, 143], foot: 165 }, f: { to: [118, A] } }, arms: { n: { to: [126, 96] }, f: { to: [128, 96] } } }, hold: 0.4, move: 1.4 },
      { p: { hip: [106, 90], torso: 132, legs: { n: { to: [177, 143], foot: 165 }, f: { to: [118, A] } }, arms: { n: { to: [156, 118] }, f: { to: [158, 118] } } }, hold: 1.5, move: 1.2 },
    ],
  },
  'quad-stretch': {
    muscles: ['quads', 'hipflexors'],
    props: [{ type: 'wall', x: 164 }],
    frames: [
      { p: { hip: [119, 86], torso: 180, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [124, 92], bend: 'back' }, f: { to: [162, 64] } } }, hold: 0.4, move: 1.2 },
      { p: { hip: [119, 86], torso: 181, legs: { n: { a: [-14, -165] }, f: { to: [124, A] } }, arms: { n: { to: [99, 90], bend: 'back' }, f: { to: [162, 64] } } }, hold: 1.6, move: 1.0 },
    ],
  },
  'calf-stretch': {
    muscles: ['calves'],
    props: [{ type: 'wall', x: 170 }],
    frames: [
      { p: { hip: [116, 88], torso: 172, legs: { n: { to: [96, A] }, f: { to: [138, A] } }, arms: { n: { to: [168, 50] }, f: { to: [168, 52] } } }, hold: 0.4, move: 1.2 },
      { p: { hip: [124, 92], torso: 160, legs: { n: { to: [80, A] }, f: { to: [142, A] } }, arms: { n: { to: [168, 56] }, f: { to: [168, 58] } } }, hold: 1.5, move: 1.0 },
    ],
  },
  'figure4-stretch': {
    // Lying on your back. Crossed leg: knee turned out, so its shin points at the camera (drawn short)
    // and the ankle rests on the other thigh just below the knee. Then pull that thigh toward your chest.
    muscles: ['glutes'],
    caption: 'Ankle crossed over the opposite knee; pull that thigh toward you',
    frames: [
      { p: { ...SUP, legs: { f: { to: [134, A], bend: 'up' }, n: { to: [131, 133], sc: [0.75, 0.45], bend: 'fwd' } }, arms: { n: { to: [84, 150], bend: 'up' }, f: { to: [86, 150], bend: 'up' } } }, hold: 0.4, move: 1.2 },
      { p: { ...SUP, legs: { f: { a: [-168, 115] }, n: { to: [104, 124], sc: [0.75, 0.45], bend: 'fwd' } }, arms: { n: { to: [100, 130], bend: 'up' }, f: { to: [102, 129], bend: 'up' } } }, hold: 1.6, move: 1.1 },
    ],
  },
  'childs-pose': {
    muscles: ['lats', 'lowback'],
    frames: [
      { p: { hip: [70, 140], torso: 180, legs: { n: { to: [60, 164], foot: -95, bend: 'fwd' }, f: { to: [62, 163], foot: -95, bend: 'fwd' } }, arms: { n: { a: [176, 176] }, f: { a: [174, 174] } } }, hold: 0.4, move: 1.5 },
      { p: { hip: [68, 148], torso: 78, legs: { n: { to: [60, 164], foot: -95, bend: 'fwd' }, f: { to: [62, 163], foot: -95, bend: 'fwd' } }, arms: { n: { to: [170, 164] }, f: { to: [172, 163] } } }, hold: 1.6, move: 1.3 },
    ],
  },
  'doorway-chest-stretch': {
    muscles: ['chest', 'frontdelts'],
    props: [{ type: 'line', a: [88, 0], b: [88, 170], w: 7, c: LIGHT }],
    frames: [
      { p: { hip: [114, 86], torso: 180, legs: { n: { to: [116, A] }, f: { to: [122, A] } }, arms: { n: { a: [-90, 180] }, f: { a: [3, 3] } } }, hold: 0.4, move: 1.2 },
      { p: { hip: [122, 88], torso: 172, legs: { n: { to: [114, A] }, f: { to: [142, A] } }, arms: { n: { a: [-104, 174] }, f: { a: [3, 3] } } }, hold: 1.5, move: 1.0 },
    ],
  },
  'lat-stretch': {
    muscles: ['lats'],
    props: [{ type: 'line', a: [182, 0], b: [182, 170], w: 6, c: LIGHT }],
    frames: [
      { p: { hip: [112, 86], torso: 176, legs: { n: { to: [124, A] }, f: { to: [128, A] } }, arms: { n: { to: [178, 70] }, f: { to: [179, 69] } } }, hold: 0.4, move: 1.3 },
      { p: { hip: [82, 112], torso: 100, legs: { n: { to: [122, A] }, f: { to: [126, A] } }, arms: { n: { to: [179, 98] }, f: { to: [180, 97] } } }, hold: 1.6, move: 1.1 },
    ],
  },
  'cross-body-shoulder': {
    view: 'front',
    muscles: ['reardelts'],
    frames: [
      { p: { hip: [120, 86], torso: 180, legs: { a: { to: [112, A] }, b: { to: [128, A] } }, arms: { a: { a: [-8, -8] }, b: { a: [8, 8] } } }, hold: 0.4, move: 1.1 },
      { p: { hip: [120, 86], torso: 180, legs: { a: { to: [112, A] }, b: { to: [128, A] } }, arms: { a: { to: [130, 52], bend: 'down' }, b: { to: [86, 46], bend: 'down', sc: [0.8, 1] } } }, hold: 1.5, move: 1.0 },
    ],
  },
};
