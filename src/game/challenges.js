// New challenge types (plan 2026-11-29), one family per section. Each
// question has the game's usual shape: text (FR) / textEn, answer, op, a, b,
// choices (the answer and typical mistakes of a pupil of that level), tip
// and the correction steps. `tier` is the step inside the school year
// (0 easy, 1 medium, 2 hard: systems/exercise-choice.js adjusts it).
import { mistakeChoices } from './tips.js';
import { AIRCRAFT_FACTS, FACT_IDS } from '../data/aircraft-facts.js';
import { wordBank } from './word-bank.js';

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

// ── 3. CALCULS AVEC PUISSANCES ─────────────────────────────────────────────
// From 6e année / 6e / Grade 6 (Exposants category):
//   tier 0: 3² + 4², 2³ − 2², 5² − 3²  (small bases)
//   tier 1: 10² − 3³, 2⁵ + 2³, 6² + 8²
//   tier 2 / secondary: (3 + 5)², (10 − 7)³; from secondary 2 / 4e: (−3)²,
//   −3², (2 − 5)³ (negative bases)
// Wrong choices: a² read as 2 × a, (a + b)² = a² + b², −3² = 9...
const SUPR = { 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷' };
const POW_TIP = {
  fr: 'a² = a × a, a³ = a × a × a. Calcule d’abord les parenthèses, puis les puissances, puis le reste.',
  en: 'a² = a × a, a³ = a × a × a. Work out the brackets first, then the powers, then the rest.',
};
const baseStr = b => (b < 0 ? `(−${-b})` : String(b));
const powLine = (b, e) => `${baseStr(b)}${SUPR[e]} = ${Array(e).fill(baseStr(b)).join(' × ')} = ${num(b ** e)}`;

function powerForm(year, tier) {
  const forms = tier === 0 ? ['sumSq', 'diffSq', 'cubeSq'] : tier === 1 ? ['sumSq', 'diffSq', 'cubeSq', 'twoPow', 'tenSq']
    : ['sumSq', 'cubeSq', 'twoPow', 'parenSq', 'parenCube'];
  if (year >= 7 && tier >= 1) forms.push('parenSq', 'parenCube');
  if (year >= 8) forms.push('negSq', 'negParenCube');
  const top = [6, 10, 12][tier];
  for (let i = 0; i < 100; i++) {
    const f = pick(forms);
    const a = rnd(2, top), b = rnd(2, top);
    if (f === 'sumSq') {
      if (a === b) continue;
      return { text: `${a}² + ${b}²`, r: a * a + b * b, steps: [powLine(a, 2), powLine(b, 2), `${a * a} + ${b * b} = ${a * a + b * b}`],
        wrong: [(a + b) ** 2, 2 * a + 2 * b, a * a + 2 * b] };
    }
    if (f === 'diffSq') {
      if (a <= b) continue;
      return { text: `${a}² − ${b}²`, r: a * a - b * b, steps: [powLine(a, 2), powLine(b, 2), `${a * a} − ${b * b} = ${a * a - b * b}`],
        wrong: [(a - b) ** 2, 2 * a - 2 * b, a * a - 2 * b] };
    }
    if (f === 'cubeSq') {
      const c = rnd(2, tier === 0 ? 4 : 5), plus = Math.random() < 0.5;
      const r = plus ? c ** 3 + b * b : c ** 3 - b * b;
      if (year < 8 && r < 0) continue;
      const op = plus ? '+' : '−';
      return { text: `${c}³ ${op} ${b}²`, r, steps: [powLine(c, 3), powLine(b, 2), `${c ** 3} ${op} ${b * b} = ${num(r)}`],
        wrong: [plus ? 3 * c + 2 * b : 3 * c - 2 * b, plus ? c ** 2 + b ** 3 : c ** 2 - b ** 3] };
    }
    if (f === 'twoPow') {
      const m = rnd(3, tier === 2 ? 7 : 6), n = rnd(2, m - 1), plus = Math.random() < 0.6;
      const r = plus ? 2 ** m + 2 ** n : 2 ** m - 2 ** n;
      const op = plus ? '+' : '−';
      return { text: `2${SUPR[m]} ${op} 2${SUPR[n]}`, r, steps: [`2${SUPR[m]} = ${2 ** m}`, `2${SUPR[n]} = ${2 ** n}`, `${2 ** m} ${op} ${2 ** n} = ${r}`],
        wrong: [plus ? 2 ** (m + n) : 2 ** (m - n), plus ? 2 * m + 2 * n : 2 * m - 2 * n] };
    }
    if (f === 'tenSq') {
      const c = rnd(2, 4);
      return { text: `10² − ${c}³`, r: 100 - c ** 3, steps: ['10² = 10 × 10 = 100', powLine(c, 3), `100 − ${c ** 3} = ${100 - c ** 3}`],
        wrong: [100 - 3 * c, 20 - c ** 3 >= 0 ? 20 - c ** 3 : 20 - 3 * c, (10 - c) ** 3] };
    }
    if (f === 'parenSq') {
      const s = rnd(2, 7), t = rnd(2, 6), plus = Math.random() < 0.6;
      if (!plus && s <= t && year < 8) continue;
      const inner = plus ? s + t : s - t;
      if (Math.abs(inner) > 12 || inner === 0) continue;
      const op = plus ? '+' : '−';
      return { text: `(${s} ${op} ${t})²`, r: inner * inner, steps: [`${s} ${op} ${t} = ${num(inner)}`, powLine(inner, 2)],
        wrong: [plus ? s * s + t * t : s * s - t * t, 2 * inner, plus ? s + t * t : s - t * t] };
    }
    if (f === 'parenCube') {
      const t = rnd(2, 9), inner = rnd(2, 5), s = inner + t;
      return { text: `(${s} − ${t})³`, r: inner ** 3, steps: [`${s} − ${t} = ${inner}`, powLine(inner, 3)],
        wrong: [3 * inner, inner ** 2, s - t ** 3 > 0 ? s - t ** 3 : inner ** 3 + inner] };
    }
    if (f === 'negSq') {
      const c = rnd(2, 9);
      // (−3)² = 9 but −3² = −9: the classic trap of secondary school.
      if (Math.random() < 0.5) return { text: `(−${c})²`, r: c * c, steps: [powLine(-c, 2)], wrong: [-c * c, -2 * c, 2 * c] };
      return { text: `−${c}²`, r: -c * c, steps: [`${c}² = ${c} × ${c} = ${c * c}`, `−${c}² = −${c * c}`], wrong: [c * c, -2 * c, 2 * c] };
    }
    // negParenCube: (2 − 5)³ = (−3)³ = −27
    const s = rnd(1, 6), inner = -rnd(2, 3), t = s - inner;
    return { text: `(${s} − ${t})³`, r: inner ** 3, steps: [`${s} − ${t} = ${num(inner)}`, powLine(inner, 3)],
      wrong: [-(inner ** 3), 3 * inner, inner ** 2] };
  }
  return { text: '3² + 4²', r: 25, steps: ['3² = 3 × 3 = 9', '4² = 4 × 4 = 16', '9 + 16 = 25'], wrong: [49, 14] };
}

export function powerExprQuestion(year = 6, tier = 1) {
  const f = powerForm(year, Math.max(0, Math.min(2, tier)));
  const q = { text: `${f.text} = ?`, answer: f.r, op: '^', form: 'pexpr', a: f.r, b: 0, tip: POW_TIP, steps: f.steps, check: `${f.text} = ${num(f.r)}` };
  const mistakes = [...f.wrong, f.r + 1, f.r - 1, f.r + 10]
    .filter(v => Number.isInteger(v) && v !== f.r && Math.abs(v - f.r) <= Math.max(60, Math.abs(f.r) * 3));
  q.choices = mistakeChoices(q, { low: year >= 8 ? -10000 : 0, high: 100000, mistakes });
  return q;
}

// ── 4. RACINES CARRÉES ─────────────────────────────────────────────────────
// From secondary 2 / 4e / Grade 8 (Exposants category), perfect squares only:
//   tier 0: √49, √81, √25 + √9
//   tier 1: √81 + √16, √100 − √36, 2 × √36
//   tier 2: √144 − √49 + 3, √(36 + 64) (= 10, not 6 + 8), 3 × √16 − √9
// Wrong choices: the root forgotten (81 + 16 = 97), √(a + b) taken as
// √a + √b, the number halved...
const ROOT_TIP = {
  fr: '√81 = 9 parce que 9 × 9 = 81. Calcule ce qui est sous la racine avant de prendre la racine.',
  en: '√81 = 9 because 9 × 9 = 81. Work out what is under the root before taking the root.',
};
const rootLine = n => `√${n * n} = ${n} (${n} × ${n} = ${n * n})`;

function rootForm(tier) {
  const forms = tier === 0 ? ['one', 'one', 'sum'] : tier === 1 ? ['sum', 'diff', 'times'] : ['three', 'under', 'timesDiff', 'diff'];
  const top = [10, 12, 15][tier];
  for (let i = 0; i < 100; i++) {
    const f = pick(forms);
    const a = rnd(2, top), b = rnd(2, top);
    if (f === 'one') return { text: `√${a * a}`, r: a, steps: [rootLine(a)], wrong: [a * a / 2, a + 1, a * 2, a - 1] };
    if (f === 'sum') {
      if (a === b) continue;
      return { text: `√${a * a} + √${b * b}`, r: a + b, steps: [rootLine(a), rootLine(b), `${a} + ${b} = ${a + b}`], wrong: [a * a + b * b, a * b, a + b + 1] };
    }
    if (f === 'diff') {
      if (a <= b) continue;
      return { text: `√${a * a} − √${b * b}`, r: a - b, steps: [rootLine(a), rootLine(b), `${a} − ${b} = ${a - b}`], wrong: [a * a - b * b, a + b, a - b + 1] };
    }
    if (f === 'times') {
      const k = rnd(2, 5);
      return { text: `${k} × √${a * a}`, r: k * a, steps: [rootLine(a), `${k} × ${a} = ${k * a}`], wrong: [k * a * a, a * a / k, k + a] };
    }
    if (f === 'three') {
      if (a <= b) continue;
      const c = rnd(2, 9), r = a - b + c;
      return { text: `√${a * a} − √${b * b} + ${c}`, r, steps: [rootLine(a), rootLine(b), `${a} − ${b} + ${c} = ${r}`], wrong: [a - (b + c), a * a - b * b + c, r + 10] };
    }
    if (f === 'under') {
      // Pythagorean pairs under the root: √(36 + 64) = √100 = 10.
      const [p, q2, h] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]]);
      return { text: `√(${p * p} + ${q2 * q2})`, r: h, steps: [`${p * p} + ${q2 * q2} = ${h * h}`, rootLine(h)], wrong: [p + q2, p * p + q2 * q2, h + 1] };
    }
    // timesDiff: 3 × √16 − √9
    const k = rnd(2, 4), c = rnd(2, 6), r = k * a - c;
    if (r <= 0) continue;
    return { text: `${k} × √${a * a} − √${c * c}`, r, steps: [rootLine(a), rootLine(c), `${k} × ${a} − ${c} = ${r}`], wrong: [k * (a - c), k * a * a - c * c, k * a + c] };
  }
  return { text: '√81 + √16', r: 13, steps: [rootLine(9), rootLine(4), '9 + 4 = 13'], wrong: [97, 36] };
}

export function rootQuestion(year = 8, tier = 1) {
  // (secondary 4 / 2nde and up: one step harder)
  const f = rootForm(Math.max(0, Math.min(2, tier + (year >= 10 ? 1 : 0))));
  const q = { text: `${f.text} = ?`, answer: f.r, op: '^', form: 'roots', a: f.r, b: 0, tip: ROOT_TIP, steps: f.steps, check: `${f.text} = ${f.r}` };
  // (97 for √81 + √16 is far from 13 but it is THE classic mistake: kept.)
  const mistakes = [...f.wrong, f.r + 1, f.r - 1, f.r + 2].filter(v => Number.isInteger(v) && v > 0 && v !== f.r && v <= 1000);
  q.choices = mistakeChoices(q, { low: 0, high: 100000, mistakes });
  return q;
}

// ── 14. ARRONDIS ───────────────────────────────────────────────────────────
// From 3e année / CE2 / Grade 3 (Mesures category), with a number line:
//   3e année: to the nearest ten (47 → 50), then hundred
//   4e année: ten, hundred, thousand
//   5e année and up: whole number, tenth (3,46 → 3,5); 6e and up: hundredth
// Worked in whole units (no rounding error from the computer). Wrong choices:
// the other end (40), rounded at the wrong place (100), the number cut
// instead of rounded.
const ROUND_TIP = {
  fr: 'Regarde le chiffre juste après : de 0 à 4, on garde ; de 5 à 9, on monte.',
  en: 'Look at the next digit: 0 to 4, keep it; 5 to 9, round up.',
};
// target place t: 3 thousand, 2 hundred, 1 ten, 0 unit, -1 tenth, -2 hundredth
const PLACE = {
  3: ['au millier près', 'to the nearest thousand'], 2: ['à la centaine près', 'to the nearest hundred'],
  1: ['à la dizaine près', 'to the nearest ten'], 0: ['à l’unité près', 'to the nearest whole number'],
  [-1]: ['au dixième près', 'to the nearest tenth'], [-2]: ['au centième près', 'to the nearest hundredth'],
};

function roundSetup(year, tier) {
  if (year <= 3) return [[1, 2, 0], [1, 3, 0], [2, 3, 0]][tier];          // [place, digits before point, places after]
  if (year === 4) return [[1, 3, 0], [2, 3, 0], [pick([2, 3]), 4, 0]][tier];
  if (year === 5) return [[pick([2, 3]), 4, 0], [0, 2, 1], [-1, 1, 2]][tier];
  return [[pick([0, -1]), 2, pick([1, 2])], [-1, 2, 2], [-2, 1, 3]][tier];
}

