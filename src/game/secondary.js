// Secondary school notions of the Québec program (plan 2026-11-30), from
// secondaire 1 to secondaire 5 (CST and SN). Same question shape as
// game/primary.js. Generators get (year, tier, country, lang, track):
// track 'cst' | 'sn' | 'both' (game/exercise-choice.js playerTrack) changes
// some forms in secondaire 4-5. Every answer is exact (no rounding).
import { mistakeChoices } from './tips.js';

const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = list => list[rnd(0, list.length - 1)];
const shuffle = list => [...list].sort(() => Math.random() - 0.5);
const clampT = t => Math.max(0, Math.min(2, t));
const sn = n => (n < 0 ? `−${-n}` : String(n));
const par = n => (n < 0 ? `(−${-n})` : String(n));
const dec = (v, fr) => { const s = String(Number(v.toFixed(4))); return (v < 0 ? '−' + s.slice(1) : s).replace('.', fr ? ',' : '.'); };
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const lcm = (a, b) => (a * b) / gcd(a, b);
const fstr = (n, d) => { const g = gcd(n, d) || 1; let [a, b] = [n / g, d / g]; if (b < 0) { a = -a; b = -b; } return b === 1 ? sn(a) : `${sn(a)}/${b}`; };
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻' };
const sup = n => String(n).split('').map(c => SUP[c] || c).join('');
const isQc = country => country !== 'france' && country !== 'usa' && country !== 'other';
const money = (v, country, fr) => { const s = dec(v, fr); return country === 'france' ? `${s} €` : country === 'usa' && !fr ? `$${s}` : `${s} $`; };
// the answer and wrong choices (strings), all different, in random order
function textChoices(answer, cands, max = 4) {
  const set = [answer];
  for (const c of cands) if (set.length < max && c !== null && c !== undefined && c !== '' && !set.includes(c)) set.push(c);
  return shuffle(set);
}
const Q = (op, form, o) => ({ op, form, a: 0, b: 0, ...o });
function numQ(q, mistakes, low = -10000, high = 1000000) {
  q.choices = mistakeChoices(q, { low, high, mistakes: mistakes.filter(v => typeof v === 'number' && Number.isFinite(v) && v !== q.answer) });
  return q;
}

// ── NOMBRES ────────────────────────────────────────────────────────────────
// Ordonner des rationnels (secondaire 1).
export function orderQuestion(year = 7, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier), fr = lang === 'fr';
  const pool = [];
  for (const d of [2, 4, 5, 10, ...(t >= 1 ? [3, 8] : [])]) for (let n = -7; n <= 7; n++) if (n && Math.abs(n / d) < 2 && gcd(n, d) === 1) pool.push({ v: n / d, s: fstr(n, d) });
  for (const v of [-1.2, -0.8, -0.3, 0.2, 0.6, 1.4, -0.25, 0.75, 1.05, -1.5]) pool.push({ v, s: dec(v, fr) });
  let items;
  do { items = shuffle(pool).slice(0, t === 0 ? 3 : 4); } while (items.some((a, i) => items.some((b, j) => i < j && Math.abs(a.v - b.v) < 0.04)) || !items.some(x => x.v < 0));
  const sep = fr ? ' ; ' : ', ';
  const asc = [...items].sort((a, b) => a.v - b.v);
  const show = list => list.map(x => x.s).join(sep);
  if (Math.random() < 0.4) {
    const big = Math.random() < 0.5, ans = (big ? asc[asc.length - 1] : asc[0]).s;
    return Q('order', 'pick', { text: `Quel nombre est le plus ${big ? 'grand' : 'petit'} ?`, textEn: `Which number is the ${big ? 'biggest' : 'smallest'}?`, answer: ans, choices: shuffle(items.map(x => x.s)),
      tip: { fr: 'Les négatifs sont plus petits que 0 ; −0,8 est plus petit que −0,3.', en: 'Negatives are less than 0; −0.8 is less than −0.3.' },
      steps: [show(asc), `→ ${ans}`], check: ans });
  }
  const ans = show(asc);
  const perms = (items.length === 3 ? [[0, 2, 1], [1, 0, 2], [2, 1, 0], [1, 2, 0]] : [[1, 0, 2, 3], [0, 2, 1, 3], [0, 1, 3, 2], [3, 2, 1, 0]]).map(o => show(o.map(i => asc[i])));
  const byAbs = [...items].sort((a, b) => Math.abs(a.v) - Math.abs(b.v));
  return Q('order', 'order', { text: 'Du plus petit au plus grand ?', textEn: 'From smallest to biggest?', answer: ans,
    choices: textChoices(ans, [show([...asc].reverse()), show(byAbs), show([...asc.filter(x => x.v < 0)].reverse().concat(asc.filter(x => x.v >= 0))), show(shuffle(items)), ...perms]),
    tip: { fr: 'Place-les sur une droite numérique : les négatifs à gauche de 0. Pense ¼ = 0,25.', en: 'Put them on a number line: negatives left of 0. Think ¼ = 0.25.' },
    steps: [asc.map(x => `${x.s} = ${dec(x.v, fr)}`).join(sep), `→ ${ans}`], check: ans, timeFactor: 1.5 });
}

// Décomposition en facteurs premiers, nombres premiers.
const PRIMES = [2, 3, 5, 7, 11, 13];
const factorStr = n => { const f = {}; let m = n; for (const p of PRIMES) while (m % p === 0) { f[p] = (f[p] || 0) + 1; m /= p; } return Object.entries(f).map(([p, e]) => (e > 1 ? `${p}${sup(e)}` : p)).join(' × '); };
export function primesQuestion(year = 7, tier = 1) {
  const t = clampT(tier);
  if (Math.random() < 0.35) {
    const primes = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
    const traps = [21, 27, 33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 91, 93];
    const ans = pick(primes);
    return Q('primes', 'prime', { text: 'Lequel est un nombre premier ?', textEn: 'Which one is a prime number?', answer: ans, choices: shuffle([ans, ...shuffle(traps).slice(0, 3)]),
      tip: { fr: 'Un nombre premier n’a que deux diviseurs : 1 et lui-même. Essaie 2, 3, 5, 7.', en: 'A prime number has only two factors: 1 and itself. Try 2, 3, 5, 7.' },
      steps: [`${ans} : ${'seulement 1 et ' + ans}`], stepsEn: [`${ans}: only 1 and ${ans}`], check: String(ans) });
  }
  const n = pick(t === 0 ? [12, 18, 20, 24, 28, 30, 36, 45, 50] : t === 1 ? [36, 48, 60, 72, 84, 90, 100, 126] : [120, 144, 168, 180, 196, 210, 225, 252]);
  const ans = factorStr(n);
  const f = ans.split(' × ');
  const splits = [[4, n / 4], [6, n / 6], [9, n / 9], [10, n / 10]].filter(([, b]) => Number.isInteger(b) && b > 1);
  const notPrime = splits.length ? pick(splits) : [2, n / 2];
  const lessOne = f.map((x, i) => (i === 0 ? x.replace(/[²³⁴⁵⁶]/, m => ({ '²': '', '³': '²', '⁴': '³', '⁵': '⁴', '⁶': '⁵' }[m])) : x)).join(' × ');
  const moreOne = f.map((x, i) => (i === f.length - 1 ? (/[²³⁴⁵]$/.test(x) ? x.replace(/[²³⁴⁵]$/, m => ({ '²': '³', '³': '⁴', '⁴': '⁵', '⁵': '⁶' }[m])) : `${x}²`) : x)).join(' × ');
  const wrong = [`${notPrime[0]} × ${notPrime[1]}`, lessOne, moreOne, n % 2 ? `3 × ${n / 3}` : `2 × ${n / 2}`, n % 2 ? null : factorStr((n / 2) * 3)].filter(w => w && w !== ans);
  return Q('primes', 'factor', { text: `${n} en facteurs premiers ?`, textEn: `${n} as a product of prime factors?`, answer: ans, choices: textChoices(ans, wrong),
    tip: { fr: 'Divise par 2 tant que tu peux, puis par 3, puis par 5…', en: 'Divide by 2 as long as you can, then by 3, then by 5…' },
    steps: [(() => { const out = []; let m = n; for (const p of PRIMES) while (m % p === 0) { out.push(`${m} ÷ ${p} = ${m / p}`); m /= p; } return out.join(', '); })(), `${n} = ${ans}`], check: `${n} = ${ans}` });
}

// PGCD et PPCM.
export function gcdQuestion(year = 7, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier);
  let a, b;
  do { const g = pick([2, 3, 4, 5, 6, 8]); a = g * rnd(2, t === 0 ? 5 : 8); b = g * rnd(2, t === 0 ? 5 : 8); } while (a === b || a % b === 0 || b % a === 0 || lcm(a, b) > 150);
  const G = gcd(a, b), L = lcm(a, b);
  const fr = lang === 'fr';
  const words = country === 'usa' || !fr ? null : true;
  const askG = Math.random() < 0.5;
  const story = t >= 1 && Math.random() < 0.4;
  if (story && !askG) {
    const q = Q('gcd', 'storyL', { text: `Un avion décolle toutes les ${a} min, un autre toutes les ${b} min. Ils partent ensemble. Dans combien de minutes repartent-ils ensemble ?`,
      textEn: `One plane takes off every ${a} min, another every ${b} min. They leave together. In how many minutes do they leave together again?`, answer: L,
      tip: { fr: 'Ensemble à nouveau : le plus petit multiple commun (PPCM).', en: 'Together again: the least common multiple (LCM).' },
      steps: [`${fr ? 'Multiples de' : 'Multiples of'} ${a} : ${[1, 2, 3, 4, 5].map(k => k * a).join(', ')}…`, `${fr ? 'Multiples de' : 'Multiples of'} ${b} : ${[1, 2, 3, 4, 5].map(k => k * b).join(', ')}…`, `→ ${L}`], check: `${L} min`, timeFactor: 1.4 });
    return numQ(q, [a * b, G, a + b, L * 2], 1);
  }
  const nameFr = askG ? 'PGCD' : 'PPCM', nameEn = askG ? 'GCF' : 'LCM';
  void words;
  const q = Q('gcd', askG ? 'gcd' : 'lcm', { text: `${nameFr} de ${a} et ${b} ?`, textEn: `${nameEn} of ${a} and ${b}?`, answer: askG ? G : L,
    tip: askG ? { fr: 'PGCD : le plus grand nombre qui divise les deux.', en: 'GCF: the biggest number that divides both.' } : { fr: 'PPCM : le plus petit nombre qui est un multiple des deux.', en: 'LCM: the smallest number that is a multiple of both.' },
    steps: askG ? [`${a} = ${G} × ${a / G}`, `${b} = ${G} × ${b / G}`, `${a / G} ${fr ? 'et' : 'and'} ${b / G} ${fr ? 'n’ont plus de diviseur commun' : 'have no common factor left'}`, `→ ${G}`]
      : [`${a} × ${L / a} = ${L}`, `${b} × ${L / b} = ${L}`, `→ ${L}`], check: String(askG ? G : L) });
  return numQ(q, askG ? [L, Math.min(a, b), G * 2, G / 2, 1] : [a * b, G, Math.max(a, b), L * 2], 1);
}

// Critères de divisibilité.
const DIV_RULE = { 2: ['il est pair', 'it is even'], 3: ['la somme des chiffres est un multiple de 3', 'the sum of the digits is a multiple of 3'], 4: ['les 2 derniers chiffres font un multiple de 4', 'the last 2 digits make a multiple of 4'],
  5: ['il finit par 0 ou 5', 'it ends in 0 or 5'], 9: ['la somme des chiffres est un multiple de 9', 'the sum of the digits is a multiple of 9'], 10: ['il finit par 0', 'it ends in 0'] };
export function divisQuestion(year = 7, tier = 1) {
  const t = clampT(tier);
  const k = pick(t === 0 ? [2, 5, 10, 3] : [3, 4, 9, 5, 3, 9]);
  const lo = t === 2 ? 1000 : 100, hi = t === 2 ? 9999 : 999;
  let ans; do { ans = k * rnd(Math.ceil(lo / k), Math.floor(hi / k)); } while (k === 9 && ans % 10 === 0);
  const wrong = new Set();
  while (wrong.size < 3) { const w = rnd(lo, hi); if (w % k !== 0 && !(k === 3 && w % 9 === 0) && !wrong.has(w)) wrong.add(k === 9 && Math.random() < 0.5 && (w - (w % 3)) % 9 !== 0 && (w - (w % 3)) >= lo ? w - (w % 3) : w); }
  const ds = String(ans).split('').map(Number), sum = ds.reduce((s, d) => s + d, 0);
  return Q('divis', 'which', { text: `Lequel est divisible par ${k} ?`, textEn: `Which one is divisible by ${k}?`, answer: ans, choices: shuffle([ans, ...[...wrong].filter(w => w % k !== 0)].slice(0, 4)),
    tip: { fr: `Divisible par ${k} : ${DIV_RULE[k][0]}.`, en: `Divisible by ${k}: ${DIV_RULE[k][1]}.` },
    steps: [k === 3 || k === 9 ? `${ds.join(' + ')} = ${sum}` : `${ans}`, `${ans} ÷ ${k} = ${ans / k}`], check: `${ans} ÷ ${k} = ${ans / k}` });
}

// Passer d'une écriture à l'autre: fraction, décimal, %, fractionnaire, périodique.
export function writeQuestion(year = 7, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier), fr = lang === 'fr';
  const forms = t === 0 ? ['f2p', 'd2f', 'p2f'] : t === 1 ? ['f2p', 'd2f', 'p2f', 'mixed', 'f2d'] : ['mixed', 'f2d', 'period', 'p2f', 'f2d'];
  const form = pick(forms);
  const TIP = { fr: 'Une fraction est une division : 3/4 = 3 ÷ 4 = 0,75 = 75 %.', en: 'A fraction is a division: 3/4 = 3 ÷ 4 = 0.75 = 75%.' };
  if (form === 'f2p' || form === 'p2f') {
    const [n, d] = pick([[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10], [1, 20], [3, 20], [1, 25], [6, 25]]);
    const p = (n / d) * 100;
    if (form === 'f2p') {
      const q = Q('write', form, { text: `${n}/${d} = ? %`, textEn: `${n}/${d} = ?%`, answer: p, tip: TIP, steps: [`${n}/${d} = ${n * (100 / d)}/100`, `= ${p} %`], check: `${p} %` });
      return numQ(q, [n * 10, d, Math.round((d / n) * 10), p + 5, 100 - p], 1, 100);
    }
    const ans = fstr(n, d);
    return Q('write', form, { text: `${p} % = ? (fraction simplifiée)`, textEn: `${p}% = ? (simplified fraction)`, answer: ans, tip: TIP,
      choices: textChoices(ans, [`${p}/10`.replace(/^(\d+)\/10$/, (m, a) => (Number(a) % 10 === 0 ? `${a / 10}/1` : m)), fstr(d - n, d), `1/${p}`, fstr(n + 1, d), `${p}/100`].filter(w => w !== ans && !/\/1$/.test(w))),
      steps: [`${p} % = ${p}/100`, `= ${ans}`], check: `${p} % = ${ans}` });
  }
  if (form === 'd2f' || form === 'f2d') {
    const [n, d] = form === 'd2f' ? pick([[1, 4], [3, 4], [1, 2], [2, 5], [1, 5], [3, 10], [7, 10], [1, 8], [3, 8], [9, 20]]) : pick([[1, 8], [3, 8], [5, 8], [7, 8], [3, 4], [2, 5], [7, 20], [3, 25]]);
    const v = n / d;
    if (form === 'd2f') {
      const ans = fstr(n, d);
      return Q('write', form, { text: `${dec(v, fr)} = ? (fraction)`, textEn: `${dec(v, false)} = ? (fraction)`, answer: ans, tip: TIP,
        choices: textChoices(ans, [`1/${Math.round(v * 100)}`, fstr(d - n, d), `${Math.round(v * 10)}/100`, fstr(n, d + 1), fstr(n + 1, d)].filter(w => !/\/1$/.test(w))),
        steps: [`${dec(v, fr)} = ${Math.round(v * 1000)}/1000`, `= ${ans}`], check: `${dec(v, fr)} = ${ans}` });
    }
    const q = Q('write', form, { text: `${n}/${d} = ? (nombre décimal)`, textEn: `${n}/${d} = ? (decimal)`, answer: Number(v.toFixed(4)), tip: TIP, steps: [`${n} ÷ ${d} = ${dec(v, fr)}`], check: `${n}/${d} = ${dec(v, fr)}` });
    return numQ(q, [Number((n / 10).toFixed(2)), Number((d / n / 10).toFixed(3)), Number((v + 0.1).toFixed(4)), Number((v / 10).toFixed(4)), Number(`${n}.${d}`)].filter(x => x > 0 && x !== Number(v.toFixed(4))), 0, 100);
  }
  if (form === 'mixed') {
    const w = rnd(1, 4), d = pick([2, 3, 4, 5]), n = rnd(1, d - 1);
    if (gcd(n, d) !== 1) return writeQuestion(year, tier, country, lang);
    const top = w * d + n;
    if (Math.random() < 0.5) {
      const ans = `${top}/${d}`;
      return Q('write', 'mixed', { text: `${w} ${n}/${d} = ?`, textEn: `${w} ${n}/${d} = ?`, answer: ans, tip: { fr: '2 ½ = 2 entiers (4 demis) + 1 demi = 5/2.', en: '2 ½ = 2 wholes (4 halves) + 1 half = 5/2.' },
        choices: textChoices(ans, [`${w + n}/${d}`, `${w * n + d}/${d}`, `${top}/${d + w}`, `${w * d}/${d}`]), steps: [`${w} × ${d} + ${n} = ${top}`, `→ ${ans}`], check: `${w} ${n}/${d} = ${ans}` });
    }
    const ans = `${w} ${n}/${d}`;
    return Q('write', 'mixed', { text: `${top}/${d} = ? (nombre fractionnaire)`, textEn: `${top}/${d} = ? (mixed number)`, answer: ans, tip: { fr: 'Combien de fois le bas entre dans le haut ? Le reste reste en fraction.', en: 'How many times does the bottom go into the top? The rest stays a fraction.' },
      choices: textChoices(ans, [`${w + 1} ${n}/${d}`, `${w} ${d - n}/${d}`, `${n} ${w}/${d}`, `${w} ${n}/${top}`]), steps: [`${top} ÷ ${d} = ${w} ${fr ? 'reste' : 'remainder'} ${n}`, `→ ${ans}`], check: `${top}/${d} = ${ans}` });
  }
  const [s, ans, wr] = pick([[fr ? '0,333…' : '0.333…', '1/3', ['3/10', '33/100', '1/30']], [fr ? '0,666…' : '0.666…', '2/3', ['6/10', '66/100', '3/5']], [fr ? '0,111…' : '0.111…', '1/9', ['1/10', '11/100', '1/11']],
    [fr ? '0,0909…' : '0.0909…', '1/11', ['9/100', '1/9', '9/10']], [fr ? '0,1666…' : '0.1666…', '1/6', ['16/100', '1/16', '1/5']]]);
  return Q('write', 'period', { text: `${s} = ? (fraction)`, textEn: `${s} = ? (fraction)`, answer: ans, choices: textChoices(ans, wr),
    tip: { fr: 'Les nombres périodiques viennent de fractions : 1 ÷ 3 = 0,333…', en: 'Repeating decimals come from fractions: 1 ÷ 3 = 0.333…' }, steps: [`${ans.replace('/', ' ÷ ')} = ${s}`], check: `${s} = ${ans}` });
}

// Rationnels et irrationnels, ensembles de nombres (secondaire 3).
export function irrQuestion(year = 9, tier = 1, country = 'quebec', lang = 'fr') {
  const fr = lang === 'fr';
  const IRR = ['√2', '√3', '√5', 'π', '√7', '√10', fr ? '0,1010010001…' : '0.1010010001…'];
  const RAT = ['√9', '√16', '√25', '1/3', fr ? '0,75' : '0.75', '−4', fr ? '0,333…' : '0.333…', '2/7', '√49', '12'];
  if (Math.random() < 0.5) {
    const askIrr = Math.random() < 0.6;
    const ans = pick(askIrr ? IRR : RAT), others = shuffle(askIrr ? RAT : IRR).slice(0, 3);
    return Q('irr', 'which', { text: `Lequel est ${askIrr ? 'irrationnel' : 'rationnel'} ?`, textEn: `Which one is ${askIrr ? 'irrational' : 'rational'}?`, answer: ans, choices: shuffle([ans, ...others]),
      tip: { fr: 'Rationnel : s’écrit en fraction (√9 = 3, 0,333… = 1/3). Irrationnel : décimales infinies sans motif (√2, π).', en: 'Rational: can be written as a fraction (√9 = 3, 0.333… = 1/3). Irrational: endless decimals with no pattern (√2, π).' },
      steps: [`→ ${ans}`], check: ans });
  }
  const SETS = fr ? ['naturels (ℕ)', 'entiers (ℤ)', 'rationnels (ℚ)', 'irrationnels (ℚ′)'] : ['natural (ℕ)', 'integers (ℤ)', 'rational (ℚ)', 'irrational (ℚ′)'];
  const [x, i] = pick([['7', 0], ['√16', 0], ['−3', 1], ['−√9', 1], [fr ? '0,5' : '0.5', 2], ['−2/3', 2], [fr ? '0,121212…' : '0.121212…', 2], ['√2', 3], ['π', 3], ['√11', 3]]);
  return Q('irr', 'set', { text: `Le plus petit ensemble qui contient ${x} ?`, textEn: `The smallest set that contains ${x}?`, answer: SETS[i], choices: SETS,
    tip: { fr: 'ℕ : 0, 1, 2… ; ℤ : ajoute les négatifs ; ℚ : les fractions ; ℚ′ : les irrationnels.', en: 'ℕ: 0, 1, 2…; ℤ: add the negatives; ℚ: fractions; ℚ′: irrationals.' }, steps: [`${x} → ${SETS[i]}`], check: SETS[i] });
}

