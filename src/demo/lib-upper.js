// Upper body, planks and anti-rotation core.
const A = 167;
const LIGHT = '#E4E1D7';
const standLegs = { n: { to: [121, A] }, f: { to: [125, A] } };
const kneelBack = { a: [2, -90], foot: -95 };

const plankLegs = { n: { to: [40, 159], foot: 40 }, f: { to: [42, 158], foot: 40 } };
const pushLegs = (a) => ({ n: { a: [a, a], foot: 40 }, f: { a: [a + 0.6, a + 0.6], foot: 40 } });
const pushTop = { hip: [114.6, 131.4], torso: 110.3, legs: pushLegs(-69.7), arms: { n: { to: [161, 165], bend: 'bu' }, f: { to: [163, 165], bend: 'bu' } } };
const pushBot = { hip: [120.2, 151.7], torso: 95.2, legs: pushLegs(-84.8), arms: { n: { to: [161, 165], bend: 'bu' }, f: { to: [163, 165], bend: 'bu' } } };

export const upperDemos = {
  'db-bench-press': {
    muscles: ['chest', 'triceps', 'frontdelts'],
    props: [{ type: 'bench', x: 14, y: 128, w: 104 }, { type: 'db', at: 'fWrist' }, { type: 'db', at: 'nWrist' }],
    frames: [
      { p: { hip: [95, 121], torso: -90, legs: { n: { to: [128, A], bend: 'up' }, f: { to: [131, A], bend: 'up' } }, arms: { n: { to: [47, 68], bend: 'down' }, f: { to: [49, 67], bend: 'down' } } }, hold: 0.4, move: 1.4 },
      { p: { hip: [95, 121], torso: -90, legs: { n: { to: [128, A], bend: 'up' }, f: { to: [131, A], bend: 'up' } }, arms: { n: { to: [53, 107], bend: 'down' }, f: { to: [55, 106], bend: 'down' } } }, hold: 0.3, move: 1.0 },
    ],
  },
  'chest-press-machine': {
    muscles: ['chest', 'triceps', 'frontdelts'],
    props: [{ type: 'bench', x: 58, y: 120, w: 52 }, { type: 'line', a: [70, 118], b: [66, 40], w: 8, c: LIGHT }, { type: 'line', a: [70, 40], b: [168, 40], w: 4 }, { type: 'handle', at: 'mid' }],
    frames: [
      { p: { hip: [84, 113], torso: 180, legs: { n: { to: [124, A], bend: 'up' }, f: { to: [127, A], bend: 'up' } }, arms: { n: { to: [106, 66], bend: 'back' }, f: { to: [107, 65], bend: 'back' } } }, hold: 0.35, move: 1.0 },
      { p: { hip: [84, 113], torso: 180, legs: { n: { to: [124, A], bend: 'up' }, f: { to: [127, A], bend: 'up' } }, arms: { n: { to: [137, 66], bend: 'down' }, f: { to: [138, 65], bend: 'down' } } }, hold: 0.4, move: 1.4 },
    ],
  },
  pushup: { muscles: ['chest', 'triceps', 'abs'], frames: [{ p: pushTop, hold: 0.4, move: 1.3 }, { p: pushBot, hold: 0.25, move: 1.0 }] },
  'incline-pushup': {
    muscles: ['chest', 'triceps', 'abs'],
    props: [{ type: 'box', x: 128, y: 124, w: 42 }],
    frames: [
      { p: { hip: [98.3, 106.7], torso: 134, legs: plankLegs, arms: { n: { to: [142, 121], bend: 'bu' }, f: { to: [144, 121], bend: 'bu' } } }, hold: 0.4, move: 1.3 },
      { p: { hip: [109.4, 121.3], torso: 121, legs: plankLegs, arms: { n: { to: [142, 121], bend: 'bu' }, f: { to: [144, 121], bend: 'bu' } } }, hold: 0.25, move: 1.0 },
    ],
  },
  'scap-pushup': {
    muscles: ['upperback', 'chest'],
    caption: 'Arms stay straight; only the shoulder blades move',
    frames: [
      { p: { ...pushTop, hip: [114.6, 133], torso: 114.5 }, hold: 0.35, move: 0.8 },
      { p: { ...pushTop, hip: [114.6, 129.5], torso: 111.5 }, hold: 0.35, move: 0.8 },
    ],
  },
  'floor-press': {
    muscles: ['chest', 'triceps'],
    props: [{ type: 'db', at: 'fWrist' }, { type: 'db', at: 'nWrist' }],
    frames: [
      { p: { hip: [110, 159], torso: -90, legs: { n: { to: [140, A], bend: 'up' }, f: { to: [143, A], bend: 'up' } }, arms: { n: { to: [62, 105], bend: 'down' }, f: { to: [64, 104], bend: 'down' } } }, hold: 0.4, move: 1.3 },
      { p: { hip: [110, 159], torso: -90, legs: { n: { to: [140, A], bend: 'up' }, f: { to: [143, A], bend: 'up' } }, arms: { n: { to: [69, 136], bend: 'down' }, f: { to: [71, 135], bend: 'down' } } }, hold: 0.4, move: 1.0 },
    ],
  },
  'incline-db-press': {
    muscles: ['chest', 'frontdelts', 'triceps'],
    props: [{ type: 'bench', x: 82, y: 128, w: 46 }, { type: 'line', a: [90, 128], b: [58, 82], w: 9, c: LIGHT }, { type: 'db', at: 'fWrist' }, { type: 'db', at: 'nWrist' }],
    frames: [
      { p: { hip: [100, 121], torso: 215, legs: { n: { to: [146, A], bend: 'up' }, f: { to: [149, A], bend: 'up' } }, arms: { n: { to: [73, 27], bend: 'down' }, f: { to: [75, 26], bend: 'down' } } }, hold: 0.4, move: 1.4 },
      { p: { hip: [100, 121], torso: 215, legs: { n: { to: [146, A], bend: 'up' }, f: { to: [149, A], bend: 'up' } }, arms: { n: { to: [85, 72], bend: 'down' }, f: { to: [87, 71], bend: 'down' } } }, hold: 0.3, move: 1.0 },
    ],
  },
  'lat-pulldown': {
    muscles: ['lats', 'biceps', 'upperback'],
    props: [{ type: 'bench', x: 90, y: 117, w: 40 }, { type: 'line', a: [122, 95], b: [148, 95], w: 7, c: LIGHT }, { type: 'stack', x: 162, top: -6 }, { type: 'pulley', x: 128, y: -8 }, { type: 'cable', from: [128, -8], to: 'mid' }, { type: 'bar', at: 'mid', r: 0, len: 22 }],
    frames: [
      { p: { hip: [110, 111], torso: 186, legs: { n: { to: [146, A] }, f: { to: [149, A] } }, arms: { n: { to: [121, 6], bend: 'back' }, f: { to: [123, 5], bend: 'back' } } }, hold: 0.4, move: 1.1 },
      { p: { hip: [110, 111], torso: 188, legs: { n: { to: [146, A] }, f: { to: [149, A] } }, arms: { n: { to: [116, 64], bend: 'down' }, f: { to: [118, 63], bend: 'down' } } }, hold: 0.45, move: 1.4 },
    ],
  },
  'band-pulldown': {
    muscles: ['lats', 'biceps'],
    props: [{ type: 'line', a: [134, -22], b: [140, -22], w: 4 }, { type: 'band', from: [137, -20], to: 'mid' }],
    frames: [
      { p: { hip: [110, 123], torso: 183, legs: { n: kneelBack, f: { a: [3, -88], foot: -95 } }, arms: { n: { to: [125, 21], bend: 'back' }, f: { to: [127, 20], bend: 'back' } } }, hold: 0.4, move: 1.0 },
      { p: { hip: [110, 123], torso: 184, legs: { n: kneelBack, f: { a: [3, -88], foot: -95 } }, arms: { n: { to: [117, 78], bend: 'down' }, f: { to: [119, 77], bend: 'down' } } }, hold: 0.45, move: 1.3 },
    ],
  },
  'band-row': {
    muscles: ['lats', 'upperback', 'biceps'],
    props: [{ type: 'band', from: [164, 158], to: 'nWrist' }],
    frames: [
      { p: { hip: [80, 160], torso: 172, legs: { n: { a: [90, 90], foot: 175 }, f: { a: [91, 91], foot: 175 } }, arms: { n: { to: [136, 113], bend: 'down' }, f: { to: [137, 112], bend: 'down' } } }, hold: 0.35, move: 1.0 },
      { p: { hip: [80, 160], torso: 184, legs: { n: { a: [90, 90], foot: 175 }, f: { a: [91, 91], foot: 175 } }, arms: { n: { to: [94, 120], bend: 'back' }, f: { to: [95, 119], bend: 'back' } } }, hold: 0.5, move: 1.3 },
    ],
  },
  'db-row': {
    muscles: ['lats', 'upperback', 'biceps'],
    props: [{ type: 'bench', x: 50, y: 126, w: 104 }, { type: 'db', at: 'nWrist' }],
    frames: [
      { p: { hip: [100, 82], torso: 110, legs: { n: { to: [112, A] }, f: { a: [0, -90] } }, arms: { n: { to: [146, 118] }, f: { to: [148, 121] } } }, hold: 0.35, move: 1.0 },
      { p: { hip: [100, 82], torso: 110, legs: { n: { to: [112, A] }, f: { a: [0, -90] } }, arms: { n: { to: [116, 92], bend: 'up' }, f: { to: [148, 121] } } }, hold: 0.5, move: 1.3 },
    ],
  },
  'bb-row': {
    muscles: ['lats', 'upperback', 'biceps', 'lowback'],
    props: [{ type: 'bar', at: 'mid', r: 14 }],
    frames: [
      { p: { hip: [92, 95], torso: 128, legs: standLegs, arms: { n: { to: [128, 117] }, f: { to: [130, 117] } } }, hold: 0.35, move: 1.0 },
      { p: { hip: [92, 95], torso: 128, legs: standLegs, arms: { n: { to: [120, 90], bend: 'up' }, f: { to: [122, 90], bend: 'up' } } }, hold: 0.45, move: 1.3 },
    ],
  },
  'half-kneeling-db-press': {
    muscles: ['delts', 'triceps', 'abs'],
    props: [{ type: 'db', at: 'nWrist', v: true }],
    frames: [
      { p: { hip: [106, 123], torso: 180, legs: { n: kneelBack, f: { to: [148, A] } }, arms: { n: { to: [113, 66], bend: 'fd' }, f: { a: [10, 60] } } }, hold: 0.4, move: 1.2 },
      { p: { hip: [106, 123], torso: 180, legs: { n: kneelBack, f: { to: [148, A] } }, arms: { n: { to: [110, 20], bend: 'fd' }, f: { a: [10, 60] } } }, hold: 0.4, move: 1.1 },
    ],
  },
  'face-pull': {
    muscles: ['reardelts', 'upperback'],
    props: [{ type: 'stack', x: 196, top: 6 }, { type: 'pulley', x: 196, y: 32 }, { type: 'rope', from: [196, 32], to: 'mid' }],
    frames: [
      { p: { hip: [119, 86], torso: 181, legs: standLegs, arms: { n: { to: [171, 34], bend: 'down' }, f: { to: [172, 33], bend: 'down' } } }, hold: 0.35, move: 1.0 },
      { p: { hip: [119, 86], torso: 183, legs: standLegs, arms: { n: { to: [125, 22], bend: 'back' }, f: { to: [126, 21], bend: 'back' } } }, hold: 0.5, move: 1.3 },
    ],
  },
  'band-pull-apart': {
    view: 'front',
    muscles: ['reardelts', 'upperback'],
    props: [{ type: 'bandBetween', a: 'aWrist', b: 'bWrist' }],
    frames: [
      { p: { hip: [120, 86], torso: 180, legs: { a: { to: [112, A] }, b: { to: [128, A] } }, arms: { a: { to: [114, 42], sc: [0.32, 0.32], bend: 'up' }, b: { to: [126, 42], sc: [0.32, 0.32], bend: 'up' } } }, hold: 0.3, move: 1.0 },
      { p: { hip: [120, 86], torso: 180, legs: { a: { to: [112, A] }, b: { to: [128, A] } }, arms: { a: { to: [52, 40], sc: [1, 1], bend: 'up' }, b: { to: [188, 40], sc: [1, 1], bend: 'up' } } }, hold: 0.5, move: 1.2 },
    ],
  },
  'lateral-raise': {
    view: 'front',
    muscles: ['delts'],
    props: [{ type: 'db', at: 'aWrist' }, { type: 'db', at: 'bWrist' }],
    frames: [
      { p: { hip: [120, 86], torso: 180, legs: { a: { to: [112, A] }, b: { to: [128, A] } }, arms: { a: { a: [-9, -9] }, b: { a: [9, 9] } } }, hold: 0.35, move: 1.0 },
      { p: { hip: [120, 86], torso: 180, legs: { a: { to: [112, A] }, b: { to: [128, A] } }, arms: { a: { a: [-86, -80] }, b: { a: [86, 80] } } }, hold: 0.45, move: 1.4 },
    ],
  },
  'cable-lateral-raise': {
    view: 'front',
    muscles: ['delts'],
    props: [{ type: 'stack', x: 178, top: 40 }, { type: 'pulley', x: 176, y: 160 }, { type: 'cable', from: [176, 160], to: 'aWrist' }],
    frames: [
      { p: { hip: [120, 86], torso: 180, legs: { a: { to: [112, A] }, b: { to: [128, A] } }, arms: { a: { to: [126, 98] }, b: { to: [133, 86], bend: 'right' } } }, hold: 0.35, move: 1.0 },
      { p: { hip: [120, 86], torso: 180, legs: { a: { to: [112, A] }, b: { to: [128, A] } }, arms: { a: { to: [52, 40] }, b: { to: [133, 86], bend: 'right' } } }, hold: 0.45, move: 1.4 },
    ],
  },
  'db-curl': {
    muscles: ['biceps', 'forearms'],
    props: [{ type: 'db', at: 'fWrist' }, { type: 'db', at: 'nWrist' }],
    frames: [
      { p: { hip: [119, 86], torso: 180, legs: standLegs, arms: { n: { a: [3, 3] }, f: { a: [2, 2] } } }, hold: 0.35, move: 1.0 },
      { p: { hip: [119, 86], torso: 180, legs: standLegs, arms: { n: { a: [8, 150] }, f: { a: [7, 149] } } }, hold: 0.4, move: 1.4 },
    ],
  },
  'band-curl': {
    muscles: ['biceps', 'forearms'],
    props: [{ type: 'band', from: [122, 168], to: 'nWrist' }],
    frames: [
      { p: { hip: [119, 86], torso: 180, legs: standLegs, arms: { n: { a: [3, 3] }, f: { a: [2, 2] } } }, hold: 0.35, move: 1.0 },
      { p: { hip: [119, 86], torso: 180, legs: standLegs, arms: { n: { a: [8, 150] }, f: { a: [7, 149] } } }, hold: 0.4, move: 1.4 },
    ],
  },
  'triceps-pushdown': {
    muscles: ['triceps'],
    props: [{ type: 'stack', x: 172, top: -4 }, { type: 'pulley', x: 168, y: 2 }, { type: 'cable', from: [168, 2], to: 'mid' }, { type: 'bar', at: 'mid', r: 0, len: 9 }],
    frames: [
      { p: { hip: [117, 86], torso: 173, legs: standLegs, arms: { n: { a: [12, 140] }, f: { a: [11, 139] } } }, hold: 0.35, move: 1.0 },
      { p: { hip: [117, 86], torso: 173, legs: standLegs, arms: { n: { a: [12, 6] }, f: { a: [11, 5] } } }, hold: 0.45, move: 1.3 },
    ],
  },
  'band-pushdown': {
    muscles: ['triceps'],
    props: [{ type: 'line', a: [148, -6], b: [154, -6], w: 4 }, { type: 'band', from: [151, -4], to: 'nWrist' }],
    frames: [
      { p: { hip: [117, 86], torso: 173, legs: standLegs, arms: { n: { a: [12, 140] }, f: { a: [11, 139] } } }, hold: 0.35, move: 1.0 },
      { p: { hip: [117, 86], torso: 173, legs: standLegs, arms: { n: { a: [12, 6] }, f: { a: [11, 5] } } }, hold: 0.45, move: 1.3 },
    ],
  },
  'db-overhead-triceps': {
    muscles: ['triceps'],
    props: [{ type: 'db', at: 'mid', v: true }],
    frames: [
      { p: { hip: [119, 86], torso: 180, legs: standLegs, arms: { n: { a: [172, -12] }, f: { a: [171, -13] } } }, hold: 0.35, move: 1.1 },
      { p: { hip: [119, 86], torso: 180, legs: standLegs, arms: { n: { a: [176, 178] }, f: { a: [175, 177] } } }, hold: 0.45, move: 1.3 },
    ],
  },
  plank: {
    muscles: ['abs', 'obliques'],
    frames: [
      { p: { hip: [120, 146], torso: 99.2, legs: plankLegs, arms: { n: { to: [194, 165], bend: 'down' }, f: { to: [196, 165], bend: 'down' } } }, hold: 1.2, move: 1.0 },
      { p: { hip: [120, 145], torso: 99, legs: plankLegs, arms: { n: { to: [194, 165], bend: 'down' }, f: { to: [196, 165], bend: 'down' } } }, hold: 1.2, move: 1.0 },
    ],
  },
  'side-plank': {
    // Front view of someone lying on their side. Body is ONE straight line at 106° from feet to head;
    // bottom forearm flat on the floor directly under the bottom shoulder; top arm to the sky.
    view: 'front',
    muscles: ['obliques', 'gluteMed'],
    frames: [
      { p: { hip: [102, 153], torso: 118, legs: { a: { a: [-72, -72], foot: 0 }, b: { a: [-83, -83], foot: 0 } }, arms: { a: { a: [180, 180] }, b: { a: [0, 90], sc: [1, 0.6] } } }, hold: 0.4, move: 1.1 },
      { p: { hip: [100, 140.4], torso: 106, legs: { a: { a: [-63, -63], foot: 0 }, b: { a: [-74, -74], foot: 0 } }, arms: { a: { a: [180, 180] }, b: { a: [0, 90], sc: [1, 0.6] } } }, hold: 1.6, move: 1.1 },
    ],
  },
  'pallof-press': {
    // Facing you, cable from the side. Hands start at the chest and press straight out toward you
    // (arms get "shorter" on screen = pointing at the camera). The cable tries to rotate you; don't let it.
    view: 'front',
    caption: 'The cable pulls you sideways. Press out and do not let it turn you.',
    muscles: ['obliques', 'abs'],
    props: [{ type: 'stack', x: 26, top: 20 }, { type: 'pulley', x: 46, y: 52 }, { type: 'cable', from: [46, 52], to: 'mid' }],
    frames: [
      { p: { hip: [124, 88], torso: 180, legs: { a: { a: [6, 6], sc: [0.96, 0.96] }, b: { a: [-6, -6], sc: [0.96, 0.96] } }, arms: { a: { to: [121, 52], bend: 'left' }, b: { to: [127, 52], bend: 'right' } } }, hold: 0.4, move: 1.0 },
      { p: { hip: [124, 88], torso: 180, legs: { a: { a: [6, 6], sc: [0.96, 0.96] }, b: { a: [-6, -6], sc: [0.96, 0.96] } }, arms: { a: { to: [122, 56], sc: [0.55, 0.55] }, b: { to: [126, 56], sc: [0.55, 0.55] } } }, hold: 1.2, move: 1.0 },
    ],
  },
};
upperDemos['triceps-rope'] = { ...upperDemos['triceps-pushdown'], props: [{ type: 'stack', x: 172, top: -4 }, { type: 'pulley', x: 168, y: 2 }, { type: 'rope', from: [168, 2], to: 'mid' }] };
upperDemos['neutral-pulldown'] = { ...upperDemos['lat-pulldown'], props: upperDemos['lat-pulldown'].props.map((p) => (p.type === 'bar' ? { type: 'handle', at: 'mid' } : p)) };
upperDemos['bb-floor-press'] = { ...upperDemos['floor-press'], props: [{ type: 'bar', at: 'mid', r: 14 }] };
upperDemos['kb-row'] = { ...upperDemos['db-row'], props: [{ type: 'bench', x: 50, y: 126, w: 104 }, { type: 'kb', at: 'nWrist' }] };