export function roundQuestion(year = 3, tier = 1) {
  const t2 = Math.max(0, Math.min(2, tier));
  let [t, digits, p] = roundSetup(year, t2);
  if (t < 0) p = Math.max(p, 1 - t);   // always one more decimal than the place (something to round)
  const scale = 10 ** p;                 // value V = k / scale
  const U = 10 ** (t + p);               // target unit in the same units
  let k = 0;
  for (let i = 0; i < 50; i++) {
    const lo = 10 ** (digits - 1 + p), hi = 10 ** (digits + p) - 1;
    k = rnd(lo, hi);
    if (k % U === 0) continue;                         // already round
    if (p > 0 && k % 10 === 0) continue;               // keep every decimal place useful
    break;
  }
  const lower = Math.floor(k / U) * U, upper = lower + U;
  const next = Math.floor(k / (U / 10)) % 10;          // the digit just after the place
  const r = next >= 5 ? upper : lower;
  const dec = Math.max(0, -t);                         // decimals of the answer
  const show = (units, d = p) => Number((units / scale).toFixed(Math.max(0, d)));
  const value = show(k), answer = show(r, dec);
  const [pf, pe] = PLACE[t];
  const txt = n => String(n);
  const q = {
    text: `${txt(value)} arrondi ${pf} ?`, textEn: `${txt(value)} rounded ${pe}?`,
    answer, op: 'round', form: 'round', a: 0, b: 0, tip: ROUND_TIP,
    figure: { kind: 'numberline', from: show(lower, dec), to: show(upper, dec), step: U / 10 / scale,
      value, places: dec, extra: p - dec, labels: [show(lower, dec), show(upper, dec)] },
  };
  const lowS = show(lower, dec), upS = show(upper, dec);
  q.steps = [
    `${value} est entre ${lowS} et ${upS}.`,
    next >= 5 ? `Le chiffre qui suit est ${next} (5 ou plus) : on monte.` : `Le chiffre qui suit est ${next} (moins de 5) : on garde.`,
    `${value} → ${answer}`,
  ];
  q.stepsEn = [
    `${value} is between ${lowS} and ${upS}.`,
    next >= 5 ? `The next digit is ${next} (5 or more): round up.` : `The next digit is ${next} (less than 5): keep it.`,
    `${value} → ${answer}`,
  ];
  q.check = `${value} → ${answer}`;
  // Choices: the other end, the wrong place (one place bigger and smaller),
  // the number cut; all distinct, then near values.
  const bigU = U * 10, smallU = U / 10;
  const roundAt = u => (Math.floor(k / u) * u + (Math.floor(k / (u / 10)) % 10 >= 5 ? u : 0));
  const cands = [r === upper ? lower : upper];
  if (bigU <= 10 ** (digits + p)) cands.push(roundAt(bigU));
  if (smallU >= 1) cands.push(roundAt(smallU));
  cands.push(r + U, r - U, r + 2 * U, r + 3 * U, r + 4 * U);
  const set = [answer];
  for (const c of cands) {
    if (set.length >= 4) break;
    if (c <= 0) continue;
    const d = c % U === 0 ? dec : Math.max(dec, p);
    const v = show(c, d);
    if (!set.includes(v)) set.push(v);
  }
  q.choices = set.sort(() => Math.random() - 0.5);
  return q;
}

// ── 8. CONVERSIONS D'UNITÉS ────────────────────────────────────────────────
// From 3e année / CE2 / Grade 3 (Mesures category):
//   3e année: m ↔ cm, km ↔ m, h ↔ min, min ↔ s, whole numbers; then
//            mixed units (2 m 35 cm = ? cm, 1 h 20 min = ? min)
//   4e année: also L ↔ mL, kg ↔ g, day ↔ h, mm
//   5e-6e:   decimals (2,5 L = ? mL, 75 cm = ? m, 1,5 h = ? min), t ↔ kg
//   secondary: areas (m² ↔ cm², ha ↔ m², km² ↔ ha), then volumes (L ↔ cm³)
// Worked in whole units (no rounding error from the computer). Wrong
// choices: one zero too many or too few, multiplied instead of divided, ×100
// for 60 with durations...
const CONV_UNITS = [
  // [big, small, factor, first school year, kind]
  ['m', 'cm', 100, 3, 'len'], ['km', 'm', 1000, 3, 'len'], ['h', 'min', 60, 3, 'time'], ['min', 's', 60, 3, 'time'],
  ['cm', 'mm', 10, 4, 'len'], ['L', 'mL', 1000, 4, 'cap'], ['kg', 'g', 1000, 4, 'mass'], ['jour', 'h', 24, 4, 'day'],
  ['m', 'mm', 1000, 5, 'len'], ['t', 'kg', 1000, 5, 'mass'],
  ['m²', 'cm²', 10000, 7, 'area'], ['ha', 'm²', 10000, 7, 'area'], ['km²', 'ha', 100, 7, 'area'], ['cm²', 'mm²', 100, 7, 'area'],
  ['L', 'cm³', 1000, 8, 'vol'], ['m³', 'L', 1000, 8, 'vol'],
];
const CONV_TIP = {
  fr: 'D’une grande unité vers une petite, on multiplie ; d’une petite vers une grande, on divise. Pour les durées, 1 h = 60 min.',
  en: 'From a big unit to a small one, multiply; from a small unit to a big one, divide. For time, 1 h = 60 min.',
};

// a number k / den shown with its decimals (no float error)
function frac(k, den) {
  const v = k / den;
  const places = den === 1 ? 0 : den === 10 ? 1 : den === 100 ? 2 : 3;
  return Number(v.toFixed(places));
}

export function convQuestion(year = 3, tier = 1) {
  const t = Math.max(0, Math.min(2, tier));
  const pool = CONV_UNITS.filter(([, , , y]) => year >= y);
  // secondary: mostly the new units (areas, volumes) and harder numbers
  const recent = year >= 7 ? pool.filter(([, , , y]) => y >= 7) : [];
  const [big, small, f, , kind] = recent.length && Math.random() < 0.6 ? pick(recent) : pick(pool);
  const timeLike = kind === 'time' || kind === 'day';
  const decimals = year >= 5 && t >= 1;
  const mixed = !decimals && t === 2 && (kind === 'len' || kind === 'time') && f <= 100;
  const down = mixed || Math.random() < (t === 0 ? 0.75 : 0.5);
  let text, answer, steps, stepsEn;
  if (mixed) {
    // 2 m 35 cm = ? cm / 1 h 20 min = ? min
    const n = rnd(1, year >= 4 ? 9 : 4), part = rnd(1, f - 1);
    answer = n * f + part;
    text = `${n} ${big} ${part} ${small} = ? ${small}`;
    steps = [`${n} ${big} = ${n} × ${f} = ${n * f} ${small}`, `${n * f} + ${part} = ${answer} ${small}`];
    stepsEn = steps.map(s => s.replace(/jour/g, 'day'));
  } else if (down) {
    // big → small: × factor
    let k, den = 1;
    if (decimals && !timeLike) { den = pick([10, 10, 100]); k = rnd(1, den * (t === 2 ? 9 : 5)); if (k % den === 0) k += 1; }
    else if (decimals && timeLike) { den = 4; k = pick([2, 6, 10, 1, 3, 5]); }   // 0,5 h · 1,5 h · 2,5 h · 0,25 h · 0,75 h · 1,25 h
    else k = t === 0 ? rnd(2, 9) : rnd(2, year >= 4 ? 25 : 12);
    const v = den === 4 ? k / 4 : frac(k, den);
    answer = den === 4 ? (k * f) / 4 : Number(((k * f) / den).toFixed(2));
    if (!Number.isInteger(answer) && !decimals) return convQuestion(year, tier);
    text = `${v} ${big} = ? ${small}`;
    steps = [`1 ${big} = ${f} ${small}`, `${v} × ${f} = ${answer} ${small}`];
    stepsEn = steps.map(s => s.replace(/jour/g, 'day'));
  } else {
    // small → big: ÷ factor
    let k, den = 1;
    if (decimals && !timeLike) { den = pick([10, 100]); k = rnd(1, den * 4); if (k % den === 0) k += 1; }
    else if (decimals && timeLike) { den = 4; k = pick([2, 6, 1, 3]); }
    else k = t === 0 || year <= 3 ? rnd(2, 9) : rnd(2, 15);
    answer = den === 4 ? k / 4 : frac(k, den);
    const given = den === 4 ? (k * f) / 4 : Number(((k * f) / den).toFixed(2));
    if (!Number.isInteger(given)) return convQuestion(year, tier);
    text = `${given} ${small} = ? ${big}`;
    steps = [`1 ${big} = ${f} ${small}`, `${given} ÷ ${f} = ${answer} ${big}`];
    stepsEn = steps.map(s => s.replace(/jour/g, 'day'));
  }
  // jour / day: plural after a number above 1 (3 jours, 3 days)
  const plural = (str, en) => str.replace(/(\d+(?:\.\d+)?) jour\b/g, (m0, n) => `${n} ${en ? (Number(n) > 1 ? 'days' : 'day') : (Number(n) >= 2 ? 'jours' : 'jour')}`)
    .replace(/\? jour\b/g, en ? '? days' : '? jours')
    .replace(/\bjour\b/g, en ? 'day' : 'jour');
  text = plural(text, false);
  const textEn = plural(text.replace(/jours/g, 'jour'), true);
  steps = steps.map(x => plural(x, false));
  stepsEn = stepsEn.map(x => plural(x.replace(/day/g, 'jour'), true));
  const q = {
    text, textEn, answer, op: 'conv', form: 'conv', a: 0, b: 0, tip: CONV_TIP,
    steps, stepsEn, check: text.replace('?', String(answer)),
  };
  // Wrong choices: a zero too many / too few, the other direction, ×100 for 60.
  const r = answer;
  const fix = v => Number(Number(v).toFixed(4));
  const cands = [r * 10, r / 10, r * 100, r / 100];
  if (timeLike) cands.unshift(down ? r / f * 100 : r * f / 100, down ? r / f : r * f);
  const set = [r];
  for (const c of cands.map(fix)) {
    if (set.length >= 4) break;
    if (c > 0 && c < 1e9 && !set.includes(c) && String(c).replace('.', '').length <= 9) set.push(c);
  }
  for (let d = 1; set.length < 4; d++) { const c = fix(r + d); if (!set.includes(c)) set.push(c); }
  q.choices = set.sort(() => Math.random() - 0.5);
  return q;
}

// ── 12. MOYENNES ───────────────────────────────────────────────────────────
// From 6e année / 6e / Grade 6 (Statistiques et probabilités category), with
// a small bar chart of the numbers:
//   tier 0: 3 numbers up to 20 (moyenne de 4, 6 et 8)
//   tier 1: 4 numbers, or 3 numbers up to 100
//   tier 2: 5 numbers; from secondary 1 / 5e also the missing number (the
//           average of 4 numbers is 7, three are 5, 8 and 6: the 4th?)
// The average is always a whole number. Wrong choices: the sum not divided,
// divided by the wrong count, the middle number.
const MEAN_TIP = {
  fr: 'La moyenne : on additionne tous les nombres, puis on divise par combien il y en a.',
  en: 'The average: add all the numbers, then divide by how many there are.',
};
const listFr = a => (a.length > 1 ? `${a.slice(0, -1).join(', ')} et ${a[a.length - 1]}` : String(a[0]));
const listEn = a => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : String(a[0]));

function meanValues(n, max) {
  for (let i = 0; i < 200; i++) {
    const vals = Array.from({ length: n }, () => rnd(2, max));
    const sum = vals.reduce((s, v) => s + v, 0);
    if (sum % n === 0 && new Set(vals).size >= Math.min(n, 3)) return { vals, sum, mean: sum / n };
  }
  return { vals: [4, 6, 8], sum: 18, mean: 6 };
}

export function meanQuestion(year = 6, tier = 1) {
  const t = Math.max(0, Math.min(2, tier));
  const big = year >= 9;
  const missing = year >= 7 && (t === 2 || (big && t >= 1)) && Math.random() < 0.5;
  const n = t === 0 ? 3 : t === 1 ? pick([3, 4]) : pick([4, 5]);
  const max = t === 0 ? (big ? 40 : 20) : t === 1 ? (n === 3 ? 100 : 50) : (big ? 100 : 60);
  const { vals, sum, mean } = meanValues(n, max);
  let q;
  if (missing) {
    // one of the numbers is hidden: total = mean × n, minus the others
    const hide = rnd(0, n - 1);
    const known = vals.filter((_, i) => i !== hide);
    const ks = known.reduce((s, v) => s + v, 0);
    const answer = vals[hide];
    q = {
      // (the chart shows the other numbers and a « ? » bar)
      text: `La moyenne de ces ${n} nombres est ${mean}. Le nombre caché ?`,
      textEn: `The average of these ${n} numbers is ${mean}. The hidden number?`,
      answer, op: 'mean', form: 'meanMissing', a: 0, b: 0, tip: MEAN_TIP,
      steps: [`${mean} × ${n} = ${sum}`, `${known.join(' + ')} = ${ks}`, `${sum} − ${ks} = ${answer}`],
      check: `(${vals.join(' + ')}) ÷ ${n} = ${mean}`,
      figure: { kind: 'bars', values: vals.map((v, i) => (i === hide ? null : v)), max: Math.max(...vals), mean },
    };
    const mistakes = [sum - ks + mean, mean, ks - sum > 0 ? ks - sum : null, Math.round(ks / (n - 1)), answer + n].filter(v => v !== null);
    q.choices = mistakeChoices(q, { low: 0, high: 10000, mistakes });
    return q;
  }
  q = {
    // the same calculation in different situations
    ...pick([{ form: 'mean', text: `Moyenne de ${listFr(vals)} ?`, textEn: `Average of ${listEn(vals)}?` },
      { form: 'meanPts', text: `Points marqués par l’équipe à ses matchs : ${listFr(vals)}. Moyenne de points par match ?`, textEn: `Points scored by the team in its games: ${listEn(vals)}. Average points per game?` },
      { form: 'meanPages', text: `Pages lues chaque jour : ${listFr(vals)}. Combien de pages par jour en moyenne ?`, textEn: `Pages read each day: ${listEn(vals)}. How many pages per day on average?` },
      { form: 'meanFlights', text: `Vols à l’aéroport ces derniers jours : ${listFr(vals)}. Moyenne de vols par jour ?`, textEn: `Flights at the airport over the last days: ${listEn(vals)}. Average flights per day?` },
      { form: 'meanBike', text: `Kilomètres faits à vélo chaque jour : ${listFr(vals)}. Moyenne par jour ?`, textEn: `Kilometres biked each day: ${listEn(vals)}. Average per day?` },
      { form: 'meanScore', text: `Résultats d’un jeu vidéo : ${listFr(vals)} points. Score moyen ?`, textEn: `Video game scores: ${listEn(vals)} points. Average score?` },
      { form: 'meanBirds', text: `Oiseaux comptés à la mangeoire chaque matin : ${listFr(vals)}. Moyenne par matin ?`, textEn: `Birds counted at the feeder each morning: ${listEn(vals)}. Average per morning?` },
      ...(Math.max(...vals) <= 35 ? [{ form: 'meanTemp', text: `Températures de l’après-midi : ${listFr(vals)} °C. Température moyenne ?`, textEn: `Afternoon temperatures: ${listEn(vals)} °C. Average temperature?` }] : []),
      ...(Math.max(...vals) <= 18 ? [{ form: 'meanAges', text: `Âges des cousins : ${listFr(vals)} ans. Âge moyen ?`, textEn: `Ages of the cousins: ${listEn(vals)}. Average age?` }] : [])]),
    answer: mean, op: 'mean', a: 0, b: 0, tip: MEAN_TIP,
    steps: [`${vals.join(' + ')} = ${sum}`, `${sum} ÷ ${n} = ${mean}`],
    check: `(${vals.join(' + ')}) ÷ ${n} = ${mean}`,
    figure: { kind: 'bars', values: vals, max: Math.max(...vals) },
  };
  const sorted = [...vals].sort((x, y) => x - y);
  const mistakes = [sum, sum % (n - 1) === 0 ? sum / (n - 1) : null, sum % (n + 1) === 0 ? sum / (n + 1) : null,
    sorted[Math.floor(n / 2)], mean + 1, mean - 1].filter(v => v !== null && v !== mean);
  q.choices = mistakeChoices(q, { low: 0, high: 100000, mistakes });
  return q;
}

