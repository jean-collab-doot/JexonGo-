// New challenge types (plan 2026-11-29), one family per section. Each
// question has the game's usual shape: text (FR) / textEn, answer, op, a, b,
// choices (the answer and typical mistakes of a pupil of that level), tip
// and the correction steps. `tier` is the step inside the school year
// (0 easy, 1 medium, 2 hard: systems/exercise-choice.js adjusts it).
import { mistakeChoices } from './tips.js';

const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = list => list[rnd(0, list.length - 1)];
const SYM = { '+': '+', '-': '−', '*': '×', '/': '÷' };
// −3 shown with a real minus; after an operator, a negative number goes in
// brackets: 7 − (−3).
const num = n => (n < 0 ? `−${-n}` : String(n));
const term = n => (n < 0 ? `(−${-n})` : String(n));
const calc = (a, op, b) => (op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b);

// ── 1. CALCULS À 3 NOMBRES ─────────────────────────────────────────────────
// a op1 b op2 c, always worked out from left to right (forms where the order
// of operations does not change anything: + and − only, or × ÷ first).
//   3e année / CE2 / Grade 3: + − only, never below 0 (not even in the middle)
//   4e année / CM1: also a × b ± c and a ÷ b ± c (small tables)
//   5e-6e année: bigger numbers, tables up to 12, a × b ÷ c
//   secondaire / collège: negative numbers
const CHAIN_TIPS = {
  addsub: { fr: 'Sans × ni ÷, on calcule de gauche à droite : les deux premiers nombres, puis le troisième.',
    en: 'With only + and −, work from left to right: the first two numbers, then the third.' },
  muldiv: { fr: 'On fait d’abord la multiplication ou la division, puis le reste.',
    en: 'Do the multiplication or division first, then the rest.' },
  neg: { fr: 'Enlever un nombre négatif, c’est l’ajouter : 7 − (−3) = 7 + 3. Calcule de gauche à droite.',
    en: 'Taking away a negative number means adding it: 7 − (−3) = 7 + 3. Work from left to right.' },
};

function chainPositive(year, tier) {
  const max = year <= 3 ? [30, 60, 100][tier] : year === 4 ? [100, 200, 500][tier] : [200, 500, 1000][tier];
  for (let i = 0; i < 80; i++) {
    const a = rnd(Math.round(max * 0.3), max);
    const op1 = pick(['+', '-']), op2 = pick(['+', '-']);
    const b = rnd(Math.max(2, Math.round(max * 0.12)), Math.round(max * 0.6));
    const mid = calc(a, op1, b);
    if (mid < 0 || mid > max * 1.4) continue;
    const c = rnd(2, Math.round(max * 0.5));
    const r = calc(mid, op2, c);
    if (r <= 0 || r === mid) continue;
    return { a, op1, b, op2, c, mid, r, kind: 'addsub' };
  }
  return { a: 24, op1: '-', b: 16, op2: '+', c: 36, mid: 8, r: 44, kind: 'addsub' };
}

function chainTimes(year, tier) {
  const top = year === 4 ? [5, 9, 10][tier] : [9, 12, 12][tier];
  const addMax = year === 4 ? [20, 50, 100][tier] : [50, 100, 300][tier];
  for (let i = 0; i < 80; i++) {
    const x = rnd(2, top), y = rnd(2, top);
    const form = year >= 5 && tier >= 1 ? pick(['mul', 'div', 'mulDiv']) : pick(['mul', 'mul', 'div']);
    if (form === 'mulDiv') {
      // 6 × 4 ÷ 3: the product divides exactly.
      const d = pick([2, 3, 4, 5, 6].filter(v => (x * y) % v === 0));
      if (!d) continue;
      return { a: x, op1: '*', b: y, op2: '/', c: d, mid: x * y, r: (x * y) / d, kind: 'muldiv' };
    }
    const op2 = pick(['+', '-']);
    const c = rnd(2, addMax);
    if (form === 'div') {
      const mid = y;   // (x × y) ÷ x
      const r = calc(mid, op2, c);
      if (r <= 0) continue;
      return { a: x * y, op1: '/', b: x, op2, c, mid, r, kind: 'muldiv' };
    }
    const mid = x * y;
    const r = calc(mid, op2, c);
    if (r < 0 || r === 0) continue;
    return { a: x, op1: '*', b: y, op2, c, mid, r, kind: 'muldiv' };
  }
  return { a: 7, op1: '*', b: 4, op2: '+', c: 12, mid: 28, r: 40, kind: 'muldiv' };
}