// ── OPÉRATIONS ─────────────────────────────────────────────────────────────
// Propriétés des opérations (distributivité, commutativité) pour calculer vite.
export function propsQuestion(year = 7, tier = 1) {
  const t = clampT(tier);
  const a = rnd(3, t === 0 ? 9 : 15);
  const form = pick(t === 0 ? ['99', '101', 'swap'] : ['99', '101', '98', 'swap', 'factor']);
  const TIP = { fr: 'Distributivité : 7 × 98 = 7 × 100 − 7 × 2. On peut aussi changer l’ordre : 25 × 7 × 4 = 25 × 4 × 7.', en: 'Distributive: 7 × 98 = 7 × 100 − 7 × 2. You can also change the order: 25 × 7 × 4 = 25 × 4 × 7.' };
  let text, answer, steps, mistakes;
  if (form === '99' || form === '101' || form === '98') {
    const m = Number(form), d = 100 - m;
    answer = a * m; text = `${a} × ${m} = ?`;
    steps = [`${a} × ${m} = ${a} × 100 ${d > 0 ? '−' : '+'} ${a} × ${Math.abs(d)}`, `= ${a * 100} ${d > 0 ? '−' : '+'} ${a * Math.abs(d)} = ${answer}`];
    mistakes = [a * 100 - Math.abs(d), a * 100 + (d > 0 ? a * d : 0), answer + a, answer - 10];
  } else if (form === 'swap') {
    const k = rnd(3, 12), [x, y] = pick([[25, 4], [50, 2], [20, 5], [125, 8]]);
    answer = x * y * k; text = `${x} × ${k} × ${y} = ?`; steps = [`${x} × ${y} = ${x * y}`, `${x * y} × ${k} = ${answer}`]; mistakes = [x * k + y, answer / 10, answer + x, (x + y) * k];
  } else {
    const b = rnd(2, 8), c = 10 - b;
    answer = a * 10; text = `${a} × ${b} + ${a} × ${c} = ?`; steps = [`${a} × (${b} + ${c})`, `= ${a} × 10 = ${answer}`]; mistakes = [a * b + c, a * b * c, answer + a, a + 10];
  }
  return numQ(Q('props', form, { text, textEn: text, answer, tip: TIP, steps, check: `${text.replace(' = ?', '')} = ${answer}` }), mistakes, 0);
}

// ── POURCENTAGES : taxes et rabais ─────────────────────────────────────────
export function taxQuestion(year = 7, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier), fr = lang === 'fr';
  const [taxFr, taxEn, rate] = country === 'france' ? ['TVA', 'VAT', 20] : country === 'usa' ? ['taxe de vente', 'sales tax', 10] : ['TPS', 'GST', 5];
  const M = v => money(v, country, fr), Mf = v => money(v, country, true), Me = v => money(v, country, false);
  const form = pick(t === 0 ? ['off', 'tax'] : t === 1 ? ['off', 'tax', 'withTax'] : ['withTax', 'both', 'off']);
  const TIP = { fr: 'Rabais de 25 % : on enlève 25 % du prix. Taxe : on ajoute le pourcentage au prix.', en: '25% off: take 25% of the price away. Tax: add the percentage to the price.' };
  if (form === 'off') {
    const p = pick([10, 20, 25, 50, 30, 40]), price = pick([20, 40, 60, 80, 120, 200, 50, 30]) * (p === 25 ? 1 : 1);
    if ((price * p) % 100) return taxQuestion(year, tier, country, lang);
    const off = (price * p) / 100, ans = price - off;
    const [itF, itE] = pick([['Un jeu vidéo', 'A video game'], ['Un chandail', 'A sweater'], ['Un vélo', 'A bike'], ['Un casque', 'A helmet'], ['Un sac à dos', 'A backpack'], ['Une paire de patins', 'A pair of skates'], ['Un ballon de soccer', 'A soccer ball'], ['Une maquette d’avion', 'A model plane']]);
    const q = Q('tax', form, { text: `${itF} coûte ${Mf(price)}. Rabais de ${p} %. Nouveau prix ?`, textEn: `${itE} costs ${Me(price)}. ${p}% off. New price?`, answer: ans, tip: TIP,
      steps: [`${p} % ${fr ? 'de' : 'of'} ${M(price)} = ${M(off)}`, `${M(price)} − ${M(off)} = ${M(ans)}`], check: M(ans) });
    return numQ(q, [price - p, off, price + off, ans - 5], 0);
  }
  const price = rate === 20 ? pick([10, 20, 30, 40, 50, 15, 25]) : rate === 10 ? pick([20, 30, 40, 50, 70, 90]) : pick([20, 40, 60, 80, 100, 120]);
  const tax = (price * rate) / 100;
  if (form === 'tax') {
    const q = Q('tax', form, { text: `${taxFr} de ${rate} % sur ${Mf(price)} : combien de taxe ?`, textEn: `${rate}% ${taxEn} on ${Me(price)}: how much tax?`, answer: tax, tip: TIP,
      steps: [`${rate} % ${fr ? 'de' : 'of'} ${M(price)} = ${M(price)} × ${rate}/100 = ${M(tax)}`], check: M(tax) });
    return numQ(q, [rate, price + tax, tax * 10, tax / 2].filter(v => v !== tax), 0);
  }
  if (form === 'withTax') {
    const ans = price + tax;
    const q = Q('tax', form, { text: `Prix ${Mf(price)} + ${taxFr} de ${rate} %. Prix total ?`, textEn: `Price ${Me(price)} + ${rate}% ${taxEn}. Total price?`, answer: ans, tip: TIP,
      steps: [`${rate} % ${fr ? 'de' : 'of'} ${M(price)} = ${M(tax)}`, `${M(price)} + ${M(tax)} = ${M(ans)}`], check: M(ans) });
    return numQ(q, [price + rate, tax, price - tax, ans + 10], 0);
  }
  const base = pick([40, 80, 120]), after = base * 0.75, tx = (after * rate) / 100, ans = after + tx;
  if (!Number.isInteger(ans * 100)) return taxQuestion(year, 0, country, lang);
  const q = Q('tax', 'both', { text: `${Mf(base)}, rabais de 25 %, puis ${taxFr} de ${rate} %. Prix final ?`, textEn: `${Me(base)}, 25% off, then ${rate}% ${taxEn}. Final price?`, answer: Number(ans.toFixed(2)), tip: TIP,
    steps: [`${M(base)} − 25 % = ${M(after)}`, `${M(after)} + ${rate} % = ${M(after)} + ${M(tx)} = ${M(ans)}`], check: M(ans), timeFactor: 1.5 });
  return numQ(q, [after, base - 25 + rate, Number((base * (1 - 0.25 + rate / 100)).toFixed(2)), Number((ans + 5).toFixed(2))], 0);
}

// ── PROBLÈMES : rapports, taux, proportionnalité inverse ────────────────────
export function rateQuestion(year = 7, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier), fr = lang === 'fr';
  const form = pick(t === 0 ? ['speed', 'simplify'] : ['speed', 'share', 'simplify', 'best']);
  if (form === 'speed') {
    const h = rnd(2, 5), v = pick([60, 80, 90, 120, 150, 200, 250, 300]), d = v * h;
    const ctx = pick([[`Un avion fait ${d} km en ${h} h. Vitesse en km/h ?`, `A plane flies ${d} km in ${h} h. Speed in km/h?`, 'km/h'],
      [`Une imprimante imprime ${d} pages en ${h} min. Combien de pages par minute ?`, `A printer prints ${d} pages in ${h} min. How many pages per minute?`, 'pages/min'],
      [`Un train parcourt ${d} km en ${h} h. Vitesse moyenne en km/h ?`, `A train travels ${d} km in ${h} h. Average speed in km/h?`, 'km/h'],
      [`Une usine fabrique ${d} jouets en ${h} jours. Combien par jour ?`, `A factory makes ${d} toys in ${h} days. How many per day?`, '/j'],
      [`Un réservoir se remplit de ${d} L en ${h} min. Combien de litres par minute ?`, `A tank fills with ${d} L in ${h} min. How many litres per minute?`, 'L/min']]);
    const q = Q('rate', form, { text: ctx[0], textEn: ctx[1], answer: v,
      tip: { fr: 'Un taux unitaire : la quantité pour 1 (km par heure). Divise.', en: 'A unit rate: the amount for 1 (km per hour). Divide.' }, steps: [`${d} ÷ ${h} = ${v} ${ctx[2]}`], check: `${v} ${ctx[2]}` });
    return numQ(q, [d * h, d - h, v * 2, d / 10], 1);
  }
  if (form === 'simplify') {
    const [a, b] = pick([[2, 3], [3, 4], [1, 2], [2, 5], [3, 5], [4, 5], [1, 3], [5, 6]]), k = rnd(2, 8), ans = `${a} : ${b}`;
    return Q('rate', form, { text: `Simplifie le rapport ${a * k} : ${b * k}`, textEn: `Simplify the ratio ${a * k} : ${b * k}`, answer: ans,
      choices: textChoices(ans, [`${b} : ${a}`, `${a * k} : ${b}`, `${a + 1} : ${b + 1}`, `${a * 2} : ${b * 3}`, `${k} : ${b * k - a * k}`]), tip: { fr: 'Divise les deux nombres par le même nombre.', en: 'Divide both numbers by the same number.' },
      steps: [`${a * k} ÷ ${k} = ${a}, ${b * k} ÷ ${k} = ${b}`, `→ ${ans}`], check: ans });
  }
  if (form === 'share') {
    const [a, b] = pick([[2, 3], [3, 4], [1, 2], [2, 5], [3, 5]]), k = rnd(2, 9);
    const [x1, x2, e1, e2] = pick([['garçons', 'filles', 'boys', 'girls'], ['billes bleues', 'billes rouges', 'blue marbles', 'red marbles'], ['chats', 'chiens', 'cats', 'dogs'], ['avions', 'hélicoptères', 'planes', 'helicopters'], ['jus', 'eau (en verres)', 'juice', 'water (glasses)'], ['vis', 'boulons', 'screws', 'bolts']]);
    const q = Q('rate', form, { text: `Rapport ${x1} : ${x2} = ${a} : ${b}. Il y a ${a * k} ${x1}. Combien de ${x2} ?`, textEn: `${e1[0].toUpperCase() + e1.slice(1)} : ${e2} = ${a} : ${b}. There are ${a * k} ${e1}. How many ${e2}?`, answer: b * k,
      tip: { fr: `Combien de fois ${a} ? Fais pareil pour l’autre nombre.`, en: `How many times ${a}? Do the same for the other number.` }, steps: [`${a * k} ÷ ${a} = ${k}`, `${b} × ${k} = ${b * k}`], check: String(b * k) });
    return numQ(q, [a * k + (b - a), (a + b) * k, a * k * b, b + k], 1);
  }
  const x = pick([2, 3, 4]), px = pick([3, 4, 5, 6]), y = x + pick([2, 3]), uy = px + pick([-1, 1]) / 2;
  const totX = x * px, totY = Number((y * uy).toFixed(2));
  const better = px <= uy ? (fr ? `${x} pour ${money(totX, country, true)}` : `${x} for ${money(totX, country, false)}`) : (fr ? `${y} pour ${money(totY, country, true)}` : `${y} for ${money(totY, country, false)}`);
  const other = px <= uy ? (fr ? `${y} pour ${money(totY, country, true)}` : `${y} for ${money(totY, country, false)}`) : (fr ? `${x} pour ${money(totX, country, true)}` : `${x} for ${money(totX, country, false)}`);
  const same = fr ? 'Le même prix' : 'The same price';
  return Q('rate', 'best', { text: 'Quel est le meilleur achat ?', textEn: 'Which is the better buy?', answer: better, choices: shuffle([better, other, same]),
    tip: { fr: 'Compare le prix pour 1 objet.', en: 'Compare the price for 1 item.' },
    steps: [`${money(totX, country, fr)} ÷ ${x} = ${money(px, country, fr)}`, `${money(totY, country, fr)} ÷ ${y} = ${money(uy, country, fr)}`, `→ ${better}`], check: better });
}
export function inverseQuestion(year = 7, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier), fr = lang === 'fr';
  if (t >= 1 && Math.random() < 0.35) {
    const W = fr ? ['directement proportionnelle', 'inversement proportionnelle', 'ni l’une ni l’autre'] : ['directly proportional', 'inversely proportional', 'neither'];
    const [sf, se, i] = pick([['Plus il y a de pilotes, moins le travail prend de temps.', 'The more pilots, the less time the job takes.', 1], ['Le prix payé selon le nombre de billets.', 'The price paid by the number of tickets.', 0],
      ['La vitesse et le temps pour faire 300 km.', 'Speed and the time to fly 300 km.', 1], ['L’âge d’un enfant et sa taille.', 'A child’s age and height.', 2], ['La distance parcourue à vitesse fixe selon le temps.', 'Distance flown at a fixed speed by time.', 0]]);
    return Q('inverse', 'which', { text: `${sf} C’est une situation…`, textEn: `${se} It is a situation that is…`, answer: W[i], choices: W,
      tip: { fr: 'Directe : les deux doublent ensemble. Inverse : quand l’un double, l’autre est divisé par 2.', en: 'Direct: both double together. Inverse: when one doubles, the other is halved.' }, steps: [`→ ${W[i]}`], check: W[i] });
  }
  const [k1, v1] = pick([[4, 6], [3, 8], [2, 12], [6, 4], [5, 12], [4, 9]]);
  const prod = k1 * v1;
  const k2 = pick([1, 2, 3, 4, 6, 8, 12, 9, 18].filter(x => x !== k1 && prod % x === 0 && prod / x <= 36));
  const ans = prod / k2;
  const [wf, vf, we, ve, uf, ue] = pick([['pilotes', 'font le travail', 'pilots', 'do the job', 'h', 'h'], ['robinets', 'remplissent la piscine', 'taps', 'fill the pool', 'h', 'h'],
    ['peintres', 'peignent la clôture', 'painters', 'paint the fence', 'jours', 'days'], ['machines', 'font la commande', 'machines', 'make the order', 'h', 'h'], ['camions', 'transportent le sable', 'trucks', 'carry the sand', 'jours', 'days'], ['élèves', 'rangent le gymnase', 'students', 'tidy the gym', 'min', 'min']]);
  const q = Q('inverse', 'workers', { text: `${k1} ${wf} ${vf} en ${v1} ${uf}. Combien ${uf === 'h' ? 'd’heures' : uf === 'min' ? 'de minutes' : 'de jours'} pour ${k2} ${wf} ?`, textEn: `${k1} ${we} ${ve} in ${v1} ${ue}. How many ${ue === 'h' ? 'hours' : ue === 'min' ? 'minutes' : 'days'} for ${k2} ${we}?`, answer: ans,
    tip: { fr: 'Plus de pilotes, moins de temps : le produit reste le même.', en: 'More pilots, less time: the product stays the same.' }, steps: [`${k1} × ${v1} = ${prod}`, `${prod} ÷ ${k2} = ${ans} ${fr ? uf : ue}`], check: `${ans} ${fr ? uf : ue}` });
  return numQ(q, [(v1 * k2) / k1, v1 + k1 - k2, v1 * k2, ans + 1].filter(v => Number.isInteger(v) && v > 0), 1);
}

// ── ALGÈBRE ────────────────────────────────────────────────────────────────
const term = (c, v, first = false) => { if (!c) return ''; const a = Math.abs(c); const body = v ? `${a === 1 ? '' : a}${v}` : String(a); return first ? (c < 0 ? `−${body}` : body) : ` ${c < 0 ? '−' : '+'} ${body}`; };
const poly = parts => { const p = parts.filter(([c]) => c); if (!p.length) return '0'; return p.map(([c, v], i) => term(c, v, i === 0)).join(''); };
export function reduceQuestion(year = 7, tier = 1) {
  const t = clampT(tier);
  const v = pick(['x', 'a', 'n']);
  const forms = year >= 8 && t >= 1 ? ['like', 'mixed', 'mul', 'mul2'] : t === 0 ? ['like', 'like', 'mul'] : ['like', 'mixed', 'mul'];
  const form = pick(forms);
  const TIP = { fr: 'On additionne seulement les termes semblables : les x avec les x, les nombres avec les nombres.', en: 'Only add like terms: x with x, numbers with numbers.' };
  if (form === 'mul' || form === 'mul2') {
    const a = rnd(2, 6), b = rnd(2, 6);
    const ans = form === 'mul' ? `${a * b}${v}` : `${a * b}${v}²`, text = form === 'mul' ? `${a}${v} × ${b} = ?` : `${a}${v} × ${b}${v} = ?`;
    return Q('reduce', form, { text, textEn: text, answer: ans, tip: { fr: 'Multiplie les nombres, puis les lettres : x × x = x².', en: 'Multiply the numbers, then the letters: x × x = x².' },
      choices: textChoices(ans, form === 'mul' ? [`${a + b}${v}`, `${a}${v}${b}`, `${a * b}${v}²`, `${a * b}`] : [`${a * b}${v}`, `${a + b}${v}²`, `${a * b}${v}${v}`, `${a + b}${v}`]), steps: [`${a} × ${b} = ${a * b}`, `→ ${ans}`], check: ans });
  }
  if (form === 'like') {
    const a = rnd(2, 9), b = rnd(-6, 9) || 3, ans = poly([[a + b, v]]);
    const text = `${a}${v}${term(b, v)} = ?`;
    return Q('reduce', form, { text, textEn: text, answer: ans, tip: TIP, choices: textChoices(ans, [poly([[a - b, v]]), `${sn(a * b)}${v}`, poly([[a + b, v + '²']]), `${a + b}`]), steps: [`${a} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${a + b}`, `→ ${ans}`], check: ans });
  }
  const a = rnd(2, 7), c = rnd(1, 9), b = rnd(-5, 6) || 2, d = rnd(-8, 8) || -1;
  const text = `${a}${v} + ${c}${term(b, v)}${term(d, '')} = ?`;
  const ans = poly([[a + b, v], [c + d, '']]);
  return Q('reduce', form, { text, textEn: text, answer: ans, tip: TIP,
    choices: textChoices(ans, [`${sn(a + b + c + d)}${v}`, poly([[a + b, v], [c - d, '']]), poly([[a - b, v], [c + d, '']]), poly([[a + b + 1, v], [c + d, '']])]),
    steps: [`${a}${v}${term(b, v)} = ${poly([[a + b, v]])}`, `${c}${term(d, '')} = ${c + d}`, `→ ${ans}`], check: ans });
}
export function seqQuestion(year = 7, tier = 1) {
  const t = clampT(tier);
  const form = pick(year >= 9 && t >= 1 ? ['next', 'rule', 'nth', 'geo'] : t === 0 ? ['next', 'next', 'nth'] : ['next', 'rule', 'nth']);
  const TIP = { fr: 'Trouve ce qui est ajouté à chaque fois (la raison). Règle : raison × n + (1er terme − raison).', en: 'Find what is added each time (the difference). Rule: difference × n + (first term − difference).' };
  if (form === 'geo') {
    const a = rnd(1, 4), r = pick([2, 3]), s = [a, a * r, a * r * r, a * r ** 3];
    const q = Q('seq', form, { text: `${s.join(', ')}, … terme suivant ?`, textEn: `${s.join(', ')}, … next term?`, answer: a * r ** 4, tip: { fr: 'Ici on multiplie par le même nombre à chaque fois.', en: 'Here you multiply by the same number each time.' },
      steps: [`× ${r} ${'à chaque fois'}`, `${s[3]} × ${r} = ${a * r ** 4}`], stepsEn: [`× ${r} each time`, `${s[3]} × ${r} = ${a * r ** 4}`], check: String(a * r ** 4) });
    return numQ(q, [s[3] + (s[3] - s[2]), s[3] * 2, s[3] + r, a * r ** 5], 1);
  }
  const d = rnd(-4, 7) || 3, first = rnd(1, 12), s = [0, 1, 2, 3].map(i => first + i * d), b = first - d;
  if (form === 'next') {
    const ans = first + 4 * d;
    const q = Q('seq', form, { text: `${s.map(sn).join(', ')}, … terme suivant ?`, textEn: `${s.map(sn).join(', ')}, … next term?`, answer: ans, tip: TIP,
      steps: [`${d < 0 ? '−' : '+'} ${Math.abs(d)} ${'à chaque fois'}`, `${sn(s[3])} ${d < 0 ? '−' : '+'} ${Math.abs(d)} = ${sn(ans)}`], stepsEn: [`${d < 0 ? '−' : '+'} ${Math.abs(d)} each time`, `${sn(s[3])} ${d < 0 ? '−' : '+'} ${Math.abs(d)} = ${sn(ans)}`], check: String(ans) });
    return numQ(q, [ans + d, s[3] - d, ans + 1, s[3] * 2]);
  }
  const rule = (m, c) => `${poly([[m, 'n'], [c, '']])}`;
  if (form === 'rule') {
    const ans = rule(d, b);
    return Q('seq', form, { text: `Règle de la suite ${s.map(sn).join(', ')}, … ?`, textEn: `Rule of the sequence ${s.map(sn).join(', ')}, …?`, answer: ans, tip: TIP,
      choices: textChoices(ans, [rule(d, first), rule(first, d), rule(1, d), rule(d, b + 1), rule(-d, b)]), steps: [`${fr0('raison')} = ${d}`, `${sn(first)} − ${par(d)} = ${sn(b)}`, `→ ${ans}`], stepsEn: [`difference = ${d}`, `${sn(first)} − ${par(d)} = ${sn(b)}`, `→ ${ans}`], check: ans });
  }
  const n = rnd(8, 20), ans = d * n + b;
  const q = Q('seq', form, { text: `Règle : t = ${rule(d, b)}. Le ${n}e terme ?`, textEn: `Rule: t = ${rule(d, b)}. Term number ${n}?`, answer: ans, tip: TIP,
    steps: [`${d} × ${n} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${ans}`], check: String(ans) });
  return numQ(q, [d * n, d * (n + b), ans + d, n + d + b]);
}
const fr0 = s => s;