// ── 15. PROPORTIONS ────────────────────────────────────────────────────────
// From 5e année / CM2 / Grade 5 (Problèmes category):
//   tier 0: unit price (3 cahiers coûtent 6 $. Combien pour 5 cahiers ?)
//   tier 1: recipes and speeds that scale (200 g pour 4 personnes → 6 ?)
//   secondary 1 / 5e: ratios (rapport 7 : 9, share 40 in 3 : 5)
//   secondary 3 / 3e: map scales (1 : 100 000, 6 cm → ? km)
// Money: $ in Québec and the USA, € in France (country of the player).
// Wrong choices: adding instead of multiplying (6 + 2 = 8), multiplying by
// the count (6 × 5 = 30), the wrong part of a ratio.
const PROP_TIP = {
  fr: 'Cherche d’abord la valeur pour 1 (on divise), puis multiplie par le nombre demandé.',
  en: 'First find the value for 1 (divide), then multiply by the number asked for.',
};
const RATIO_TIP = {
  fr: 'Un rapport 3 : 5, c’est 3 parts et 5 parts. Trouve la valeur d’une part, puis multiplie.',
  en: 'A ratio 3 : 5 means 3 parts and 5 parts. Find the value of one part, then multiply.',
};
const ITEMS = [
  ['cahier', 'cahiers', 'notebook', 'notebooks'], ['crayon', 'crayons', 'pencil', 'pencils'],
  ['billet', 'billets', 'ticket', 'tickets'], ['ballon', 'ballons', 'ball', 'balls'],
  ['livre', 'livres', 'book', 'books'], ['gomme', 'gommes', 'eraser', 'erasers'],
];
function money(n, en, country) {
  if (country === 'france') return en ? `€${n}` : `${n} €`;
  return en ? `$${n}` : `${n} $`;
}

function unitPrice(year, tier, country) {
  const [s, p, se, pe] = pick(ITEMS);
  const unit = rnd(2, tier === 0 ? 5 : 9), a = rnd(2, 6);
  let b = rnd(2, tier === 0 ? 9 : 12);
  if (b === a) b += 1;
  const total = unit * a, r = unit * b;
  return {
    text: `${a} ${p} coûtent ${money(total, false, country)}. Combien pour ${b} ${p} ?`,
    textEn: `${a} ${pe} cost ${money(total, true, country)}. How much for ${b} ${pe}?`,
    r, tip: PROP_TIP,
    steps: [`1 ${s} : ${total} ÷ ${a} = ${money(unit, false, country)}`, `${b} ${p} : ${b} × ${unit} = ${money(r, false, country)}`],
    stepsEn: [`1 ${se}: ${total} ÷ ${a} = ${money(unit, true, country)}`, `${b} ${pe}: ${b} × ${unit} = ${money(r, true, country)}`],
    wrong: [total + (b - a), total * b, unit * a + b, r + unit, r - unit],
  };
}

function scaleRecipe(year, tier) {
  const kind = pick(['flour', 'flour', 'speed']);
  // factor from a to b: half, double, ×1,5, ×3...
  const pairs = tier === 0 ? [[4, 2], [2, 4], [3, 6], [4, 8]] : [[4, 6], [6, 9], [2, 5], [4, 10], [6, 4], [8, 6]];
  const [a, b] = pick(pairs);
  if (kind === 'speed' && year >= 6) {
    const per = rnd(4, 12) * 10, r = per * b;
    return {
      text: `Un avion parcourt ${per * a} km en ${a} h. Combien en ${b} h ?`,
      textEn: `A plane flies ${per * a} km in ${a} h. How far in ${b} h?`,
      r, tip: PROP_TIP,
      steps: [`En 1 h : ${per * a} ÷ ${a} = ${per} km`, `En ${b} h : ${b} × ${per} = ${r} km`],
      stepsEn: [`In 1 h: ${per * a} ÷ ${a} = ${per} km`, `In ${b} h: ${b} × ${per} = ${r} km`],
      wrong: [per * a + (b - a), per * a * b, r + per, r - per],
    };
  }
  const per = pick([25, 50, 30, 40, 60, 75, 100]), r = per * b;
  return {
    text: `Il faut ${per * a} g de farine pour ${a} personnes. Combien pour ${b} personnes ?`,
    textEn: `You need ${per * a} g of flour for ${a} people. How much for ${b} people?`,
    r, tip: PROP_TIP,
    steps: [`Pour 1 personne : ${per * a} ÷ ${a} = ${per} g`, `Pour ${b} personnes : ${b} × ${per} = ${r} g`],
    stepsEn: [`For 1 person: ${per * a} ÷ ${a} = ${per} g`, `For ${b} people: ${b} × ${per} = ${r} g`],
    wrong: [per * a + (b - a), per * a * b, r + per, r - per],
  };
}

function ratio(year, tier) {
  const [x, y] = pick([[2, 3], [3, 4], [3, 5], [2, 5], [4, 5], [5, 7], [7, 9], [3, 8]]);
  const part = rnd(2, tier === 2 ? 12 : 8);
  if (Math.random() < 0.5) {
    // the ratio of A to B is x : y, A = x·part, how much more is B?
    const A = x * part, B = y * part, r = B - A;
    return {
      text: `Le rapport des poids de Léo et de Sam est ${x} : ${y}. Léo pèse ${A} kg. Sam pèse combien de plus ?`,
      textEn: `The ratio of Leo’s weight to Sam’s is ${x} : ${y}. Leo weighs ${A} kg. How much more does Sam weigh?`,
      r, tip: RATIO_TIP,
      steps: [`Une part : ${A} ÷ ${x} = ${part} kg`, `Sam : ${y} × ${part} = ${B} kg`, `${B} − ${A} = ${r} kg`],
      stepsEn: [`One part: ${A} ÷ ${x} = ${part} kg`, `Sam: ${y} × ${part} = ${B} kg`, `${B} − ${A} = ${r} kg`],
      wrong: [y - x, B, A * y / x === B ? A + y : r + part, part],
    };
  }
  // share a total in x : y, the bigger share
  const total = (x + y) * part, r = y * part;
  return {
    text: `On partage ${total} bonbons dans le rapport ${x} : ${y}. Combien dans la plus grande part ?`,
    textEn: `${total} sweets are shared in the ratio ${x} : ${y}. How many in the bigger share?`,
    r, tip: RATIO_TIP,
    steps: [`${x} + ${y} = ${x + y} parts`, `Une part : ${total} ÷ ${x + y} = ${part}`, `${y} × ${part} = ${r}`],
    stepsEn: [`${x} + ${y} = ${x + y} parts`, `One part: ${total} ÷ ${x + y} = ${part}`, `${y} × ${part} = ${r}`],
    wrong: [x * part, total / 2 === Math.floor(total / 2) ? total / 2 : r + part, total - x, Math.round(total / y)],
  };
}

function mapScale(year, tier) {
  const scale = pick([10000, 25000, 50000, 100000, 200000]);
  const cm = rnd(2, tier === 2 ? 12 : 8);
  const realCm = cm * scale, km = realCm / 100000;
  if (!Number.isInteger(km * 10)) return mapScale(year, tier);
  const sp = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return {
    text: `Sur une carte à l’échelle 1 : ${sp(scale)}, ${cm} cm représentent combien de km ?`,
    textEn: `On a map with scale 1 : ${sp(scale).replace(/ /g, ',')}, ${cm} cm stand for how many km?`,
    r: km, tip: { fr: '1 : 100 000 veut dire que 1 cm sur la carte = 100 000 cm en vrai (= 1 km).', en: '1 : 100,000 means 1 cm on the map = 100,000 cm in real life (= 1 km).' },
    steps: [`${cm} × ${sp(scale)} = ${sp(realCm)} cm`, `${sp(realCm)} cm = ${km} km`],
    stepsEn: [`${cm} × ${sp(scale).replace(/ /g, ',')} = ${sp(realCm).replace(/ /g, ',')} cm`, `${sp(realCm).replace(/ /g, ',')} cm = ${km} km`],
    wrong: [km * 10, km / 10, km * 100, cm],
  };
}

export function propQuestion(year = 5, tier = 1, country = 'quebec') {
  const t = Math.max(0, Math.min(2, tier));
  const forms = ['unit', 'recipe'];
  if (year >= 7) forms.push('ratio', 'ratio');
  if (year >= 9) forms.push('map');
  const f = t === 0 && year < 7 ? 'unit' : pick(forms);
  const s = f === 'unit' ? unitPrice(year, t, country) : f === 'recipe' ? scaleRecipe(year, t) : f === 'ratio' ? ratio(year, t) : mapScale(year, t);
  const q = { text: s.text, textEn: s.textEn, answer: s.r, op: 'prop', form: f, a: 0, b: 0, tip: s.tip, steps: s.steps, stepsEn: s.stepsEn,
    check: s.steps[s.steps.length - 1], checkEn: s.stepsEn[s.stepsEn.length - 1] };
  const mistakes = s.wrong.filter(v => typeof v === 'number' && Number.isFinite(v) && v > 0 && v !== s.r && Math.round(v * 10) === v * 10);
  q.choices = mistakeChoices(q, { low: s.r < 1 ? 0.1 : 1, high: 1e7, mistakes });
  return q;
}

// ── 6. PETITS PROBLÈMES ────────────────────────────────────────────────────
// One or two sentences (Problèmes category), from 1re année / CP / Grade 1:
//   1re-2e année: + and − stories (planes on the runway, marbles, balls)
//   3e-4e:  × and ÷ stories, then two steps (Léo a 50 $, il achète 3 livres)
//   5e-6e:  two steps, simple percentages
//   secondary: the multi-step problems of school books, with a change of
//              unit in the answer, π = 3,14 given, a fuel tank in %...
//              (numbers chosen to stay doable in the head; more time)
// Wrong choices: the other operation, a zero too many or too few, the count
// forgotten, the diameter taken as the radius.
const WORD_TIP = {
  fr: 'Qu’est-ce qu’on cherche ? Fais un calcul à la fois et regarde bien l’unité de la réponse.',
  en: 'What are we looking for? Do one calculation at a time and check the unit of the answer.',
};
const PI_TIP = {
  fr: 'Cercle : circonférence = 2 × π × rayon ; aire = π × rayon × rayon. Le rayon est la moitié du diamètre.',
  en: 'Circle: circumference = 2 × π × radius; area = π × radius × radius. The radius is half the diameter.',
};
const r2 = v => Number(v.toFixed(2));
const sp3 = (n, en) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, en ? ',' : ' ');

function wordPrimary(year, tier) {
  const max = year === 1 ? [10, 10, 20][tier] : [20, 50, 100][tier];
  const sub = tier >= 1 && Math.random() < 0.6;
  // never above the year's maximum, nothing too small to take away
  const a = sub ? rnd(Math.round(max / 3), max) : rnd(Math.round(max / 3), max - 2);
  const b = sub ? rnd(Math.max(2, Math.round(a / 5)), a - 1) : rnd(2, max - a);
  const kind = pick(['planes', 'marbles', 'balls']);
  if (!sub) {
    const r = a + b;
    const T = {
      planes: [`Il y a ${a} avions sur la piste. ${b} autres atterrissent. Combien d’avions en tout ?`, `There are ${a} planes on the runway. ${b} more land. How many planes in all?`],
      marbles: [`Léa a ${a} billes. Elle en gagne ${b}. Combien en a-t-elle maintenant ?`, `Lea has ${a} marbles. She wins ${b} more. How many does she have now?`],
      balls: [`Tom a ${a} ballons. Il en reçoit ${b}. Combien en a-t-il maintenant ?`, `Tom has ${a} balls. He gets ${b} more. How many does he have now?`],
    }[kind];
    return { text: T[0], textEn: T[1], r, steps: [`${a} + ${b} = ${r}`], wrong: [a - b > 0 ? a - b : r + 2, r + 1, r - 1, r + 10] };
  }
  const r = a - b;
  const T = {
    planes: [`${a} avions sont dans le hangar. ${b} décollent. Combien en reste-t-il ?`, `${a} planes are in the hangar. ${b} take off. How many are left?`],
    marbles: [`Léa a ${a} billes. Elle en donne ${b}. Combien lui en reste-t-il ?`, `Lea has ${a} marbles. She gives away ${b}. How many are left?`],
    balls: [`Tom a ${a} ballons. Il en perd ${b}. Combien lui en reste-t-il ?`, `Tom has ${a} balls. He loses ${b}. How many are left?`],
  }[kind];
  return { text: T[0], textEn: T[1], r, steps: [`${a} − ${b} = ${r}`], wrong: [a + b, r + 1, r - 1, r + 10] };
}

function wordMiddle(year, tier, country) {
  const two = (year >= 4 && tier >= 1) || year >= 5;
  const forms = two ? ['buy', 'cans', 'rows', 'share'] : ['tickets', 'share', 'rows'];
  if (year >= 6) forms.push('seats', 'seats');
  const f = pick(forms);
  const M = (n, en) => money(n, en, country);
  if (f === 'tickets') {
    const u = rnd(2, 9), n = rnd(2, 9), r = u * n;
    return { text: `Un billet coûte ${M(u, false)}. Combien pour ${n} billets ?`, textEn: `A ticket costs ${M(u, true)}. How much for ${n} tickets?`,
      r, steps: [`${n} × ${u} = ${M(r, false)}`], stepsEn: [`${n} × ${u} = ${M(r, true)}`], wrong: [u + n, r + u, r - u, u * (n + 1) + 1] };
  }
  if (f === 'share') {
    const n = rnd(2, 9), each = rnd(2, 9), t = n * each;
    return { text: `${t} bonbons sont partagés entre ${n} amis. Combien chacun ?`, textEn: `${t} sweets are shared between ${n} friends. How many each?`,
      r: each, steps: [`${t} ÷ ${n} = ${each}`], wrong: [t - n, t * n > 200 ? each + 2 : t * n, each + 1, each - 1] };
  }
  if (f === 'rows') {
    const rws = rnd(2, 9), c = rnd(2, 9), r = rws * c;
    return { text: `Il y a ${rws} rangées de ${c} avions sur la base. Combien d’avions ?`, textEn: `There are ${rws} rows of ${c} planes at the base. How many planes?`,
      r, steps: [`${rws} × ${c} = ${r}`], wrong: [rws + c, r + c, r - c, r + 10] };
  }
  if (f === 'buy') {
    const p = rnd(3, 9), n = rnd(2, 5), spent = p * n, m = spent + rnd(2, 20) * (year >= 5 ? 5 : 1), r = m - spent;
    return { text: `Léo a ${M(m, false)}. Il achète ${n} livres à ${M(p, false)} chacun. Combien lui reste-t-il ?`,
      textEn: `Leo has ${M(m, true)}. He buys ${n} books at ${M(p, true)} each. How much is left?`,
      r, steps: [`${n} × ${p} = ${M(spent, false)}`, `${m} − ${spent} = ${M(r, false)}`], stepsEn: [`${n} × ${p} = ${M(spent, true)}`, `${m} − ${spent} = ${M(r, true)}`],
      wrong: [m - p, m - n - p, spent, r + p] };
  }
  if (f === 'cans') {
    const per = rnd(4, 12), boxes = rnd(2, 6), used = rnd(2, per * boxes - 2), r = per * boxes - used;
    return { text: `Une caisse contient ${per} bidons d’essence. On charge ${boxes} caisses, puis on utilise ${used} bidons. Combien en reste-t-il ?`,
      textEn: `A crate holds ${per} fuel cans. ${boxes} crates are loaded, then ${used} cans are used. How many are left?`,
      r, steps: [`${boxes} × ${per} = ${per * boxes}`, `${per * boxes} − ${used} = ${r}`], wrong: [per + boxes - used > 0 ? per + boxes - used : r + per, per * boxes + used, r + per, r - 1] };
  }
  // seats: p % of c seats
  const p = pick([10, 25, 50, 75, 20]), c = pick([40, 80, 100, 120, 200]), r = (c * p) / 100;
  return { text: `Un avion a ${c} places. ${p} % sont occupées. Combien de places sont occupées ?`, textEn: `A plane has ${c} seats. ${p}% are taken. How many seats are taken?`,
    r, steps: [`${p} % de ${c} = ${c} × ${p} ÷ 100 = ${r}`], stepsEn: [`${p}% of ${c} = ${c} × ${p} ÷ 100 = ${r}`], wrong: [c - r, p, r * 10, c / p > 0 && Number.isInteger(c / p) ? c / p : r + 5] };
}

