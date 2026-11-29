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

// ── 2. PRIORITÉ DES OPÉRATIONS ─────────────────────────────────────────────
// From 5e année / CM2 / Grade 5: brackets first, then × ÷, then + −.
//   tier 0: 3 + 4 × 2, 20 − 12 ÷ 4, (6 + 2) × 3 (small tables)
//   tier 1: bigger numbers, a × (b − c), (a + b) ÷ c
//   tier 2: 4 numbers: a + b × c − d, a × b + c × d
//   secondary: the result may be negative, a negative number in brackets
// The wrong choices are mostly "from left to right" (the classic mistake) and
// "brackets forgotten".
const PRIO_TIP = {
  fr: 'D’abord les parenthèses, puis × et ÷, enfin + et −.',
  en: 'Parentheses first, then × and ÷, then + and − (PEMDAS).',
};

function prioForm(year, tier) {
  const top = [6, 10, 12][tier];
  const add = [20, 50, 100][tier];
  const neg = year >= 7;
  const forms = tier === 2 ? ['addMul', 'subMul', 'paren', 'parenMul', 'subDiv', 'parenDiv', 'four', 'twoProd']
    : tier === 1 ? ['addMul', 'subMul', 'paren', 'parenMul', 'subDiv', 'parenDiv'] : ['addMul', 'subMul', 'paren', 'subDiv'];
  for (let i = 0; i < 120; i++) {
    const f = pick(forms);
    const x = rnd(2, top), y = rnd(2, top), a = rnd(2, add);
    if (f === 'addMul') {   // a + x × y
      return { text: `${a} + ${x} × ${y}`, r: a + x * y, steps: [[`${x} × ${y}`, x * y], [`${a} + ${x * y}`, a + x * y]], wrong: [(a + x) * y] };
    }
    if (f === 'subMul') {   // a − x × y
      const big = neg ? a : a + x * y;   // primary: never below 0
      const r = big - x * y;
      if (!neg && r < 0) continue;
      return { text: `${big} − ${x} × ${y}`, r, steps: [[`${x} × ${y}`, x * y], [`${big} − ${x * y}`, r]], wrong: [(big - x) * y, big - x - y] };
    }
    if (f === 'paren') {    // (a + x) × y
      const s = rnd(2, add / 2);
      return { text: `(${s} + ${x}) × ${y}`, r: (s + x) * y, steps: [[`${s} + ${x}`, s + x], [`${s + x} × ${y}`, (s + x) * y]], wrong: [s + x * y, s * y + x] };
    }
    if (f === 'parenMul') { // y × (b − c)
      const c = rnd(2, top), b = c + rnd(2, top);
      const bb = neg && Math.random() < 0.3 ? c - rnd(2, top) : b;   // secondary: b − c may be negative
      const in1 = bb - c, r = y * in1;
      return { text: `${y} × (${bb} − ${c})`, r, steps: [[`${bb} − ${c}`, in1], [`${y} × ${term(in1)}`, r]], wrong: [y * bb - c, y * bb + c] };
    }
    if (f === 'subDiv') {   // big − (x·y) ÷ x
      const big = neg ? a : a + y;
      const r = big - y;
      if (!neg && r < 0) continue;
      const lr = (big - x * y) / x;
      return { text: `${big} − ${x * y} ÷ ${x}`, r, steps: [[`${x * y} ÷ ${x}`, y], [`${big} − ${y}`, r]], wrong: [lr, big - x * y + x] };
    }
    if (f === 'parenDiv') { // (s + t) ÷ x, exact
      const sum = x * y, s = rnd(1, sum - 1), t = sum - s;
      if (s < 2 || t < 2) continue;
      return { text: `(${s} + ${t}) ÷ ${x}`, r: y, steps: [[`${s} + ${t}`, sum], [`${sum} ÷ ${x}`, y]], wrong: [s + t / x, s / x + t] };
    }
    if (f === 'four') {     // a + x × y − d
      const d = rnd(2, add / 2), r = a + x * y - d;
      if (!neg && r < 0) continue;
      return { text: `${a} + ${x} × ${y} − ${d}`, r, steps: [[`${x} × ${y}`, x * y], [`${a} + ${x * y}`, a + x * y], [`${a + x * y} − ${d}`, r]], wrong: [(a + x) * y - d, a + x * (y - d)] };
    }
    // twoProd: x × y + p × q
    const p = rnd(2, top), qn = rnd(2, top), r = x * y + p * qn;
    return { text: `${x} × ${y} + ${p} × ${qn}`, r, steps: [[`${x} × ${y}`, x * y], [`${p} × ${qn}`, p * qn], [`${x * y} + ${p * qn}`, r]], wrong: [(x * y + p) * qn, x * (y + p) * qn] };
  }
  return { text: '3 + 4 × 2', r: 11, steps: [['4 × 2', 8], ['3 + 8', 11]], wrong: [14] };
}

export function prioQuestion(year = 5, tier = 1) {
  const t = Math.max(0, Math.min(2, tier));
  const f = prioForm(year, t);
  const fr = ['D’abord ', 'Puis ', 'Enfin '], en = ['First ', 'Then ', 'Finally '];
  const stepText = (lang) => f.steps.map(([e, v], i) => `${(lang === 'fr' ? fr : en)[Math.min(i, f.steps.length === 2 && i === 1 ? 1 : i)]}${e} = ${num(v)}`);
  const q = {
    text: `${f.text} = ?`, answer: f.r, op: 'prio', form: 'prio', a: f.r, b: 0, tip: PRIO_TIP,
    steps: stepText('fr'), stepsEn: stepText('en'), check: `${f.text} = ${num(f.r)}`,
  };
  const mistakes = [...f.wrong, f.r + 10, f.r - 10, f.r + 1]
    .filter(v => Number.isInteger(v) && v !== f.r && Math.abs(v - f.r) <= Math.max(40, Math.abs(f.r) * 3));
  q.choices = mistakeChoices(q, { low: year >= 7 ? -10000 : 0, high: 100000, mistakes });
  return q;
}