// Factorisation: mise en évidence simple (sec 3); SN: double mise en
// évidence, différence de carrés, trinôme carré parfait, produit-somme,
// fractions rationnelles.
export function factorQuestion(year = 9, tier = 1, country = 'quebec', lang = 'fr', track = 'both') {
  const t = clampT(tier);
  const sn4 = year >= 10 && track !== 'cst';
  const form = pick(sn4 ? ['diff', 'square', 'trinome', 'double', 'rational', 'common'] : t === 0 ? ['common'] : ['common', 'commonX']);
  const TIP = { fr: 'Factoriser, c’est écrire en multiplication. Vérifie en développant ta réponse.', en: 'Factoring means writing it as a multiplication. Check by expanding your answer.' };
  let text, ans, wrong, steps;
  if (form === 'common') {
    const k = rnd(2, 9), a = rnd(1, 7), b = rnd(1, 9) * pick([1, -1]);
    if (gcd(a, Math.abs(b)) !== 1) return factorQuestion(year, tier, country, lang, track);
    text = `${poly([[k * a, 'x'], [k * b, '']])} = ?`; ans = `${k}(${poly([[a, 'x'], [b, '']])})`;
    wrong = [`${k}(${poly([[a, 'x'], [k * b, '']])})`, `${k * a}(x${term(b, '')})`, `${k}(${poly([[a, 'x'], [-b, '']])})`, `${k * a}x(${b})`]; steps = [`${k * a}x = ${k} × ${a}x, ${sn(k * b)} = ${k} × ${sn(b)}`, `→ ${ans}`];
  } else if (form === 'commonX') {
    const k = rnd(2, 6), b = rnd(1, 9);
    text = `${k}x² + ${k * b}x = ?`; ans = `${k}x(x + ${b})`; wrong = [`${k}(x² + ${b}x)`.replace(/^/, '') === ans ? null : `${k}x(x + ${k * b})`, `x(${k}x + ${b})`, `${k}x(x + ${k * b})`, `${k}x²(1 + ${b}x)`];
    steps = [`${k}x² = ${k}x × x, ${k * b}x = ${k}x × ${b}`, `→ ${ans}`];
  } else if (form === 'diff') {
    const a = rnd(2, 9); text = `x² − ${a * a} = ?`; ans = `(x − ${a})(x + ${a})`; wrong = [`(x − ${a})²`, `(x + ${a})²`, `(x − ${a * a})(x + 1)`, `(x − ${a / 1})(x − ${a})`];
    steps = [`x² − ${a}²`, `→ ${ans}`];
  } else if (form === 'square') {
    const a = rnd(2, 8), s = pick([1, -1]); text = `x² ${s < 0 ? '−' : '+'} ${2 * a}x + ${a * a} = ?`; ans = `(x ${s < 0 ? '−' : '+'} ${a})²`;
    wrong = [`(x ${s < 0 ? '+' : '−'} ${a})²`, `(x ${s < 0 ? '−' : '+'} ${2 * a})²`, `(x − ${a})(x + ${a})`, `(x ${s < 0 ? '−' : '+'} ${a * a})²`]; steps = [`${a}² = ${a * a}, 2 × ${a} = ${2 * a}`, `→ ${ans}`];
  } else if (form === 'trinome') {
    let p = rnd(-6, 6) || 1, q = rnd(-6, 6) || 2; if (p === q || p === -q) q = p + 3 || 4;
    text = `x² ${p + q < 0 ? '−' : '+'} ${Math.abs(p + q)}x ${p * q < 0 ? '−' : '+'} ${Math.abs(p * q)} = ?`.replace(/ [+−] 0x/, '').replace('+ 1x', '+ x').replace('− 1x', '− x');
    const br = r => `(x ${r < 0 ? '−' : '+'} ${Math.abs(r)})`;
    ans = `${br(p)}${br(q)}`; wrong = [`${br(-p)}${br(-q)}`, `${br(p)}${br(-q)}`, `${br(p + q)}${br(1)}`, `${br(-p)}${br(q)}`];
    steps = [`${fr1('produit')} ${sn(p * q)}, ${fr1('somme')} ${sn(p + q)} → ${sn(p)} ${fr1('et')} ${sn(q)}`, `→ ${ans}`];
  } else if (form === 'double') {
    const v = pick([['a', 'b', 'x', 'y'], ['x', 'y', 'm', 'n']]);
    text = `${v[0]}${v[2]} + ${v[0]}${v[3]} + ${v[1]}${v[2]} + ${v[1]}${v[3]} = ?`; ans = `(${v[0]} + ${v[1]})(${v[2]} + ${v[3]})`;
    wrong = [`(${v[0]} + ${v[2]})(${v[1]} + ${v[3]})`, `${v[0]}${v[1]}(${v[2]} + ${v[3]})`, `(${v[0]} + ${v[1]} + ${v[2]} + ${v[3]})²`, `(${v[0]}${v[2]} + ${v[1]}${v[3]})²`];
    steps = [`${v[0]}(${v[2]} + ${v[3]}) + ${v[1]}(${v[2]} + ${v[3]})`, `→ ${ans}`];
  } else {
    const a = rnd(2, 9); text = `(x² − ${a * a}) ÷ (x − ${a}) = ?`; ans = `x + ${a}`; wrong = [`x − ${a}`, `x + ${a * a}`, `x² + ${a}`, `x`];
    steps = [`x² − ${a * a} = (x − ${a})(x + ${a})`, `÷ (x − ${a}) → ${ans}`];
  }
  return Q('factor', form, { text, textEn: text, answer: ans, choices: textChoices(ans, wrong), tip: TIP, steps, stepsEn: steps.map(s => s.replace('produit', 'product').replace('somme', 'sum').replace(' et ', ' and ')), check: ans, timeFactor: 1.4 });
}
const fr1 = s => s;

// Inéquations (secondaire 3).
export function ineqQuestion(year = 9, tier = 1) {
  const t = clampT(tier);
  const neg = t >= 1 && Math.random() < 0.5;
  const a = (neg ? -1 : 1) * rnd(2, 6), x0 = rnd(-5, 8), b = rnd(-9, 9);
  const c = a * x0 + b;
  const sym = pick(['<', '>', '≤', '≥']);
  const flip = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
  const res = neg ? flip[sym] : sym;
  const text = `${poly([[a, 'x'], [b, '']])} ${sym} ${sn(c)}`;
  const ans = `x ${res} ${sn(x0)}`;
  return Q('ineq', neg ? 'flip' : 'plain', { text: `${text} → ?`, textEn: `${text} → ?`, answer: ans,
    choices: textChoices(ans, [`x ${flip[res]} ${sn(x0)}`, `x ${res} ${sn(-x0)}`, `x ${res} ${sn(c - b)}`, `x ${res} ${sn(x0 + 1)}`]),
    tip: { fr: 'Comme une équation, mais si tu multiplies ou divises par un nombre négatif, le signe se renverse.', en: 'Like an equation, but if you multiply or divide by a negative number, the sign flips.' },
    steps: [`${poly([[a, 'x']])} ${sym} ${sn(c)} ${b < 0 ? '+' : '−'} ${Math.abs(b)} = ${sn(c - b)}`, `x ${res} ${sn(c - b)} ÷ ${par(a)}${neg ? ' (÷ négatif : on renverse)' : ''}`, `→ ${ans}`],
    stepsEn: [`${poly([[a, 'x']])} ${sym} ${sn(c)} ${b < 0 ? '+' : '−'} ${Math.abs(b)} = ${sn(c - b)}`, `x ${res} ${sn(c - b)} ÷ ${par(a)}${neg ? ' (÷ negative: flip)' : ''}`, `→ ${ans}`], check: ans, timeFactor: 1.3 });
}

// Systèmes d'équations.
export function systemQuestion(year = 9, tier = 1) {
  const t = clampT(tier);
  const x = rnd(-3, 9), y = rnd(-3, 9);
  let e1, e2, steps, askY = Math.random() < 0.4;
  if (t === 0 || year <= 9 && t === 1) {
    e1 = `x + y = ${sn(x + y)}`; e2 = `x − y = ${sn(x - y)}`;
    steps = [`(x + y) + (x − y) = 2x = ${sn(2 * x)}`, `x = ${sn(x)}`, `y = ${sn(x + y)} − ${par(x)} = ${sn(y)}`];
  } else {
    const a = rnd(2, 4), b = rnd(1, 3);
    e1 = `${a}x + ${b === 1 ? '' : b}y = ${sn(a * x + b * y)}`; e2 = `x − y = ${sn(x - y)}`;
    steps = [`x = y ${x - y < 0 ? '−' : '+'} ${Math.abs(x - y)}`, `${a}(y ${x - y < 0 ? '−' : '+'} ${Math.abs(x - y)}) + ${b}y = ${sn(a * x + b * y)} → y = ${sn(y)}`, `x = ${sn(x)}`];
  }
  const ans = askY ? y : x;
  const q = Q('system', 'xy', { text: `${e1} et ${e2}. ${askY ? 'y' : 'x'} = ?`, textEn: `${e1} and ${e2}. ${askY ? 'y' : 'x'} = ?`, answer: ans,
    tip: { fr: 'Additionne ou remplace : on enlève une lettre pour trouver l’autre.', en: 'Add or substitute: remove one letter to find the other.' }, steps, check: `x = ${sn(x)}, y = ${sn(y)}`, timeFactor: 1.6 });
  return numQ(q, [askY ? x : y, x + y, x - y, ans + 1]);
}

// Variation inverse (secondaire 3).
export function invvarQuestion(year = 9, tier = 1, country = 'quebec', lang = 'fr') {
  if (Math.random() < 0.35) {
    const opts = shuffle(['inv', 'lin', 'quad']), ans = 'ABC'[opts.indexOf('inv')];
    return Q('invvar', 'graph', { text: 'Quelle courbe montre une variation inverse ?', textEn: 'Which curve shows inverse variation?', answer: ans, choices: ['A', 'B', 'C'],
      tip: { fr: 'Variation inverse : y = k/x, une courbe qui descend sans jamais toucher les axes.', en: 'Inverse variation: y = k/x, a curve going down that never touches the axes.' }, steps: [`→ ${ans}`], check: ans,
      figure: { kind: 'plots', items: opts.map(k => ({ inv: { f: 'inv', k: 4 }, lin: { f: 'lin', a: 1, b: 0 }, quad: { f: 'quad', a: 0.5, h: 0, k: 0 } }[k])), quad1: true } });
  }
  const k = pick([12, 18, 24, 30, 36, 48, 60]);
  const divs = [2, 3, 4, 6].filter(d => k % d === 0);
  const x = pick(divs), y = k / x, x2 = pick(divs.filter(d => d !== x).concat([1]));
  const q = Q('invvar', 'value', { text: `x et y varient inversement. Si x = ${x}, y = ${y}. Si x = ${x2}, y = ?`, textEn: `x and y vary inversely. If x = ${x}, y = ${y}. If x = ${x2}, y = ?`, answer: k / x2,
    tip: { fr: 'Variation inverse : x × y reste le même.', en: 'Inverse variation: x × y stays the same.' }, steps: [`x × y = ${x} × ${y} = ${k}`, `${k} ÷ ${x2} = ${k / x2}`], check: `${x2} × ${k / x2} = ${k}` });
  return numQ(q, [(y * x2) / x, y * x2, y + x - x2, k / x2 + 1].filter(v => Number.isInteger(v) && v > 0), 1);
}

// Fonction de degré 2 (secondaire 4): CST y = ax², SN forme canonique.
export function quadQuestion(year = 10, tier = 1, country = 'quebec', lang = 'fr', track = 'both') {
  const t = clampT(tier), fr = lang === 'fr';
  const sn4 = track !== 'cst';
  const forms = sn4 ? (t === 0 ? ['value', 'open', 'vertex'] : ['vertex', 'extreme', 'zeros', 'disc', 'sq', 'graph']) : (t === 0 ? ['value', 'open'] : ['value', 'findA', 'open', 'graph']);
  const form = pick(forms);
  const TIP = { fr: 'y = a(x − h)² + k : sommet (h, k) ; a > 0 ouvre vers le haut, a < 0 vers le bas.', en: 'y = a(x − h)² + k: vertex (h, k); a > 0 opens up, a < 0 opens down.' };
  if (form === 'value') {
    const a = pick([2, 3, -2, 4, 5, -1, 0.5]), x = pick([-3, -2, 2, 3, 4]), y = a * x * x;
    const q = Q('quad', form, { text: `y = ${a === -1 ? '−' : dec(a, fr)}x². Si x = ${sn(x)}, y = ?`, textEn: `y = ${a === -1 ? '−' : dec(a, false)}x². If x = ${sn(x)}, y = ?`, answer: y, tip: TIP,
      steps: [`${sn(x)}² = ${x * x}`, `${dec(a, fr)} × ${x * x} = ${dec(y, fr)}`], check: `y = ${dec(y, fr)}` });
    return numQ(q, [a * 2 * x, (a * x) ** 2, -y, y + a]);
  }
  if (form === 'findA') {
    const a = pick([2, 3, 4, 5, -2, -3]), x = pick([2, 3, -2]), y = a * x * x;
    const q = Q('quad', form, { text: `y = ax² passe par (${sn(x)}, ${sn(y)}). a = ?`, textEn: `y = ax² goes through (${sn(x)}, ${sn(y)}). a = ?`, answer: a, tip: TIP,
      steps: [`${sn(y)} = a × ${x * x}`, `a = ${sn(y)} ÷ ${x * x} = ${sn(a)}`], check: `a = ${sn(a)}` });
    return numQ(q, [y / x, -a, a * 2, y]);
  }
  if (form === 'open') {
    const a = pick([2, -3, 0.5, -1, 4, -2]), h = rnd(-3, 3), k = rnd(-4, 4);
    const W = fr ? ['vers le haut', 'vers le bas'] : ['upward', 'downward'], ans = a > 0 ? W[0] : W[1];
    const f = sn4 ? `y = ${a === -1 ? '−' : dec(a, fr)}(x ${h < 0 ? '+' : '−'} ${Math.abs(h)})² ${k < 0 ? '−' : '+'} ${Math.abs(k)}` : `y = ${a === -1 ? '−' : dec(a, fr)}x²`;
    return Q('quad', form, { text: `${f} : la parabole s’ouvre…`, textEn: `${f.replace(/,/g, '.')}: the parabola opens…`, answer: ans, choices: W, tip: TIP, steps: [`a = ${dec(a, fr)} ${a > 0 ? '> 0' : '< 0'}`, `→ ${ans}`], check: ans });
  }
  let h, k; do { h = rnd(-4, 4); k = rnd(-5, 5); } while (!h || !k || Math.abs(h) === Math.abs(k));
  const a = pick([1, -1, 2, -2]);
  const fcan = `y = ${a === 1 ? '' : a === -1 ? '−' : sn(a)}(x ${h < 0 ? '+' : '−'} ${Math.abs(h)})² ${k < 0 ? '−' : '+'} ${Math.abs(k)}`;
  if (form === 'vertex') {
    const ans = `(${sn(h)}, ${sn(k)})`;
    return Q('quad', form, { text: `Sommet de ${fcan} ?`, textEn: `Vertex of ${fcan}?`, answer: ans, choices: textChoices(ans, [`(${sn(-h)}, ${sn(k)})`, `(${sn(k)}, ${sn(h)})`, `(${sn(h)}, ${sn(-k)})`, `(${sn(-h)}, ${sn(-k)})`]),
      tip: TIP, steps: [`(x ${h < 0 ? '+' : '−'} ${Math.abs(h)}) → h = ${sn(h)}`, `k = ${sn(k)}`, `→ ${ans}`], check: ans });
  }
  if (form === 'extreme') {
    const W = [`maximum ${sn(k)}`, `minimum ${sn(k)}`, `maximum ${sn(h)}`, `minimum ${sn(h)}`, `maximum ${sn(-k)}`, `minimum ${sn(-k)}`];
    const ans = a < 0 ? W[0] : W[1];
    return Q('quad', form, { text: `${fcan} : maximum ou minimum ?`, textEn: `${fcan}: maximum or minimum?`, answer: ans, choices: textChoices(ans, W), tip: TIP,
      steps: [`a ${a < 0 ? '< 0 : ouverte vers le bas → maximum' : '> 0 : ouverte vers le haut → minimum'}`, `${'valeur'} = k = ${sn(k)}`], stepsEn: [`a ${a < 0 ? '< 0: opens down → maximum' : '> 0: opens up → minimum'}`, `value = k = ${sn(k)}`], check: ans });
  }
  if (form === 'zeros' || form === 'sq') {
    let r1, r2, text;
    if (form === 'sq') { const r = rnd(2, 9); r1 = -r; r2 = r; text = `x² = ${r * r} → ?`; }
    else { r1 = rnd(-6, 5); r2 = rnd(r1 + 1, 7); const s = r1 + r2, p = r1 * r2; text = `x² ${s > 0 ? '−' : '+'} ${Math.abs(s)}x ${p < 0 ? '−' : '+'} ${Math.abs(p)} = 0 → ?`.replace(/ [+−] 0x/, '').replace('− 1x', '− x').replace('+ 1x', '+ x').replace(/ [+−] 0 = 0/, ' = 0'); }
    const w = (p, q) => (fr ? `x = ${sn(p)} ou x = ${sn(q)}` : `x = ${sn(p)} or x = ${sn(q)}`);
    const ans = w(r1, r2);
    return Q('quad', form, { text, textEn: text, answer: ans, choices: textChoices(ans, [w(-r2, -r1), w(r1, -r2), form === 'sq' ? (fr ? `x = ${r2}` : `x = ${r2}`) : w(r1 + 1, r2 - 1), w(r1 * 2, r2 * 2)]),
      tip: { fr: 'Trouve deux nombres : leur produit est le terme constant, leur somme est l’opposé du terme en x.', en: 'Find two numbers: their product is the constant, their sum is the opposite of the x term.' },
      steps: form === 'sq' ? [`x = ±√${r2 * r2} = ±${r2}`] : [`(x ${r1 < 0 ? '+' : '−'} ${Math.abs(r1)})(x ${r2 < 0 ? '+' : '−'} ${Math.abs(r2)}) = 0`, `→ ${ans}`], check: ans, timeFactor: 1.5 });
  }
  if (form === 'disc') {
    const b = rnd(-6, 6), c = rnd(-5, 9) || 4, D = b * b - 4 * c, ans = D > 0 ? 2 : D === 0 ? 1 : 0;
    const f = `x² ${b < 0 ? '−' : '+'} ${Math.abs(b)}x ${c < 0 ? '−' : '+'} ${Math.abs(c)}`.replace(/ [+−] 0x/, '').replace('− 1x', '− x').replace('+ 1x', '+ x');
    return Q('quad', form, { text: `Combien de zéros a ${f} ?`, textEn: `How many zeros does ${f} have?`, answer: ans, choices: [0, 1, 2],
      tip: { fr: 'Discriminant b² − 4ac : positif → 2 zéros, nul → 1, négatif → 0.', en: 'Discriminant b² − 4ac: positive → 2 zeros, zero → 1, negative → 0.' },
      steps: [`b² − 4ac = ${par(b)}² − 4 × 1 × ${par(c)} = ${sn(D)}`, `→ ${ans}`], check: String(ans) });
  }
  const opts = shuffle(['quad', 'lin', 'exp']), ans = 'ABC'[opts.indexOf('quad')];
  return Q('quad', 'graph', { text: 'Quel graphique montre une fonction de degré 2 ?', textEn: 'Which graph shows a quadratic function?', answer: ans, choices: ['A', 'B', 'C'], tip: TIP, steps: [`${fr ? 'La parabole' : 'The parabola'} → ${ans}`], check: ans,
    figure: { kind: 'plots', items: opts.map(k => ({ quad: { f: 'quad', a: -0.5, h: 0, k: 3 }, lin: { f: 'lin', a: -1, b: 1 }, exp: { f: 'exp', c: 0.5, b: 2 } }[k])) } });
}