function wordSecondary(year, tier) {
  const forms = ['pctUnits', 'circles', 'runway'];
  if (year >= 8) forms.push('circleArea', 'fuel', 'cylinder', 'prism');
  if (year >= 10) forms.push('field', 'speedDiff', 'cutout');
  const f = tier === 0 ? pick(forms.slice(0, 3)) : pick(forms);
  if (f === 'pctUnits') {
    const p = pick([2, 3, 4, 5, 10, 15, 20, 25]), L = pick([4, 5, 8, 10, 12, 20]), r = L * 10 * p;   // mL
    return { text: `On verse ${p} % d’un tonneau de ${L} L. Combien de mL verse-t-on ?`, textEn: `${p}% of a ${L} L barrel is poured out. How many mL is that?`,
      r, steps: [`${p} % de ${L} L = ${L} × ${p} ÷ 100 = ${r2(L * p / 100)} L`, `${r2(L * p / 100)} L = ${r} mL`],
      stepsEn: [`${p}% of ${L} L = ${L} × ${p} ÷ 100 = ${r2(L * p / 100)} L`, `${r2(L * p / 100)} L = ${r} mL`], wrong: [r / 10, r * 10, L * p, r / 100] };
  }
  if (f === 'circles') {
    const n = rnd(2, 8), rad = pick([5, 10, 2, 3, 50]), unit = rad === 50 ? 'mm' : 'cm', r = r2(2 * 3.14 * rad * n);
    return { text: `${n} cercles identiques ont un rayon de ${rad} ${unit}. Circonférence totale ? (π = 3,14)`, textEn: `${n} identical circles have a radius of ${rad} ${unit}. Total circumference? (π = 3.14)`,
      r, tip: PI_TIP, steps: [`1 cercle : 2 × 3,14 × ${rad} = ${r2(2 * 3.14 * rad)} ${unit}`, `${n} × ${r2(2 * 3.14 * rad)} = ${r} ${unit}`],
      stepsEn: [`1 circle: 2 × 3.14 × ${rad} = ${r2(2 * 3.14 * rad)} ${unit}`, `${n} × ${r2(2 * 3.14 * rad)} = ${r} ${unit}`],
      wrong: [r2(3.14 * rad * n), r2(2 * 3.14 * rad), r2(3.14 * rad * rad * n), r2(r * 2)] };
  }
  if (f === 'runway') {
    const km = rnd(2, 4), w = pick([30, 40, 45, 50, 60]), r = km * 1000 * w;
    return { text: `Une piste d’atterrissage mesure ${km} km de long et ${w} m de large. Son aire en m² ?`, textEn: `A runway is ${km} km long and ${w} m wide. Its area in m²?`,
      r, steps: [`${km} km = ${km * 1000} m`, `${km * 1000} × ${w} = ${sp3(r)} m²`], stepsEn: [`${km} km = ${km * 1000} m`, `${km * 1000} × ${w} = ${sp3(r, true)} m²`],
      wrong: [km * w, r / 10, r * 10, 2 * (km * 1000 + w)] };
  }
  if (f === 'circleArea') {
    const d = pick([2, 4, 6, 10, 20]), rad = d / 2, r = r2(3.14 * rad * rad);
    return { text: `Un cercle a un diamètre de ${d} m. Son aire en m² ? (π = 3,14)`, textEn: `A circle has a diameter of ${d} m. Its area in m²? (π = 3.14)`,
      r, tip: PI_TIP, steps: [`Rayon : ${d} ÷ 2 = ${rad} m`, `3,14 × ${rad} × ${rad} = ${r} m²`], stepsEn: [`Radius: ${d} ÷ 2 = ${rad} m`, `3.14 × ${rad} × ${rad} = ${r} m²`],
      wrong: [r2(3.14 * d * d), r2(3.14 * d), r2(2 * 3.14 * rad), r2(r * 2)] };
  }
  if (f === 'fuel') {
    // T L when full; p1 % = V1 L (given), km per L k; distance at p2 %.
    const T = pick([40, 50, 60, 80, 100]), p1 = pick([20, 25, 40, 50]), p2 = pick([30, 60, 75, 80]), k = rnd(6, 12);
    const V1 = T * p1 / 100, V2 = T * p2 / 100, r = V2 * k;
    if (!Number.isInteger(V1) || !Number.isInteger(V2) || p1 === p2) return wordSecondary(year, tier);
    return { text: `Un réservoir contient ${V1} L quand il est plein à ${p1} %. Avec ${k} km par litre, quelle distance avec un réservoir plein à ${p2} % ?`,
      textEn: `A tank holds ${V1} L when it is ${p1}% full. At ${k} km per litre, how far can you go with the tank ${p2}% full?`,
      r, steps: [`Plein : ${V1} ÷ ${p1} × 100 = ${T} L`, `${p2} % : ${T} × ${p2} ÷ 100 = ${V2} L`, `${V2} × ${k} = ${r} km`],
      stepsEn: [`Full: ${V1} ÷ ${p1} × 100 = ${T} L`, `${p2}%: ${T} × ${p2} ÷ 100 = ${V2} L`, `${V2} × ${k} = ${r} km`],
      wrong: [V1 * k, T * k, r * 1000 > 1e6 ? r + k : r * 10, V2 + k] };
  }
  if (f === 'cylinder') {
    const rad = pick([1, 2, 5, 10]), h = pick([10, 20, 30, 50]), r = r2(3.14 * rad * rad * h);
    return { text: `Un tube a un rayon de ${rad} cm et une hauteur de ${h} cm. Son volume en cm³ ? (π = 3,14)`, textEn: `A tube has a radius of ${rad} cm and a height of ${h} cm. Its volume in cm³? (π = 3.14)`,
      r, tip: PI_TIP, steps: [`Base : 3,14 × ${rad} × ${rad} = ${r2(3.14 * rad * rad)} cm²`, `${r2(3.14 * rad * rad)} × ${h} = ${r} cm³`],
      stepsEn: [`Base: 3.14 × ${rad} × ${rad} = ${r2(3.14 * rad * rad)} cm²`, `${r2(3.14 * rad * rad)} × ${h} = ${r} cm³`],
      wrong: [r2(3.14 * 2 * rad * h), r2(3.14 * rad * h), r2(r * 10), r2(3.14 * rad * rad)] };
  }
  if (f === 'prism') {
    const B = pick([20, 25, 40, 50]), hcm = rnd(3, 9), V = B * hcm, r = hcm * 10;
    return { text: `Un prisme a une base de ${B} cm² et un volume de ${V} cm³. Sa hauteur en mm ?`, textEn: `A prism has a base of ${B} cm² and a volume of ${V} cm³. Its height in mm?`,
      r, steps: [`${V} ÷ ${B} = ${hcm} cm`, `${hcm} cm = ${r} mm`], wrong: [hcm, r * 10, B, V - B] };
  }
  if (f === 'field') {
    // perimeter P km, width = length ÷ k → area in ha
    const k = pick([2, 3, 4]), W = pick([0.2, 0.3, 0.4]), Lg = r2(W * k), P = r2(2 * (W + Lg)), r = Math.round(W * Lg * 100 * 100) / 100;
    return { text: `Un champ rectangulaire a un périmètre de ${P} km. Sa largeur est 1/${k} de sa longueur. Son aire en hectares ?`,
      textEn: `A rectangular field has a perimeter of ${P} km. Its width is 1/${k} of its length. Its area in hectares?`,
      r, steps: [`Longueur + largeur = ${P} ÷ 2 = ${r2(P / 2)} km`, `Largeur = ${W} km, longueur = ${Lg} km`, `${W} × ${Lg} = ${r2(W * Lg)} km² = ${r} ha`],
      stepsEn: [`Length + width = ${P} ÷ 2 = ${r2(P / 2)} km`, `Width = ${W} km, length = ${Lg} km`, `${W} × ${Lg} = ${r2(W * Lg)} km² = ${r} ha`],
      wrong: [r2(r * 10), r2(r / 10), r2(r + 3), r2(r - 3)] };
  }
  if (f === 'speedDiff') {
    const v1 = pick([40, 60, 80]), v2 = v1 + pick([20, 40]), d = v1 * v2 / 20 * pick([1, 2]) / (v1 * v2 / 20 > 400 ? 2 : 1);
    const t1 = d / v1 * 60, t2 = d / v2 * 60, r = t1 - t2;
    if (!Number.isInteger(t1) || !Number.isInteger(t2) || r <= 0) return wordSecondary(year, 1);
    return { text: `Un avion roule à ${v1} km/h, un autre à ${v2} km/h. Pour ${d} km, combien de minutes de plus pour le premier ?`,
      textEn: `One plane taxis at ${v1} km/h, another at ${v2} km/h. For ${d} km, how many more minutes does the first one take?`,
      r, steps: [`${d} ÷ ${v1} = ${r2(d / v1)} h = ${t1} min`, `${d} ÷ ${v2} = ${r2(d / v2)} h = ${t2} min`, `${t1} − ${t2} = ${r} min`],
      stepsEn: [`${d} ÷ ${v1} = ${r2(d / v1)} h = ${t1} min`, `${d} ÷ ${v2} = ${r2(d / v2)} h = ${t2} min`, `${t1} − ${t2} = ${r} min`],
      wrong: [r2(r / 60), v2 - v1, t1, r + 15] };
  }
  // cutout: n squares of side s, a circle of radius rr cut from each
  const n = rnd(2, 8), s = pick([4, 5, 6, 10]), rr = s >= 6 ? pick([1, 2, 3]) : pick([1, 2]), one = r2(s * s - 3.14 * rr * rr), r = r2(n * one);
  return { text: `${n} carrés de ${s} cm de côté ; on découpe un cercle de rayon ${rr} cm dans chacun. Aire restante en cm² ? (π = 3,14)`,
    textEn: `${n} squares with ${s} cm sides; a circle of radius ${rr} cm is cut from each. Area left in cm²? (π = 3.14)`,
    r, tip: PI_TIP, steps: [`1 carré : ${s} × ${s} = ${s * s} cm²`, `1 cercle : 3,14 × ${rr} × ${rr} = ${r2(3.14 * rr * rr)} cm²`, `${n} × (${s * s} − ${r2(3.14 * rr * rr)}) = ${r} cm²`],
    stepsEn: [`1 square: ${s} × ${s} = ${s * s} cm²`, `1 circle: 3.14 × ${rr} × ${rr} = ${r2(3.14 * rr * rr)} cm²`, `${n} × (${s * s} − ${r2(3.14 * rr * rr)}) = ${r} cm²`],
    wrong: [one, r2(n * s * s), r2(n * (s * s - 2 * 3.14 * rr)), r2(r * 100)] };
}

export function wordQuestion(year = 1, tier = 1, country = 'quebec', lang = 'fr') {
  const t = Math.max(0, Math.min(2, tier));
  // Most of the time a story from the big bank (game/word-bank.js), else one
  // of the stories here.
  const s = Math.random() < 0.75 ? wordBank(year, t, country, lang)
    : year <= 2 ? wordPrimary(year, t) : year <= 6 ? wordMiddle(year, t, country) : wordSecondary(year, t);
  if (s.rStr) {
    const set = [s.rStr];
    for (const w of s.wrongStr) if (set.length < 4 && !set.includes(w)) set.push(w);
    return { text: s.text, textEn: s.textEn, answer: s.rStr, choices: set.sort(() => Math.random() - 0.5), op: 'word', form: s.form, a: 0, b: 0, tip: WORD_TIP,
      steps: s.steps, stepsEn: s.stepsEn || s.steps, timeFactor: 1.3, check: s.steps[s.steps.length - 1] };
  }
  const q = { text: s.text, textEn: s.textEn, answer: s.r, op: 'word', form: s.form || 'word', a: 0, b: 0, tip: s.tip || WORD_TIP,
    steps: s.steps, stepsEn: s.stepsEn || s.steps, timeFactor: year >= 7 ? 1.6 : 1.25,
    check: s.steps[s.steps.length - 1], checkEn: (s.stepsEn || s.steps)[(s.stepsEn || s.steps).length - 1] };
  const decimal = !Number.isInteger(s.r);
  const mistakes = s.wrong.filter(v => typeof v === 'number' && Number.isFinite(v) && v > 0 && v !== s.r && (decimal || Number.isInteger(v)));
  q.choices = mistakeChoices(q, { low: s.r < 1 ? 0.01 : 1, high: 1e9, mistakes });
  return q;
}

// ── 13. PROBABILITÉS ───────────────────────────────────────────────────────
// Statistiques et probabilités category:
//   3e-5e année: words (certain, probable, peu probable, impossible), with
//                the marbles of the bag drawn above the question
//   6e année:    a fraction (3 red and 1 blue: the blue one? 1/4; a 6 with a
//                die? 1/6), always simplified
//   secondary:   in % (20 marbles, 5 red: 25 %; two coins: 25 %)
// Wrong choices: favourable ÷ unfavourable (1/3 instead of 1/4), the other
// colour (3/4), not simplified, the count taken as the %.
const PROBA_TIP = {
  fr: 'Probabilité = cas favorables ÷ cas possibles. Simplifie la fraction.',
  en: 'Probability = favourable outcomes ÷ possible outcomes. Simplify the fraction.',
};
const WORDS_TIP = {
  fr: 'Aucune bille de cette couleur : impossible. Toutes : certain. Plus de la moitié : probable. Moins : peu probable.',
  en: 'None of that colour: impossible. All of them: certain. More than half: likely. Fewer: unlikely.',
};
const COLORS = [['rouge', 'rouges', 'red', 'red'], ['bleue', 'bleues', 'blue', 'blue'], ['verte', 'vertes', 'green', 'green'], ['jaune', 'jaunes', 'yellow', 'yellow']];
const gcdI = (a, b) => (b ? gcdI(b, a % b) : Math.abs(a));
const fracStr = (n, d) => { const g = gcdI(n, d); return `${n / g}/${d / g}`; };

