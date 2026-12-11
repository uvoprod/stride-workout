// ─────────────────────────────────────────────────────────────────────────────
// ATHLETIC PROGRAMME — exercise details. Merged into exercises.js.
//   needs:    equipment keys (see config/equipment.js). [] = bodyweight / anywhere.
//   mistakes: common errors shown under the demo.
//   demo:     id in src/demo (defaults to the exercise id).
// ─────────────────────────────────────────────────────────────────────────────

const E = (name, muscle, mode, needs, cues, mistakes, more = {}) => ({ name, muscle, mode, needs, cues, mistakes, startKg: null, inc: more.inc ?? (mode === 'kg' ? 2.5 : 0), swaps: [], ...more });

// New exercises
export const newExercises = {
  'snap-down': E('Snap-down to stick', 'Landing', 'jump', [], ['Rise onto your toes with arms high.', 'Snap down fast into a quarter squat: hips back, knees over toes.', 'Freeze for 2 seconds. Land quietly.'], ['Knees caving inward on the landing.', 'Landing stiff-legged and loud.', 'Wobbling: slow down until you can freeze.']),
  'lateral-hop-stick': E('Lateral hop and stick', 'Landing, hips', 'jump', [], ['Stand on one leg, hop sideways a short distance.', 'Land on the other leg, soft knee, hips back.', 'Hold the landing for 2 seconds before the next hop.'], ['Jumping too far before landings are steady.', 'Knee collapsing inward.', 'Rushing into the next hop.'], { perSide: true }),
  'single-leg-calf-raise': E('Single-leg calf raise', 'Calves', 'reps', [], ['Ball of one foot on a step edge, light hand on a wall.', 'Lower the heel slowly for a full stretch.', 'Rise as high as you can, pause 1 second.'], ['Bouncing at the bottom.', 'Bending the knee to cheat.', 'Rushing: these work best slow.'], { perSide: true, optionalWeight: true, each: true, inc: 2, startKg: null }),
  pushup: E('Push-up', 'Chest, triceps', 'reps', [], ['Hands under shoulders, body one straight line.', 'Lower until your chest is a fist from the floor.', 'Elbows about 45° from your body.'], ['Hips sagging or piking up.', 'Elbows flared straight out.', 'Half reps.']),
  'scap-pushup': E('Scapular push-up', 'Shoulder blades', 'reps', [], ['Arms stay straight in a high plank.', 'Let the chest sink between the shoulders, then push the floor away.', 'Slow and controlled.'], ['Bending the elbows.', 'Letting the hips sag.']),
  'floor-press': E('Dumbbell floor press', 'Chest, triceps', 'kg', ['db'], ['Lie on the floor, knees bent.', 'Lower until your upper arms touch the floor.', 'Press up over your chest.'], ['Bouncing the elbows off the floor.', 'Flaring elbows to 90°.'], { each: true, inc: 2 }),
  'bb-floor-press': E('Barbell floor press', 'Chest, triceps', 'kg', ['barbell'], ['Lie under the bar, grip just wider than shoulders.', 'Lower until your upper arms touch the floor.', 'Press up over your chest.'], ['Getting under a heavy bar with no one around: keep it light.', 'Bouncing elbows.'], { inc: 2.5 }),
  'band-row': E('Seated band row', 'Back', 'reps', ['band'], ['Band around your feet, sit tall.', 'Pull your hands to your belly, squeeze the shoulder blades.', 'Let the band pull you forward slowly.'], ['Leaning back to finish the rep.', 'Shrugging the shoulders up.']),
  'band-pulldown': E('Band pulldown', 'Back', 'reps', ['band'], ['Band anchored high, kneel tall.', 'Pull elbows down to your ribs.', 'Return slowly with arms long.'], ['Leaning back a lot.', 'Pulling with the hands instead of the elbows.']),
  'neutral-pulldown': E('Neutral-grip pulldown', 'Back', 'kg', ['latpull'], ['Palms facing each other on the handle.', 'Pull to the top of your chest, elbows down and in.', 'Let the weight up slowly to a full stretch.'], ['Swinging the torso back.', 'Pulling behind the neck.'], { inc: 2.5 }),
  'half-kneeling-db-press': E('Half-kneeling one-arm press', 'Shoulders, core', 'kg', ['db'], ['One knee down, squeeze that glute.', 'Press the dumbbell up from your shoulder until your arm is straight.', 'Ribs down: do not arch your back.'], ['Leaning away from the weight.', 'Arching the lower back.'], { each: true, perSide: true, inc: 2 }),
  'band-pull-apart': E('Band pull-apart', 'Upper back', 'reps', ['band'], ['Arms straight in front at shoulder height.', 'Pull the band apart until it touches your chest.', 'Return slowly.'], ['Shrugging.', 'Bending the elbows a lot.']),
  'side-plank': E('Side plank', 'Obliques', 'time', [], ['Elbow under shoulder, body in one straight line.', 'Lift the hips and hold.', 'Breathe; stop when the hips drop.'], ['Hips sagging or rolling back.', 'Holding your breath.'], { perSide: true }),
  'back-extension': E('Back extension (glute focus)', 'Glutes, hamstrings', 'reps', ['backext'], ['Hip pad just below the hip crease.', 'Lower with a flat back, then squeeze the glutes to rise.', 'Stop when your body is in a straight line.'], ['Over-arching at the top.', 'Rounding hard at the bottom.', 'Swinging fast.'], { optionalWeight: true, inc: 2.5 }),
  'kb-deadlift': E('Kettlebell deadlift', 'Glutes, hamstrings', 'kg', ['kb'], ['Bell between your feet.', 'Hips back, flat back, grab the handle.', 'Stand up by pushing the floor away, squeeze glutes.'], ['Rounding the back.', 'Squatting it up with the knees only.'], { inc: 4 }),
  'kb-swing': E('Kettlebell swing', 'Glutes, hamstrings', 'kg', ['kb'], ['Hike the bell back between your legs like a football snap.', 'Snap the hips forward: the bell floats to chest height.', 'Arms are ropes: the hips do the work.'], ['Squatting instead of hinging.', 'Lifting with the arms.', 'Leaning back at the top.'], { inc: 4 }),
  'band-curl': E('Band curl', 'Biceps', 'reps', ['band'], ['Stand on the band, elbows pinned to your sides.', 'Curl up, squeeze.', 'Lower slowly.'], ['Swinging the body.', 'Elbows drifting forward.']),
  'band-pushdown': E('Band pushdown', 'Triceps', 'reps', ['band'], ['Band anchored high, elbows pinned.', 'Push down until arms are straight.', 'Let it up slowly.'], ['Elbows moving forward and back.', 'Leaning over the band.']),
  'knee-raise-chair': E("Captain's chair knee raise", 'Abs', 'reps', ['chair'], ['Back flat on the pad, forearms on the arm pads.', 'Raise your knees to hip height or higher.', 'Lower slowly; no swinging.'], ['Swinging the legs.', 'Arching away from the back pad.']),
  'reverse-crunch': E('Reverse crunch', 'Abs', 'reps', [], ['On your back, knees bent at 90°.', 'Curl your hips off the floor toward your ribs.', 'Lower slowly.'], ['Using momentum.', 'Lifting the head and neck.']),
  'bb-rdl': E('Barbell Romanian deadlift', 'Hamstrings, glutes', 'kg', ['barbell'], ['Start standing, bar at your thighs.', 'Push hips back, bar slides down your legs.', 'Stop at a hamstring stretch, then squeeze glutes to stand.'], ['Rounding the back.', 'Bar drifting away from the legs.', 'Bending the knees into a squat.'], { inc: 2.5 }),
  'bb-row': E('Barbell bent-over row', 'Back', 'kg', ['barbell'], ['Hinge to about 45°, flat back.', 'Pull the bar to your lower ribs.', 'Lower with control.'], ['Standing up as you pull.', 'Rounding the back.'], { inc: 2.5 }),
  'kb-row': E('One-arm kettlebell row', 'Back', 'kg', ['kb'], ['Hand and knee on a bench, back flat.', 'Pull the bell to your hip.', 'Lower slowly.'], ['Twisting the torso.', 'Shrugging.'], { each: true, perSide: true, inc: 4 }),
  'kb-goblet-squat': E('Kettlebell goblet squat', 'Quads, glutes', 'kg', ['kb'], ['Hold the bell by the horns against your chest.', 'Sit down between your hips, chest tall.', 'Drive up through your whole foot.'], ['Heels lifting.', 'Knees caving in.', 'Chest dropping forward.'], { inc: 4, demo: 'goblet-squat' }),
  'band-pallof': E('Band Pallof press', 'Core', 'reps', ['band'], ['Band anchored at chest height, stand side-on.', 'Press straight out and hold 2 seconds.', 'Do not let the band turn you.'], ['Rotating toward the anchor.', 'Arching the back.'], { perSide: true, demo: 'pallof-press' }),
  'bw-squat': E('Bodyweight squat', 'Warm-up', 'reps', [], ['Feet shoulder-width, arms forward.', 'Sit down between your hips.', 'Smooth, full range.'], ['Heels lifting.']),
  'hip-hinge-drill': E('Hip hinge drill', 'Warm-up', 'reps', [], ['Hands on hips, soft knees.', 'Push hips back until you feel the hamstrings.', 'Stand tall by squeezing glutes.'], ['Rounding the back.', 'Bending at the knees instead of the hips.']),
  'leg-swing': E('Leg swings', 'Warm-up', 'reps', [], ['Hold a wall or rail for balance.', 'Swing one leg forward and back, relaxed.', 'Gradually bigger.'], ['Swinging so hard your back rounds.']),
  'arm-circle': E('Arm circles', 'Warm-up', 'reps', [], ['Big, slow circles.', 'Forward then backward.', 'Keep ribs down.'], ['Arching the back.']),
  'cat-cow': E('Cat–cow', 'Spine', 'reps', [], ['On hands and knees.', 'Round the whole back up, then let it sink and look up.', 'Move slowly with your breath.'], ['Only moving the neck.']),
  'thoracic-rotation': E('Quadruped thoracic rotation', 'Upper back', 'reps', [], ['On hands and knees, one hand reaches under your body.', 'Then rotate and reach that hand up to the ceiling.', 'Follow your hand with your eyes.'], ['Twisting from the lower back.', 'Sitting back off the knees.'], { perSide: true }),
  'wall-slide': E('Wall slide', 'Shoulders, posture', 'reps', [], ['Back, head and arms against the wall.', 'Slide arms from a W up to a Y.', 'Ribs down; stop if your arms leave the wall.'], ['Arching the back to reach higher.', 'Shrugging.']),
  '9090-hip-switch': E('90/90 hip switch', 'Hips', 'reps', [], ['Sit with both knees bent at 90°.', 'Rotate both knees to the other side.', 'Sit tall; use your hands if needed.'], ['Slumping backward.', 'Forcing range that pinches.']),
  'hip-flexor-stretch': E('Half-kneeling hip flexor stretch', 'Hip flexors', 'time', [], ['One knee down, squeeze that glute.', 'Tuck your tailbone and shift slightly forward.', 'Reach the same-side arm up.'], ['Arching the lower back instead of tucking.', 'Lunging far forward.'], { perSide: true }),
  'banded-hamstring-raise': E('Band hamstring raise', 'Hamstrings', 'reps', ['band'], ['On your back, band around one foot.', 'Raise the straight leg as high as is comfortable.', 'Other leg stays flat on the floor.'], ['Bending the raised knee a lot.', 'Lifting the other leg.'], { perSide: true }),
  'ankle-rock': E('Knee-to-wall ankle rock', 'Ankles', 'reps', [], ['Half-kneel facing a wall, front foot a few inches away.', 'Drive the knee forward over the toes toward the wall.', 'Front heel stays down.'], ['Heel lifting.', 'Knee caving inward.'], { perSide: true }),
  'hamstring-stretch': E('Hamstring stretch', 'Hamstrings', 'time', [], ['Heel on a low step, leg straight.', 'Hinge forward with a flat back.', 'Gentle pull, never pain.'], ['Rounding the back to reach further.'], { perSide: true }),
  'quad-stretch': E('Standing quad stretch', 'Quads', 'time', [], ['Hold a wall, pull your heel toward your glute.', 'Knees together, hips tucked.', 'Breathe slowly.'], ['Arching the back.', 'Knee drifting forward.'], { perSide: true }),
  'calf-stretch': E('Wall calf stretch', 'Calves', 'time', [], ['Hands on a wall, one leg back.', 'Back heel down, back leg straight.', 'Lean in gently.'], ['Back heel lifting.'], { perSide: true }),
  'figure4-stretch': E('Figure-4 glute stretch', 'Glutes', 'time', [], ['On your back, cross one ankle over the opposite knee.', 'Pull the bottom thigh toward you.', 'Relax the shoulders.'], ['Forcing the knee down.'], { perSide: true }),
  'childs-pose': E("Child's pose", 'Back, lats', 'time', [], ['Kneel and sit your hips back toward your heels.', 'Arms long on the floor.', 'Breathe into your back.'], ['Holding your breath.']),
  'doorway-chest-stretch': E('Doorway chest stretch', 'Chest', 'time', [], ['Forearm on a door frame, elbow at shoulder height.', 'Step through gently.', 'Feel it across the front of the chest.'], ['Arching forward through the lower back.', 'Elbow too high (shoulder pinch).'], { perSide: true }),
  'lat-stretch': E('Lat stretch', 'Lats', 'time', [], ['Hold a rack or post.', 'Sit hips back, arms long.', 'Feel the sides of your back lengthen.'], ['Rounding hard through the lower back.']),
  'cross-body-shoulder': E('Cross-body shoulder stretch', 'Rear shoulder', 'time', [], ['Pull one arm across your chest.', 'Keep the shoulder down.', 'Gentle.'], ['Shrugging up.'], { perSide: true }),
  bike: E('Stationary bike', 'Cardio', 'cardio', ['bike'], ['Seat so your knee is slightly bent at the bottom.', 'Easy pace: you can speak in full sentences.', 'Smooth circles, relaxed shoulders.'], ['Going too hard: easy means easy.', 'Seat too low (knees ache).']),
  'treadmill-walk': E('Treadmill incline walk', 'Cardio', 'cardio', ['treadmill'], ['A small incline, brisk pace.', 'Do not hold the rails.', 'Full-sentence breathing.'], ['Holding the rails and leaning back.', 'Speed so fast you cannot talk.']),
  stairmaster: E('StairMaster', 'Cardio', 'cardio', ['stairmaster'], ['Slow, steady steps; whole foot on the step.', 'Stand tall, light hands on the rails.', 'You should still be able to talk.'], ['Leaning on the rails.', 'Going so fast you gasp.']),
  'brisk-walk': E('Brisk walk', 'Cardio', 'cardio', [], ['Purposeful pace, arms swinging.', 'You can talk in full sentences.', 'Outdoors or indoors.'], [], { demo: 'treadmill-walk' }),
};

