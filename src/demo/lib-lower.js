// Lower body, jumps, carries and floor core.
const A = 167;
const FLOOR_ = 170;
const hang = { n: { a: [4, 4] }, f: { a: [2, 2] } };
const SUP = { hip: [110, 159], torso: -90 }; // lying on the back, head to the left

export const walk = (u, { x = 119, stride = 34, swing = 22, arms } = {}) => {
  const foot = (ph) => {
    const p = (u + ph) % 1;
    if (p < 0.6) { const k = p / 0.6; return { to: [x + 2 + stride / 2 - k * stride, A], foot: 90 }; }
    const k = (p - 0.6) / 0.4; return { to: [x + 2 - stride / 2 + k * stride, A - Math.sin(k * Math.PI) * 9], foot: 90 };
  };
  const sw = (ph) => Math.cos(2 * Math.PI * (u + ph)) * swing;
  return { hip: [x, 87 - Math.abs(Math.sin(2 * Math.PI * u)) * 2], torso: 181, legs: { n: foot(0), f: foot(0.5) }, arms: arms || { n: { a: [sw(0.5), sw(0.5) + 12] }, f: { a: [sw(0), sw(0) + 12] } } };
};

export const lowerDemos = {
  'bw-squat': {
    muscles: ['quads', 'glutes'],
    frames: [
      { p: { hip: [119, 86], torso: 180, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { a: [88, 88] }, f: { a: [86, 86] } } }, hold: 0.4, move: 1.3 },
      { p: { hip: [98, 133], torso: 155, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { a: [80, 80] }, f: { a: [78, 78] } } }, hold: 0.3, move: 1.0 },
    ],
  },
  'reverse-lunge': {
    keys: [0, 1, 2],
    muscles: ['quads', 'glutes'],
    frames: [
      { p: { hip: [119, 86], torso: 180, legs: { n: { to: [121, A], foot: 90 }, f: { to: [124, A] } }, arms: hang }, hold: 0.4, move: 0.6 },
      { p: { hip: [112, 100], torso: 181, legs: { n: { to: [90, 150], foot: 60, bend: 'fwd' }, f: { to: [124, A] } }, arms: hang }, hold: 0, move: 0.6 },
      { p: { hip: [104, 124], torso: 182, legs: { n: { to: [66, 160], foot: 40, bend: 'down' }, f: { to: [124, A] } }, arms: hang }, hold: 0.4, move: 0.6 },
      { p: { hip: [112, 100], torso: 181, legs: { n: { to: [90, 150], foot: 60, bend: 'fwd' }, f: { to: [124, A] } }, arms: hang }, hold: 0, move: 0.6 },
    ],
  },
  'split-squat': {
    muscles: ['quads', 'glutes'],
    frames: [
      { p: { hip: [106, 91], torso: 181, legs: { n: { to: [66, 160], foot: 40, bend: 'down' }, f: { to: [124, A] } }, arms: hang }, hold: 0.4, move: 1.2 },
      { p: { hip: [104, 124], torso: 182, legs: { n: { to: [66, 160], foot: 40, bend: 'down' }, f: { to: [124, A] } }, arms: hang }, hold: 0.3, move: 1.0 },
    ],
  },
  'step-up': {
    muscles: ['quads', 'glutes'],
    props: [{ type: 'box', x: 128, y: 131, w: 46 }],
    frames: [
      { p: { hip: [116, 88], torso: 172, legs: { n: { to: [143, 128] }, f: { to: [114, A] } }, arms: hang }, hold: 0.4, move: 1.1 },
      { p: { hip: [142, 50], torso: 179, legs: { n: { to: [144, 128] }, f: { to: [150, 112] } }, arms: hang }, hold: 0.35, move: 1.3 },
    ],
  },
  'single-leg-calf-raise': {
    muscles: ['calves'],
    props: [{ type: 'box', x: 122, y: 150, w: 40 }, { type: 'wall', x: 172 }],
    frames: [
      { p: { hip: [119, 72], torso: 181, legs: { n: { to: [119.7, 153.5], foot: 120 }, f: { a: [6, -70] } }, arms: { n: { to: [170, 60] }, f: { a: [3, 3] } } }, hold: 0.5, move: 1.0 },
      { p: { hip: [121, 56], torso: 180, legs: { n: { to: [121.8, 137.8], foot: 45 }, f: { a: [6, -70] } }, arms: { n: { to: [170, 45] }, f: { a: [3, 3] } } }, hold: 0.6, move: 1.3 },
    ],
  },
  'glute-bridge': {
    muscles: ['glutes', 'hams'],
    frames: [
      { p: { ...SUP, legs: { n: { to: [134, A], bend: 'up' }, f: { to: [136, A], bend: 'up' } }, arms: { n: { a: [90, 90] }, f: { a: [92, 92] } } }, hold: 0.4, move: 1.0 },
      { p: { hip: [97, 133], torso: -62, legs: { n: { to: [134, A], bend: 'up' }, f: { to: [136, A], bend: 'up' } }, arms: { n: { a: [113, 92] }, f: { a: [115, 92] } } }, hold: 0.7, move: 1.1 },
    ],
  },
  'back-extension': {
    muscles: ['glutes', 'hams', 'lowback'],
    props: [{ type: 'line', a: [104, 134], b: [126, 112], w: 11, c: '#E4E1D7' }, { type: 'line', a: [112, 128], b: [112, FLOOR_], w: 4 }, { type: 'line', a: [60, 168], b: [132, 168], w: 4 }, { type: 'line', a: [66, 168], b: [64, 150], w: 4 }, { type: 'ball', at: 'nAnkle' }],
    frames: [
      { p: { hip: [127, 103], torso: 135, legs: { n: { to: [70, 160] }, f: { to: [71, 159] } }, arms: { n: { to: [159, 83], bend: 'fd' }, f: { to: [160, 82], bend: 'fd' } } }, hold: 0.5, move: 1.3 },
      { p: { hip: [127, 103], torso: 45, legs: { n: { to: [70, 160] }, f: { to: [71, 159] } }, arms: { n: { to: [152, 126], bend: 'fd' }, f: { to: [153, 125], bend: 'fd' } } }, hold: 0.3, move: 1.1 },
    ],
  },
  'cable-pull-through': {
    muscles: ['glutes', 'hams'],
    props: [{ type: 'stack', x: 18, top: 70 }, { type: 'pulley', x: 40, y: 158 }, { type: 'rope', from: [40, 158], to: 'mid' }],
    frames: [
      { p: { hip: [96, 98], torso: 128, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [113, 130] }, f: { to: [115, 130] } } }, hold: 0.35, move: 1.0 },
      { p: { hip: [119, 87], torso: 182, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [124, 96] }, f: { to: [126, 96] } } }, hold: 0.6, move: 1.3 },
    ],
  },
  'kb-deadlift': {
    muscles: ['glutes', 'hams', 'quads'],
    props: [{ type: 'kb', at: 'mid' }],
    frames: [
      { p: { hip: [96, 116], torso: 140, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [123, 141] }, f: { to: [124, 141] } } }, hold: 0.4, move: 1.2 },
      { p: { hip: [117, 88], torso: 181, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [121, 94] }, f: { to: [122, 94] } } }, hold: 0.5, move: 1.2 },
    ],
  },
  'kb-swing': {
    muscles: ['glutes', 'hams', 'lowback'],
    props: [{ type: 'kb', at: 'mid' }],
    frames: [
      { p: { hip: [97, 103], torso: 125, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [106, 124] }, f: { to: [107, 124] } } }, hold: 0.05, move: 0.45 },
      { p: { hip: [119, 87], torso: 182, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [168, 54] }, f: { to: [169, 53] } } }, hold: 0.15, move: 0.55 },
    ],
  },
  'leg-curl': {
    muscles: ['hams'],
    props: [{ type: 'bench', x: 66, y: 116, w: 60, legs: true }, { type: 'line', a: [74, 114], b: [64, 56], w: 7, c: '#E4E1D7' }, { type: 'line', a: [112, 96], b: [142, 96], w: 7, c: '#E4E1D7' }, { type: 'ball', at: 'nAnkle' }],
    frames: [
      { p: { hip: [98, 110], torso: 186, legs: { n: { a: [90, 94] }, f: { a: [91, 95] } }, arms: { n: { to: [104, 112] }, f: { to: [106, 112] } } }, hold: 0.35, move: 1.0 },
      { p: { hip: [98, 110], torso: 186, legs: { n: { a: [90, -20] }, f: { a: [91, -18] } }, arms: { n: { to: [104, 112] }, f: { to: [106, 112] } } }, hold: 0.5, move: 1.3 },
    ],
  },
  'leg-extension': {
    muscles: ['quads'],
    props: [{ type: 'bench', x: 66, y: 116, w: 60, legs: true }, { type: 'line', a: [74, 114], b: [64, 56], w: 7, c: '#E4E1D7' }, { type: 'ball', at: 'nAnkle' }],
    frames: [
      { p: { hip: [98, 110], torso: 184, legs: { n: { a: [90, 5] }, f: { a: [91, 6] } }, arms: { n: { to: [104, 112] }, f: { to: [106, 112] } } }, hold: 0.35, move: 1.0 },
      { p: { hip: [98, 110], torso: 184, legs: { n: { a: [90, 88] }, f: { a: [91, 89] } }, arms: { n: { to: [104, 112] }, f: { to: [106, 112] } } }, hold: 0.5, move: 1.3 },
    ],
  },
  'hip-hinge-drill': {
    muscles: ['hams', 'glutes'],
    frames: [
      { p: { hip: [118, 88], torso: 180, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [124, 86], bend: 'back' }, f: { to: [126, 86], bend: 'back' } } }, hold: 0.4, move: 1.3 },
      { p: { hip: [96, 95], torso: 122, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [100, 90], bend: 'back' }, f: { to: [102, 90], bend: 'back' } } }, hold: 0.4, move: 1.1 },
    ],
  },
  'vertical-jump': {
    keys: [1, 2, 3],
    muscles: ['quads', 'glutes', 'calves'],
    frames: [
      { p: { hip: [119, 86], torso: 180, legs: { n: { to: [121, A], foot: 90 }, f: { to: [124, A], foot: 90 } }, arms: { n: { a: [5, 5] }, f: { a: [3, 3] } } }, hold: 0.4, move: 0.55 },
      { p: { hip: [103, 113], torso: 150, legs: { n: { to: [121, A], foot: 90 }, f: { to: [124, A], foot: 90 } }, arms: { n: { a: [-40, -35] }, f: { a: [-42, -37] } } }, hold: 0.05, move: 0.25 },
      { p: { hip: [121, 62], torso: 182, legs: { n: { to: [123, 143], foot: 25 }, f: { to: [126, 143], foot: 25 } }, arms: { n: { a: [172, 175] }, f: { a: [170, 173] } } }, hold: 0.05, move: 0.35 },
      { p: { hip: [105, 110], torso: 154, legs: { n: { to: [121, A], foot: 90 }, f: { to: [124, A], foot: 90 } }, arms: { n: { a: [62, 72] }, f: { a: [60, 70] } } }, hold: 1.0, move: 0.8 },
    ],
  },
  'snap-down': {
    muscles: ['quads', 'glutes'],
    frames: [
      { p: { hip: [119, 79], torso: 180, legs: { n: { to: [121, 159], foot: 28 }, f: { to: [124, 159], foot: 28 } }, arms: { n: { a: [176, 176] }, f: { a: [174, 174] } } }, hold: 0.5, move: 0.3 },
      { p: { hip: [104, 110], torso: 150, legs: { n: { to: [121, A], foot: 90 }, f: { to: [124, A], foot: 90 } }, arms: { n: { a: [-35, -28] }, f: { a: [-37, -30] } } }, hold: 1.1, move: 0.9 },
    ],
  },
  'broad-jump': {
    keys: [1, 2, 3],
    muscles: ['glutes', 'quads', 'hams'],
    frames: [
      { p: { hip: [70, 86], torso: 180, legs: { n: { to: [72, A] }, f: { to: [75, A] } }, arms: { n: { a: [5, 5] }, f: { a: [3, 3] } } }, hold: 0.4, move: 0.55 },
      { p: { hip: [55, 112], torso: 145, legs: { n: { to: [72, A] }, f: { to: [75, A] } }, arms: { n: { a: [-50, -45] }, f: { a: [-52, -47] } } }, hold: 0.05, move: 0.35 },
      { p: { hip: [118, 72], torso: 128, legs: { n: { to: [142, 126] }, f: { to: [144, 128] } }, arms: { n: { a: [120, 125] }, f: { a: [118, 123] } } }, hold: 0, move: 0.35 },
      { p: { hip: [152, 110], torso: 150, legs: { n: { to: [170, A] }, f: { to: [173, A] } }, arms: { n: { a: [70, 78] }, f: { a: [68, 76] } } }, hold: 1.0, move: 0.6 },
      { p: { hip: [168, 86], torso: 180, legs: { n: { to: [170, A] }, f: { to: [173, A] } }, arms: { n: { a: [5, 5] }, f: { a: [3, 3] } } }, hold: 0.3, move: 0.01 },
    ],
  },
  'pogo-hops': {
    muscles: ['calves'],
    period: 0.55,
    cycle: (u) => {
      const w = Math.sin(2 * Math.PI * u);
      const air = Math.max(0, w) * 16;          // feet clearly leave the floor
      const give = Math.max(0, -w) * 3;         // tiny, stiff ankle-led contact
      return { hip: [119, 86 - air + give], torso: 180, legs: { n: { to: [121, A - air], foot: 90 - (air / 16) * 55 }, f: { to: [124, A - air], foot: 90 - (air / 16) * 55 } }, arms: { n: { a: [14, 40] }, f: { a: [12, 38] } } };
    },
  },
  'lateral-hop-stick': {
    // Skater-style: push off one leg, land and STICK on the other. In front view a bent knee points at the
    // viewer, so knee bend is shown by shortening the leg (foreshortening), never by flaring it sideways.
    keys: [1, 2, 3],
    view: 'front',
    muscles: ['gluteMed', 'quads'],
    frames: (() => {
      const down = (y, ang) => { const k = (A - y) / 82; return { a: [ang, ang], sc: [k, k] }; };
      const lift = (ang) => ({ a: [ang, ang], sc: [0.85, 0.42] }); // free leg bent behind
      const st = (x, on, y = 88, tilt = 180) => ({ hip: [x, y], torso: tilt, legs: on === 'b' ? { a: lift(4), b: down(y, -5) } : { a: down(y, 5), b: lift(-4) }, arms: { a: { a: [-25, -10] }, b: { a: [25, 10] } } });
      const dip = (x, on) => st(x, on, 100, on === 'b' ? 175 : 185);
      const air = (x) => ({ hip: [x, 74], torso: 180, legs: { a: { a: [-4, 0], sc: [0.82, 0.62] }, b: { a: [4, 0], sc: [0.82, 0.62] } }, arms: { a: { a: [-40, -30] }, b: { a: [40, 30] } } });
      return [
        { p: st(92, 'a'), hold: 0.4, move: 0.4 }, { p: dip(92, 'a'), hold: 0, move: 0.3 }, { p: air(120), hold: 0, move: 0.3 },
        { p: dip(148, 'b'), hold: 1.0, move: 0.4 }, { p: st(148, 'b'), hold: 0.4, move: 0.4 }, { p: dip(148, 'b'), hold: 0, move: 0.3 },
        { p: air(120), hold: 0, move: 0.3 }, { p: dip(92, 'a'), hold: 1.0, move: 0.4 },
      ];
    })(),
  },
  'jump-test': {
    keys: [0, 2, 3],
    muscles: ['quads', 'glutes', 'calves'],
    caption: 'Your jump = top touch − standing reach',
    props: [{ type: 'line', a: [153, -62], b: [153, 170], w: 6, c: '#E4E1D7' }, { type: 'line', a: [143, -19], b: [150, -19], w: 2, c: '#101114' }, { type: 'line', a: [143, -44], b: [150, -44], w: 2.5, c: '#FF5A1F' }, { type: 'line', a: [160, -19], b: [160, -44], w: 2, c: '#FF5A1F' }],
    frames: [
      { p: { hip: [119, 86], torso: 180, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [146, -19] }, f: { a: [3, 3] } } }, hold: 0.8, move: 0.5 },
      { p: { hip: [104, 113], torso: 152, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [92, 120] }, f: { a: [-40, -35] } } }, hold: 0.05, move: 0.3 },
      { p: { hip: [122, 60], torso: 182, legs: { n: { to: [124, 141], foot: 25 }, f: { to: [127, 141], foot: 25 } }, arms: { n: { to: [146, -44] }, f: { a: [160, 165] } } }, hold: 0.15, move: 0.4 },
      { p: { hip: [105, 110], torso: 154, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [150, 92] }, f: { a: [60, 70] } } }, hold: 0.9, move: 0.7 },
    ],
  },
  'dead-bug': {
    keys: [0, 1, 3],
    muscles: ['abs'],
    frames: (() => {
      const N = { ...SUP, legs: { n: { a: [180, 90] }, f: { a: [182, 92] } }, arms: { n: { a: [180, 180] }, f: { a: [178, 178] } } };
      const E1 = { ...SUP, legs: { n: { a: [180, 90] }, f: { a: [100, 96] } }, arms: { n: { a: [-98, -96] }, f: { a: [178, 178] } } };
      const E2 = { ...SUP, legs: { n: { a: [100, 96] }, f: { a: [182, 92] } }, arms: { n: { a: [180, 180] }, f: { a: [-98, -96] } } };
      return [{ p: N, hold: 0.3, move: 1.0 }, { p: E1, hold: 0.5, move: 1.0 }, { p: N, hold: 0.3, move: 1.0 }, { p: E2, hold: 0.5, move: 1.0 }];
    })(),
  },
  'reverse-crunch': {
    muscles: ['abs'],
    frames: [
      { p: { ...SUP, legs: { n: { a: [-180, 90] }, f: { a: [-178, 92] } }, arms: { n: { a: [90, 90] }, f: { a: [92, 92] } } }, hold: 0.3, move: 0.9 },
      { p: { hip: [113, 150], torso: -100, legs: { n: { a: [-148, 168] }, f: { a: [-146, 170] } }, arms: { n: { a: [80, 90] }, f: { a: [82, 92] } } }, hold: 0.5, move: 1.2 },
    ],
  },
  'knee-raise-chair': {
    muscles: ['abs', 'hipflexors'],
    props: [{ type: 'line', a: [99, 20], b: [99, 96], w: 9, c: '#E4E1D7' }, { type: 'line', a: [102, 54], b: [142, 54], w: 7, c: '#E4E1D7' }, { type: 'line', a: [92, 20], b: [92, FLOOR_], w: 4 }, { type: 'line', a: [142, 56], b: [150, FLOOR_], w: 4 }],
    frames: [
      { p: { hip: [109, 78], torso: 180, legs: { n: { a: [2, 2] }, f: { a: [3, 3] } }, arms: { n: { a: [4, 90] }, f: { a: [5, 91] } } }, hold: 0.4, move: 1.0 },
      { p: { hip: [109, 78], torso: 176, legs: { n: { a: [100, 4] }, f: { a: [101, 5] } }, arms: { n: { a: [4, 90] }, f: { a: [5, 91] } } }, hold: 0.5, move: 1.3 },
    ],
  },
  'farmer-carry': {
    muscles: ['forearms', 'upperback', 'abs'],
    props: [{ type: 'db', at: 'fWrist' }, { type: 'db', at: 'nWrist' }],
    period: 1.1,
    cycle: (u) => walk(u, { arms: { n: { a: [2, 2] }, f: { a: [1, 1] } } }),
  },
  'bb-rdl': {
    muscles: ['hams', 'glutes', 'lowback'],
    props: [{ type: 'bar', at: 'mid', r: 14 }],
    frames: [
      { p: { hip: [117, 89], torso: 180, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [120, 95] }, f: { to: [122, 95] } } }, hold: 0.5, move: 1.6 },
      { p: { hip: [90, 95], torso: 125, legs: { n: { to: [121, A] }, f: { to: [124, A] } }, arms: { n: { to: [127, 118] }, f: { to: [129, 118] } } }, hold: 0.35, move: 1.1 },
    ],
  },
};