const WORDS3_TIP = {
  fr: 'Aucune bille de cette couleur : impossible. Toutes : certain. Quelques-unes : possible.',
  en: 'None of that colour: impossible. All of them: certain. Some of them: possible.',
};
function probaWords(lang, three = false) {
  const fr = lang === 'fr';
  const ci = rnd(0, 3), cj = (ci + rnd(1, 3)) % 4;
  if (three) {
    const kind = pick(['certain', 'impossible', 'possible', 'possible']);
    const a = kind === 'impossible' ? 0 : rnd(1, 5), b = kind === 'certain' ? 0 : rnd(1, 5);
    const W = fr ? { certain: 'certain', possible: 'possible', impossible: 'impossible' } : { certain: 'certain', possible: 'possible', impossible: 'impossible' };
    const C = COLORS[ci], D = COLORS[cj];
    const bagFr = [a ? `${a} bille${a > 1 ? 's' : ''} ${a > 1 ? C[1] : C[0]}` : '', b ? `${b} bille${b > 1 ? 's' : ''} ${b > 1 ? D[1] : D[0]}` : ''].filter(Boolean).join(' et ');
    const bagEn = [a ? `${a} ${C[2]} marble${a > 1 ? 's' : ''}` : '', b ? `${b} ${D[2]} marble${b > 1 ? 's' : ''}` : ''].filter(Boolean).join(' and ');
    return {
      text: `Dans le sac : ${bagFr}. Tirer une bille ${C[0]}, c’est…`, textEn: `In the bag: ${bagEn}. Drawing a ${C[2]} marble is…`,
      r: W[kind], tip: WORDS3_TIP,
      steps: [`${a} sur ${a + b} billes sont ${C[1]}`, `→ ${W[kind]}`], stepsEn: [`${a} of ${a + b} marbles are ${C[2]}`, `→ ${W[kind]}`],
      choices: Object.values(W), figure: { kind: 'marbles', groups: [[ci, a], [cj, b]] },
    };
  }
  const kind = pick(['certain', 'impossible', 'likely', 'likely', 'unlikely', 'unlikely']);
  let a, b;   // a of the asked colour, b of the other
  if (kind === 'certain') { a = rnd(3, 8); b = 0; }
  else if (kind === 'impossible') { a = 0; b = rnd(3, 8); }
  else if (kind === 'likely') { b = rnd(1, 3); a = b + rnd(2, 5); }
  else { a = rnd(1, 3); b = a + rnd(2, 5); }
  const W = fr ? { certain: 'certain', likely: 'probable', unlikely: 'peu probable', impossible: 'impossible' }
    : { certain: 'certain', likely: 'likely', unlikely: 'unlikely', impossible: 'impossible' };
  const C = COLORS[ci], D = COLORS[cj];
  const bagFr = [a ? `${a} bille${a > 1 ? 's' : ''} ${a > 1 ? C[1] : C[0]}` : '', b ? `${b} bille${b > 1 ? 's' : ''} ${b > 1 ? D[1] : D[0]}` : ''].filter(Boolean).join(' et ');
  const bagEn = [a ? `${a} ${C[2]} marble${a > 1 ? 's' : ''}` : '', b ? `${b} ${D[2]} marble${b > 1 ? 's' : ''}` : ''].filter(Boolean).join(' and ');
  return {
    text: `Dans le sac : ${bagFr}. Tirer une bille ${C[0]}, c’est…`,
    textEn: `In the bag: ${bagEn}. Drawing a ${C[2]} marble is…`,
    r: W[kind], tip: WORDS_TIP,
    steps: [`${a} sur ${a + b} billes sont ${C[1]}`, `→ ${W[kind]}`],
    stepsEn: [`${a} of ${a + b} marbles are ${C[2]}`, `→ ${W[kind]}`],
    choices: Object.values(W).sort(() => Math.random() - 0.5),
    figure: { kind: 'marbles', groups: [[ci, a], [cj, b]] },
  };
}

function probaFraction() {
  if (Math.random() < 0.35) {
    // a die: a 6, an even number, a number greater than 4...
    const [k, fav, textFr, textEn] = pick([
      ['six', 1, 'avoir un 6', 'rolling a 6'], ['even', 3, 'avoir un nombre pair', 'rolling an even number'],
      ['gt4', 2, 'avoir plus que 4', 'rolling more than 4'], ['lt3', 2, 'avoir moins que 3', 'rolling less than 3'],
      ['odd', 3, 'avoir un nombre impair', 'rolling an odd number'],
    ]);
    const r = fracStr(fav, 6);
    const wrong = [`${fav}/6` === r ? `${fav}/5` : `${fav}/6`, fracStr(6 - fav, 6) === r ? '1/3' : fracStr(6 - fav, 6), `1/${fav === 1 ? 2 : fav}`, `${fav}/${6 - fav}`];
    return {
      text: `Avec un dé à 6 faces, probabilité d’${textFr} ?`,
      textEn: `With a 6-sided die, the probability of ${textEn}?`,
      r, tip: PROBA_TIP,
      steps: [`${fav} cas favorable${fav > 1 ? 's' : ''} sur 6`, `${fav}/6` === r ? `= ${r}` : `${fav}/6 = ${r}`], stepsEn: [`${fav} favourable outcome${fav > 1 ? 's' : ''} out of 6`, `${fav}/6` === r ? `= ${r}` : `${fav}/6 = ${r}`],
      wrong,
    };
  }
  const ci = rnd(0, 3), cj = (ci + rnd(1, 3)) % 4;
  const a = rnd(1, 6), b = rnd(1, 8), tot = a + b;
  const C = COLORS[ci], D = COLORS[cj];
  const r = fracStr(a, tot);
  const wrong = [fracStr(a, b) === r ? `${a + 1}/${tot}` : `${a}/${b}`, fracStr(b, tot), `1/${tot}`, `${a}/${tot + 1}`];
  return {
    text: `Dans le sac : ${a} bille${a > 1 ? 's' : ''} ${a > 1 ? C[1] : C[0]} et ${b} bille${b > 1 ? 's' : ''} ${b > 1 ? D[1] : D[0]}. Probabilité de tirer une ${C[0]} ?`,
    textEn: `In the bag: ${a} ${C[2]} and ${b} ${D[2]} marble${b > 1 ? 's' : ''}. Probability of drawing a ${C[2]} one?`,
    r, tip: PROBA_TIP,
    steps: [`${a} ${a > 1 ? C[1] : C[0]} sur ${tot} billes`, `${a}/${tot}` === r ? `= ${r}` : `${a}/${tot} = ${r}`], stepsEn: [`${a} ${C[2]} out of ${tot} marbles`, `${a}/${tot}` === r ? `= ${r}` : `${a}/${tot} = ${r}`],
    wrong, figure: { kind: 'marbles', groups: [[ci, a], [cj, b]] },
  };
}

function probaPercent() {
  if (Math.random() < 0.3) {
    const [n, fav, frT, enT] = pick([[2, 1, 'deux pièces de monnaie : deux fois pile', 'two coins: heads twice'], [2, 2, 'deux pièces de monnaie : une pile et une face', 'two coins: one head and one tail'],
      [4, 1, 'un dé à 4 faces : un 4', 'a 4-sided die: a 4']]);
    const total = 4, r = (fav / total) * 100;
    void n;
    return { text: `Avec ${frT}. Probabilité en % ?`, textEn: `With ${enT}. Probability in %?`, r, tip: PROBA_TIP,
      steps: [`${fav} cas sur ${total}`, `${fav}/${total} = ${r} %`], stepsEn: [`${fav} outcome${fav > 1 ? 's' : ''} out of ${total}`, `${fav}/${total} = ${r}%`],
      wrong: [r === 25 ? 50 : 25, 100 - r, fav, r / 10] };
  }
  const total = pick([10, 20, 25, 40, 50, 100]);
  const pctOpts = [10, 20, 25, 40, 50, 60, 75, 80].filter(p => (total * p) % 100 === 0);
  const p = pick(pctOpts), fav = (total * p) / 100;
  const C = COLORS[rnd(0, 3)];
  return { text: `Un sac contient ${total} billes dont ${fav} ${fav > 1 ? C[1] : C[0]}. Probabilité de tirer une ${C[0]}, en % ?`,
    textEn: `A bag holds ${total} marbles, ${fav} of them ${C[2]}. Probability of drawing a ${C[2]} one, in %?`,
    r: p, tip: PROBA_TIP,
    steps: [`${fav}/${total}`, `${fav} ÷ ${total} × 100 = ${p} %`], stepsEn: [`${fav}/${total}`, `${fav} ÷ ${total} × 100 = ${p}%`],
    wrong: [fav === p ? p + 10 : fav, 100 - p, total - fav === p ? p + 5 : total - fav, p / 10 >= 1 ? p / 10 : p + 20] };
}

export function probaQuestion(year = 3, tier = 1, country = 'quebec', lang = 'fr') {
  const t = Math.max(0, Math.min(2, tier));
  const mode = year <= 5 ? 'words' : year === 6 ? (t === 0 ? 'words' : 'frac') : year === 7 ? (t === 2 ? 'pct' : 'frac') : pick(['frac', 'pct', 'pct']);
  const s = mode === 'words' ? probaWords(lang, year <= 2) : mode === 'frac' ? probaFraction() : probaPercent();
  const q = { text: s.text, textEn: s.textEn, answer: s.r, op: 'proba', form: mode, a: 0, b: 0, tip: s.tip, steps: s.steps, stepsEn: s.stepsEn,
    check: s.steps[s.steps.length - 1], checkEn: s.stepsEn[s.stepsEn.length - 1], figure: s.figure, timeFactor: 1.25 };
  if (s.choices) q.choices = s.choices;
  else if (mode === 'pct') q.choices = mistakeChoices(q, { low: 1, high: 100, mistakes: s.wrong.filter(v => Number.isInteger(v) && v > 0 && v <= 100 && v !== s.r) });
  else {
    const set = [s.r];
    // never a choice worth the same as the answer (3/6 for 1/2), never 1 or more
    const val = f => { const [n, d] = f.split('/').map(Number); return n / d; };
    const ok = w => /^\d+\/\d+$/.test(w) && !set.includes(w) && val(w) < 1 && val(w) > 0 && Math.abs(val(w) - val(s.r)) > 1e-9;
    for (const w of s.wrong) if (set.length < 4 && ok(w)) set.push(w);
    for (let d = 2; set.length < 4 && d < 30; d++) for (let n = 1; n < d && set.length < 4; n++) { const w = `${n}/${d}`; if (ok(w) && gcdI(n, d) === 1 && Math.abs(val(w) - val(s.r)) < 0.35) set.push(w); }
    q.choices = set.sort(() => Math.random() - 0.5);
  }
  return q;
}

// ── 9. GÉOMÉTRIE : périmètre, aire, volume ─────────────────────────────────
// Géométrie category, the figure drawn with its measures:
//   3e année: perimeter of a rectangle / square
//   4e-5e:    area of a rectangle, a missing side from the area
//   6e:       area of a triangle, volume of a box (pavé droit)
//   secondary 1 / 5e: circles (π = 3,14: circumference, area)
//   secondary 2 / 4e: cylinder volume
// Wrong choices: area and perimeter mixed up, the ÷ 2 of the triangle
// forgotten, l + w + h for a volume, the diameter taken as the radius.
const GEO_TIP = {
  perim: { fr: 'Périmètre : le tour de la figure, on additionne tous les côtés.', en: 'Perimeter: the distance around, add all the sides.' },
  area: { fr: 'Aire du rectangle = longueur × largeur.', en: 'Area of a rectangle = length × width.' },
  tri: { fr: 'Aire du triangle = base × hauteur ÷ 2.', en: 'Area of a triangle = base × height ÷ 2.' },
  box: { fr: 'Volume du pavé = longueur × largeur × hauteur.', en: 'Volume of a box = length × width × height.' },
  circ: PI_TIP,
};

function geoForm(year, tier) {
  const t = Math.max(0, Math.min(2, tier));
  const forms = ['perim'];
  if (year >= 4) forms.push('area', 'area');
  if (year >= 5) forms.push('missing');
  if (year >= 6) forms.push('tri', 'box');
  if (year >= 7) forms.push('circC', 'circA');
  if (year >= 8) forms.push('cyl');
  const recent = forms.filter(f => !(year >= 6 && f === 'perim'));
  const f = pick(t === 0 ? forms.slice(0, Math.max(1, forms.length - 2)) : recent);
  const top = [10, 15, 20][t] + (year >= 6 ? 5 : 0);
  const unit = pick(['cm', 'm']);
  if (f === 'perim') {
    const square = Math.random() < 0.3, w = rnd(2, top), h = square ? w : rnd(2, top);
    const r = 2 * (w + h);
    return { text: `Périmètre = ? ${unit}`, textEn: `Perimeter = ? ${unit}`, r, tip: GEO_TIP.perim,
      steps: [`${w} + ${h} + ${w} + ${h} = ${r} ${unit}`], figure: { kind: 'rect', w, h, unit },
      wrong: [w * h, w + h, r + 2, 4 * w === r ? r - 4 : 4 * w] };
  }
  if (f === 'area') {
    const w = rnd(2, top), h = rnd(2, Math.min(top, 12)), r = w * h;
    return { text: `Aire = ? ${unit}²`, textEn: `Area = ? ${unit}²`, r, tip: GEO_TIP.area,
      steps: [`${w} × ${h} = ${r} ${unit}²`], figure: { kind: 'rect', w, h, unit },
      wrong: [2 * (w + h), w + h, r + w, r - h] };
  }
  if (f === 'missing') {
    const w = rnd(3, top), h = rnd(2, 12), A = w * h;
    return { text: `L’aire est ${A} ${unit}². Le côté ? mesure…`, textEn: `The area is ${A} ${unit}². The side ? is…`, r: h, tip: GEO_TIP.area,
      steps: [`${A} ÷ ${w} = ${h} ${unit}`], figure: { kind: 'rect', w, h: null, unit },
      wrong: [A - w, A / 2 === Math.floor(A / 2) ? A / 2 : h + 2, h + 1, w] };
  }
  if (f === 'tri') {
    let b = rnd(2, top), hh = rnd(2, 12);
    if ((b * hh) % 2) b += 1;
    const r = (b * hh) / 2;
    return { text: `Aire du triangle = ? ${unit}²`, textEn: `Area of the triangle = ? ${unit}²`, r, tip: GEO_TIP.tri,
      steps: [`${b} × ${hh} = ${b * hh}`, `${b * hh} ÷ 2 = ${r} ${unit}²`], figure: { kind: 'tri', base: b, height: hh, unit },
      wrong: [b * hh, b + hh, r + b, 2 * (b + hh)] };
  }
  if (f === 'box') {
    const l = rnd(2, t === 2 ? 12 : 8), w = rnd(2, 6), h = rnd(2, t === 2 ? 10 : 6), r = l * w * h;
    return { text: `Volume = ? ${unit}³`, textEn: `Volume = ? ${unit}³`, r, tip: GEO_TIP.box,
      steps: [`${l} × ${w} = ${l * w}`, `${l * w} × ${h} = ${r} ${unit}³`], figure: { kind: 'box', l, w, h, unit },
      wrong: [l + w + h, l * w, 2 * (l * w + l * h + w * h), r + l * w] };
  }
  if (f === 'circC' || f === 'circA') {
    const useD = Math.random() < 0.5, rad = pick([1, 2, 3, 4, 5, 10]), d = rad * 2;
    if (f === 'circC') {
      const r = r2(2 * 3.14 * rad);
      return { text: `Circonférence = ? ${unit} (π = 3,14)`, textEn: `Circumference = ? ${unit} (π = 3.14)`, r, tip: GEO_TIP.circ,
        steps: useD ? [`3,14 × ${d} = ${r} ${unit}`] : [`2 × 3,14 × ${rad} = ${r} ${unit}`], stepsEn: useD ? [`3.14 × ${d} = ${r} ${unit}`] : [`2 × 3.14 × ${rad} = ${r} ${unit}`],
        figure: { kind: 'circle', show: useD ? 'd' : 'r', value: useD ? d : rad, unit },
        wrong: useD ? [r2(2 * 3.14 * d), r2(3.14 * rad * rad), r2(r / 2)] : [r2(3.14 * rad), r2(3.14 * rad * rad), r2(r * 2)] };
    }
    const r = r2(3.14 * rad * rad);
    return { text: `Aire = ? ${unit}² (π = 3,14)`, textEn: `Area = ? ${unit}² (π = 3.14)`, r, tip: GEO_TIP.circ,
      steps: useD ? [`Rayon : ${d} ÷ 2 = ${rad}`, `3,14 × ${rad} × ${rad} = ${r} ${unit}²`] : [`3,14 × ${rad} × ${rad} = ${r} ${unit}²`],
      stepsEn: useD ? [`Radius: ${d} ÷ 2 = ${rad}`, `3.14 × ${rad} × ${rad} = ${r} ${unit}²`] : [`3.14 × ${rad} × ${rad} = ${r} ${unit}²`],
      figure: { kind: 'circle', show: useD ? 'd' : 'r', value: useD ? d : rad, unit },
      wrong: useD ? [r2(3.14 * d * d), r2(2 * 3.14 * rad), r2(3.14 * d)] : [r2(2 * 3.14 * rad), r2(3.14 * rad * 2), r2(r * 2)] };
  }
  // cylinder
  const rad = pick([1, 2, 3, 5, 10]), h = pick([2, 4, 5, 10, 20]), r = r2(3.14 * rad * rad * h);
  return { text: `Volume = ? ${unit}³ (π = 3,14)`, textEn: `Volume = ? ${unit}³ (π = 3.14)`, r, tip: GEO_TIP.circ,
    steps: [`Base : 3,14 × ${rad} × ${rad} = ${r2(3.14 * rad * rad)} ${unit}²`, `${r2(3.14 * rad * rad)} × ${h} = ${r} ${unit}³`],
    stepsEn: [`Base: 3.14 × ${rad} × ${rad} = ${r2(3.14 * rad * rad)} ${unit}²`, `${r2(3.14 * rad * rad)} × ${h} = ${r} ${unit}³`],
    figure: { kind: 'cyl', r: rad, h, unit }, wrong: [r2(2 * 3.14 * rad * h), r2(3.14 * rad * h), r2(3.14 * rad * rad)] };
}