// Extra details for exercises that already existed
export const extraDetails = {
  'goblet-squat': { needs: ['db'], mistakes: ['Heels lifting off the floor.', 'Knees caving inward.', 'Chest collapsing forward.'] },
  'db-rdl': { needs: ['db'], mistakes: ['Rounding the back.', 'Dumbbells drifting away from the legs.', 'Turning it into a squat.'] },
  'reverse-lunge': { needs: [], mistakes: ['Front knee caving in.', 'Slamming the back knee down.', 'Leaning far forward.'] },
  'split-squat': { needs: [], mistakes: ['Stance too short.', 'Front heel lifting.', 'Back knee crashing into the floor.'] },
  'step-up': { needs: ['box'], mistakes: ['Pushing off the bottom foot.', 'Box too high.', 'Knee caving in.'] },
  'db-bench-press': { needs: ['db', 'bench'], mistakes: ['Bouncing the dumbbells off the chest.', 'Flaring elbows to 90°.', 'Lifting the hips off the bench.'] },
  'chest-press-machine': { needs: ['chestpress'], mistakes: ['Seat too high or low (handles should be mid-chest).', 'Shoulders rolling forward.'] },
  'incline-db-press': { needs: ['db', 'bench'], mistakes: ['Bench too steep (turns it into a shoulder press).', 'Elbows flared wide.'] },
  'incline-pushup': { needs: [], mistakes: ['Hips sagging.', 'Head poking forward.'] },
  'seated-cable-row': { needs: ['cable'], mistakes: ['Rocking the torso to move the weight.', 'Shrugging the shoulders up.'] },
  'lat-pulldown': { needs: ['latpull'], mistakes: ['Swinging back to pull.', 'Pulling behind the neck.', 'Stopping halfway up.'] },
  'face-pull': { needs: ['cable'], mistakes: ['Going heavy and leaning back.', 'Elbows dropping low.'] },
  'lateral-raise': { needs: ['db'], mistakes: ['Swinging the weights up.', 'Raising above shoulder height with a shrug.'] },
  'cable-lateral-raise': { needs: ['cable'], mistakes: ['Leaning far away from the cable.', 'Shrugging.'] },
  'db-curl': { needs: ['db'], mistakes: ['Swinging the back.', 'Elbows drifting forward.'] },
  'triceps-pushdown': { needs: ['cable'], mistakes: ['Elbows moving.', 'Leaning over the bar.'] },
  'triceps-rope': { needs: ['cable'], mistakes: ['Elbows moving.', 'Not reaching full lockout.'] },
  'db-overhead-triceps': { needs: ['db'], mistakes: ['Elbows flaring out wide.', 'Arching the back.'] },
  'db-row': { needs: ['db', 'bench'], mistakes: ['Twisting the torso.', 'Pulling to the shoulder instead of the hip.'] },
  'cable-pull-through': { needs: ['cable'], mistakes: ['Squatting instead of hinging.', 'Leaning back at the top.'] },
  'leg-curl': { needs: ['legcurl'], mistakes: ['Hips lifting.', 'Letting the weight drop.'] },
  'leg-extension': { needs: ['legext'], mistakes: ['Kicking the weight up.', 'Hips sliding forward.'] },
  'farmer-carry': { needs: ['db'], mistakes: ['Leaning to one side.', 'Shrugging the shoulders.'] },
  'pallof-press': { needs: ['cable'], mistakes: ['Rotating toward the cable.', 'Arching the back.'] },
  'glute-bridge': { needs: [], mistakes: ['Arching the lower back at the top.', 'Pushing through the toes.'] },
  'dead-bug': { needs: [], mistakes: ['Lower back lifting off the floor.', 'Moving too fast.'] },
  plank: { needs: [], mistakes: ['Hips sagging.', 'Holding your breath.'] },
  'vertical-jump': { name: 'Countermovement jump', needs: [], mistakes: ['Landing stiff and loud.', 'Knees caving on the landing.', 'Doing more reps when height is dropping.'] },
  'broad-jump': { needs: [], mistakes: ['Landing with straight legs.', 'Jumping further than you can stick.'] },
  'pogo-hops': { needs: [], cues: ['Small, quick hops on the balls of your feet.', 'Stiff ankles, knees nearly straight, stay tall.', 'Spend as little time on the ground as possible. Stop if shins complain.'], mistakes: ['Bending the knees a lot.', 'Going high instead of quick.', 'Landing on the heels.'] },
  'jump-test': {
    name: 'Vertical jump test', needs: [],
    cues: ['Warm up fully. Test before any heavy leg work.', 'Stand side-on to a wall, reach as high as you can flat-footed: that is your standing reach.', 'Jump and touch as high as you can. Best of 3, 45 s rest. Jump = touch − reach.'],
    mistakes: ['Taking a run-up or step (keep it standing).', 'Measuring reach on tiptoes.', 'Testing when tired.'],
  },
};

