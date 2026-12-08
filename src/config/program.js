// ─────────────────────────────────────────────────────────────────────────────
// ATHLETIC BASE — 12 weeks, 4 days (upper/lower, each twice a week). Edit freely.
//   Blocks of 4 weeks. Weeks 4, 8 and 12 are lighter (about a third fewer sets).
//   Effort is "reps in reserve" (RIR): reps you could still do. Never to failure.
//   options: the first one your location has is used; the rest are swaps.
// ─────────────────────────────────────────────────────────────────────────────
export const PROGRAM_ID = 'athletic-v1';
export const TOTAL_WEEKS = 12;
export const ORDER = ['lowerA', 'upperA', 'lowerB', 'upperB']; // always alternates lower / upper
export const DEFAULT_DAYS = [1, 4, 6, 0]; // Mon, Thu, Sat, Sun
export const LIGHT_WEEKS = [4, 8, 12];
export const JUMP_TEST_WEEKS = [1, 4, 8, 12];
export const BIKE_CHECK_WEEKS = [1, 4, 8, 12];

export const blockOf = (w) => (w <= 4 ? 1 : w <= 8 ? 2 : 3);
export const isLight = (w) => LIGHT_WEEKS.includes(w);

export const BLOCKS = {
  1: { name: 'Block 1 · Technique', blurb: 'Learn every movement, leave plenty in the tank, build the habit and an aerobic base.' },
  2: { name: 'Block 2 · Build', blurb: 'A little more load and a few more sets. Landings and jumps progress only if they stay clean.' },
  3: { name: 'Block 3 · Perform', blurb: 'Your strongest, fittest block. Week 12 is lighter, with re-tests so you can see the progress.' },
};

const rirFor = (w) => (isLight(w) ? '3–4' : w <= 2 ? '3' : w <= 4 ? '2–3' : w <= 8 ? '2–3' : '2');
const mainSets = (w) => (isLight(w) ? 2 : w === 1 ? 2 : 3);
const accSets = (w) => (isLight(w) ? 1 : 2);

export const DAY_INFO = {
  lowerA: { title: 'Lower A', subtitle: 'Jumps · Squat · Hinge · Single-leg', focus: 'Lower body strength and jump' },
  upperA: { title: 'Upper A', subtitle: 'Press · Row · Pulldown · Core', focus: 'Upper body strength' },
  lowerB: { title: 'Lower B', subtitle: 'Landings · Step-up · Hips · Carry', focus: 'Athletic lower body' },
  upperB: { title: 'Upper B', subtitle: 'Incline · Rows · Arms · Core + longest easy cardio', focus: 'Upper body muscle and aerobic base' },
};

// Warm-ups (about 8 min) and cool-downs (about 4 min). [exercise, dose]
export const WARMUPS = {
  lower: [['bike', '4 min easy (or brisk walk)'], ['leg-swing', '10 each way, each leg'], ['bw-squat', '8 slow reps'], ['glute-bridge', '10 reps'], ['ankle-rock', '6 each side'], ['hip-hinge-drill', '8 reps']],
  upper: [['bike', '3 min easy (or brisk walk)'], ['arm-circle', '10 forward, 10 back'], ['band-pull-apart', '12 reps (or wall slides)'], ['scap-pushup', '8 reps'], ['cat-cow', '6 slow reps'], ['thoracic-rotation', '5 each side']],
};
export const COOLDOWNS = {
  lower: [['hamstring-stretch', '30 s each side'], ['hip-flexor-stretch', '30 s each side'], ['calf-stretch', '30 s each side']],
  upper: [['doorway-chest-stretch', '30 s each side'], ['lat-stretch', '40 s'], ['cross-body-shoulder', '20 s each side']],
};
// Daily 8-minute mobility routine (every day, gym or not).
export const MOBILITY = [['9090-hip-switch', '8 switches'], ['hip-flexor-stretch', '30 s each side'], ['banded-hamstring-raise', '8 each leg (no band: hamstring stretch 30 s)'], ['ankle-rock', '8 each side'], ['thoracic-rotation', '6 each side'], ['wall-slide', '8 slow reps']];