export function geoQuestion(year = 3, tier = 1) {
  const s = geoForm(year, tier);
  const q = { text: s.text, textEn: s.textEn, answer: s.r, op: 'geo', form: s.figure.kind, a: 0, b: 0, tip: s.tip,
    steps: s.steps, stepsEn: s.stepsEn || s.steps, check: s.steps[s.steps.length - 1], checkEn: (s.stepsEn || s.steps)[(s.stepsEn || s.steps).length - 1], figure: s.figure };
  const decimal = !Number.isInteger(s.r);
  q.choices = mistakeChoices(q, { low: decimal ? 0.01 : 1, high: 1e6, mistakes: s.wrong.filter(v => typeof v === 'number' && v > 0 && v !== s.r && (decimal || Number.isInteger(v))) });
  return q;
}

// ── 10. ANGLES ─────────────────────────────────────────────────────────────
// Géométrie category:
//   4e année: acute, right, obtuse, straight (aigu, droit, obtus, plat)
//   5e:       the other part of a right angle (90°)
//   6e:       the missing angle of a triangle (180°)
//   secondary: on a straight line (180°), isosceles triangle, around a point
const ANGLE_TIP = {
  kind: { fr: 'Aigu : moins de 90°. Droit : 90°. Obtus : entre 90° et 180°. Plat : 180°.', en: 'Acute: less than 90°. Right: 90°. Obtuse: between 90° and 180°. Straight: 180°.' },
  tri: { fr: 'Les 3 angles d’un triangle font 180° en tout.', en: 'The 3 angles of a triangle add up to 180°.' },
  right: { fr: 'Un angle droit mesure 90°.', en: 'A right angle is 90°.' },
  line: { fr: 'Sur une droite, les angles font 180°. Autour d’un point, 360°.', en: 'On a straight line the angles add up to 180°. Around a point, 360°.' },
};

export function angleQuestion(year = 4, tier = 1, country = 'quebec', lang = 'fr') {
  const t = Math.max(0, Math.min(2, tier));
  const fr = lang === 'fr';
  const forms = ['kind'];
  if (year >= 5) forms.push('right');
  if (year >= 6) forms.push('tri', 'tri');
  if (year >= 7) forms.push('line', 'iso', 'tri');
  const f = year >= 6 && t >= 1 ? pick(forms.filter(x => x !== 'kind')) : pick(forms);
  let q;
  if (f === 'kind') {
    const W = fr ? { acute: 'aigu', right: 'droit', obtuse: 'obtus', flat: 'plat' } : { acute: 'acute', right: 'right', obtuse: 'obtuse', flat: 'straight' };
    const k = pick(['acute', 'acute', 'obtuse', 'obtuse', 'right', 'flat']);
    const deg = k === 'acute' ? rnd(3, 8) * 10 - 5 : k === 'obtuse' ? rnd(10, 17) * 10 : k === 'right' ? 90 : 180;
    return { text: 'Cet angle est…', textEn: 'This angle is…', answer: W[k], op: 'angle', form: 'kind', a: 0, b: 0, tip: ANGLE_TIP.kind,
      steps: [`${deg}°`, `→ ${W[k]}`], check: `${deg}° → ${W[k]}`, figure: { kind: 'angle', deg, show: k === 'right' ? '' : `${deg}` },
      choices: Object.values(W).sort(() => Math.random() - 0.5) };
  }
  if (f === 'right') {
    const a = rnd(2, 8) * 10 + (t >= 1 ? 5 : 0), r = 90 - a;
    q = { text: `Dans cet angle droit, une partie mesure ${a}°. L’autre ?`, textEn: `In this right angle, one part is ${a}°. The other?`, answer: r, tip: ANGLE_TIP.right,
      steps: [`90 − ${a} = ${r}°`], figure: { kind: 'angle', deg: 90, show: '' }, wrong: [180 - a, a, r + 10, 360 - a] };
  } else if (f === 'tri') {
    let A = rnd(3, 8) * 10, B = rnd(3, 8) * 10;
    if (t === 2) { A += rnd(1, 9); B += rnd(1, 9); }
    if (A + B >= 160) B = 160 - A;
    const C = 180 - A - B, hide = rnd(0, 2), real = [A, B, C], ang = [...real]; ang[hide] = null;
    const known = real.filter((_, i) => i !== hide);
    q = { text: 'Dans ce triangle, l’angle ? mesure…', textEn: 'In this triangle, angle ? measures…', answer: real[hide], tip: ANGLE_TIP.tri,
      steps: [`${known[0]} + ${known[1]} = ${known[0] + known[1]}°`, `180 − ${known[0] + known[1]} = ${real[hide]}°`],
      figure: { kind: 'triAngles', angles: ang, real }, wrong: [known[0] + known[1], 360 - known[0] - known[1], 90 - Math.min(...known) > 0 ? 90 - Math.min(...known) : real[hide] + 10, real[hide] + 10] };
  } else if (f === 'line') {
    const around = Math.random() < 0.35;
    if (around) {
      const a = rnd(6, 14) * 10, b = rnd(5, 12) * 10, r = 360 - a - b;
      if (r <= 20) return angleQuestion(year, tier, country, lang);
      q = { text: `Autour d’un point : ${a}°, ${b}° et ?`, textEn: `Around a point: ${a}°, ${b}° and ?`, answer: r, tip: ANGLE_TIP.line,
        steps: [`${a} + ${b} = ${a + b}°`, `360 − ${a + b} = ${r}°`], wrong: [180 - (a + b) > 0 ? 180 - (a + b) : r - 20, a + b, r + 10] };
    } else {
      const a = rnd(3, 15) * 10 + (t >= 1 ? 5 : 0), r = 180 - a;
      q = { text: `Sur une droite, un angle mesure ${a}°. L’autre ?`, textEn: `On a straight line, one angle is ${a}°. The other?`, answer: r, tip: ANGLE_TIP.line,
        steps: [`180 − ${a} = ${r}°`], figure: { kind: 'angle', deg: a, straight: true }, wrong: [90 - a > 0 ? 90 - a : r + 20, 360 - a, a, r + 10] };
    }
  } else {
    // isosceles: the top angle given, the two equal base angles?
    const top = pick([20, 30, 40, 50, 60, 70, 80, 100, 120]), base = (180 - top) / 2;
    q = { text: `Triangle isocèle : l’angle du haut mesure ${top}°. Chaque angle de la base ?`, textEn: `Isosceles triangle: the top angle is ${top}°. Each base angle?`, answer: base, tip: ANGLE_TIP.tri,
      steps: [`180 − ${top} = ${180 - top}°`, `${180 - top} ÷ 2 = ${base}°`], figure: { kind: 'triAngles', angles: [null, null, top], real: [base, base, top] },
      wrong: [180 - top, 90 - top / 2 === base ? base + 10 : 90 - top / 2, top, base + 5] };
  }
  q.op = 'angle'; q.form = f; q.a = 0; q.b = 0;
  q.check = q.steps[q.steps.length - 1];
  q.choices = mistakeChoices(q, { low: 1, high: 359, mistakes: q.wrong.filter(v => Number.isInteger(v) && v > 0 && v < 360 && v !== q.answer) });
  delete q.wrong;
  return q;
}

// ── 11. PYTHAGORE ──────────────────────────────────────────────────────────
// From secondary 2 / 4e / Grade 8 (Géométrie): only 3-4-5, 6-8-10, 5-12-13,
// 8-15-17 and simple multiples. Hypotenuse first, then a leg, then a ladder.
// Wrong choices: a + b, a² + b² (root forgotten), c − a for a leg.
const PYTH_TIP = { fr: 'Dans un triangle rectangle : a² + b² = c² (c, le côté le plus long, en face de l’angle droit).', en: 'In a right triangle: a² + b² = c² (c, the longest side, opposite the right angle).' };
export function pythQuestion(year = 8, tier = 1) {
  const t = Math.max(0, Math.min(2, tier));
  const base = pick([[3, 4, 5], [3, 4, 5], [3, 4, 5], [5, 12, 13], [8, 15, 17]]);
  // simple multiples only (6-8-10, 9-12-15...), so it stays doable in the head
  const k = base[0] === 3 ? (t === 0 ? pick([1, 2]) : pick([1, 2, 3, 4, 5])) : base[0] === 5 ? pick([1, 2]) : 1;
  const [a, b, c] = base.map(v => v * k);
  const unit = pick(['cm', 'm']);
  const leg = t >= 1 && Math.random() < 0.55;
  if (!leg) {
    const q = { text: `Le côté ? mesure combien de ${unit} ?`, textEn: `How many ${unit} is side ?`, answer: c, op: 'pyth', form: 'hyp', a: 0, b: 0, tip: PYTH_TIP,
      steps: [`${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}`, `√${c * c} = ${c} ${unit}`], check: `${a}² + ${b}² = ${c}²`,
      figure: { kind: 'rightTri', a, b, c: null, real: [a, b], unit } };
    q.choices = mistakeChoices(q, { low: 1, high: 1000, mistakes: [a + b, c + 1, b + 1, c * 2].filter(v => v !== c) });
    return q;
  }
  const q = { text: `Le côté ? mesure combien de ${unit} ?`, textEn: `How many ${unit} is side ?`, answer: a, op: 'pyth', form: 'leg', a: 0, b: 0, tip: PYTH_TIP,
    steps: [`${c}² − ${b}² = ${c * c} − ${b * b} = ${a * a}`, `√${a * a} = ${a} ${unit}`], check: `${a}² + ${b}² = ${c}²`,
    figure: { kind: 'rightTri', a: null, b, c, real: [a, b], unit } };
  q.choices = mistakeChoices(q, { low: 1, high: 1000, mistakes: [c - b, c + b, a + 1, a * 2].filter(v => v !== a && v > 0) });
  return q;
}

// ── 17. ÉNIGMES D'AVIONS ───────────────────────────────────────────────────
// The game's planes with their real measures (data/aircraft-facts.js,
// rounded, « environ » / « about »), Problèmes category, from 1re année:
//   1re-2e: the longest of 3 planes, then « de combien plus long ? »
//   3e-4e:  sums and differences of lengths and wingspans
//   5e-6e:  « combien de fois plus long ? », metres → centimetres, average
//   secondary 1-2: distance = speed × time, time = distance ÷ speed
//   secondary 3+: a small equation, the formula of the distance (d = 2100t)
const RIDDLE_TIP = {
  fr: 'Lis bien les mesures de chaque avion, puis choisis l’opération : différence (−), total (+), combien de fois (÷).',
  en: 'Read each plane’s measures, then pick the operation: difference (−), total (+), how many times (÷).',
};
const SPEED_TIP = { fr: 'Distance = vitesse × temps ; temps = distance ÷ vitesse.', en: 'Distance = speed × time; time = distance ÷ speed.' };
const pickPlanes = (n, key) => {
  for (let i = 0; i < 50; i++) {
    const ids = [...FACT_IDS].sort(() => Math.random() - 0.5).slice(0, n);
    if (new Set(ids.map(id => AIRCRAFT_FACTS[id][key])).size === n) return ids;
  }
  return ['t6', 'c130', 'sr71'].slice(0, n);
};
const nm2 = id => AIRCRAFT_FACTS[id].name;
// « le F-16 » but « l’A-10 »; capitalised at the start of a sentence
const le = id => (/^[AEIOU]/.test(nm2(id)) ? `l’${nm2(id)}` : `le ${nm2(id)}`);
const Le = id => (/^[AEIOU]/.test(nm2(id)) ? `L’${nm2(id)}` : `Le ${nm2(id)}`);
// big numbers spaced (3 500 in French, 3,500 in English)
const nf = (n, en) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, en ? ',' : ' ');

