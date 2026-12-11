// Units. Everything is STORED in kg and cm (so old data never changes);
// it is only SHOWN and typed in your chosen units. Default: lb and inches.
import * as store from './store.js';
import { fmtNum, roundTo } from './util.js';

const LB = 2.2046226, IN = 2.54;
export const imperial = () => (store.get().settings.units || 'imperial') === 'imperial';
export const wU = () => (imperial() ? 'lb' : 'kg');
export const lU = () => (imperial() ? 'in' : 'cm');

export const kgToU = (kg) => (imperial() ? kg * LB : kg);
export const uToKg = (v) => (imperial() ? v / LB : v);
export const cmToU = (cm) => (imperial() ? cm / IN : cm);
export const uToCm = (v) => (imperial() ? v * IN : v);

/** body weight, e.g. "198.4 lb" */
export const fmtBW = (kg, d = 1) => (kg == null ? '–' : `${fmtNum(kgToU(kg), d)} ${wU()}`);
/** a length, e.g. "40.5 in" */
export const fmtLen = (cm, d = 1) => (cm == null ? '–' : `${fmtNum(cmToU(cm), d)} ${lU()}`);

/** weight step for a lift in display units (dumbbells/machines go up in 5 lb or 2.5 kg) */
export const loadStep = (ex) => (imperial() ? (ex.inc >= 5 ? 10 : ex.inc >= 2 ? 5 : 2.5) : ex.inc || 2.5);
/** round a load (kg) to something you can actually pick up, returning kg */
export const roundLoad = (kg, ex) => {
  const step = imperial() ? (loadStep(ex) >= 5 ? 5 : 2.5) : ex.inc || 0.5;
  return uToKg(Math.max(0, roundTo(kgToU(kg), step)));
};
/** a load, e.g. "45 lb" */
export const fmtLoad = (kg, ex) => `${fmtNum(kgToU(kg), 1)} ${wU()}${ex?.each ? ' each' : ''}`;

/** "5'10", "5 10", "5ft 10in", "70" (inches) or "178" (cm) -> cm. null if unreadable. */
export function parseHeight(str) {
  const s = String(str).trim().toLowerCase();
  if (!s) return null;
  const ft = s.match(/^(\d)\s*(?:'|ft|feet|’)?\s*(\d{1,2}(?:\.\d+)?)?\s*(?:"|in|inches|”)?$/);
  if (ft && (s.includes("'") || s.includes('ft') || s.includes('’') || /^\d\s+\d/.test(s))) return (Number(ft[1]) * 12 + Number(ft[2] || 0)) * 2.54;
  const n = parseFloat(s);
  if (!n) return null;
  if (imperial() && n < 100) return n * 2.54; // inches
  return n; // cm
}
export const showHeight = (cm) => {
  if (!cm) return '';
  if (!imperial()) return String(Math.round(cm));
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)}'${inches % 12}`;
};

/** Heights like reach and touch: 8'3.5", 8' 3.5, 99.5 (inches) in lb/in mode; cm in metric. Returns cm or null. */
export function parseLen(str) {
  const s = String(str ?? '').trim().toLowerCase().replace(/[’′]/g, "'").replace(/[”″]/g, '"');
  if (!s) return null;
  if (!imperial()) { const n = parseFloat(s.replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; }
  const m = s.match(/^(\d{1,2})\s*(?:'|ft|feet)\s*(\d{1,2}(?:\.\d+)?)?\s*(?:"|in)?$/);
  if (m) return (Number(m[1]) * 12 + Number(m[2] || 0)) * 2.54;
  const n = parseFloat(s.replace(/["in]/g, ''));
  return Number.isFinite(n) && n > 0 ? n * 2.54 : null;
}
/** 252.7 cm -> 8'3.5" (lb/in mode) or "253 cm" */
export function fmtFtIn(cm) {
  if (cm == null) return '–';
  if (!imperial()) return `${Math.round(cm)} cm`;
  const tot = Math.round((cm / 2.54) * 2) / 2;
  const ft = Math.floor(tot / 12), inch = tot - ft * 12;
  return `${ft}'${Number.isInteger(inch) ? inch : inch.toFixed(1)}"`;
}