const CARDIO = ['bike', 'treadmill-walk', 'stairmaster', 'brisk-walk'];
// Easy cardio minutes: start, and the most it grows to (it only grows while the talk test feels easy).
export const CARDIO_PLAN = { lowerA: [10, 10], upperA: [15, 20], lowerB: [10, 10], upperB: [20, 25] };

const lift = (slot, options, sets, reps, rest, w, extra = {}) => ({ kind: 'lift', slot, options, sets, reps, rest, rir: rirFor(w), ...extra });

/** Jump/landing prescription by level (1–3). Level only rises when landings were clean. */
export function jumpBlock(day, level, w) {
  const L = Math.max(1, Math.min(3, level));
  if (day === 'lowerA') {
    if (JUMP_TEST_WEEKS.includes(w)) return [{ kind: 'jump', slot: 'landing', options: ['snap-down'], sets: 1, reps: [3, 3], rest: 60, note: 'Landing practice before the test.' }, { kind: 'jumptest', slot: 'test', options: ['jump-test'], attempts: 3 }];
    const light = isLight(w);
    const lv = {
      1: [{ kind: 'jump', slot: 'landing', options: ['snap-down'], sets: 2, reps: [3, 3], rest: 60 }, { kind: 'jump', slot: 'jump', options: ['vertical-jump'], sets: light ? 1 : 2, reps: [3, 3], rest: 75, max: true }],
      2: [{ kind: 'jump', slot: 'landing', options: ['snap-down'], sets: 1, reps: [3, 3], rest: 60 }, { kind: 'jump', slot: 'jump', options: ['vertical-jump'], sets: light ? 2 : 3, reps: [3, 3], rest: 90, max: true }],
      3: [{ kind: 'jump', slot: 'jump', options: ['vertical-jump'], sets: light ? 2 : 3, reps: [3, 3], rest: 90, max: true }, { kind: 'jump', slot: 'jump2', options: ['broad-jump'], sets: 2, reps: [2, 2], rest: 90, max: true }],
    };
    return lv[L];
  }
  // lowerB
  const sets = L === 1 ? 1 : 2;
  return [{ kind: 'jump', slot: 'landing', options: ['lateral-hop-stick'], sets: isLight(w) ? 1 : sets, reps: [2, 2], rest: 60, perSide: true, note: 'Stick each landing for 2 seconds.' }];
}