// Fonction exponentielle (CST 4, SN 5).
export function expoQuestion(year = 10, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier), fr = lang === 'fr';
  const form = pick(t === 0 ? ['value', 'double'] : ['value', 'double', 'half', 'grow', 'graph']);
  const TIP = { fr: 'y = c × bˣ : on multiplie par b à chaque pas de x.', en: 'y = c × bˣ: multiply by b at each step of x.' };
  if (form === 'graph') {
    const opts = shuffle(['exp', 'lin', 'quad']), ans = 'ABC'[opts.indexOf('exp')];
    return Q('expo', form, { text: 'Quel graphique montre une fonction exponentielle ?', textEn: 'Which graph shows an exponential function?', answer: ans, choices: ['A', 'B', 'C'], tip: TIP, steps: [`→ ${ans}`], check: ans,
      figure: { kind: 'plots', items: opts.map(k => ({ exp: { f: 'exp', c: 0.5, b: 2 }, lin: { f: 'lin', a: 1, b: 1 }, quad: { f: 'quad', a: 0.5, h: 0, k: 0 } }[k])) } });
  }
  if (form === 'grow') {
    const b = pick([2, 3, 0.5]), W = fr ? ['croissante', 'décroissante', 'constante'] : ['increasing', 'decreasing', 'constant'], ans = b > 1 ? W[0] : W[1];
    return Q('expo', form, { text: `y = ${pick([3, 5, 100])} × (${dec(b, fr)})ˣ est…`, textEn: `y = ${pick([3, 5, 100])} × (${dec(b, false)})ˣ is…`, answer: ans, choices: W,
      tip: { fr: 'Base plus grande que 1 : elle monte. Entre 0 et 1 : elle descend.', en: 'Base greater than 1: it goes up. Between 0 and 1: it goes down.' }, steps: [`b = ${dec(b, fr)} ${b > 1 ? '> 1' : '< 1'}`, `→ ${ans}`], check: ans });
  }
  const c = pick([2, 3, 5, 10, 100]), b = form === 'half' ? 0.5 : pick([2, 3]), x = rnd(2, form === 'half' ? 4 : 3);
  const c2 = form === 'half' ? pick([160, 320, 640, 800]) : c;
  const ans = c2 * b ** x;
  const text = form === 'value' ? `y = ${c} × ${b}ˣ. Si x = ${x}, y = ?` : form === 'double' ? `${c * 100} avions. Le nombre ${b === 2 ? 'double' : 'triple'} chaque année. Après ${x} ans ?` : `${c2} g d’une substance. La moitié disparaît chaque heure. Après ${x} h ?`;
  const textEn = form === 'value' ? `y = ${c} × ${b}ˣ. If x = ${x}, y = ?` : form === 'double' ? `${c * 100} planes. The number ${b === 2 ? 'doubles' : 'triples'} every year. After ${x} years?` : `${c2} g of a substance. Half disappears every hour. After ${x} h?`;
  const real = form === 'double' ? c * 100 * b ** x : ans;
  const base = form === 'double' ? c * 100 : c2;
  const q = Q('expo', form, { text, textEn, answer: real, tip: TIP, steps: [`${base} × ${dec(b, fr)}${sup(x)}`, `= ${base} × ${dec(b ** x, fr)} = ${real}`], check: String(real) });
  return numQ(q, [base * b * x, base + b * x, (base * b) ** 1 * x, real * b, real / b].filter(v => Number.isInteger(v)), 0);
}

// Fonction en escalier (CST 4) et partie entière (SN 4).
export function stepQuestion(year = 10, tier = 1, country = 'quebec', lang = 'fr', track = 'both') {
  const fr = lang === 'fr';
  const useSn = track === 'sn' || (track === 'both' && Math.random() < 0.5);
  if (!useSn) {
    const p = pick([2, 3, 4, 5]), h = rnd(1, 4), m = pick([10, 20, 30, 45]), ans = p * (h + 1);
    const q = Q('step', 'parking', { text: `Stationnement : ${money(p, country, true)} par heure commencée. Combien pour ${h} h ${m} min ?`, textEn: `Parking: ${money(p, country, false)} per hour started. How much for ${h} h ${m} min?`, answer: ans,
      tip: { fr: 'Chaque heure commencée compte en entier : la fonction monte par marches.', en: 'Each hour started counts in full: the function goes up in steps.' }, steps: [`${h} h ${m} min → ${h + 1} ${fr ? 'heures commencées' : 'hours started'}`, `${h + 1} × ${money(p, country, fr)} = ${money(ans, country, fr)}`], check: money(ans, country, fr),
      figure: { kind: 'stepPlot', p, n: 5 } });
    return numQ(q, [p * h, p * h + p / 2, ans + p, p * (h + m / 60)].filter(v => Number.isInteger(v * 2)), 0);
  }
  const x = pick([2.7, 3.2, -1.5, -0.4, 4.9, -2.3, 1.5, 0.8]);
  const ans = Math.floor(x);
  const k = pick([1, 1, 2, 3]);
  const text = k === 1 ? `[${dec(x, fr)}] = ?` : `y = ${k}[x]. Si x = ${dec(x, fr)}, y = ?`;
  const q = Q('step', 'floor', { text, textEn: text.replace(',', '.').replace('Si', 'If'), answer: k * ans,
    tip: { fr: 'Partie entière [x] : le plus grand entier plus petit ou égal à x. [−1,5] = −2.', en: 'Greatest integer [x]: the biggest integer less than or equal to x. [−1.5] = −2.' }, steps: [`[${dec(x, fr)}] = ${sn(ans)}`, k > 1 ? `${k} × ${par(ans)} = ${sn(k * ans)}` : `→ ${sn(ans)}`], check: String(k * ans) });
  return numQ(q, [k * Math.ceil(x), k * Math.round(x), k * (ans + 1), -k * ans].filter(v => v !== k * ans));
}

// Fonctions définies par parties et périodiques (CST 4).
export function pieceQuestion(year = 10, tier = 1, country = 'quebec', lang = 'fr') {
  if (Math.random() < 0.5) {
    const p = pick([2, 3, 4, 6]);
    const q = Q('piece', 'period', { text: 'Quelle est la période de cette fonction ?', textEn: 'What is the period of this function?', answer: p,
      tip: { fr: 'La période : la longueur du motif qui se répète, sur l’axe des x.', en: 'The period: the length of the pattern that repeats, along the x-axis.' }, steps: [`${'Le motif se répète tous les'} ${p}`], stepsEn: [`The pattern repeats every ${p}`], check: String(p),
      figure: { kind: 'periodic', p } });
    return numQ(q, [p * 2, p / 2, p + 1, 2].filter(v => Number.isInteger(v) && v > 0), 1);
  }
  const s = rnd(2, 5), a = rnd(2, 4), c = rnd(8, 15), x = pick([s - 1, s + 2, 1, s + 4]);
  const ans = x < s ? a * x : c;
  const fx = `f(x) = ${a}x si x < ${s} ; f(x) = ${c} si x ≥ ${s}`, fxEn = `f(x) = ${a}x if x < ${s}; f(x) = ${c} if x ≥ ${s}`;
  const q = Q('piece', 'piece', { text: `${fx}. f(${x}) = ?`, textEn: `${fxEn}. f(${x}) = ?`, answer: ans,
    tip: { fr: 'Regarde d’abord dans quelle partie est x, puis utilise la bonne règle.', en: 'First see which part x is in, then use the right rule.' }, steps: [`${x} ${x < s ? '<' : '≥'} ${s}`, x < s ? `${a} × ${x} = ${ans}` : `→ ${c}`], check: `f(${x}) = ${ans}` });
  return numQ(q, [x < s ? c : a * x, a + x, ans + a], 0);
}

// Optimisation (CST 5): the best vertex of a given polygon.
export function optimQuestion(year = 11, tier = 1) {
  const sets = [[[0, 0], [0, 5], [3, 4], [6, 0]], [[0, 0], [0, 6], [4, 4], [5, 0]], [[1, 1], [1, 5], [5, 3], [6, 1]], [[0, 0], [0, 4], [2, 5], [6, 2], [6, 0]]];
  const V = pick(sets), a = rnd(1, 5), b = rnd(1, 5), mini = Math.random() < 0.3 && V[0][0] > 0;
  const vals = V.map(([x, y]) => a * x + b * y);
  const best = mini ? Math.min(...vals) : Math.max(...vals);
  if (vals.filter(v => v === best).length > 1) return optimQuestion(year, tier);
  const q = Q('optim', 'vertex', { text: `Sommets : ${V.map(([x, y]) => `(${x}, ${y})`).join(', ')}. Valeur ${mini ? 'minimale' : 'maximale'} de Z = ${a}x + ${b}y ?`,
    textEn: `Vertices: ${V.map(([x, y]) => `(${x}, ${y})`).join(', ')}. ${mini ? 'Minimum' : 'Maximum'} value of Z = ${a}x + ${b}y?`, answer: best,
    tip: { fr: 'L’optimum est à un sommet : calcule Z à chaque sommet et garde le meilleur.', en: 'The optimum is at a vertex: work out Z at each vertex and keep the best.' },
    steps: V.map(([x, y], i) => `(${x}, ${y}) : ${a} × ${x} + ${b} × ${y} = ${vals[i]}`).concat([`→ ${best}`]), check: `Z = ${best}`, timeFactor: 1.8 });
  return numQ(q, vals.filter(v => v !== best), 0);
}

// Opérations et composition de fonctions (SN 5).
export function composeQuestion(year = 11, tier = 1) {
  const a = rnd(2, 4), b = rnd(1, 6), x = rnd(1, 4);
  const form = pick(['fg', 'gf', 'sum', 'inv']);
  const f = `f(x) = ${a}x`, g = `g(x) = x + ${b}`;
  if (form === 'inv') {
    const c = rnd(1, 9), ans = `(x − ${c}) ÷ ${a}`;
    return Q('compose', form, { text: `f(x) = ${a}x + ${c}. f⁻¹(x) = ?`, textEn: `f(x) = ${a}x + ${c}. f⁻¹(x) = ?`, answer: ans, choices: textChoices(ans, [`(x + ${c}) ÷ ${a}`, `${a}x − ${c}`, `x ÷ ${a} − ${c}`, `(x − ${a}) ÷ ${c}`]),
      tip: { fr: 'Réciproque : on défait les opérations dans l’ordre inverse (− puis ÷).', en: 'Inverse: undo the operations in reverse order (− then ÷).' }, steps: [`y = ${a}x + ${c} → x = (y − ${c}) ÷ ${a}`, `→ ${ans}`], check: ans });
  }
  const ans = form === 'fg' ? a * (x + b) : form === 'gf' ? a * x + b : a * x + x + b;
  const text = `${f}, ${g}. ${form === 'fg' ? `f(g(${x}))` : form === 'gf' ? `g(f(${x}))` : `(f + g)(${x})`} = ?`;
  const steps = form === 'fg' ? [`g(${x}) = ${x + b}`, `f(${x + b}) = ${a} × ${x + b} = ${ans}`] : form === 'gf' ? [`f(${x}) = ${a * x}`, `g(${a * x}) = ${a * x} + ${b} = ${ans}`] : [`f(${x}) = ${a * x}, g(${x}) = ${x + b}`, `${a * x} + ${x + b} = ${ans}`];
  const q = Q('compose', form, { text, textEn: text, answer: ans, tip: { fr: 'f(g(x)) : on calcule g d’abord, puis f avec ce résultat.', en: 'f(g(x)): work out g first, then f of that result.' }, steps, check: String(ans) });
  return numQ(q, [a * x + b, a * (x + b), a * x * (x + b), ans + 1].filter(v => v !== ans), 0);
}

// Équations exponentielles, logarithmiques, avec racine, valeur absolue (SN 5).
export function eqsQuestion(year = 11, tier = 1, country = 'quebec', lang = 'fr') {
  const fr = lang === 'fr';
  const form = pick(['exp', 'exp2', 'log', 'root', 'abs', 'rat']);
  const TIP = { fr: 'Isole x : même base pour les puissances, mets au carré pour une racine, deux cas pour une valeur absolue.', en: 'Isolate x: same base for powers, square both sides for a root, two cases for an absolute value.' };
  if (form === 'abs') {
    const c = rnd(1, 4) * pick([1, -1]), r = rnd(2, 8), w = (p, q) => (fr ? `x = ${sn(p)} ou x = ${sn(q)}` : `x = ${sn(p)} or x = ${sn(q)}`), ans = w(c - r, c + r);
    return Q('eqs', form, { text: `|x ${c < 0 ? '+' : '−'} ${Math.abs(c)}| = ${r} → ?`.replace(' − 0', ''), textEn: `|x ${c < 0 ? '+' : '−'} ${Math.abs(c)}| = ${r} → ?`.replace(' − 0', ''), answer: ans,
      choices: textChoices(ans, [w(-c - r, -c + r), fr ? `x = ${sn(c + r)}` : `x = ${sn(c + r)}`, w(c - r, r - c), w(-r, r)]), tip: TIP, steps: [`x ${c < 0 ? '+' : '−'} ${Math.abs(c)} = ${r} ${fr ? 'ou' : 'or'} −${r}`, `→ ${ans}`], check: ans });
  }
  let text, ans, steps, mistakes;
  if (form === 'exp') { const b = pick([2, 3, 5]), x = rnd(2, b === 2 ? 6 : 4); text = `${b}ˣ = ${b ** x}`; ans = x; steps = [`${b ** x} = ${b}${sup(x)}`, `x = ${x}`]; mistakes = [b ** x / b, x + 1, b * x]; }
  else if (form === 'exp2') { const b = pick([2, 3]), x = rnd(1, 3), e = x + 1; text = `${b}ˣ⁺¹ = ${b ** e}`; ans = x; steps = [`${b ** e} = ${b}${sup(e)}`, `x + 1 = ${e} → x = ${x}`]; mistakes = [e, x - 1, b ** x]; }
  else if (form === 'log') { const b = pick([2, 3, 10]), e = rnd(2, b === 10 ? 3 : 5); text = `log${b === 10 ? '' : sub(b)} x = ${e}`; ans = b ** e; steps = [`x = ${b}${sup(e)}`, `= ${ans}`]; mistakes = [b * e, e ** b, b + e]; }
  else if (form === 'root') { const r = rnd(2, 6), c = rnd(1, 5) * pick([1, -1]); text = `√(x ${c < 0 ? '−' : '+'} ${Math.abs(c)}) = ${r}`; ans = r * r - c; steps = [`x ${c < 0 ? '−' : '+'} ${Math.abs(c)} = ${r}² = ${r * r}`, `x = ${ans}`]; mistakes = [r - c, r * r + c, r * r]; }
  else { const r = rnd(2, 8), k = r * rnd(2, 6); text = `${k} ÷ x = ${k / r}`; ans = r; steps = [`x = ${k} ÷ ${k / r}`, `= ${r}`]; mistakes = [k * (k / r), k - k / r, r + 1]; }
  return numQ(Q('eqs', form, { text: `${text}, x = ?`, textEn: `${text}, x = ?`, answer: ans, tip: TIP, steps, check: `x = ${ans}` }), mistakes);
}
const sub = n => String(n).split('').map(c => '₀₁₂₃₄₅₆₇₈₉'[c] || c).join('');

// Reconnaître le graphique d'une fonction (SN 5).
export function fgraphQuestion(year = 11, tier = 1, country = 'quebec', lang = 'fr') {
  const fr = lang === 'fr';
  const NAMES = { sqrt: ['racine carrée', 'square root'], abs: ['valeur absolue', 'absolute value'], exp: ['exponentielle', 'exponential'], log: ['logarithmique', 'logarithmic'], inv: ['rationnelle', 'rational'], quad: ['de degré 2', 'quadratic'] };
  const SHAPE = { sqrt: { f: 'sqrt' }, abs: { f: 'abs' }, exp: { f: 'exp', c: 0.5, b: 2 }, log: { f: 'log' }, inv: { f: 'inv', k: 2 }, quad: { f: 'quad', a: 0.5, h: 0, k: -2 } };
  const opts = shuffle(Object.keys(SHAPE)).slice(0, 3), want = pick(opts), ans = 'ABC'[opts.indexOf(want)];
  void fr;
  return Q('fgraph', 'graph', { text: `Quel graphique est celui d’une fonction ${NAMES[want][0]} ?`, textEn: `Which graph shows ${/^[aeiou]/.test(NAMES[want][1]) ? 'an' : 'a'} ${NAMES[want][1]} function?`,
    answer: ans, choices: ['A', 'B', 'C'], tip: { fr: 'Racine : demi-courbe qui part d’un point. Valeur absolue : un V. Exponentielle : monte de plus en plus vite. Logarithme : monte de moins en moins vite.', en: 'Root: half curve starting at a point. Absolute value: a V. Exponential: rises faster and faster. Logarithm: rises slower and slower.' },
    steps: [`→ ${ans}`], check: ans, figure: { kind: 'plots', items: opts.map(k => SHAPE[k]) } });
}

// ── EXPOSANTS ──────────────────────────────────────────────────────────────
export function cubesQuestion(year = 9, tier = 1) {
  const t = clampT(tier);
  const form = pick(t === 0 ? ['cube', 'root'] : t === 1 ? ['cube', 'root', 'mix'] : ['root', 'negRoot', 'mix']);
  const n = rnd(2, t === 0 ? 5 : 10);
  let text, ans, steps, mistakes;
  if (form === 'cube') { text = `${n}³ = ?`; ans = n ** 3; steps = [`${n} × ${n} × ${n} = ${ans}`]; mistakes = [n * 3, n * n, (n + 1) ** 3]; }
  else if (form === 'root') { text = `∛${n ** 3} = ?`; ans = n; steps = [`${n} × ${n} × ${n} = ${n ** 3}`, `→ ${n}`]; mistakes = [n ** 3 / 3, n + 1, n * n]; }
  else if (form === 'negRoot') { text = `∛−${n ** 3} = ?`; ans = -n; steps = [`(−${n}) × (−${n}) × (−${n}) = −${n ** 3}`, `→ −${n}`]; mistakes = [n, -n * n, -(n + 1)]; }
  else { const m = rnd(2, 9); text = `∛${n ** 3} + √${m * m} = ?`; ans = n + m; steps = [`∛${n ** 3} = ${n}, √${m * m} = ${m}`, `${n} + ${m} = ${ans}`]; mistakes = [n * m, n ** 3 + m, ans + 1]; }
  return numQ(Q('cubes', form, { text, textEn: text, answer: ans, tip: { fr: '∛64 : quel nombre multiplié 3 fois par lui-même donne 64 ? (4 × 4 × 4)', en: '∛64: which number times itself 3 times gives 64? (4 × 4 × 4)' }, steps, check: `${text.replace(' = ?', '')} = ${ans}` }), mistakes.filter(Number.isInteger));
}
export function fracexpQuestion(year = 11, tier = 1) {
  const [base, num, den, ans] = pick([[8, 1, 3, 2], [27, 1, 3, 3], [16, 1, 2, 4], [25, 1, 2, 5], [16, 3, 4, 8], [27, 2, 3, 9], [8, 2, 3, 4], [4, 3, 2, 8], [32, 1, 5, 2], [81, 1, 4, 3], [100, 3, 2, 1000]]);
  const neg = Math.random() < 0.25 && ans <= 10;
  const text = `${base}^(${neg ? '−' : ''}${num}/${den}) = ?`;
  const answer = neg ? `1/${ans}` : ans;
  const root = Math.round(base ** (1 / den));
  const steps = [`${base}^(1/${den}) = ${den === 2 ? '√' : den === 3 ? '∛' : `${den}√`}${base} = ${root}`, `${root}${sup(num)} = ${ans}`, ...(neg ? [`${fr2('exposant négatif')} → 1/${ans}`] : [])];
  const q = Q('fracexp', neg ? 'neg' : 'pos', { text, textEn: text, answer, tip: { fr: 'a^(m/n) : la racine n-ième de a, puis à la puissance m. Exposant négatif : l’inverse.', en: 'a^(m/n): the n-th root of a, then to the power m. Negative exponent: the reciprocal.' },
    steps, stepsEn: steps.map(s => s.replace('exposant négatif', 'negative exponent')), check: `${text.replace(' = ?', '')} = ${answer}` });
  if (neg) { q.choices = textChoices(answer, [`−${ans}`, String(ans), `1/${base}`, `−1/${ans}`]); return q; }
  return numQ(q, [base / den * num, base * num / den, root, ans * root].filter(v => Number.isInteger(v) && v !== ans), 0);
}
const fr2 = s => s;
export function logQuestion(year = 11, tier = 1, country = 'quebec', lang = 'fr', track = 'both') {
  const laws = track !== 'cst' && Math.random() < 0.5;
  const L = b => (b === 10 ? 'log' : `log${sub(b)}`);
  if (!laws) {
    const b = pick([2, 3, 5, 10]), e = rnd(b === 10 ? 1 : 2, b === 2 ? 6 : b === 10 ? 4 : 4);
    const text = `${L(b)} ${b ** e} = ?`;
    const q = Q('log', 'simple', { text, textEn: text, answer: e, tip: { fr: 'log₂ 8 = ? veut dire : 2 à quelle puissance donne 8 ? (2³ = 8)', en: 'log₂ 8 = ? means: 2 to what power gives 8? (2³ = 8)' }, steps: [`${b}${sup(e)} = ${b ** e}`, `→ ${e}`], check: `${text.replace(' = ?', '')} = ${e}` });
    return numQ(q, [b ** e / b, e + 1, b * e, e - 1].filter(v => Number.isInteger(v) && v > 0), 0);
  }
  const form = pick(['sum', 'diff', 'pow']);
  let text, ans, steps;
  if (form === 'sum') { const [x, y] = pick([[2, 5], [4, 25], [20, 5], [25, 40]]); text = `log ${x} + log ${y} = ?`; ans = Math.round(Math.log10(x * y)); steps = [`log (${x} × ${y}) = log ${x * y}`, `= ${ans}`]; }
  else if (form === 'diff') { const b = 2, e1 = rnd(4, 7), e2 = rnd(1, e1 - 1); text = `log₂ ${2 ** e1} − log₂ ${2 ** e2} = ?`; ans = e1 - e2; steps = [`log₂ (${2 ** e1} ÷ ${2 ** e2}) = log₂ ${2 ** (e1 - e2)}`, `= ${ans}`]; void b; }
  else { const b = pick([2, 3]), e = rnd(2, 3), k = rnd(2, 4); text = `log${sub(b)} (${b ** e})${sup(k)} = ?`; ans = e * k; steps = [`${k} × log${sub(b)} ${b ** e} = ${k} × ${e}`, `= ${ans}`]; }
  const q = Q('log', form, { text, textEn: text, answer: ans, tip: { fr: 'log a + log b = log (ab) ; log a − log b = log (a/b) ; log aⁿ = n log a.', en: 'log a + log b = log (ab); log a − log b = log (a/b); log aⁿ = n log a.' }, steps, check: `${text.replace(' = ?', '')} = ${ans}` });
  return numQ(q, [ans + 1, ans * 2, ans - 1].filter(v => v > 0), 0);
}