// Approach jumps (rim drawn at 10 ft relative to standing reach)
const RIM = [{ type: 'line', a: [171, -78], b: [171, -40], w: 4, c: '#7C7B74' }, { type: 'line', a: [148, -64], b: [168, -64], w: 3, c: '#FF5A1F' }];
lowerDemos['approach-jump-2'] = {
  muscles: ['glutes', 'quads', 'calves'], keys: [1, 2, 3], props: RIM,
  frames: [
    { p: { hip: [50, 84], torso: 172, legs: { n: { to: [68, A] }, f: { to: [30, 150], foot: 40, bend: 'down' } }, arms: { n: { a: [-35, -25] }, f: { a: [40, 60] } } }, hold: 0.05, move: 0.35 },
    { p: { hip: [84, 100], torso: 166, legs: { n: { to: [60, 160], foot: 50 }, f: { to: [108, A] } }, arms: { n: { a: [-60, -50] }, f: { a: [-55, -45] } } }, hold: 0.0, move: 0.25 },
    { p: { hip: [112, 110], torso: 150, legs: { n: { to: [128, A] }, f: { to: [131, A] } }, arms: { n: { a: [-75, -65] }, f: { a: [-72, -62] } } }, hold: 0.05, move: 0.3 },
    { p: { hip: [134, 46], torso: 182, legs: { n: { to: [136, 127], foot: 25 }, f: { to: [139, 127], foot: 25 } }, arms: { n: { a: [178, 178] }, f: { a: [170, 172] } } }, hold: 0.1, move: 0.4 },
    { p: { hip: [150, 108], torso: 155, legs: { n: { to: [168, A] }, f: { to: [171, A] } }, arms: { n: { a: [60, 70] }, f: { a: [58, 68] } } }, hold: 0.9, move: 0.01 },
  ],
};
lowerDemos['approach-jump-1'] = {
  muscles: ['glutes', 'quads', 'calves', 'hipflexors'], keys: [1, 2, 3], props: RIM,
  frames: [
    { p: { hip: [50, 84], torso: 172, legs: { n: { to: [30, 150], foot: 40, bend: 'down' }, f: { to: [68, A] } }, arms: { n: { a: [40, 60] }, f: { a: [-35, -25] } } }, hold: 0.05, move: 0.35 },
    { p: { hip: [86, 98], torso: 168, legs: { n: { to: [104, A] }, f: { to: [64, 158], foot: 50 } }, arms: { n: { a: [-40, -30] }, f: { a: [30, 50] } } }, hold: 0.0, move: 0.25 },
    { p: { hip: [114, 104], torso: 160, legs: { n: { to: [130, A] }, f: { to: [118, 150], bend: 'fwd' } }, arms: { n: { a: [-70, -60] }, f: { a: [-60, -50] } } }, hold: 0.05, move: 0.3 },
    { p: { hip: [136, 46], torso: 182, legs: { n: { to: [138, 127], foot: 25 }, f: { to: [160, 88], bend: 'fwd' } }, arms: { n: { a: [120, 140] }, f: { a: [178, 178] } } }, hold: 0.1, move: 0.4 },
    { p: { hip: [152, 108], torso: 155, legs: { n: { to: [170, A] }, f: { to: [173, A] } }, arms: { n: { a: [60, 70] }, f: { a: [58, 68] } } }, hold: 0.9, move: 0.01 },
  ],
};
lowerDemos['approach-test'] = { ...lowerDemos['approach-jump-2'], caption: 'Approach vertical = best touch − standing reach' };