function chainNegative(year, tier) {
  const R = year >= 9 ? [20, 40, 60][tier] : [12, 20, 30][tier];
  for (let i = 0; i < 80; i++) {
    const useTimes = tier >= 1 && Math.random() < 0.35;
    // never 0, 1 or −1 as a number (nothing to calculate)
    const nz = () => { let v = 0; while (Math.abs(v) < 2) v = rnd(-R, R); return v; };
    const a = nz(), b = nz(), c = nz();
    if (useTimes) {
      const x = rnd(2, 9) * (Math.random() < 0.5 ? -1 : 1), y = rnd(2, year >= 9 ? 12 : 9) * (Math.random() < 0.5 ? -1 : 1);
      const op2 = pick(['+', '-']);
      const mid = x * y, r = calc(mid, op2, c);
      if (x >= 0 && y >= 0 && c >= 0) continue;   // at least one negative number
      return { a: x, op1: '*', b: y, op2, c, mid, r, kind: 'neg' };
    }
    const op1 = pick(['+', '-']), op2 = pick(['+', '-']);
    if (a >= 0 && b >= 0 && c >= 0) continue;
    const mid = calc(a, op1, b), r = calc(mid, op2, c);
    if (r === mid || r === 0) continue;
    return { a, op1, b, op2, c, mid, r, kind: 'neg' };
  }
  return { a: -8, op1: '+', b: 15, op2: '-', c: 4, mid: 7, r: 3, kind: 'neg' };
}

export function chainQuestion(year = 3, tier = 1) {
  const t = Math.max(0, Math.min(2, tier));
  const s = year >= 7 ? chainNegative(year, t)
    : year >= 4 && Math.random() < (year === 4 ? 0.5 : 0.55) ? chainTimes(year, t)
      : chainPositive(year, t);
  const { a, op1, b, op2, c, mid, r } = s;
  const text = `${num(a)} ${SYM[op1]} ${term(b)} ${SYM[op2]} ${term(c)}`;
  const q = {
    text: `${text} = ?`, answer: r, op: 'chain', form: 'chain', a: r, b: 0,
    tip: CHAIN_TIPS[s.kind],
    steps: [`${num(a)} ${SYM[op1]} ${term(b)} = ${num(mid)}`, `${num(mid)} ${SYM[op2]} ${term(c)} = ${num(r)}`],
    check: `${text} = ${num(r)}`,
  };
  // Typical mistakes: the other way round (b op2 c first), everything added,
  // a carry forgotten (±10), a sign lost with negative numbers.
  const rightFirst = op1 === '-' && op2 === '+' ? a - (b + c) : op1 === '-' && op2 === '-' ? a - (b - c)
    : op1 === '+' && op2 === '-' ? null : op1 === '*' || op1 === '/' ? calc(a, op1, calc(b, op2, c)) : null;
  const mistakes = [
    rightFirst, Math.abs(a) + Math.abs(b) + Math.abs(c), r + 10, r - 10, -r,
    op2 === '-' ? mid + c : mid - c,
  ].filter(v => v !== null && Number.isInteger(v) && Math.abs(v - r) <= Math.max(30, Math.abs(r) * 2));
  q.choices = mistakeChoices(q, { low: year >= 7 ? -10000 : 0, high: 100000, mistakes });
  return q;
}