// ── STATISTIQUES ET PROBABILITÉS ───────────────────────────────────────────
export function countQuestion(year = 7, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier), fr = lang === 'fr';
  const form = pick(t === 0 ? ['coins', 'menu'] : ['coins', 'menu', 'dice', 'proba', 'proba2']);
  const TIP = { fr: 'Principe de multiplication : 3 choix puis 4 choix = 3 × 4 résultats. Un arbre aide à les voir.', en: 'Counting principle: 3 choices then 4 choices = 3 × 4 outcomes. A tree helps to see them.' };
  if (form === 'coins') {
    const n = rnd(2, t === 0 ? 3 : 4), ans = 2 ** n;
    const q = Q('count', form, { text: `On lance une pièce ${n} fois. Combien de résultats possibles ?`, textEn: `A coin is tossed ${n} times. How many possible outcomes?`, answer: ans, tip: TIP,
      steps: [`${Array(n).fill(2).join(' × ')} = ${ans}`], check: String(ans), figure: n <= 3 ? { kind: 'tree', levels: Array(n).fill(fr ? ['P', 'F'] : ['H', 'T']) } : undefined });
    return numQ(q, [2 * n, n * n, ans + 2, n + 2], 1);
  }
  if (form === 'menu' && Math.random() < 0.5) {
    const [kind, a, b, c] = pick([['outfit', rnd(2, 5), rnd(2, 4), rnd(2, 3)], ['code', 10, 10, 10], ['letters', 26, 26, 1], ['plane', rnd(3, 6), rnd(2, 5), 1], ['digits2', 9, 10, 1]]);
    const ans = a * b * c;
    const T = { outfit: [`${a} chandails, ${b} pantalons et ${c} casquettes. Combien de tenues différentes ?`, `${a} sweaters, ${b} pants and ${c} caps. How many different outfits?`],
      code: ['Un cadenas a un code de 3 chiffres (0 à 9). Combien de codes possibles ?', 'A lock has a 3-digit code (0 to 9). How many possible codes?'],
      letters: ['Un code de 2 lettres (A à Z). Combien de codes possibles ?', 'A code of 2 letters (A to Z). How many possible codes?'],
      plane: [`On choisit un avion parmi ${a} et une couleur parmi ${b}. Combien de choix ?`, `You pick a plane out of ${a} and a colour out of ${b}. How many choices?`],
      digits2: ['Combien y a-t-il de nombres à 2 chiffres (de 10 à 99) ?', 'How many 2-digit numbers are there (10 to 99)?'] }[kind];
    const q = Q('count', 'mult', { text: T[0], textEn: T[1], answer: ans, tip: TIP, steps: [`${[a, b, c].filter(v => v > 1).join(' × ')} = ${ans}`], check: String(ans) });
    return numQ(q, [a + b + c, ans - 1, a * b, ans + a].filter(v => v > 0 && v !== ans), 1);
  }
  if (form === 'menu') {
    const a = rnd(2, 4), b = rnd(2, 4), c = t === 2 ? rnd(2, 3) : 1, ans = a * b * c;
    const q = Q('count', form, { text: `Menu : ${a} entrées, ${b} plats${c > 1 ? `, ${c} desserts` : ''}. Combien de repas différents ?`, textEn: `Menu: ${a} starters, ${b} mains${c > 1 ? `, ${c} desserts` : ''}. How many different meals?`, answer: ans, tip: TIP,
      steps: [`${[a, b, c].filter(v => v > 1 || c > 1).slice(0, c > 1 ? 3 : 2).join(' × ')} = ${ans}`], check: String(ans), figure: c === 1 && a * b <= 9 ? { kind: 'tree', levels: [Array.from({ length: a }, (_, i) => `E${i + 1}`), Array.from({ length: b }, (_, i) => `P${i + 1}`)] } : undefined });
    return numQ(q, [a + b + (c > 1 ? c : 0), ans + a, a * b, ans * 2].filter(v => v !== ans), 1);
  }
  if (form === 'dice') {
    const q = Q('count', form, { text: 'On lance deux dés. Combien de résultats possibles ?', textEn: 'Two dice are rolled. How many possible outcomes?', answer: 36, tip: TIP, steps: ['6 × 6 = 36'], check: '36' });
    return numQ(q, [12, 11, 6, 30], 1);
  }
  const [frT, enT, fav, tot] = form === 'proba' ? pick([['pile deux fois (2 pièces)', 'heads twice (2 coins)', 1, 4], ['pile et face, dans n’importe quel ordre (2 pièces)', 'one head and one tail (2 coins)', 2, 4], ['trois fois pile (3 pièces)', 'three heads (3 coins)', 1, 8]])
    : pick([['un 6 et pile (un dé et une pièce)', 'a 6 and heads (a die and a coin)', 1, 12], ['un nombre pair et face (un dé et une pièce)', 'an even number and tails (a die and a coin)', 3, 12], ['une somme de 12 (deux dés)', 'a sum of 12 (two dice)', 1, 36], ['un double (deux dés)', 'a double (two dice)', 6, 36]]);
  const ans = fstr(fav, tot);
  return Q('count', form, { text: `Probabilité d’obtenir ${frT} ?`, textEn: `Probability of getting ${enT}?`, answer: ans,
    choices: textChoices(ans, [fstr(fav + 1, tot), fstr(1, tot / 2), fstr(fav, tot / 2), fstr(fav, tot + 2), `1/${tot}`, '1/2', '1/3'].filter(w => w !== ans && !/^\d+$/.test(w))), tip: TIP,
    steps: [`${tot} ${fr ? 'résultats' : 'outcomes'}, ${fav} ${fr ? 'favorable' + (fav > 1 ? 's' : '') : 'favourable'}`, `→ ${ans}`], check: ans });
}
export function vennQuestion(year = 7, tier = 1, country = 'quebec', lang = 'fr') {
  const fr = lang === 'fr';
  const [A, B, Ae, Be] = pick([['hockey', 'soccer', 'hockey', 'soccer'], ['chats', 'chiens', 'cats', 'dogs'], ['piano', 'guitare', 'piano', 'guitar'], ['F-16', 'F-18', 'F-16', 'F-18']]);
  const a = rnd(3, 12), ab = rnd(2, 8), b = rnd(3, 12), out = rnd(1, 6), tot = a + ab + b + out;
  const form = pick(['both', 'or', 'only', 'none', 'proba']);
  const verbs = { hockey: 'aiment le', chats: 'aiment les', piano: 'jouent du', 'F-16': 'ont piloté le' };
  const verbFr = verbs[A] || 'aiment', verbEn = { hockey: 'like', chats: 'like', piano: 'play', 'F-16': 'have flown the' }[A];
  const dB = { hockey: 'le ', chats: 'les ', piano: 'de la ', 'F-16': 'le ' }[A];
  let text, textEn, ans, steps, mistakes;
  if (form === 'both') { ans = ab; text = `Combien ${verbFr} ${A} ET ${dB}${B} ?`; textEn = `How many ${verbEn} ${Ae} AND ${Be}?`; steps = [`${fr ? 'La partie commune' : 'The overlap'} : ${ab}`]; mistakes = [a + ab + b, a + b, a, b]; }
  else if (form === 'or') { ans = a + ab + b; text = `Combien ${verbFr} ${A} OU ${dB}${B} ?`; textEn = `How many ${verbEn} ${Ae} OR ${Be}?`; steps = [`${a} + ${ab} + ${b} = ${ans}`]; mistakes = [a + 2 * ab + b, ab, a + b, tot]; }
  else if (form === 'only') { ans = a; text = `Combien ${verbFr} ${A} mais pas ${dB}${B} ?`; textEn = `How many ${verbEn} ${Ae} but not ${Be}?`; steps = [`${fr ? 'Seulement le cercle' : 'Only the circle'} ${A} : ${a}`]; mistakes = [a + ab, ab, b, a - ab]; }
  else if (form === 'none') { ans = out; text = 'Combien ne sont dans aucun des deux groupes ?'; textEn = 'How many are in neither group?'; steps = [`${fr ? 'Dehors' : 'Outside'} : ${out}`]; mistakes = [tot - out, ab, tot - a - b, out + ab]; }
  else {
    const p = fstr(ab, tot);
    return Q('venn', form, { text: `On choisit une personne au hasard (${tot} en tout). Probabilité qu’elle soit dans les deux groupes ?`, textEn: `One person is picked at random (${tot} in all). Probability they are in both groups?`, answer: p,
      choices: textChoices(p, [fstr(a + ab + b, tot), fstr(ab, a + ab + b), fstr(a, tot), fstr(ab + 1, tot)].filter(w => w !== p)), tip: { fr: 'ET : la partie commune. OU : tout ce qui est dans au moins un cercle.', en: 'AND: the overlap. OR: everything in at least one circle.' },
      steps: [`${ab}/${tot}`, `→ ${p}`], check: p, figure: { kind: 'venn', a, ab, b, out, A: fr ? A : Ae, B: fr ? B : Be } });
  }
  const q = Q('venn', form, { text, textEn, answer: ans, tip: { fr: 'ET : la partie commune. OU : tout ce qui est dans au moins un cercle.', en: 'AND: the overlap. OR: everything in at least one circle.' }, steps, check: String(ans),
    figure: { kind: 'venn', a, ab, b, out, A: fr ? A : Ae, B: fr ? B : Be } });
  return numQ(q, mistakes, 0);
}
export function spreadQuestion(year = 7, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier), fr = lang === 'fr';
  const forms = year <= 8 ? ['range', 'range', 'median'] : t === 0 ? ['median', 'mode', 'range'] : ['median', 'mode', 'iqr', 'medianEven'];
  const form = pick(forms);
  const sep = fr ? ' ; ' : ', ';
  if (form === 'iqr') {
    // 8 sorted values: Q1 = median of the first 4, Q3 = median of the last 4 (whole numbers)
    let v; do { v = Array.from({ length: 8 }, () => rnd(2, 40)).sort((x, y) => x - y); } while ((v[1] + v[2]) % 2 || (v[5] + v[6]) % 2 || new Set(v).size < 7);
    const q1 = (v[1] + v[2]) / 2, q3 = (v[5] + v[6]) / 2, ans = q3 - q1;
    const q = Q('spread', form, { text: `${v.join(sep)}. Étendue interquartile ?`, textEn: `${v.join(', ')}. Interquartile range?`, answer: ans,
      tip: { fr: 'Q1 : la médiane de la moitié du bas ; Q3 : celle du haut. Étendue interquartile = Q3 − Q1.', en: 'Q1: the median of the lower half; Q3: of the upper half. IQR = Q3 − Q1.' },
      steps: [`Q1 = (${v[1]} + ${v[2]}) ÷ 2 = ${q1}`, `Q3 = (${v[5]} + ${v[6]}) ÷ 2 = ${q3}`, `${q3} − ${q1} = ${ans}`], check: String(ans), timeFactor: 1.8 });
    return numQ(q, [v[7] - v[0], v[6] - v[1], ans + 2, q3].filter(x => x !== ans), 0);
  }
  const n = form === 'medianEven' ? 6 : pick([5, 7]);
  let v; do { v = Array.from({ length: n }, () => rnd(2, year <= 8 ? 30 : 60)); } while (new Set(v).size < n - 1);
  if (form === 'mode') { const k = rnd(0, n - 1); v[(k + 1) % n] = v[k]; v[(k + 3) % n] = v[k]; }
  const s = [...v].sort((x, y) => x - y);
  if (form === 'medianEven' && (s[2] + s[3]) % 2) return spreadQuestion(year, tier, country, lang);
  const counts = {}; v.forEach(x => { counts[x] = (counts[x] || 0) + 1; });
  const maxC = Math.max(...Object.values(counts));
  if (form === 'mode' && Object.values(counts).filter(c => c === maxC).length > 1) return spreadQuestion(year, tier, country, lang);
  const mode = Number(Object.keys(counts).find(k => counts[k] === maxC));
  const ans = form === 'range' ? s[n - 1] - s[0] : form === 'mode' ? mode : form === 'medianEven' ? (s[2] + s[3]) / 2 : s[(n - 1) / 2];
  const name = { range: ['Étendue', 'Range'], median: ['Médiane', 'Median'], medianEven: ['Médiane', 'Median'], mode: ['Mode', 'Mode'] }[form];
  const q = Q('spread', form, { text: `${v.join(sep)}. ${name[0]} ?`, textEn: `${v.join(', ')}. ${name[1]}?`, answer: ans,
    tip: { fr: 'Étendue : max − min. Médiane : la valeur du milieu une fois en ordre. Mode : la plus fréquente.', en: 'Range: max − min. Median: the middle value once sorted. Mode: the most frequent.' },
    steps: [`${fr ? 'En ordre' : 'Sorted'} : ${s.join(sep)}`, form === 'range' ? `${s[n - 1]} − ${s[0]} = ${ans}` : form === 'mode' ? `${mode} : ${maxC} ${fr ? 'fois' : 'times'}` : form === 'medianEven' ? `(${s[2]} + ${s[3]}) ÷ 2 = ${ans}` : `→ ${ans}`], check: String(ans), timeFactor: 1.4 });
  return numQ(q, [s[n - 1], v[Math.floor(n / 2)], Math.round(v.reduce((x, y) => x + y, 0) / n), s[0], ans + 1].filter(x => x !== ans), 0);
}
export function pgeoQuestion(year = 9, tier = 1) {
  if (Math.random() < 0.5) {
    const [r, R] = pick([[1, 2], [1, 3], [2, 3], [2, 4], [3, 6], [1, 4]]);
    const ans = fstr(r * r, R * R);
    return Q('pgeo', 'rings', { text: `Cible : disque bleu de rayon ${r} au centre d’un disque de rayon ${R}. Probabilité de toucher le bleu ?`, textEn: `Target: blue disc of radius ${r} in the middle of a disc of radius ${R}. Probability of hitting the blue?`, answer: ans,
      choices: textChoices(ans, [fstr(r, R), fstr(r * r, R * R - r * r), fstr(2 * r, R * R), fstr(R - r, R)].filter(w => w !== ans)),
      tip: { fr: 'Probabilité géométrique = aire favorable ÷ aire totale. Aire d’un disque : πr².', en: 'Geometric probability = favourable area ÷ total area. Area of a disc: πr².' },
      steps: [`π × ${r}² ÷ (π × ${R}²) = ${r * r}/${R * R}`, `→ ${ans}`], check: ans, figure: { kind: 'target', r, R } });
  }
  const cols = 4, rows = pick([2, 3]), N = rows * cols, n = rnd(1, N - 1), ans = fstr(n, N);
  return Q('pgeo', 'grid', { text: 'Une fléchette tombe au hasard sur la cible. Probabilité de toucher une case colorée ?', textEn: 'A dart lands at random on the board. Probability of hitting a coloured square?', answer: ans,
    choices: textChoices(ans, [fstr(N - n, N), n < N - n ? fstr(n, N - n) : fstr(n, N + 1), fstr(1, N), fstr(n + 1, N)].filter(w => w !== ans && !/^\d+$/.test(w))),
    tip: { fr: 'Aire colorée ÷ aire totale.', en: 'Coloured area ÷ total area.' }, steps: [`${n}/${N}`, `→ ${ans}`], check: ans, figure: { kind: 'fracPic', shape: 'grid', d: N, n } });
}
export function permQuestion(year = 9, tier = 1) {
  const t = clampT(tier);
  const form = pick(t === 0 ? ['fact', 'line'] : ['line', 'arr', 'comb', 'fact']);
  const n = rnd(3, form === 'fact' ? 6 : 6), k = 2 + (t === 2 && n >= 5 ? rnd(0, 1) : 0);
  const fact = m => (m <= 1 ? 1 : m * fact(m - 1));
  const A = fact(n) / fact(n - k), C = A / fact(k);
  let text, textEn, ans, steps, mistakes;
  if (form === 'fact') { text = `${n}! = ?`; textEn = text; ans = fact(n); steps = [`${Array.from({ length: n }, (_, i) => n - i).join(' × ')} = ${ans}`]; mistakes = [n * (n - 1), n * n, fact(n - 1)]; }
  else if (form === 'line') { text = `De combien de façons placer ${n} pilotes en file ?`; textEn = `In how many ways can ${n} pilots stand in a line?`; ans = fact(n); steps = [`${n}! = ${Array.from({ length: n }, (_, i) => n - i).join(' × ')} = ${ans}`]; mistakes = [n * n, n * (n - 1), 2 * n]; }
  else if (form === 'arr') { text = `${n} pilotes, ${k} médailles différentes (or, argent${k === 3 ? ', bronze' : ''}). Combien de façons ?`; textEn = `${n} pilots, ${k} different medals. How many ways?`; ans = A; steps = [`${Array.from({ length: k }, (_, i) => n - i).join(' × ')} = ${A}`]; mistakes = [C, n * k, n ** k]; }
  else { text = `Choisir ${k} pilotes parmi ${n} (sans ordre). Combien de façons ?`; textEn = `Choose ${k} pilots out of ${n} (order does not matter). How many ways?`; ans = C; steps = [`${Array.from({ length: k }, (_, i) => n - i).join(' × ')} = ${A}`, `${A} ÷ ${k}! = ${C}`]; mistakes = [A, n * k, n + k]; }
  return numQ(Q('perm', form, { text, textEn, answer: ans, tip: { fr: 'L’ordre compte : arrangement (n × (n−1)…). L’ordre ne compte pas : divise par k!.', en: 'Order matters: arrangement (n × (n−1)…). Order does not matter: divide by k!.' }, steps, check: String(ans) }), mistakes, 1);
}
export function scatterQuestion(year = 9, tier = 1, country = 'quebec', lang = 'fr') {
  const fr = lang === 'fr';
  const dir = pick([1, -1, 0]), strong = Math.random() < 0.5;
  const pts = [];
  for (let i = 0; i < 12; i++) { const x = 1 + i * 0.75 + Math.random() * 0.4; const noise = (Math.random() - 0.5) * (dir === 0 ? 8 : strong ? 1.2 : 4); pts.push([x, Math.max(0.3, Math.min(9.7, dir === 0 ? 5 + noise : 5 + dir * (x - 5) * 0.8 + noise))]); }
  if (year <= 9) {
    const W = fr ? ['elle monte', 'elle descend', 'aucune tendance'] : ['going up', 'going down', 'no trend'];
    const ans = W[dir === 1 ? 0 : dir === -1 ? 1 : 2];
    return Q('scatter', 'trend', { text: 'La tendance du nuage de points ?', textEn: 'The trend of the scatter plot?', answer: ans, choices: W,
      tip: { fr: 'Regarde la forme générale des points de gauche à droite.', en: 'Look at the general shape of the points from left to right.' }, steps: [`→ ${ans}`], check: ans, figure: { kind: 'scatter', pts } });
  }
  const W = fr ? ['forte et positive', 'faible et positive', 'forte et négative', 'faible et négative', 'nulle'] : ['strong positive', 'weak positive', 'strong negative', 'weak negative', 'none'];
  const ans = dir === 0 ? W[4] : W[(dir === 1 ? 0 : 2) + (strong ? 0 : 1)];
  return Q('scatter', 'corr', { text: 'La corrélation est…', textEn: 'The correlation is…', answer: ans, choices: textChoices(ans, shuffle(W)),
    tip: { fr: 'Positive : monte. Négative : descend. Forte : les points sont serrés autour d’une droite.', en: 'Positive: goes up. Negative: goes down. Strong: points are close to a line.' }, steps: [`→ ${ans}`], check: ans, figure: { kind: 'scatter', pts } });
}
export function centileQuestion(year = 10, tier = 1) {
  const N = pick([10, 25, 50]), inf = rnd(2, N - 3);
  const ans = ((inf + 0.5) / N) * 100;
  const q = Q('centile', 'rank', { text: `${N} élèves, ${inf} ont un résultat plus bas que toi, personne n’a le même. Ton rang centile ?`, textEn: `${N} students, ${inf} have a lower score than you, nobody has the same. Your percentile rank?`, answer: ans,
    tip: { fr: 'Rang centile = (données plus petites + la moitié des données égales, toi compris) ÷ nombre total × 100.', en: 'Percentile rank = (lower data + half of the equal data, you included) ÷ total × 100.' },
    steps: [`(${inf} + 0,5) ÷ ${N} × 100`, `= ${ans}`], stepsEn: [`(${inf} + 0.5) ÷ ${N} × 100`, `= ${ans}`], check: String(ans) });
  return numQ(q, [(inf / N) * 100, ((inf + 1) / N) * 100, 100 - ans, ans + 5].filter(v => Number.isInteger(v) && v > 0 && v < 100), 1, 99);
}
export function oddsQuestion(year = 11, tier = 1, country = 'quebec', lang = 'fr') {
  const fr = lang === 'fr';
  const form = pick(['for', 'against', 'toProb', 'exp', 'cond']);
  if (form === 'exp') {
    const [win, n, lose] = pick([[10, 5, 2], [20, 4, 5], [6, 3, 2], [15, 5, 3], [12, 4, 2]]);
    const E = win / n - (lose * (n - 1)) / n;
    const q = Q('odds', form, { text: `Jeu : tu gagnes ${money(win, country, true)} avec une probabilité de 1/${n}, sinon tu perds ${money(lose, country, true)}. Espérance de gain ?`, textEn: `Game: you win ${money(win, country, false)} with probability 1/${n}, otherwise you lose ${money(lose, country, false)}. Expected value?`,
      answer: Number(E.toFixed(2)), tip: { fr: 'Espérance = gain × sa probabilité − perte × sa probabilité. 0 : jeu équitable.', en: 'Expected value = win × its probability − loss × its probability. 0: a fair game.' },
      steps: [`${win} × 1/${n} − ${lose} × ${n - 1}/${n}`, `= ${dec(win / n, fr)} − ${dec((lose * (n - 1)) / n, fr)} = ${dec(E, fr)}`], check: money(E, country, fr), timeFactor: 1.6 });
    return numQ(q, [Number((win / n).toFixed(2)), Number((win - lose).toFixed(2)), Number((win / n + (lose * (n - 1)) / n).toFixed(2)), Number((-E).toFixed(2))].filter(v => v !== Number(E.toFixed(2))));
  }
  if (form === 'cond') {
    let g1, g2, b1, b2;
    do { g1 = rnd(4, 15); g2 = rnd(4, 15); b1 = rnd(4, 15); b2 = rnd(4, 15); } while (new Set([g1, g2, b1, b2]).size < 4);
    const ans = fstr(g1, g1 + g2);
    return Q('odds', form, { text: `Filles : ${g1} aiment le hockey, ${g2} non. Garçons : ${b1} oui, ${b2} non. Parmi les filles, probabilité d’aimer le hockey ?`, textEn: `Girls: ${g1} like hockey, ${g2} don’t. Boys: ${b1} yes, ${b2} no. Among the girls, probability of liking hockey?`,
      answer: ans, choices: textChoices(ans, [fstr(g1, g1 + g2 + b1 + b2), fstr(g1, g1 + b1), fstr(g2, g1 + g2), fstr(g1, g2), fstr(g1 + b1, g1 + g2 + b1 + b2), fstr(b1, b1 + b2)].filter(w => w !== ans && !/^\d+$/.test(w))),
      tip: { fr: '« Parmi les filles » : on ne garde que la rangée des filles.', en: '“Among the girls”: keep only the girls’ row.' }, steps: [`${g1} ÷ (${g1} + ${g2}) = ${g1}/${g1 + g2}`, `→ ${ans}`], check: ans, timeFactor: 1.6 });
  }
  const r = rnd(1, 7), b = rnd(1, 9); if (r === b) return oddsQuestion(year, tier, country, lang);
  const g = gcd(r, b);
  if (form === 'toProb') {
    const ans = fstr(r, r + b);
    return Q('odds', form, { text: `Les chances pour sont de ${r} : ${b}. Probabilité ?`, textEn: `The odds for are ${r} : ${b}. Probability?`, answer: ans, choices: textChoices(ans, [fstr(r, b), fstr(b, r + b), fstr(r, r + b + 1), fstr(r + 1, r + b)].filter(w => w !== ans && !/^\d+$/.test(w))),
      tip: { fr: 'Chances pour a : b → probabilité a/(a + b).', en: 'Odds for a : b → probability a/(a + b).' }, steps: [`${r}/(${r} + ${b}) = ${ans}`], check: ans });
  }
  const ans = form === 'for' ? `${r / g} : ${b / g}` : `${b / g} : ${r / g}`;
  return Q('odds', form, { text: `Sac : ${r} billes rouges, ${b} bleues. Chances ${form === 'for' ? 'pour' : 'contre'} tirer une rouge ?`, textEn: `Bag: ${r} red marbles, ${b} blue. Odds ${form === 'for' ? 'for' : 'against'} drawing a red one?`, answer: ans,
    choices: textChoices(ans, [form === 'for' ? `${b / g} : ${r / g}` : `${r / g} : ${b / g}`, `${r} : ${r + b}`, `${b} : ${r + b}`, `${r + 1} : ${b}`]),
    tip: { fr: 'Chances pour = favorables : défavorables. Chances contre = défavorables : favorables.', en: 'Odds for = favourable : unfavourable. Odds against = unfavourable : favourable.' }, steps: [`${form === 'for' ? `${r} : ${b}` : `${b} : ${r}`}`, `→ ${ans}`], check: ans });
}