// Vertical-jump / dunk development
export const jumpExercises = {
  'approach-jump-2': E('Two-foot approach jump', 'Power', 'jump', [], [
    'Short run-up: 3 easy steps, the last one long and low (the "penultimate").',
    'Plant both feet just ahead of your hips, arms swung back.',
    'Swing the arms up hard and jump tall, reaching high. Land on two feet, soft.',
  ], ['Running in too fast to control the plant.', 'Feet landing too far apart or knees caving.', 'Doing extra reps after your height starts dropping.'], { note: 'Quality over quantity.' }),
  'approach-jump-1': E('One-foot approach jump', 'Power', 'jump', [], [
    'Short run-up: 3 steps, a quick last step onto your jumping foot.',
    'Plant the jumping foot flat, then drive the other knee up hard.',
    'Reach up with the hand on the knee-drive side. Land on two feet when you can.',
  ], ['Leaning back away from the plant foot.', 'Landing on one stiff leg.', 'Running in at full sprint before the takeoff is consistent.'], { note: 'Do the same number on each takeoff foot only if both feel solid; otherwise use your stronger foot.' }),
  'approach-test': E('Approach jump test', 'Power', 'jumptest', [], [
    'Same spot, same run-up length (3–5 steps) every test.',
    'Best of 3 for two-foot and best of 3 for one-foot, 60 s rest between tries.',
    'Approach vertical = best touch − standing reach.',
  ], ['Changing the run-up length between tests.', 'Testing tired or at the end of a session.', 'Using a different hand or wall each time.']),
};