export function buildSession(w, day, { jumpLevel = 1 } = {}) {
  const ms = mainSets(w), as = accSets(w), b = blockOf(w), light = isLight(w);
  const info = DAY_INFO[day];
  let slots = [];
  if (day === 'lowerA') {
    slots = [
      ...jumpBlock('lowerA', jumpLevel, w),
      lift('squat', ['goblet-squat', 'kb-goblet-squat', 'bw-squat'], ms, b === 1 ? [8, 10] : [6, 10], 120, w),
      lift('hinge', ['db-rdl', 'bb-rdl', 'kb-deadlift'], ms, [8, 10], 120, w),
      lift('single-leg', b === 1 ? ['reverse-lunge', 'split-squat'] : ['split-squat', 'reverse-lunge'], Math.max(2, as), b === 1 ? [6, 8] : [8, 10], 75, w, { perSide: true }),
      lift('calves', ['single-leg-calf-raise'], 2, [10, 12], 30, w, { perSide: true, pair: 'A1' }),
      lift('core', ['dead-bug'], 2, [6, 8], 45, w, { perSide: true, pair: 'A2', rir: '—' }),
    ];
  } else if (day === 'upperA') {
    slots = [
      lift('press', ['db-bench-press', 'chest-press-machine', 'floor-press', 'bb-floor-press', 'pushup'], ms, [8, 10], 60, w, { pair: 'A1' }),
      lift('row', ['seated-cable-row', 'db-row', 'band-row', 'bb-row'], ms, [10, 12], 75, w, { pair: 'A2' }),
      lift('pulldown', ['lat-pulldown', 'neutral-pulldown', 'band-pulldown'], light ? 2 : b === 1 ? 2 : 3, [10, 12], 75, w),
      lift('ohp', ['half-kneeling-db-press', 'pushup'], 2, [8, 10], 60, w, { perSide: true }),
      lift('rear-delt', ['face-pull', 'band-pull-apart'], 2, [12, 15], 45, w),
      lift('core', ['side-plank'], 2, b === 1 ? [20, 30] : b === 2 ? [25, 35] : [30, 40], 30, w, { perSide: true, rir: '—' }),
    ];
  } else if (day === 'lowerB') {
    slots = [
      ...jumpBlock('lowerB', jumpLevel, w),
      lift('step', ['step-up', 'reverse-lunge'], light ? 2 : b === 1 ? 2 : 3, [8, 8], 75, w, { perSide: true }),
      lift('hips', ['back-extension', 'glute-bridge'], light ? 2 : b === 1 ? 2 : 3, [10, 12], 75, w),
      b === 1 ? lift('hinge-b', ['cable-pull-through', 'kb-deadlift', 'glute-bridge'], 2, [10, 12], 60, w)
        : lift('hinge-b', ['kb-swing', 'cable-pull-through', 'kb-deadlift'], light ? 2 : 3, [6, 8], 75, w, { note: 'Swings only once the hinge is solid; otherwise use the pull-through.' }),
      lift('carry', ['farmer-carry'], 3, [30, 40], 60, w, { note: 'Seconds of walking. Heavy but tall.' }),
      lift('anti-rotation', ['pallof-press', 'band-pallof'], 2, [8, 8], 45, w, { perSide: true, rir: '—' }),
      lift('extra', ['leg-curl', 'glute-bridge'], 2, [10, 12], 60, w, { optional: true, note: 'Only if you have time left.' }),
    ];
  } else {
    slots = [
      lift('incline', ['incline-db-press', 'chest-press-machine', 'incline-pushup'], ms, [8, 12], 90, w),
      lift('one-arm-row', ['db-row', 'kb-row', 'seated-cable-row', 'band-row'], ms, [10, 12], 60, w, { perSide: true }),
      lift('pulldown-b', ['neutral-pulldown', 'lat-pulldown', 'band-pulldown'], 2, [10, 12], 75, w),
      lift('lateral', ['lateral-raise', 'cable-lateral-raise'], 2, [12, 15], 45, w),
      lift('curl', ['db-curl', 'band-curl'], 2, [10, 12], 30, w, { pair: 'B1' }),
      lift('triceps', ['triceps-rope', 'triceps-pushdown', 'band-pushdown', 'db-overhead-triceps'], 2, [10, 12], 45, w, { pair: 'B2' }),
      lift('abs', ['knee-raise-chair', 'reverse-crunch'], 2, [8, 12], 45, w, { rir: '—' }),
    ];
  }
  const cardioCheck = day === 'upperB' && BIKE_CHECK_WEEKS.includes(w);
  slots.push({ kind: 'cardio', slot: 'cardio', options: cardioCheck ? ['bike'] : CARDIO, check: cardioCheck, plan: CARDIO_PLAN[day] });
  return {
    week: w, day, block: b, light,
    title: info.title, subtitle: info.subtitle, focus: info.focus,
    warmup: WARMUPS[day.startsWith('lower') ? 'lower' : 'upper'],
    cooldown: COOLDOWNS[day.startsWith('lower') ? 'lower' : 'upper'],
    slots,
    coach: light ? 'Lighter week on purpose: fewer sets, more reps in the tank. Recovery is when you adapt.' : b === 1 ? 'Technique first. Stop each set with the reps in reserve shown. Smooth, controlled reps.' : b === 2 ? 'Add load only when the app suggests it. Every rep should still look clean.' : 'Your strongest block. Push the main lifts, keep the reps in reserve honest.',
  };
}