// ── GÉOMÉTRIE ──────────────────────────────────────────────────────────────
export function polyQuestion(year = 7, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier), fr = lang === 'fr';
  const n = pick([5, 6, 8, 10, 12]), name = { 5: ['pentagone', 'pentagon'], 6: ['hexagone', 'hexagon'], 8: ['octogone', 'octagon'], 10: ['décagone', 'decagon'], 12: ['dodécagone', 'dodecagon'] }[n];
  const form = pick(t === 0 ? ['sum'] : t === 1 ? ['sum', 'one'] : ['one', 'diag', 'sum']);
  const sum = (n - 2) * 180;
  let text, textEn, ans, steps, mistakes;
  if (form === 'sum') { text = `Somme des angles intérieurs d’un ${name[0]} ?`; textEn = `Sum of the interior angles of a ${name[1]}?`; ans = sum; steps = [`(${n} − 2) × 180° = ${sum}°`]; mistakes = [n * 180, (n - 1) * 180, 360, sum - 180]; }
  else if (form === 'one') { text = `Un angle d’un ${name[0]} régulier ?`; textEn = `One angle of a regular ${name[1]}?`; ans = sum / n; steps = [`(${n} − 2) × 180° = ${sum}°`, `${sum}° ÷ ${n} = ${ans}°`]; mistakes = [360 / n, sum, 180 - 360 / n + 10, ans + 20]; }
  else { text = `Combien de diagonales a un ${name[0]} ?`; textEn = `How many diagonals does a ${name[1]} have?`; ans = (n * (n - 3)) / 2; steps = [`${n} × (${n} − 3) ÷ 2 = ${ans}`]; mistakes = [n * (n - 3), n, n - 3, ans + n]; }
  return numQ(Q('poly', form, { text, textEn, answer: ans, tip: { fr: 'Somme des angles = (n − 2) × 180°. Diagonales = n(n − 3) ÷ 2.', en: 'Angle sum = (n − 2) × 180°. Diagonals = n(n − 3) ÷ 2.' }, steps, check: String(ans), figure: { kind: 'shape', s: { 5: 'pentagone', 6: 'hexagone', 8: 'octogone', 10: 'decagone', 12: 'dodecagone' }[n] } }), mistakes.filter(Number.isInteger), 1);
}
export function areasQuestion(year = 7, tier = 1, country = 'quebec', lang = 'fr') {
  const s = pick(['trap', 'rhombus', 'para']), u = pick(['cm', 'm']);
  let ans, steps, fig, mistakes, nameFr, nameEn;
  if (s === 'trap') { let B = rnd(6, 14), b = rnd(2, B - 2), h = rnd(2, 8); if ((B + b) * h % 2) h++; ans = ((B + b) * h) / 2; fig = { kind: 'quadM', s, B, b, h, u }; steps = [`(${B} + ${b}) × ${h} ÷ 2 = ${ans} ${u}²`]; mistakes = [(B + b) * h, B * b * h / 2, B * h, ans + h]; nameFr = 'trapèze'; nameEn = 'trapezoid'; }
  else if (s === 'rhombus') { let D = rnd(4, 14), d = rnd(2, D - 1); if ((D * d) % 2) D++; ans = (D * d) / 2; fig = { kind: 'quadM', s, D, d, u }; steps = [`${D} × ${d} ÷ 2 = ${ans} ${u}²`]; mistakes = [D * d, D + d, (D + d) * 2, ans + d]; nameFr = 'losange'; nameEn = 'rhombus'; }
  else { const b = rnd(4, 12), h = rnd(2, 8), side = h + rnd(1, 3); ans = b * h; fig = { kind: 'quadM', s, b, h, side, u }; steps = [`${b} × ${h} = ${ans} ${u}²`]; mistakes = [b * side, (b + side) * 2, (b * h) / 2, b + h]; nameFr = 'parallélogramme'; nameEn = 'parallelogram'; }
  const q = Q('areas', s, { text: `Aire de ce ${nameFr} ? (${u}²)`, textEn: `Area of this ${nameEn}? (${u}²)`, answer: ans,
    tip: { fr: 'Trapèze : (B + b) × h ÷ 2. Losange : D × d ÷ 2. Parallélogramme : b × h (la hauteur, pas le côté penché).', en: 'Trapezoid: (B + b) × h ÷ 2. Rhombus: D × d ÷ 2. Parallelogram: b × h (the height, not the slanted side).' }, steps, check: `${ans} ${u}²`, figure: fig });
  return numQ(q, mistakes.filter(v => Number.isInteger(v) && v !== ans), 1);
}
// Angles: two parallel lines cut by a transversal.
export function linesQuestion(year = 7, tier = 1, country = 'quebec', lang = 'fr') {
  const fr = lang === 'fr';
  const deg = pick([40, 50, 55, 60, 65, 70, 75, 110, 120, 125, 130]);
  // positions: 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right at line 1 (index 0-3) and line 2 (4-7)
  const val = p => ([1, 2].includes(p % 4) ? deg : 180 - deg);
  const g = rnd(0, 7);
  const pairs = { corr: (g + 4) % 8, vert: (g < 4 ? 0 : 4) + (3 - (g % 4)), alt: null };
  const altOf = p => { const k = p % 4, top = p < 4; if (top && (k === 2 || k === 3)) return 4 + (k === 2 ? 1 : 0); if (!top && (k === 0 || k === 1)) return k === 0 ? 3 : 2; return null; };
  pairs.alt = altOf(g);
  const relKeys = Object.keys(pairs).filter(k => pairs[k] !== null);
  const rel = pick(relKeys), a = pairs[rel];
  const NAMES = fr ? { corr: 'correspondants', vert: 'opposés par le sommet', alt: 'alternes-internes', supp: 'supplémentaires' } : { corr: 'corresponding', vert: 'vertically opposite', alt: 'alternate interior', supp: 'supplementary' };
  if (Math.random() < 0.4) {
    const ans = NAMES[rel];
    return Q('lines', 'name', { text: 'Comment s’appellent les deux angles marqués ?', textEn: 'What are the two marked angles called?', answer: ans, choices: textChoices(ans, Object.values(NAMES)),
      tip: { fr: 'Correspondants : même place aux deux croisements. Alternes-internes : entre les parallèles, de chaque côté. Opposés par le sommet : face à face.', en: 'Corresponding: same place at both crossings. Alternate interior: between the parallels, on opposite sides. Vertically opposite: face to face.' },
      steps: [`→ ${ans}`], check: ans, figure: { kind: 'parallels', g, a, show: false } });
  }
  const other = pick([a, (g + 1) % 4 + (g < 4 ? 0 : 4)]);
  const ans = val(other);
  const q = Q('lines', 'value', { text: `Les droites rouges sont parallèles. L’angle marqué vaut ${val(g)}°. L’angle « ? » ?`, textEn: `The red lines are parallel. The marked angle is ${val(g)}°. The angle “?”?`, answer: ans,
    tip: { fr: 'Angles correspondants, alternes-internes et opposés par le sommet sont égaux ; deux angles côte à côte sur une droite font 180°.', en: 'Corresponding, alternate interior and vertically opposite angles are equal; two angles side by side on a line add up to 180°.' },
    steps: [ans === val(g) ? `${fr ? 'Angles égaux' : 'Equal angles'} → ${ans}°` : `180° − ${val(g)}° = ${ans}°`], check: `${ans}°`, figure: { kind: 'parallels', g, a: other, deg, show: true } });
  return numQ(q, [180 - ans, 90 - (ans % 90), 360 - ans, ans + 10].filter(v => v > 0 && v !== ans), 1, 359);
}
export function surfQuestion(year = 8, tier = 1) {
  const s = pick(['cube', 'prism', 'pyramid']), u = 'cm';
  let text, textEn, ans, steps, mistakes;
  if (s === 'cube') { const c = rnd(2, 9); ans = 6 * c * c; text = `Aire totale d’un cube d’arête ${c} cm ?`; textEn = `Total surface area of a cube with edge ${c} cm?`; steps = [`6 × ${c}² = 6 × ${c * c} = ${ans} cm²`]; mistakes = [c ** 3, 4 * c * c, 6 * c, c * c]; }
  else if (s === 'prism') { const l = rnd(3, 8), w = rnd(2, 6), h = rnd(2, 7); ans = 2 * (l * w + l * h + w * h); text = `Aire totale d’un prisme ${l} × ${w} × ${h} cm ?`; textEn = `Total surface area of a ${l} × ${w} × ${h} cm box?`; steps = [`2 × (${l}×${w} + ${l}×${h} + ${w}×${h})`, `= 2 × ${l * w + l * h + w * h} = ${ans} cm²`]; mistakes = [l * w * h, l * w + l * h + w * h, 2 * (l + w + h), ans + 2 * l * w]; }
  else { const c = pick([4, 6, 8, 10]), a = rnd(3, 9); ans = c * c + 2 * c * a; text = `Pyramide à base carrée : côté ${c} cm, apothème ${a} cm. Aire totale ?`; textEn = `Square pyramid: side ${c} cm, slant height ${a} cm. Total surface area?`; steps = [`${fr3('base')} ${c}² = ${c * c}`, `4 × (${c} × ${a} ÷ 2) = ${2 * c * a}`, `${c * c} + ${2 * c * a} = ${ans} cm²`]; mistakes = [c * c + 4 * c * a, 2 * c * a, (c * c * a) / 3, ans - c * c]; }
  return numQ(Q('surf', s, { text, textEn, answer: ans, tip: { fr: 'Aire totale : additionne l’aire de toutes les faces.', en: 'Total surface area: add the areas of all the faces.' }, steps, check: `${ans} ${u}²`, figure: { kind: 'solid', s: s === 'prism' ? 'prism' : s }, timeFactor: 1.4 }), mistakes, 1);
}
const fr3 = s => s;
export function vol3Question(year = 9, tier = 1, country = 'quebec', lang = 'fr') {
  const s = pick(['prism', 'pyramid', 'cone', 'sphere', 'cylinder']);
  const TIP = { fr: 'Prisme, cylindre : aire de la base × h. Pyramide, cône : aire de la base × h ÷ 3. Boule : 4/3 × π × r³.', en: 'Prism, cylinder: base area × h. Pyramid, cone: base area × h ÷ 3. Sphere: 4/3 × π × r³.' };
  if (s === 'prism' || s === 'pyramid') {
    const c = rnd(2, 9), h = s === 'pyramid' ? 3 * rnd(1, 4) : rnd(2, 10), ans = s === 'pyramid' ? (c * c * h) / 3 : c * c * h;
    const q = Q('vol3', s, { text: `${s === 'prism' ? 'Prisme' : 'Pyramide'} à base carrée de côté ${c} cm, hauteur ${h} cm. Volume ?`, textEn: `${s === 'prism' ? 'Prism' : 'Pyramid'} with a square base of side ${c} cm, height ${h} cm. Volume?`, answer: ans, tip: TIP,
      steps: [`${c}² × ${h}${s === 'pyramid' ? ' ÷ 3' : ''} = ${ans} cm³`], check: `${ans} cm³`, figure: { kind: 'solid', s: s === 'prism' ? 'prism' : 'pyramid' } });
    return numQ(q, [s === 'pyramid' ? c * c * h : (c * c * h) / 3, c * h, 4 * c * h, ans + c].filter(Number.isInteger), 1);
  }
  let r, h, k, steps;
  if (s === 'sphere') { r = pick([3, 6]); k = (4 * r ** 3) / 3; steps = [`4/3 × π × ${r}³ = 4/3 × ${r ** 3}π`, `= ${k}π cm³`]; }
  else if (s === 'cone') { r = rnd(2, 6); h = 3 * rnd(1, 4); k = (r * r * h) / 3; steps = [`π × ${r}² × ${h} ÷ 3`, `= ${k}π cm³`]; }
  else { r = rnd(2, 6); h = rnd(2, 10); k = r * r * h; steps = [`π × ${r}² × ${h}`, `= ${k}π cm³`]; }
  const ans = `${k}π cm³`;
  const text = s === 'sphere' ? `Boule de rayon ${r} cm. Volume (en π) ?` : `${s === 'cone' ? 'Cône' : 'Cylindre'} : rayon ${r} cm, hauteur ${h} cm. Volume (en π) ?`;
  const textEn = s === 'sphere' ? `Sphere of radius ${r} cm. Volume (in π)?` : `${s === 'cone' ? 'Cone' : 'Cylinder'}: radius ${r} cm, height ${h} cm. Volume (in π)?`;
  const wrongs = s === 'sphere' ? [`${4 * r * r}π cm³`, `${r ** 3}π cm³`, `${(4 * r ** 3)}π cm³`, `${(4 * r * r) / 3}π cm³`] : s === 'cone' ? [`${r * r * h}π cm³`, `${(2 * r * h) / 3}π cm³`, `${(r * h) / 3}π cm³`, `${r * r * h * 3}π cm³`, `${r * h}π cm³`] : [`${2 * r * h}π cm³`, `${(r * r * h) / 3}π cm³`, `${r * h}π cm³`, `${2 * r * r * h}π cm³`, `${r * r + h}π cm³`];
  return Q('vol3', s, { text, textEn, answer: ans, choices: textChoices(ans, wrongs.filter(w => !/\.\d/.test(w))), tip: TIP, steps, check: ans, figure: { kind: 'solid', s: s === 'sphere' ? 'sphere' : s }, timeFactor: 1.4 });
}
export function similarQuestion(year = 9, tier = 1) {
  const k = rnd(2, 4), form = pick(['area', 'vol', 'model', 'back']);
  let text, textEn, ans, steps, mistakes;
  if (form === 'area') { text = `Rapport de similitude ${k}. L’aire est multipliée par ?`; textEn = `Scale factor ${k}. The area is multiplied by?`; ans = k * k; steps = [`${k}² = ${ans}`]; mistakes = [k, k ** 3, 2 * k]; }
  else if (form === 'vol') { text = `Rapport de similitude ${k}. Le volume est multiplié par ?`; textEn = `Scale factor ${k}. The volume is multiplied by?`; ans = k ** 3; steps = [`${k}³ = ${ans}`]; mistakes = [k, k * k, 3 * k]; }
  else if (form === 'model') { const v = rnd(2, 10); text = `Une maquette 1 : ${k} a un volume de ${v} cm³. Le vrai objet ?`; textEn = `A 1 : ${k} model has a volume of ${v} cm³. The real object?`; ans = v * k ** 3; steps = [`${v} × ${k}³ = ${v} × ${k ** 3} = ${ans} cm³`]; mistakes = [v * k, v * k * k, v + k ** 3]; }
  else { text = `L’aire est multipliée par ${k * k}. Les côtés sont multipliés par ?`; textEn = `The area is multiplied by ${k * k}. The sides are multiplied by?`; ans = k; steps = [`√${k * k} = ${k}`]; mistakes = [k * k, (k * k) / 2, k ** 3]; }
  return numQ(Q('similar', form, { text, textEn, answer: ans, tip: { fr: 'Rapport k : longueurs × k, aires × k², volumes × k³.', en: 'Scale factor k: lengths × k, areas × k², volumes × k³.' }, steps, check: String(ans) }), mistakes.filter(Number.isInteger), 1);
}
export function metricQuestion(year = 10, tier = 1, country = 'quebec', lang = 'fr') {
  const fr = lang === 'fr';
  const form = pick(['cond', 'cond', 'h', 'leg', 'sim']);
  if (form === 'cond') {
    const C = fr ? ['CCC', 'CAC', 'ACA', 'AA'] : ['SSS', 'SAS', 'ASA', 'AA'];
    const [i, sf, se] = pick([[0, 'Les 3 côtés sont égaux deux à deux.', 'The 3 sides are equal in pairs.'], [1, '2 côtés et l’angle entre eux sont égaux.', '2 sides and the angle between them are equal.'],
      [2, '1 côté et les 2 angles à ses bouts sont égaux.', '1 side and the 2 angles at its ends are equal.'], [3, '2 angles sont égaux (triangles semblables).', '2 angles are equal (similar triangles).']]);
    return Q('metric', 'cond', { text: `${sf} Quelle condition ?`, textEn: `${se} Which condition?`, answer: C[i], choices: C,
      tip: { fr: 'Isométriques : CCC, CAC, ACA. Semblables : AA suffit.', en: 'Congruent: SSS, SAS, ASA. Similar: AA is enough.' }, steps: [`→ ${C[i]}`], check: C[i] });
  }
  if (form === 'sim') {
    const a = rnd(2, 6), b = rnd(3, 9), k = rnd(2, 3);
    const q = Q('metric', 'sim', { text: `Deux triangles semblables : côtés ${a} et ${b} dans le petit, ${a * k} et ? dans le grand.`, textEn: `Two similar triangles: sides ${a} and ${b} in the small one, ${a * k} and ? in the big one.`, answer: b * k,
      tip: { fr: 'Dans des triangles semblables, tous les côtés sont multipliés par le même rapport.', en: 'In similar triangles, all sides are multiplied by the same factor.' }, steps: [`${a * k} ÷ ${a} = ${k}`, `${b} × ${k} = ${b * k}`], check: String(b * k) });
    return numQ(q, [b + a * k - a, b * a, b + k, a * k * b], 1);
  }
  const [m, n] = pick([[4, 9], [1, 4], [2, 8], [9, 16], [3, 12], [4, 16], [1, 9]]);
  if (form === 'h') {
    const ans = Math.sqrt(m * n);
    const q = Q('metric', 'h', { text: `Triangle rectangle : la hauteur coupe l’hypoténuse en ${m} et ${n}. Hauteur ?`, textEn: `Right triangle: the altitude cuts the hypotenuse into ${m} and ${n}. Altitude?`, answer: ans,
      tip: { fr: 'Relation métrique : h² = m × n (les deux parties de l’hypoténuse).', en: 'Metric relation: h² = m × n (the two parts of the hypotenuse).' }, steps: [`h² = ${m} × ${n} = ${m * n}`, `h = ${ans}`], check: `h = ${ans}` });
    return numQ(q, [m * n, (m + n) / 2, m + n, n - m].filter(Number.isInteger), 1);
  }
  const [m2, c] = pick([[1, 4], [4, 9], [9, 25], [16, 25], [2, 8], [3, 12], [4, 25]]);
  const a2 = m2 * c, a = Math.sqrt(a2);
  return metricLeg(m2, c, a2, a, n);
}
function metricLeg(m, c, a2, a, n) {
  const q = Q('metric', 'leg', { text: `Triangle rectangle : hypoténuse ${c}, projection d’une cathète sur l’hypoténuse ${m}. Cette cathète ?`, textEn: `Right triangle: hypotenuse ${c}, projection of a leg on the hypotenuse ${m}. That leg?`, answer: a,
    tip: { fr: 'Relation métrique : cathète² = sa projection × hypoténuse.', en: 'Metric relation: leg² = its projection × hypotenuse.' }, steps: [`a² = ${m} × ${c} = ${a2}`, `a = ${a}`], check: `${a}` });
  return numQ(q, [a2, m * n, c - m, Math.round(Math.sqrt(m * n))].filter(v => v !== a), 1);
}
export function equivQuestion(year = 11, tier = 1, country = 'quebec', lang = 'fr') {
  const fr = lang === 'fr';
  const form = pick(['square', 'cube', 'perim']);
  if (form === 'perim') {
    const W = fr ? ['le carré', 'le rectangle allongé', 'le triangle', 'ils ont tous le même'] : ['the square', 'the long rectangle', 'the triangle', 'they all have the same'];
    return Q('equifig', form, { text: 'Un carré, un rectangle allongé et un triangle ont la même aire. Lequel a le plus petit périmètre ?', textEn: 'A square, a long rectangle and a triangle have the same area. Which one has the smallest perimeter?', answer: W[0], choices: W,
      tip: { fr: 'Parmi des polygones équivalents, celui qui est régulier et a le plus de côtés a le plus petit périmètre (le disque est encore mieux).', en: 'Among polygons with the same area, the regular one with the most sides has the smallest perimeter (a disc is even better).' }, steps: [`→ ${W[0]}`], check: W[0] });
  }
  if (form === 'square') {
    const c = pick([4, 6, 8, 9, 10, 12]); let l, w; do { w = rnd(2, c - 1); l = (c * c) / w; } while (!Number.isInteger(l) || l === c);
    const q = Q('equifig', form, { text: `Un carré a la même aire qu’un rectangle ${l} × ${w}. Côté du carré ?`, textEn: `A square has the same area as a ${l} × ${w} rectangle. Side of the square?`, answer: c,
      tip: { fr: 'Figures équivalentes : même aire. Côté du carré = √aire.', en: 'Equivalent figures: same area. Side of the square = √area.' }, steps: [`${l} × ${w} = ${c * c}`, `√${c * c} = ${c}`], check: String(c) });
    return numQ(q, [(l + w) / 2, c * c, l - w, c + 1].filter(Number.isInteger), 1);
  }
  const [p1, p2, p3, e] = pick([[1, 2, 4, 2], [2, 4, 8, 4], [1, 8, 27, 6], [2, 2, 16, 4], [4, 2, 1, 2], [3, 9, 1, 3], [2, 8, 4, 4]]);
  const q = Q('equifig', 'cube', { text: `Un cube a le même volume qu’un prisme ${p1} × ${p2} × ${p3}. Arête du cube ?`, textEn: `A cube has the same volume as a ${p1} × ${p2} × ${p3} box. Edge of the cube?`, answer: e,
    tip: { fr: 'Solides équivalents : même volume. Arête du cube = ∛volume.', en: 'Equivalent solids: same volume. Edge of the cube = ∛volume.' }, steps: [`${p1} × ${p2} × ${p3} = ${e ** 3}`, `∛${e ** 3} = ${e}`], check: String(e) });
  return numQ(q, [(p1 + p2 + p3) / 3, e ** 3, e * e, e + 1].filter(Number.isInteger), 1);
}