function riddleForm(year, tier, lang) {
  const fr = lang === 'fr';
  const forms = year <= 2 ? ['longest', 'diff'] : year <= 4 ? ['diff', 'sum', 'spanDiff'] : year <= 6 ? ['times', 'cm', 'mean', 'diff']
    : year <= 8 ? ['dist', 'time', 'times'] : ['dist', 'time', 'equation', 'formula'];
  const f = year <= 2 && tier === 0 ? 'longest' : pick(forms);
  const env = fr ? 'environ ' : 'about ';
  if (f === 'longest') {
    const ids = pickPlanes(3, 'len');
    const best = ids.reduce((a, b) => (AIRCRAFT_FACTS[a].len > AIRCRAFT_FACTS[b].len ? a : b));
    return { text: 'Lequel est le plus long ?', textEn: 'Which one is the longest?', r: nm2(best), names: ids.map(nm2),
      steps: ids.map(id => `${nm2(id)} : ${env}${AIRCRAFT_FACTS[id].len} m`), stepsEn: ids.map(id => `${nm2(id)}: about ${AIRCRAFT_FACTS[id].len} m`),
      figure: { kind: 'planes', items: ids.map(id => ({ id, value: AIRCRAFT_FACTS[id].len, label: nm2(id) })) } };
  }
  if (f === 'diff' || f === 'spanDiff' || f === 'sum') {
    const key = f === 'spanDiff' ? 'span' : 'len';
    const [a, b] = pickPlanes(2, key).sort((x, y) => AIRCRAFT_FACTS[y][key] - AIRCRAFT_FACTS[x][key]);
    const va = AIRCRAFT_FACTS[a][key], vb = AIRCRAFT_FACTS[b][key];
    const what = key === 'span' ? (fr ? 'envergure' : 'wingspan') : (fr ? 'longueur' : 'length');
    if (f === 'sum') {
      return { text: `${Le(a)} mesure ${env}${va} m et ${le(b)} ${env}${vb} m. Longueur des deux, bout à bout ?`,
        textEn: `The ${nm2(a)} is about ${va} m long and the ${nm2(b)} about ${vb} m. Both end to end?`, r: va + vb,
        steps: [`${va} + ${vb} = ${va + vb} m`], wrong: [va - vb, va + vb + 10, va * 2],
        figure: { kind: 'planes', items: [a, b].map(id => ({ id, value: AIRCRAFT_FACTS[id].len, label: `≈ ${AIRCRAFT_FACTS[id].len} m` })) } };
    }
    return { text: `${what === 'envergure' ? 'Envergure' : what === 'longueur' ? 'Longueur' : what[0].toUpperCase() + what.slice(1)} : ${nm2(a)} ${env}${va} m, ${nm2(b)} ${env}${vb} m. Quelle différence ?`,
      textEn: `${what[0].toUpperCase() + what.slice(1)}: ${nm2(a)} about ${va} m, ${nm2(b)} about ${vb} m. What is the difference?`,
      r: va - vb, steps: [`${va} − ${vb} = ${va - vb} m`], wrong: [va + vb, va - vb + 10, va - vb - 1],
      figure: key === 'len' ? { kind: 'planes', items: [a, b].map(id => ({ id, value: AIRCRAFT_FACTS[id].len, label: `≈ ${AIRCRAFT_FACTS[id].len} m` })) }
        : { kind: 'planeCards', items: [a, b].map(id => ({ id, lines: [nm2(id), `≈ ${AIRCRAFT_FACTS[id].span} m`] })) } };
  }
  if (f === 'times') {
    const pairs = [['c130', 't6'], ['sr71', 'pc21'], ['f22', 't6'] /* 19/10 no */].filter(([x, y]) => AIRCRAFT_FACTS[x].len % AIRCRAFT_FACTS[y].len === 0);
    const sp = [['sr71', 'b2'], ['f22', 'c130'], ['f16', 'pc21'], ['sr71', 'pc21']].filter(([x, y]) => (AIRCRAFT_FACTS[x].speed * 10) % AIRCRAFT_FACTS[y].speed === 0);
    if (year >= 7 && Math.random() < 0.6 && sp.length) {
      const [a, b] = pick(sp), r = AIRCRAFT_FACTS[a].speed / AIRCRAFT_FACTS[b].speed;
      return { text: `${Le(a)} vole à ${env}${nf(AIRCRAFT_FACTS[a].speed)} km/h, ${le(b)} à ${env}${nf(AIRCRAFT_FACTS[b].speed)} km/h. Combien de fois plus vite ?`,
        textEn: `The ${nm2(a)} flies at about ${nf(AIRCRAFT_FACTS[a].speed, true)} km/h, the ${nm2(b)} at about ${nf(AIRCRAFT_FACTS[b].speed, true)} km/h. How many times faster?`,
        r, steps: [`${AIRCRAFT_FACTS[a].speed} ÷ ${AIRCRAFT_FACTS[b].speed} = ${String(r)}`], wrong: [AIRCRAFT_FACTS[a].speed - AIRCRAFT_FACTS[b].speed, r + 1, r * 2],
        figure: { kind: 'planeCards', items: [a, b].map(id => ({ id, lines: [nm2(id), `≈ ${AIRCRAFT_FACTS[id].speed}`] })) } };
    }
    const [a, b] = pick(pairs.length ? pairs : [['c130', 't6']]), r = AIRCRAFT_FACTS[a].len / AIRCRAFT_FACTS[b].len;
    return { text: `${Le(a)} mesure ${env}${AIRCRAFT_FACTS[a].len} m, ${le(b)} ${env}${AIRCRAFT_FACTS[b].len} m. Combien de fois plus long ?`,
      textEn: `The ${nm2(a)} is about ${AIRCRAFT_FACTS[a].len} m long, the ${nm2(b)} about ${AIRCRAFT_FACTS[b].len} m. How many times longer?`,
      r, steps: [`${AIRCRAFT_FACTS[a].len} ÷ ${AIRCRAFT_FACTS[b].len} = ${r}`], wrong: [AIRCRAFT_FACTS[a].len - AIRCRAFT_FACTS[b].len, r + 1, r * 10],
      figure: { kind: 'planes', items: [a, b].map(id => ({ id, value: AIRCRAFT_FACTS[id].len, label: `≈ ${AIRCRAFT_FACTS[id].len} m` })) } };
  }
  if (f === 'cm') {
    const id = pick(FACT_IDS), v = AIRCRAFT_FACTS[id].len, r = v * 100;
    return { text: `${Le(id)} mesure ${env}${v} m. Combien de centimètres ?`, textEn: `The ${nm2(id)} is about ${v} m long. How many centimetres?`,
      r, steps: [`1 m = 100 cm`, `${v} × 100 = ${r} cm`], wrong: [v * 10, v * 1000, v + 100],
      figure: { kind: 'planes', items: [{ id, value: v, label: `≈ ${v} m` }] } };
  }
  if (f === 'mean') {
    for (let i = 0; i < 40; i++) {
      const ids = pickPlanes(3, 'len'), vals = ids.map(id => AIRCRAFT_FACTS[id].len), s = vals.reduce((x, y) => x + y, 0);
      if (s % 3) continue;
      return { text: `Longueur moyenne de ces 3 avions ?`, textEn: `Average length of these 3 planes?`, r: s / 3,
        steps: [`${vals.join(' + ')} = ${s}`, `${s} ÷ 3 = ${s / 3} m`], wrong: [s, s / 3 + 1, Math.max(...vals)],
        figure: { kind: 'planes', items: ids.map(id => ({ id, value: AIRCRAFT_FACTS[id].len, label: `≈ ${AIRCRAFT_FACTS[id].len} m` })) } };
    }
    return riddleForm(year, tier, lang);
  }
  if (f === 'dist' || f === 'time') {
    const id = pick(FACT_IDS), v = AIRCRAFT_FACTS[id].speed;
    const h = tier === 0 ? rnd(2, 4) : pick([2, 3, 4, 5, 1.5, 2.5]);
    const d = Math.round(v * h);
    if (f === 'dist') {
      return { text: `${Le(id)} vole à ${env}${nf(v)} km/h. Quelle distance en ${String(h)} h ?`, textEn: `The ${nm2(id)} flies at about ${nf(v, true)} km/h. How far in ${h} h?`,
        r: d, tip: SPEED_TIP, steps: [`${v} × ${String(h)} = ${d} km`], wrong: [v + h * 100, Math.round(v / h), d * 10],
        figure: { kind: 'planeCards', items: [{ id, lines: [nm2(id), `≈ ${v} km/h`] }] } };
    }
    return { text: `${Le(id)} vole à ${env}${nf(v)} km/h. Combien d’heures pour ${nf(d)} km ?`, textEn: `The ${nm2(id)} flies at about ${nf(v, true)} km/h. How many hours for ${nf(d, true)} km?`,
      r: h, tip: SPEED_TIP, steps: [`${d} ÷ ${v} = ${String(h)} h`], wrong: [h * 2, h + 1, Math.round(h * 60)],
      figure: { kind: 'planeCards', items: [{ id, lines: [nm2(id), `≈ ${v} km/h`] }] } };
  }
  if (f === 'equation') {
    // len(a) = 2 × len(b) + x
    const [a, b] = pickPlanes(2, 'len').sort((x, y) => AIRCRAFT_FACTS[y].len - AIRCRAFT_FACTS[x].len);
    const va = AIRCRAFT_FACTS[a].len, vb = AIRCRAFT_FACTS[b].len, k = va >= 2 * vb ? 2 : 1, x = va - k * vb;
    if (x <= 0) return riddleForm(year, tier, lang);
    return { text: `${Le(a)} (${env}${va} m) ${k === 2 ? `mesure deux fois ${le(b)} (${env}${vb} m) plus x m` : `mesure x m de plus que ${le(b)} (${env}${vb} m)`}. x = ?`,
      textEn: `The ${nm2(a)} (about ${va} m) ${k === 2 ? `is twice the ${nm2(b)} (about ${vb} m) plus x m` : `is x m longer than the ${nm2(b)} (about ${vb} m)`}. x = ?`,
      r: x, steps: [`${va} = ${k} × ${vb} + x`, `x = ${va} − ${k * vb} = ${x} m`], wrong: [va - vb, va + k * vb, x + 1],
      figure: { kind: 'planes', items: [a, b].map(id => ({ id, value: AIRCRAFT_FACTS[id].len, label: `≈ ${AIRCRAFT_FACTS[id].len} m` })) } };
  }
  // formula: d = v × t
  const id = pick(FACT_IDS), v = AIRCRAFT_FACTS[id].speed;
  const r = `d = ${v}t`;
  return { text: `${Le(id)} vole à ${env}${nf(v)} km/h. Quelle formule donne la distance d (km) après t heures ?`,
    textEn: `The ${nm2(id)} flies at about ${nf(v, true)} km/h. Which formula gives the distance d (km) after t hours?`,
    r, names: [r, `d = ${v} + t`, `d = t ÷ ${v}`, `d = ${v}t + ${v}`], tip: SPEED_TIP,
    steps: [`Distance = vitesse × temps`, r], stepsEn: ['Distance = speed × time', r],
    figure: { kind: 'planeCards', items: [{ id, lines: [nm2(id), `≈ ${v} km/h`] }] } };
}

export function riddleQuestion(year = 1, tier = 1, country = 'quebec', lang = 'fr') {
  const s = riddleForm(year, Math.max(0, Math.min(2, tier)), lang);
  const q = { text: s.text, textEn: s.textEn, answer: s.r, op: 'riddle', form: 'riddle', a: 0, b: 0, tip: s.tip || RIDDLE_TIP,
    steps: s.steps, stepsEn: s.stepsEn || s.steps, check: s.steps[s.steps.length - 1], checkEn: (s.stepsEn || s.steps)[(s.stepsEn || s.steps).length - 1],
    figure: s.figure, timeFactor: 1.3 };
  if (s.names) q.choices = [...s.names].sort(() => Math.random() - 0.5);
  else {
    const decimal = !Number.isInteger(s.r);
    q.choices = mistakeChoices(q, { low: decimal ? 0.5 : 1, high: 1e7, mistakes: (s.wrong || []).filter(v => typeof v === 'number' && v > 0 && v !== s.r && (decimal || Number.isInteger(v))) });
  }
  return q;
}

// ── 7. COMPARAISON ET RAISONNEMENT ─────────────────────────────────────────
// Problèmes category, from 1re année:
//   1re-2e: the biggest of 3 numbers
//   2e-4e:  which calculation gives the biggest result (7 + 5, 15 − 2, 3 × 4)
//   5e-6e:  which plane is the fastest (distances in different times)
//   secondary 1-2: a pie chart to read (how many out of 300?)
//   secondary 3+: speed curves (which plane slows down the most?)
const CMP_TIP = {
  fr: 'Compare la même chose : calcule chaque résultat (ou chaque vitesse en km par heure), puis choisis.',
  en: 'Compare the same thing: work out each result (or each speed in km per hour), then choose.',
};
function compareForm(year, tier, lang) {
  const fr = lang === 'fr';
  const f = year <= 1 ? 'biggest' : year <= 4 ? (year === 2 && tier === 0 ? 'biggest' : 'expr') : year <= 6 ? 'speed' : year <= 8 ? 'pie' : pick(['pie', 'curves']);
  if (f === 'biggest') {
    const max = year <= 1 ? 20 : 100, set = new Set();
    while (set.size < 3) set.add(rnd(2, max));
    const vals = [...set], r = Math.max(...vals);
    return { text: 'Lequel est le plus grand ?', textEn: 'Which one is the biggest?', r, names: vals,
      steps: [`${[...vals].sort((a, b) => b - a).join(' > ')}`] };
  }
  if (f === 'expr') {
    const ops = year >= 3 ? ['+', '-', '*'] : ['+', '-', '+'];
    for (let i = 0; i < 60; i++) {
      const ex = ops.map(op => {
        if (op === '+') { const a = rnd(2, year >= 3 ? 30 : 12), b = rnd(2, year >= 3 ? 30 : 9); return [`${a} + ${b}`, a + b]; }
        if (op === '-') { const a = rnd(10, year >= 3 ? 60 : 20), b = rnd(2, a - 2); return [`${a} − ${b}`, a - b]; }
        const a = rnd(2, 9), b = rnd(2, 9); return [`${a} × ${b}`, a * b];
      });
      if (new Set(ex.map(e => e[1])).size !== ex.length) continue;
      const best = ex.reduce((x, y) => (x[1] > y[1] ? x : y));
      return { text: 'Quel calcul donne le plus grand résultat ?', textEn: 'Which calculation gives the biggest result?', r: best[0],
        names: ex.map(e => e[0]), steps: ex.map(e => `${e[0]} = ${e[1]}`) };
    }
  }
  if (f === 'speed') {
    for (let i = 0; i < 60; i++) {
      const ids = pickPlanes(3, 'speed');
      const opts = [[1, 'h'], [2, 'h'], [30, 'min'], [3, 'h']];
      const data = ids.map(id => { const [t, u] = pick(opts); const perH = AIRCRAFT_FACTS[id].speed; const dist = u === 'min' ? perH / 2 : perH * t; return { id, t, u, dist, perH }; });
      if (new Set(data.map(d => d.perH)).size !== 3) continue;
      const best = data.reduce((a, b) => (a.perH > b.perH ? a : b));
      const tl = d => (d.u === 'min' ? `${d.t} min` : `${d.t} h`);
      return { text: 'Lequel va le plus vite ?', textEn: 'Which one is the fastest?', r: nm2(best.id), names: data.map(d => nm2(d.id)),
        steps: data.map(d => `${nm2(d.id)} : ${d.dist} km en ${tl(d)} = ${d.perH} km/h`), stepsEn: data.map(d => `${nm2(d.id)}: ${d.dist} km in ${tl(d)} = ${d.perH} km/h`),
        figure: { kind: 'planeCards', items: data.map(d => ({ id: d.id, lines: [`${d.dist} km`, fr ? `en ${tl(d)}` : `in ${tl(d)}`] })) } };
    }
  }
  if (f === 'pie') {
    const sets = [[40, 30, 20, 10], [50, 25, 15, 10], [35, 30, 25, 10], [45, 25, 20, 10], [30, 30, 25, 15]];
    const pcts = pick(sets);
    const labels = ['F-16', 'F-22', 'SR-71', 'T-6'];
    const total = pick([100, 200, 300, 400, 500, 1000]);
    const k = rnd(0, 3), r = (total * pcts[k]) / 100;
    if (!Number.isInteger(r)) return compareForm(year, tier, lang);
    return { text: `Avion préféré de ${total} pilotes. Combien préfèrent le ${labels[k]} ?`, textEn: `Favourite plane of ${total} pilots. How many prefer the ${labels[k]}?`,
      r, steps: [`${pcts[k]} % de ${total} = ${total} × ${pcts[k]} ÷ 100 = ${r}`], stepsEn: [`${pcts[k]}% of ${total} = ${total} × ${pcts[k]} ÷ 100 = ${r}`],
      wrong: [pcts[k], total - r, r * 2, (total * pcts[(k + 1) % 4]) / 100],
      figure: { kind: 'pie', parts: pcts.map((p, i) => ({ label: labels[i], pct: p })) } };
  }
  // curves: 3 lines; which slows down the most (biggest drop)?
  const slow = Math.random() < 0.6;
  for (let i = 0; i < 40; i++) {
    const lines = ['A', 'B', 'C'].map(l => { const from = rnd(3, 10) * 10, to = slow ? rnd(1, from / 10 - 1) * 10 : Math.min(100, from + rnd(1, 5) * 10); return { label: l, from: slow ? from : rnd(1, 5) * 10, to }; });
    const change = lines.map(l => (slow ? l.from - l.to : l.to - l.from));
    if (new Set(change).size !== 3 || change.some(c => c <= 0)) continue;
    const best = lines[change.indexOf(Math.max(...change))].label;
    return { text: slow ? 'Quel avion ralentit le plus ?' : 'Quel avion accélère le plus ?', textEn: slow ? 'Which plane slows down the most?' : 'Which plane speeds up the most?',
      r: best, names: ['A', 'B', 'C'], steps: lines.map((l, j) => `${l.label} : ${l.from} → ${l.to} (${slow ? '−' : '+'}${change[j]})`), stepsEn: lines.map((l, j) => `${l.label}: ${l.from} → ${l.to} (${slow ? '−' : '+'}${change[j]})`),
      figure: { kind: 'curves', lines, max: 100 } };
  }
  return compareForm(year, tier, lang);
}

