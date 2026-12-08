// Milestones for the Athletic Base programme: consistency and performance only.
// Rule types are evaluated in src/core/logic.js (badgeEarned).
// Badges earned in the original plan stay saved in your data (Archive).
export const badges = [
  { id: 'a-first', name: 'Day one', desc: 'Finish your first Athletic Base session.', glyph: '1', rule: { type: 'aSessions', n: 1 } },
  { id: 'a-week', name: 'Full week', desc: 'Finish all four sessions of a programme week.', glyph: '4/4', rule: { type: 'aFullWeek' } },
  { id: 'a-12', name: 'Twelve sessions', desc: 'Finish 12 sessions.', glyph: '12', rule: { type: 'aSessions', n: 12 } },
  { id: 'a-pr', name: 'Stronger', desc: 'Beat your best set on any lift.', glyph: 'PR', rule: { type: 'aPr' } },
  { id: 'a-mob', name: 'Moving well', desc: 'Do the daily mobility routine on 20 days.', glyph: 'M20', rule: { type: 'mobilityDays', n: 20 } },
  { id: 'a-b1', name: 'Block 1 done', desc: 'Finish every session in weeks 1–4.', glyph: 'B1', rule: { type: 'blockDone', b: 1 } },
  { id: 'a-jump', name: 'Higher', desc: 'Jump higher than your first test.', glyph: 'VJ', rule: { type: 'jumpUp' } },
  { id: 'a-24', name: 'Halfway', desc: 'Finish 24 sessions.', glyph: '24', rule: { type: 'aSessions', n: 24 } },
  { id: 'a-b2', name: 'Block 2 done', desc: 'Finish every session in weeks 5–8.', glyph: 'B2', rule: { type: 'blockDone', b: 2 } },
  { id: 'a-b3', name: 'Athletic Base', desc: 'Finish all 48 sessions.', glyph: '48', rule: { type: 'aSessions', n: 48 } },
];