// ── GÉOMÉTRIE ANALYTIQUE ET TRIGONOMÉTRIE ──────────────────────────────────
const TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10], [4, 3, 5], [12, 5, 13]];
export function analyticQuestion(year = 10, tier = 1, country = 'quebec', lang = 'fr') {
  const fr = lang === 'fr';
  const sep = country === 'france' && fr ? ' ; ' : ', ';
  const P = (x, y) => `(${sn(x)}${sep}${sn(y)})`;
  const form = pick(['dist', 'mid', 'slope', 'perp', 'line']);
  if (form === 'dist') {
    const [dx, dy, d] = pick(TRIPLES), x1 = rnd(-3, 2), y1 = rnd(-3, 2), sx = pick([1, -1]), sy = pick([1, -1]);
    const x2 = x1 + sx * dx, y2 = y1 + sy * dy;
    const q = Q('analytic', form, { text: `Distance entre ${P(x1, y1)} et ${P(x2, y2)} ?`, textEn: `Distance between ${P(x1, y1)} and ${P(x2, y2)}?`, answer: d,
      tip: { fr: 'd = √((x₂ − x₁)² + (y₂ − y₁)²) : c’est Pythagore.', en: 'd = √((x₂ − x₁)² + (y₂ − y₁)²): it is Pythagoras.' }, steps: [`Δx = ${dx}, Δy = ${dy}`, `√(${dx * dx} + ${dy * dy}) = √${d * d} = ${d}`], check: String(d) });
    return numQ(q, [dx + dy, d * d, Math.abs(dx - dy), d + 1], 1);
  }
  if (form === 'mid') {
    const x1 = rnd(-5, 5), y1 = rnd(-5, 5), x2 = x1 + 2 * rnd(-4, 4), y2 = y1 + 2 * rnd(1, 4);
    const ans = P((x1 + x2) / 2, (y1 + y2) / 2);
    return Q('analytic', form, { text: `Point milieu de ${P(x1, y1)} et ${P(x2, y2)} ?`, textEn: `Midpoint of ${P(x1, y1)} and ${P(x2, y2)}?`, answer: ans,
      choices: textChoices(ans, [P(x1 + x2, y1 + y2), P((x2 - x1) / 2, (y2 - y1) / 2), P((y1 + y2) / 2, (x1 + x2) / 2), P((x1 + x2) / 2 + 1, (y1 + y2) / 2)]),
      tip: { fr: 'Point milieu : la moyenne des x et la moyenne des y.', en: 'Midpoint: the average of the x’s and of the y’s.' }, steps: [`x = (${sn(x1)} + ${sn(x2)}) ÷ 2 = ${sn((x1 + x2) / 2)}`, `y = (${sn(y1)} + ${sn(y2)}) ÷ 2 = ${sn((y1 + y2) / 2)}`], check: ans });
  }
  const a = pick([2, 3, -2, -1, 1, 4, -3]), b = rnd(-4, 4);
  const x1 = rnd(-3, 1), x2 = x1 + rnd(1, 3), y1 = a * x1 + b, y2 = a * x2 + b;
  if (form === 'slope') {
    const q = Q('analytic', form, { text: `Pente de la droite qui passe par ${P(x1, y1)} et ${P(x2, y2)} ?`, textEn: `Slope of the line through ${P(x1, y1)} and ${P(x2, y2)}?`, answer: a,
      tip: { fr: 'Pente = (y₂ − y₁) ÷ (x₂ − x₁) : ce que y monte quand x avance de 1.', en: 'Slope = (y₂ − y₁) ÷ (x₂ − x₁): how much y rises when x goes 1 to the right.' }, steps: [`(${sn(y2)} − ${par(y1)}) ÷ (${sn(x2)} − ${par(x1)}) = ${sn(y2 - y1)} ÷ ${x2 - x1} = ${sn(a)}`], check: `a = ${sn(a)}` });
    return numQ(q, [-a, y2 - y1, x2 - x1 === 1 ? a + 1 : (x2 - x1) / (y2 - y1 || 1), a * 2].filter(v => Number.isInteger(v)));
  }
  if (form === 'perp') {
    const par2 = Math.random() < 0.4;
    const ans = par2 ? sn(a) : fstr(-1, a);
    return Q('analytic', form, { text: `Une droite a une pente de ${sn(a)}. Pente d’une droite ${par2 ? 'parallèle' : 'perpendiculaire'} ?`, textEn: `A line has a slope of ${sn(a)}. Slope of a ${par2 ? 'parallel' : 'perpendicular'} line?`, answer: ans,
      choices: textChoices(ans, [sn(-a), fstr(1, a), fstr(-1, a), sn(a), sn(a + 1)].filter(w => w !== ans)),
      tip: { fr: 'Parallèles : même pente. Perpendiculaires : pentes opposées et inverses (a et −1/a).', en: 'Parallel: same slope. Perpendicular: opposite reciprocals (a and −1/a).' }, steps: [par2 ? `→ ${ans}` : `−1 ÷ ${par(a)} = ${ans}`], check: ans });
  }
  const f = (m, c) => `y = ${m === 1 ? '' : m === -1 ? '−' : sn(m)}x${c ? ` ${c < 0 ? '−' : '+'} ${Math.abs(c)}` : ''}`;
  const ans = f(a, b);
  return Q('analytic', 'line', { text: `Équation de la droite qui passe par ${P(x1, y1)} et ${P(x2, y2)} ?`, textEn: `Equation of the line through ${P(x1, y1)} and ${P(x2, y2)}?`, answer: ans,
    choices: textChoices(ans, [f(-a, b), f(a, -b), f(a, b + 1), f(b || 1, a), f(a, y1)].filter(w => w !== ans)),
    tip: { fr: 'Trouve la pente a, puis b avec un des points : y = ax + b.', en: 'Find the slope a, then b with one of the points: y = ax + b.' }, steps: [`a = ${sn(y2 - y1)} ÷ ${x2 - x1} = ${sn(a)}`, `${sn(y1)} = ${sn(a)} × ${par(x1)} + b → b = ${sn(b)}`, `→ ${ans}`], check: ans, timeFactor: 1.5 });
}
export function trigQuestion(year = 10, tier = 1, country = 'quebec', lang = 'fr', track = 'both') {
  const t = clampT(tier), fr = lang === 'fr';
  const cosLaw = track === 'sn' || (track === 'both') || year >= 11;
  const heron = track !== 'sn';
  const forms = t === 0 ? ['exact', 'ratio'] : ['exact', 'ratio', 'side', 'sines', ...(cosLaw ? ['cosines'] : []), ...(heron ? ['heron'] : [])];
  const form = pick(forms);
  const TIP = { fr: 'SOH CAH TOA : sin = opposé ÷ hypoténuse, cos = adjacent ÷ hypoténuse, tan = opposé ÷ adjacent.', en: 'SOH CAH TOA: sin = opposite ÷ hypotenuse, cos = adjacent ÷ hypotenuse, tan = opposite ÷ adjacent.' };
  if (form === 'exact') {
    const [txt, ans, wr] = pick([['sin 30°', 0.5, [1, 0.866, 0.3]], ['cos 60°', 0.5, [0.866, 1, 0.6]], ['tan 45°', 1, [0.5, 0, 45]], ['sin 90°', 1, [0, 0.5, 90]], ['cos 0°', 1, [0, 0.5, -1]], ['cos 90°', 0, [1, 0.5, 90]]]);
    const q = Q('trig', form, { text: `${txt} = ?`, textEn: `${txt} = ?`, answer: ans, tip: TIP, steps: [`${txt} = ${dec(ans, fr)}`], check: `${txt} = ${dec(ans, fr)}` });
    return numQ(q, wr, -2, 100);
  }
  const [o, a, h] = pick(TRIPLES);
  if (form === 'ratio') {
    const fn = pick(['sin', 'cos', 'tan']);
    const ans = fn === 'sin' ? fstr(o, h) : fn === 'cos' ? fstr(a, h) : fstr(o, a);
    return Q('trig', form, { text: `Triangle rectangle : côté opposé à A = ${o}, adjacent = ${a}, hypoténuse = ${h}. ${fn} A = ?`, textEn: `Right triangle: side opposite A = ${o}, adjacent = ${a}, hypotenuse = ${h}. ${fn} A = ?`, answer: ans,
      choices: textChoices(ans, [fstr(o, h), fstr(a, h), fstr(o, a), fstr(a, o), fstr(h, o)].filter(w => w !== ans)), tip: TIP,
      steps: [fn === 'sin' ? `${o} ÷ ${h}` : fn === 'cos' ? `${a} ÷ ${h}` : `${o} ÷ ${a}`, `→ ${ans}`], check: ans, figure: { kind: 'trigTri', o, a, h } });
  }
  if (form === 'side') {
    const H = 2 * rnd(2, 10), ans = H / 2;
    const q = Q('trig', form, { text: `Triangle rectangle : hypoténuse ${H} cm, angle de 30°. Côté opposé à 30° ?`, textEn: `Right triangle: hypotenuse ${H} cm, a 30° angle. Side opposite 30°?`, answer: ans, tip: TIP,
      steps: [`sin 30° = opp ÷ ${H}`, `opp = ${H} × 0,5 = ${ans} cm`.replace(',', fr ? ',' : '.')], check: `${ans} cm` });
    return numQ(q, [H * 2, H, H - 5, ans + 2].filter(v => v > 0), 1);
  }
  if (form === 'sines') {
    const aSide = rnd(2, 9);
    const q = Q('trig', form, { text: `Triangle : A = 30°, a = ${aSide} cm, B = 90°. b = ? (loi des sinus)`, textEn: `Triangle: A = 30°, a = ${aSide} cm, B = 90°. b = ? (law of sines)`, answer: 2 * aSide,
      tip: { fr: 'Loi des sinus : a ÷ sin A = b ÷ sin B.', en: 'Law of sines: a ÷ sin A = b ÷ sin B.' }, steps: [`${aSide} ÷ 0,5 = b ÷ 1`.replace(',', fr ? ',' : '.'), `b = ${2 * aSide} cm`], check: `${2 * aSide} cm` });
    return numQ(q, [aSide / 2, aSide, aSide + 30, 3 * aSide].filter(Number.isInteger), 1);
  }
  if (form === 'cosines') {
    const [x, y, C, z] = pick([[8, 5, 60, 7], [8, 3, 60, 7], [5, 8, 60, 7], [15, 8, 60, 13], [3, 5, 120, 7], [5, 3, 120, 7], [7, 8, 120, 13]]);
    const q = Q('trig', form, { text: `Triangle : a = ${x}, b = ${y}, angle C = ${C}°. c = ? (loi des cosinus)`, textEn: `Triangle: a = ${x}, b = ${y}, angle C = ${C}°. c = ? (law of cosines)`, answer: z,
      tip: { fr: 'c² = a² + b² − 2ab cos C ; cos 60° = 0,5 et cos 120° = −0,5.', en: 'c² = a² + b² − 2ab cos C; cos 60° = 0.5 and cos 120° = −0.5.' },
      steps: [`c² = ${x * x} + ${y * y} − 2 × ${x} × ${y} × ${C === 60 ? dec(0.5, fr) : dec(-0.5, fr)}`, `c² = ${z * z} → c = ${z}`], check: String(z), timeFactor: 1.6 });
    return numQ(q, [x + y, Math.round(Math.sqrt(x * x + y * y)), Math.abs(x - y), z + 1].filter(v => v !== z && v > 0), 1);
  }
  const [p, qq, r, A] = pick([[3, 4, 5, 6], [5, 5, 6, 12], [5, 5, 8, 12], [13, 14, 15, 84], [6, 8, 10, 24], [10, 10, 12, 48]]);
  const s = (p + qq + r) / 2;
  const q = Q('trig', 'heron', { text: `Triangle de côtés ${p}, ${qq} et ${r}. Aire ? (formule de Héron)`, textEn: `Triangle with sides ${p}, ${qq} and ${r}. Area? (Heron’s formula)`, answer: A,
    tip: { fr: 'p = demi-périmètre ; aire = √(p(p − a)(p − b)(p − c)).', en: 's = half the perimeter; area = √(s(s − a)(s − b)(s − c)).' },
    steps: [`p = ${p + qq + r} ÷ 2 = ${s}`, `√(${s} × ${s - p} × ${s - qq} × ${s - r}) = √${A * A} = ${A}`], check: String(A), timeFactor: 1.6 });
  return numQ(q, [p * qq / 2, p + qq + r, s, A * 2].filter(v => Number.isInteger(v) && v !== A), 1);
}
export function halfplaneQuestion(year = 10, tier = 1, country = 'quebec', lang = 'fr') {
  const fr = lang === 'fr';
  const a = pick([1, 2, -1, -2, 3]), b = rnd(-2, 3), sym = pick(['>', '<', '≥', '≤']);
  const line = `${a === 1 ? '' : a === -1 ? '−' : sn(a)}x${b ? ` ${b < 0 ? '−' : '+'} ${Math.abs(b)}` : ''}`;
  if (Math.random() < 0.5) {
    const x = rnd(-2, 3), y = rnd(-4, 6), v = a * x + b;
    const W = fr ? ['dans la région', 'hors de la région', 'sur la frontière'] : ['in the region', 'outside the region', 'on the boundary'];
    const inside = sym === '>' ? y > v : sym === '<' ? y < v : sym === '≥' ? y >= v : y <= v;
    const ans = y === v ? W[2] : inside ? W[0] : W[1];
    return Q('halfplane', 'point', { text: `Le point (${sn(x)}, ${sn(y)}) et la région y ${sym} ${line} : le point est…`, textEn: `The point (${sn(x)}, ${sn(y)}) and the region y ${sym} ${line}: the point is…`, answer: ans, choices: W,
      tip: { fr: 'Remplace x et y par les coordonnées et vérifie si l’inégalité est vraie.', en: 'Put the coordinates in for x and y and check if the inequality is true.' },
      steps: [`${a} × ${par(x)} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${sn(v)}`, `${sn(y)} ${sym} ${sn(v)} ? → ${ans}`], check: ans });
  }
  const above = sym === '>' || sym === '≥', strict = sym === '>' || sym === '<';
  const ans = `y ${sym} ${line}`;
  const flip = { '>': '<', '<': '>', '≥': '≤', '≤': '≥' };
  const loose = { '>': '≥', '<': '≤', '≥': '>', '≤': '<' };
  return Q('halfplane', 'region', { text: 'Quelle inéquation correspond à la région colorée ?', textEn: 'Which inequality matches the coloured region?', answer: ans,
    choices: textChoices(ans, [`y ${flip[sym]} ${line}`, `y ${loose[sym]} ${line}`, `y ${flip[loose[sym]]} ${line}`]),
    tip: { fr: 'Région au-dessus : y > (ou ≥). Droite en pointillé : < ou >, la droite n’est pas comprise.', en: 'Region above: y > (or ≥). Dashed line: < or >, the line itself is not included.' }, steps: [`${above ? (fr ? 'au-dessus' : 'above') : (fr ? 'en dessous' : 'below')}, ${strict ? (fr ? 'pointillé' : 'dashed') : (fr ? 'trait plein' : 'solid')}`, `→ ${ans}`], check: ans,
    figure: { kind: 'halfplane', a, b, above, strict } });
}
export function trigcQuestion(year = 11, tier = 1, country = 'quebec', lang = 'fr') {
  const fr = lang === 'fr';
  const form = pick(['rad', 'deg', 'value', 'value', 'param', 'ident']);
  if (form === 'rad') {
    const [d, ans] = pick([[180, 'π'], [90, 'π/2'], [60, 'π/3'], [45, 'π/4'], [30, 'π/6'], [360, '2π'], [270, '3π/2'], [120, '2π/3']]);
    return Q('trigc', form, { text: `${d}° = ? rad`, textEn: `${d}° = ? rad`, answer: ans, choices: textChoices(ans, shuffle(['π', 'π/2', 'π/3', 'π/4', 'π/6', '2π', '3π/2', '2π/3'])),
      tip: { fr: '180° = π rad. Divise ou multiplie à partir de là.', en: '180° = π rad. Divide or multiply from there.' }, steps: [`${d}° × π/180 = ${ans}`], check: `${d}° = ${ans}` });
  }
  if (form === 'deg') {
    const [r, d] = pick([['π/3', 60], ['π/4', 45], ['π/6', 30], ['2π/3', 120], ['3π/4', 135], ['π/2', 90]]);
    const q = Q('trigc', form, { text: `${r} rad = ?°`, textEn: `${r} rad = ?°`, answer: d, tip: { fr: 'π rad = 180°.', en: 'π rad = 180°.' }, steps: [`${r} × 180/π = ${d}°`], check: `${d}°` });
    return numQ(q, [180 / d * 30, d / 2, d + 30, 180 - d].filter(v => Number.isInteger(v) && v > 0 && v !== d), 1, 360);
  }
  if (form === 'value') {
    const [txt, ans, angle] = pick([['sin(π/6)', '1/2', 30], ['cos(π/3)', '1/2', 60], ['sin(π/2)', '1', 90], ['cos(π)', '−1', 180], ['sin(3π/2)', '−1', 270], ['cos(π/6)', '√3/2', 30], ['sin(π/4)', '√2/2', 45], ['cos(0)', '1', 0], ['sin(π)', '0', 180]]);
    return Q('trigc', form, { text: `${txt} = ?`, textEn: `${txt} = ?`, answer: ans, choices: textChoices(ans, shuffle(['1/2', '−1/2', '√3/2', '√2/2', '1', '−1', '0'])),
      tip: { fr: 'Sur le cercle trigonométrique : cos = x du point, sin = y du point.', en: 'On the unit circle: cos = the point’s x, sin = the point’s y.' }, steps: [`${fr ? 'Point du cercle à' : 'Point on the circle at'} ${angle}°`, `→ ${ans}`], check: `${txt} = ${ans}`, figure: { kind: 'unitCircle', deg: angle } });
  }
  if (form === 'param') {
    const A = rnd(2, 5), B = pick([2, 4, 1]), askP = Math.random() < 0.5;
    const per = B === 1 ? '2π' : B === 2 ? 'π' : 'π/2';
    if (askP) return Q('trigc', form, { text: `y = ${A} sin(${B === 1 ? '' : B}x) : période ?`, textEn: `y = ${A} sin(${B === 1 ? '' : B}x): period?`, answer: per, choices: textChoices(per, ['2π', 'π', 'π/2', '4π', String(A)]),
      tip: { fr: 'Période = 2π ÷ |b|.', en: 'Period = 2π ÷ |b|.' }, steps: [`2π ÷ ${B} = ${per}`], check: per });
    const q = Q('trigc', form, { text: `y = ${A} sin(${B === 1 ? '' : B}x) : amplitude ?`, textEn: `y = ${A} sin(${B === 1 ? '' : B}x): amplitude?`, answer: A, tip: { fr: 'Amplitude = |a|, la hauteur de la vague à partir du milieu.', en: 'Amplitude = |a|, the height of the wave from the middle.' }, steps: [`|${A}| = ${A}`], check: String(A) });
    return numQ(q, [2 * A, B, A + B, 1].filter(v => v !== A), 1);
  }
  const [txt, ans, wr] = pick([['sin² x + cos² x = ?', '1', ['0', '2', 'tan² x']], ['tan x = ?', 'sin x ÷ cos x', ['cos x ÷ sin x', 'sin x × cos x', '1 ÷ sin x']], ['1 + tan² x = ?', 'sec² x', ['cos² x', 'csc² x', '1']]]);
  return Q('trigc', 'ident', { text: txt, textEn: txt, answer: ans, choices: textChoices(ans, wr), tip: { fr: 'Identité de base : sin² x + cos² x = 1 (Pythagore sur le cercle).', en: 'Basic identity: sin² x + cos² x = 1 (Pythagoras on the circle).' }, steps: [`→ ${ans}`], check: `${txt.replace(' = ?', '')} = ${ans}` });
}
export function vectorQuestion(year = 11, tier = 1, country = 'quebec', lang = 'fr') {
  const fr = lang === 'fr';
  const V = (x, y) => `(${sn(x)}, ${sn(y)})`;
  const form = pick(['comp', 'norm', 'sum', 'scalar', 'dot', 'perp']);
  if (form === 'comp') {
    const x1 = rnd(-3, 2), y1 = rnd(-3, 2), x2 = rnd(-2, 4), y2 = rnd(-2, 4); if (x1 === x2 && y1 === y2) return vectorQuestion(year, tier, country, lang);
    const ans = V(x2 - x1, y2 - y1);
    return Q('vector', form, { text: `A${V(x1, y1)}, B${V(x2, y2)}. Composantes du vecteur AB ?`, textEn: `A${V(x1, y1)}, B${V(x2, y2)}. Components of vector AB?`, answer: ans,
      choices: textChoices(ans, [V(x1 - x2, y1 - y2), V(x2 + x1, y2 + y1), V(y2 - y1, x2 - x1), V(x2 - x1 + 1, y2 - y1)]), tip: { fr: 'AB = (x de B − x de A, y de B − y de A).', en: 'AB = (B’s x − A’s x, B’s y − A’s y).' },
      steps: [`(${sn(x2)} − ${par(x1)}, ${sn(y2)} − ${par(y1)})`, `→ ${ans}`], check: ans, figure: { kind: 'vec', x1, y1, x2, y2 } });
  }
  if (form === 'norm') {
    const [a, b, c] = pick(TRIPLES), sx = pick([1, -1]), sy = pick([1, -1]);
    const q = Q('vector', form, { text: `Norme de ${V(sx * a, sy * b)} ?`, textEn: `Magnitude of ${V(sx * a, sy * b)}?`, answer: c, tip: { fr: '‖(a, b)‖ = √(a² + b²).', en: '‖(a, b)‖ = √(a² + b²).' }, steps: [`√(${a * a} + ${b * b}) = ${c}`], check: String(c) });
    return numQ(q, [a + b, c * c, Math.abs(a - b), c + 1], 1);
  }
  const nz = () => rnd(1, 5) * pick([1, 1, -1]);
  const a = [nz(), rnd(-4, 5)], b = [rnd(-4, 5), nz()];
  if (form === 'sum') { const ans = V(a[0] + b[0], a[1] + b[1]); return Q('vector', form, { text: `${V(...a)} + ${V(...b)} = ?`, textEn: `${V(...a)} + ${V(...b)} = ?`, answer: ans, choices: textChoices(ans, [V(a[0] - b[0], a[1] - b[1]), V(a[0] * b[0], a[1] * b[1]), V(a[0] + b[1], a[1] + b[0]), V(a[0] + b[0] + 1, a[1] + b[1])]), tip: { fr: 'On additionne les x ensemble et les y ensemble.', en: 'Add the x’s together and the y’s together.' }, steps: [`(${sn(a[0])} + ${par(b[0])}, ${sn(a[1])} + ${par(b[1])})`, `→ ${ans}`], check: ans }); }
  if (form === 'scalar') { const k = pick([2, 3, -2]); const ans = V(k * a[0], k * a[1]); return Q('vector', form, { text: `${sn(k)} × ${V(...a)} = ?`, textEn: `${sn(k)} × ${V(...a)} = ?`, answer: ans, choices: textChoices(ans, [V(k * a[0], a[1]), V(a[0] + k, a[1] + k), V(-k * a[0], -k * a[1]), V(k * a[0], k * a[1] + 1)]), tip: { fr: 'On multiplie chaque composante.', en: 'Multiply each component.' }, steps: [`(${sn(k)} × ${par(a[0])}, ${sn(k)} × ${par(a[1])})`, `→ ${ans}`], check: ans }); }
  if (form === 'perp') {
    const p = [rnd(1, 4), rnd(1, 4)], q2 = Math.random() < 0.5 ? [-p[1] * 2, p[0] * 2] : [p[1], p[0] + 1];
    const d = p[0] * q2[0] + p[1] * q2[1];
    const W = fr ? ['perpendiculaires', 'parallèles', 'ni l’un ni l’autre'] : ['perpendicular', 'parallel', 'neither'];
    const ans = d === 0 ? W[0] : p[0] * q2[1] === p[1] * q2[0] ? W[1] : W[2];
    return Q('vector', form, { text: `${V(...p)} et ${V(...q2)} sont…`, textEn: `${V(...p)} and ${V(...q2)} are…`, answer: ans, choices: W, tip: { fr: 'Produit scalaire nul : perpendiculaires.', en: 'Dot product 0: perpendicular.' }, steps: [`${p[0]} × ${par(q2[0])} + ${p[1]} × ${par(q2[1])} = ${sn(d)}`, `→ ${ans}`], check: ans });
  }
  const d = a[0] * b[0] + a[1] * b[1];
  const q = Q('vector', 'dot', { text: `${V(...a)} · ${V(...b)} = ?`, textEn: `${V(...a)} · ${V(...b)} = ?`, answer: d, tip: { fr: 'Produit scalaire : x × x′ + y × y′.', en: 'Dot product: x × x′ + y × y′.' }, steps: [`${sn(a[0])} × ${par(b[0])} + ${sn(a[1])} × ${par(b[1])} = ${sn(d)}`], check: String(d) });
  return numQ(q, [a[0] * b[1] + a[1] * b[0], a[0] + b[0] + a[1] + b[1], -d, d + 1]);
}
export function conicQuestion(year = 11, tier = 1, country = 'quebec', lang = 'fr') {
  const fr = lang === 'fr';
  const N = fr ? ['cercle', 'ellipse', 'hyperbole', 'parabole'] : ['circle', 'ellipse', 'hyperbola', 'parabola'];
  if (Math.random() < 0.3) {
    const r = rnd(2, 9);
    const q = Q('conic', 'radius', { text: `x² + y² = ${r * r} : rayon du cercle ?`, textEn: `x² + y² = ${r * r}: radius of the circle?`, answer: r, tip: { fr: 'x² + y² = r² : cercle centré à l’origine, de rayon r.', en: 'x² + y² = r²: circle centred at the origin, radius r.' }, steps: [`r² = ${r * r} → r = ${r}`], check: String(r) });
    return numQ(q, [r * r, r * 2, r * r / 2].filter(Number.isInteger), 1);
  }
  const a = rnd(2, 5), b = rnd(2, 5);
  const [eq, i] = pick([[`x² + y² = ${a * a}`, 0], [`x²/${a * a} + y²/${(a + 1) * (a + 1)} = 1`, 1], [`x²/${a * a} − y²/${b * b} = 1`, 2], [`y = ${pick([2, 3, '½'])}x²`, 3], [`y² = ${4 * a}x`, 3]]);
  return Q('conic', 'name', { text: `${eq} est l’équation d’une…`, textEn: `${eq} is the equation of a…`, answer: N[i], choices: N,
    tip: { fr: 'x² + y² = r² : cercle. Deux carrés avec + (dénominateurs différents) : ellipse. Avec − : hyperbole. Un seul carré : parabole.', en: 'x² + y² = r²: circle. Two squares with + (different denominators): ellipse. With −: hyperbola. Only one square: parabola.' },
    steps: [`→ ${N[i]}`], check: N[i], figure: { kind: 'conic', c: i, a, b: i === 1 ? a + 1 : b } });
}