export function compareQuestion(year = 1, tier = 1, country = 'quebec', lang = 'fr') {
  const s = compareForm(year, Math.max(0, Math.min(2, tier)), lang);
  const q = { text: s.text, textEn: s.textEn, answer: s.r, op: 'compare', form: 'compare', a: 0, b: 0, tip: CMP_TIP,
    steps: s.steps, stepsEn: s.stepsEn || s.steps, check: s.steps[s.steps.length - 1], checkEn: (s.stepsEn || s.steps)[(s.stepsEn || s.steps).length - 1],
    figure: s.figure, timeFactor: 1.3 };
  if (s.names) q.choices = [...s.names].sort(() => Math.random() - 0.5);
  else q.choices = mistakeChoices(q, { low: 1, high: 1e7, mistakes: (s.wrong || []).filter(v => Number.isInteger(v) && v > 0 && v !== s.r) });
  return q;
}

// ── 5. ÉQUATIONS À TROUS (à glisser) ───────────────────────────────────────
// Les 4 opérations category, from 1re année: the player drags numbers from
// a row of proposals into the boxes (or taps a number, then a box). Every
// combination that makes the equation true is accepted.
//   1re: ☐ + ☐ = 8      2e: up to 20, ☐ − ☐ = 6
//   3e-4e: ☐ × ☐ = 24, ☐ + ☐ + ☐ = 30
//   5e-6e: ☐ × ☐ − ☐ = 10, ☐ × ☐ + ☐ = 26, (☐ + ☐) × ☐ = 21
//   secondary: negative numbers among the proposals
// q.blanks = { tokens: [{ slot: 0 }, '+', { slot: 1 }], target, pool }
const BLANK_TIP = {
  fr: 'Essaie une combinaison, calcule, puis ajuste : × et ÷ passent avant + et −.',
  en: 'Try a combination, work it out, then adjust: × and ÷ come before + and −.',
};
// Value of the equation for the numbers put in the boxes (order of operations).
export function evalBlanks(tokens, values) {
  let expr = '';
  for (const t of tokens) {
    if (t && typeof t === 'object') { const v = values[t.slot]; if (v === null || v === undefined) return NaN; expr += `(${v})`; }
    else expr += ({ '+': '+', '−': '-', '×': '*', '÷': '/', '(': '(', ')': ')' })[t] ?? '';
  }
  try { return Function(`"use strict"; return (${expr});`)(); } catch (_) { return NaN; }
}
// (a negative number after an operator goes in brackets: 9 × 6 + (−6))
const blankStr = (tokens, values) => tokens.map((t, i) => (t && typeof t === 'object' ? (i > 0 && tokens[i - 1] !== '(' ? term(values[t.slot]) : num(values[t.slot])) : t)).join(' ').replace(/\( /g, '(').replace(/ \)/g, ')');

function blanksForm(year, tier) {
  const neg = year >= 7;
  const forms = year <= 1 ? ['add2'] : year === 2 ? ['add2', 'sub2'] : year <= 4 ? ['mul2', 'add3', 'add2'] : year <= 5 ? ['mulSub', 'mulAdd', 'mul2']
    : ['mulSub', 'mulAdd', 'parenMul'];
  const f = pick(forms);
  const S = i => ({ slot: i });
  const rn = (a, b) => { let v = rnd(a, b); if (neg && Math.random() < 0.35) v = -v; return v === 0 ? 1 : v; };
  if (f === 'add2') {
    const max = year <= 1 ? 10 : year === 2 ? 20 : 50;
    const a = neg ? rn(2, 15) : rnd(1, max - 2), b = neg ? rn(2, 15) : rnd(1, max - a);
    return { tokens: [S(0), '+', S(1)], sol: [a, b], target: a + b };
  }
  if (f === 'sub2') { const a = rnd(6, 20), b = rnd(1, a - 1); return { tokens: [S(0), '−', S(1)], sol: [a, b], target: a - b }; }
  if (f === 'mul2') { const top = year <= 3 ? 9 : 12; const a = neg ? rn(2, top) : rnd(2, top), b = rnd(2, top); return { tokens: [S(0), '×', S(1)], sol: [a, b], target: a * b }; }
  if (f === 'add3') { const a = rnd(2, 15), b = rnd(2, 15), c = rnd(2, 15); return { tokens: [S(0), '+', S(1), '+', S(2)], sol: [a, b, c], target: a + b + c }; }
  if (f === 'mulSub') {
    const a = rnd(2, 9), b = rnd(2, 9), c = rnd(1, Math.min(20, a * b - 1));
    return { tokens: [S(0), '×', S(1), '−', S(2)], sol: [a, b, neg ? rn(1, 12) : c], target: a * b - (neg ? 0 : c) };
  }
  if (f === 'mulAdd') { const a = rnd(2, 9), b = rnd(2, 9), c = neg ? rn(1, 15) : rnd(1, 20); return { tokens: [S(0), '×', S(1), '+', S(2)], sol: [a, b, c], target: a * b + c }; }
  const a = rnd(1, 8), b = rnd(1, 8), c = rnd(2, 6);
  return { tokens: ['(', S(0), '+', S(1), ')', '×', S(2)], sol: [a, b, c], target: (a + b) * c };
}

export function blanksQuestion(year = 1, tier = 1) {
  const t = Math.max(0, Math.min(2, tier));
  let f = blanksForm(year, t);
  // (mulSub with negatives: recompute the target from the solution)
  f.target = evalBlanks(f.tokens, f.sol);
  if (!Number.isInteger(f.target)) f = blanksForm(year <= 6 ? year : 6, t);
  const slots = f.sol.length;
  const extra = t === 0 ? 2 : 3;
  const pool = [...f.sol];
  const lo = year >= 7 ? -12 : 1, hi = Math.max(10, Math.max(...f.sol.map(Math.abs)) + 5);
  for (let i = 0; pool.length < slots + extra && i < 100; i++) {
    const v = rnd(lo, hi);
    if (v !== 0 && !pool.includes(v)) pool.push(v);
  }
  pool.sort(() => Math.random() - 0.5);
  const solution = `${blankStr(f.tokens, f.sol)} = ${num(f.target)}`;
  return {
    text: 'Glisse les nombres dans les cases.', textEn: 'Drag the numbers into the boxes.',
    answer: solution, choices: [solution], op: 'blanks', form: 'blanks', a: 0, b: 0, tip: BLANK_TIP,
    blanks: { tokens: f.tokens, target: f.target, pool },
    // the equation with its boxes, for the correction
    shown: `${f.tokens.map(t => (t && typeof t === 'object' ? '☐' : t)).join(' ').replace(/\( /g, '(').replace(/ \)/g, ')')} = ${num(f.target)}`,
    steps: [`Une solution : ${solution}`], stepsEn: [`One solution: ${solution}`],
    check: solution, timeFactor: 1.6,
  };
}

// ── 16. FONCTIONS ──────────────────────────────────────────────────────────
// Algèbre category, from secondary 3 / 3e / Grade 9, with a coordinate plane:
//   value: y = 3x, x = 4 → y ?    (then y = 2x − 3)
//   find the formula of a line already drawn (choose among 4)
//   place the line: drag two points on the grid until the line is y = 2x + 3
//   secondary 3 / 3e: linear y = ax; secondary 4 / 2nde: affine y = ax + b;
//   secondary 5 / 1re: factored y = (x − 1)(x + 2): where does it cut x?
// Wrong formulas: the slope's sign flipped, b's sign flipped, a and b swapped.
const FUNC_TIP = {
  fr: 'y = ax + b : b est l’endroit où la droite coupe l’axe des y ; a dit de combien y monte quand x avance de 1.',
  en: 'y = ax + b: b is where the line crosses the y-axis; a tells how much y goes up when x goes 1 to the right.',
};
const FACT_TIP = {
  fr: 'y = (x − 1)(x + 2) vaut 0 quand une parenthèse vaut 0 : x = 1 ou x = −2.',
  en: 'y = (x − 1)(x + 2) is 0 when one bracket is 0: x = 1 or x = −2.',
};
export function formula(a, b) {
  const ax = a === 0 ? '' : a === 1 ? 'x' : a === -1 ? '−x' : `${num(a)}x`;
  if (!ax) return `y = ${num(b)}`;
  return b === 0 ? `y = ${ax}` : `y = ${ax} ${b < 0 ? '−' : '+'} ${Math.abs(b)}`;
}
const factStr = (r1, r2) => `y = (x ${r1 < 0 ? '+' : '−'} ${Math.abs(r1)})(x ${r2 < 0 ? '+' : '−'} ${Math.abs(r2)})`;

export function funcQuestion(year = 9, tier = 1, country = 'quebec', lang = 'fr') {
  const t = Math.max(0, Math.min(2, tier));
  const fr = lang === 'fr';
  // affine y = ax + b: secondaire 3 in Québec, 2nde / Grade 10 elsewhere
  const affine = year >= 10 || (year >= 9 && country !== 'france' && country !== 'usa' && country !== 'other');
  const modes = t === 0 ? ['value', 'find'] : t === 1 ? ['find', 'place', 'value'] : ['place', 'find'];
  if (year >= 11) modes.push('zeros', 'zeros');
  const mode = pick(modes);
  if (mode === 'zeros') {
    // never 0 (« x − 0 »), two different roots
    const nz = () => pick([-4, -3, -2, -1, 1, 2, 3, 4]);
    let r1 = nz(), r2 = nz();
    while (r2 === r1) r2 = nz();
    if (r1 > r2) [r1, r2] = [r2, r1];
    const ans = fr ? `x = ${num(r1)} et x = ${num(r2)}` : `x = ${num(r1)} and x = ${num(r2)}`;
    const w = (p, q) => (fr ? `x = ${num(p)} et x = ${num(q)}` : `x = ${num(p)} and x = ${num(q)}`);
    const cands = [w(-r1, -r2), w(r1, -r2), w(-r1, r2), w(r1 + 1, r2 + 1), w(r1 - 1, r2 - 1), w(r1, r2 + 2)];
    const set = [ans];
    for (const c of cands) if (set.length < 4 && !set.includes(c)) set.push(c);
    return { text: `${factStr(r1, r2)} : où la courbe coupe-t-elle l’axe des x ?`, textEn: `${factStr(r1, r2)}: where does the curve cross the x-axis?`,
      answer: ans, choices: set.sort(() => Math.random() - 0.5), op: 'func', form: 'zeros', a: 0, b: 0, tip: FACT_TIP,
      steps: [`x ${r1 < 0 ? '+' : '−'} ${Math.abs(r1)} = 0 → x = ${num(r1)}`, `x ${r2 < 0 ? '+' : '−'} ${Math.abs(r2)} = 0 → x = ${num(r2)}`],
      check: ans, figure: { kind: 'grid', r1, r2 }, timeFactor: 1.4 };
  }
  let a = pick([1, 2, 3, -1, -2, 3, 2]), b = affine ? rnd(-3, 3) : 0;
  if (affine && b === 0 && Math.random() < 0.7) b = pick([1, 2, -2, 3]);
  const f = formula(a, b);
  if (mode === 'value') {
    const x = rnd(-3, 5) || 2, y = a * x + b;
    const q = { text: `${f}. Si x = ${num(x)}, y = ?`, textEn: `${f}. If x = ${num(x)}, y = ?`, answer: y, op: 'func', form: 'value', a: 0, b: 0, tip: FUNC_TIP,
      steps: [`y = ${num(a)} × ${term(x)}${b ? ` ${b < 0 ? '−' : '+'} ${Math.abs(b)}` : ''}`, `y = ${num(y)}`], check: `${f} → y = ${num(y)}` };
    q.choices = mistakeChoices(q, { low: -100, high: 100, mistakes: [a + x + b, a * x - b, -y, a * (x + b)].filter(v => v !== y) });
    return q;
  }
  if (mode === 'find') {
    const cands = [formula(-a, b), formula(a, -b), b !== 0 ? formula(b, a) : formula(a + 1, b), formula(a, b + 1), formula(a + (a > 0 ? 1 : -1), b)];
    const set = [f];
    for (const c of cands) if (set.length < 4 && !set.includes(c)) set.push(c);
    return { text: 'Formule de cette droite ?', textEn: 'Formula of this line?', answer: f, choices: set.sort(() => Math.random() - 0.5),
      op: 'func', form: 'find', a: 0, b: 0, tip: FUNC_TIP,
      steps: [`${fr ? 'Coupe l’axe des y en' : 'Crosses the y-axis at'} ${num(b)} → b = ${num(b)}`, `x : 0 → 1, y : ${num(b)} → ${num(a + b)} → a = ${num(a)}`, f],
      stepsEn: [`Crosses the y-axis at ${num(b)} → b = ${num(b)}`, `x: 0 → 1, y: ${num(b)} → ${num(a + b)} → a = ${num(a)}`, f],
      check: f, figure: { kind: 'grid', a, b }, timeFactor: 1.4 };
  }
  // place: two points to drag onto the line
  return { text: `Place la droite ${f}`, textEn: `Place the line ${f}`, answer: f, choices: [f], op: 'func', form: 'place', a: 0, b: 0, tip: FUNC_TIP,
    place: { a, b }, steps: [`${fr ? 'Elle passe par' : 'It goes through'} (0, ${num(b)})`, `${fr ? 'et par' : 'and through'} (1, ${num(a + b)})`],
    stepsEn: [`It goes through (0, ${num(b)})`, `and through (1, ${num(a + b)})`], check: f, timeFactor: 1.8 };
}