// ── FINANCES ET GRAPHES (CST 5) ────────────────────────────────────────────
export function interestQuestion(year = 11, tier = 1, country = 'quebec', lang = 'fr') {
  const fr = lang === 'fr';
  const M = v => money(v, country, fr);
  const form = pick(['simpleI', 'simpleT', 'comp']);
  if (form === 'comp') {
    const [C, r, n] = pick([[1000, 10, 2], [2000, 5, 2], [1000, 20, 2], [500, 10, 3], [10000, 10, 2], [1000, 50, 2]]);
    const A = Number((C * (1 + r / 100) ** n).toFixed(2));
    const q = Q('interest', form, { text: `${M(C)} placés à ${r} % par année, intérêt composé, pendant ${n} ans. Montant final ?`, textEn: `${M(C)} invested at ${r}% per year, compound interest, for ${n} years. Final amount?`, answer: A,
      tip: { fr: 'Intérêt composé : C × (1 + i)ⁿ — l’intérêt gagne aussi de l’intérêt.', en: 'Compound interest: C × (1 + i)ⁿ — the interest also earns interest.' },
      steps: [`${C} × ${dec(1 + r / 100, fr)}${sup(n)}`, `= ${dec(A, fr)}`], check: M(A), timeFactor: 1.6 });
    return numQ(q, [C + (C * r * n) / 100, C * (1 + r / 100) * n, A - C, Number((A * (1 + r / 100)).toFixed(2))].filter(v => v !== A), 0);
  }
  const C = pick([500, 1000, 2000, 1500, 800]), r = pick([2, 3, 4, 5, 10]), n = rnd(2, 5), I = (C * r * n) / 100;
  if (form === 'simpleI') {
    const q = Q('interest', form, { text: `${M(C)} à ${r} % d’intérêt simple par année, pendant ${n} ans. Intérêts gagnés ?`, textEn: `${M(C)} at ${r}% simple interest per year, for ${n} years. Interest earned?`, answer: I,
      tip: { fr: 'Intérêt simple : I = C × i × t.', en: 'Simple interest: I = P × r × t.' }, steps: [`${C} × ${r}/100 × ${n} = ${I}`], check: M(I) });
    return numQ(q, [C + I, (C * r) / 100, C * r * n, I * 2], 0);
  }
  const q = Q('interest', form, { text: `${M(C)} à ${r} % d’intérêt simple, ${n} ans. Montant final ?`, textEn: `${M(C)} at ${r}% simple interest, ${n} years. Final amount?`, answer: C + I,
    tip: { fr: 'Montant final = capital + intérêts (C + C × i × t).', en: 'Final amount = principal + interest (P + P × r × t).' }, steps: [`${C} × ${r}/100 × ${n} = ${I}`, `${C} + ${I} = ${C + I}`], check: M(C + I) });
  return numQ(q, [I, C + (C * r) / 100, Number((C * (1 + r / 100) ** n).toFixed(2)), C + I * 2].filter(v => v !== C + I), 0);
}
// Small weighted graphs: shortest path, degree, Euler.
const GRAPHS = [
  { p: { A: [20, 50], B: [80, 15], C: [80, 85], D: [150, 30], E: [200, 70] }, e: [['A', 'B'], ['A', 'C'], ['B', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'E']] },
  { p: { A: [20, 30], B: [100, 15], C: [40, 90], D: [120, 70], E: [200, 40] }, e: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['B', 'E'], ['D', 'E']] },
  { p: { A: [20, 55], B: [70, 15], C: [70, 95], D: [140, 55], E: [205, 55] }, e: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['D', 'E'], ['B', 'C']] },
];
export function graphQuestion(year = 11, tier = 1, country = 'quebec', lang = 'fr') {
  const fr = lang === 'fr';
  const g = pick(GRAPHS), w = g.e.map(() => rnd(2, 9));
  const form = pick(['short', 'short', 'degree', 'euler']);
  const edges = g.e.map((e, i) => [...e, w[i]]);
  if (form === 'degree') {
    const v = pick(Object.keys(g.p)), d = g.e.filter(e => e.includes(v)).length;
    const q = Q('graph', form, { text: `Degré du sommet ${v} ?`, textEn: `Degree of vertex ${v}?`, answer: d, tip: { fr: 'Degré : le nombre d’arêtes qui touchent le sommet.', en: 'Degree: the number of edges touching the vertex.' }, steps: [`${g.e.filter(e => e.includes(v)).map(e => e.join('')).join(', ')} → ${d}`], check: String(d),
      figure: { kind: 'network', g, w: null } });
    return numQ(q, [d + 1, d - 1, g.e.length, 2].filter(x => x > 0 && x !== d), 1);
  }
  if (form === 'euler') {
    const deg = Object.keys(g.p).map(v => g.e.filter(e => e.includes(v)).length), odd = deg.filter(d => d % 2).length;
    const W = fr ? ['un circuit eulérien', 'une chaîne eulérienne seulement', 'aucun des deux'] : ['an Euler circuit', 'an Euler path only', 'neither'];
    const ans = odd === 0 ? W[0] : odd === 2 ? W[1] : W[2];
    return Q('graph', form, { text: 'Ce graphe a…', textEn: 'This graph has…', answer: ans, choices: W,
      tip: { fr: 'Tous les degrés pairs : circuit eulérien. Exactement 2 impairs : chaîne eulérienne.', en: 'All degrees even: Euler circuit. Exactly 2 odd: Euler path.' }, steps: [`${fr ? 'Degrés' : 'Degrees'} : ${Object.keys(g.p).map((v, i) => `${v}${deg[i]}`).join(' ')}`, `→ ${ans}`], check: ans, figure: { kind: 'network', g, w: null } });
  }
  // shortest path A → E (Dijkstra)
  const dist = { A: 0 }, done = new Set();
  while (done.size < 5) {
    const u = Object.keys(dist).filter(k => !done.has(k)).sort((x, y) => dist[x] - dist[y])[0];
    if (!u) break; done.add(u);
    for (const [x, y, c] of edges) { const v = x === u ? y : y === u ? x : null; if (v && !done.has(v) && (dist[v] === undefined || dist[u] + c < dist[v])) dist[v] = dist[u] + c; }
  }
  const ans = dist.E;
  const q = Q('graph', 'short', { text: 'Chemin le plus court de A à E ? (longueur)', textEn: 'Shortest path from A to E? (length)', answer: ans,
    tip: { fr: 'Essaie les chemins possibles et additionne les poids ; garde le plus petit.', en: 'Try the possible paths and add the weights; keep the smallest.' }, steps: [`${fr ? 'Plus court' : 'Shortest'} : ${ans}`], check: String(ans),
    figure: { kind: 'network', g, w }, timeFactor: 1.7 });
  return numQ(q, [ans + 1, ans + 2, ans - 1, w.reduce((s, x) => s + x, 0) / 2].filter(v => Number.isInteger(v) && v > 0 && v !== ans), 1);
}
