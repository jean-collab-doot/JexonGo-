// Primary school notions of the Québec program (plan 2026-11-30), from
// 1re année / CP / Grade 1 to 6e année / Grade 6. Same question shape as
// game/challenges.js: text / textEn, answer, choices (the answer and typical
// mistakes), tip, steps / stepsEn, check and the figure (game/figures.js).
// `tier` is the step inside the school year (0 easy, 1 medium, 2 hard).
//   place   Lire et comparer les nombres (Nombres)
//   groups  Groupes et partages (Les 4 opérations)
//   pic     Fraction d'une figure (Fractions)
//   solids, shapes, pattern, locate (Géométrie)
//   time, temp, ruler (Mesures)
//   chart   Tableaux et diagrammes (Statistiques)
import { mistakeChoices } from './tips.js';

const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = list => list[rnd(0, list.length - 1)];
const shuffle = list => [...list].sort(() => Math.random() - 0.5);
const clampT = t => Math.max(0, Math.min(2, t));
// 45302 → "45 302" (FR, no line break inside) / "45,302" (EN)
const nf = (n, fr) => {
  const s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, fr ? ' ' : ',');
  return n < 0 ? `−${s}` : s;
};
const sn = n => (n < 0 ? `−${-n}` : String(n));
// The answer and wrong choices (strings), all different, in random order.
function textChoices(answer, cands, max = 4) {
  const set = [answer];
  for (const c of cands) if (set.length < max && c !== null && c !== undefined && c !== '' && !set.includes(c)) set.push(c);
  return shuffle(set);
}
const isQc = country => country !== 'france' && country !== 'usa' && country !== 'other';

// ── NOMBRES : lire et comparer ─────────────────────────────────────────────
// 1re: tens and ones up to 100; 2e: up to 1 000; 3e: 10 000; 4e: 100 000;
// 5e-6e: 1 000 000 (and rounding to the ten thousand).
const PLACE_TIP = {
  fr: 'Chaque chiffre vaut selon sa place : unités, dizaines, centaines, unités de mille…',
  en: 'Each digit is worth something by its place: ones, tens, hundreds, thousands…',
};
const placeNames = (country, fr) => (fr
  ? (country === 'france' ? ['unités', 'dizaines', 'centaines', 'milliers', 'dizaines de milliers', 'centaines de milliers']
    : ['unités', 'dizaines', 'centaines', 'unités de mille', 'dizaines de mille', 'centaines de mille'])
  : ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands']);
const digitsOf = n => String(n).split('').map(Number);

export function placeQuestion(year = 1, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier);
  const D = Math.max(2, Math.min(6, year <= 1 ? 2 : year === 2 ? 3 : year === 3 ? 4 : year === 4 ? 5 : 6) - (t === 0 && year >= 3 ? 1 : 0));
  const forms = year <= 1 ? ['build', 'biggest', 'more'] : year === 2 ? ['build', 'digit', 'biggest', 'more']
    : year <= 4 ? ['digit', 'biggest', 'expanded', 'more'] : ['digit', 'biggest', 'expanded', 'more', 'round'];
  const form = pick(forms);
  const names = placeNames(country, true), namesEn = placeNames(country, false);
  let n = rnd(10 ** (D - 1), 10 ** D - 1);
  if (form === 'more' && D === 2) n = rnd(10, 89);   // stays under 100 in 1re année
  const show = (v, fr) => nf(v, fr);
  const asText = D >= 4;   // big numbers shown spaced (string answers)
  const out = v => (asText ? show(v, lang === 'fr') : v);
  const base = { op: 'place', form, a: 0, b: 0, tip: PLACE_TIP };
  if (form === 'build') {
    const ds = digitsOf(n), L = ds.length;
    const sing = w => w.replace(/^(\S+)s(?=\s|$)/, '$1');
    const partsFr = ds.map((d, i) => `${d} ${d > 1 ? names[L - 1 - i] : sing(names[L - 1 - i])}`);
    const partsEn = ds.map((d, i) => `${d} ${d === 1 ? namesEn[L - 1 - i].replace(/s$/, '') : namesEn[L - 1 - i]}`);
    const join = (p, w) => (p.length > 1 ? `${p.slice(0, -1).join(', ')} ${w} ${p[p.length - 1]}` : p[0]);
    const q = { ...base, text: `${join(partsFr, 'et')} = ?`, textEn: `${join(partsEn, 'and')} = ?`, answer: n,
      steps: ds.map((d, i) => `${d} ${names[L - 1 - i]} = ${d * 10 ** (L - 1 - i)}`).concat([`= ${n}`]),
      stepsEn: ds.map((d, i) => `${d} ${namesEn[L - 1 - i]} = ${d * 10 ** (L - 1 - i)}`).concat([`= ${n}`]), check: String(n) };
    const rev = Number([...ds].reverse().join(''));
    q.choices = mistakeChoices(q, { low: 1, high: 10 ** L, mistakes: [rev, ds.reduce((s, d) => s + d, 0), L === 2 ? ds[0] * 100 + ds[1] : ds[0] * 100 + ds[2], n + 10] });
    return q;
  }
  if (form === 'digit') {
    // distinct digits so each choice is a different digit
    for (let i = 0; i < 40 && new Set(digitsOf(n)).size < D; i++) n = rnd(10 ** (D - 1), 10 ** D - 1);
    const ds = digitsOf(n), p = rnd(0, D - 1), ans = ds[D - 1 - p];
    const q = { ...base, text: `Dans ${show(n, true)}, quel est le chiffre des ${names[p]} ?`, textEn: `In ${show(n, false)}, what is the ${namesEn[p]} digit?`,
      answer: ans, steps: [`${show(n, true)} : ${ds.map((d, i) => `${d} ${names[D - 1 - i]}`).join(', ')}`, `→ ${ans}`],
      stepsEn: [`${show(n, false)}: ${ds.map((d, i) => `${d} ${namesEn[D - 1 - i]}`).join(', ')}`, `→ ${ans}`], check: String(ans) };
    q.choices = mistakeChoices(q, { low: 0, high: 9, mistakes: shuffle(ds.filter(d => d !== ans)) });
    return q;
  }
  if (form === 'biggest') {
    const smallest = t === 2 && Math.random() < 0.5;
    const cands = new Set([n]);
    for (let i = 0; i < 60 && cands.size < 4; i++) {
      const ds = digitsOf(n);
      let c;
      if (Math.random() < 0.6) { const j = rnd(0, D - 2); [ds[j], ds[j + 1]] = [ds[j + 1], ds[j]]; c = Number(ds.join('')); }
      else c = n + pick([-1, 1]) * 10 ** rnd(0, D - 1);
      if (c >= 10 ** (D - 1) && c < 10 ** D) cands.add(c);
    }
    const list = [...cands];
    const ans = smallest ? Math.min(...list) : Math.max(...list);
    const fr = lang === 'fr';
    return { ...base, text: smallest ? 'Quel est le plus petit nombre ?' : 'Quel est le plus grand nombre ?', textEn: smallest ? 'Which is the smallest number?' : 'Which is the biggest number?',
      answer: show(ans, fr), choices: shuffle(list.map(v => show(v, fr))),
      steps: [`${fr ? 'On compare chiffre par chiffre, de la gauche' : 'Compare digit by digit, from the left'}`, `→ ${show(ans, fr)}`],
      stepsEn: ['Compare digit by digit, from the left', `→ ${show(ans, false)}`], check: show(ans, fr) };
  }
  if (form === 'expanded') {
    // at least one 0 inside the number (the classic trap)
    for (let i = 0; i < 40 && !(t >= 1 ? digitsOf(n).slice(1).includes(0) : true); i++) n = rnd(10 ** (D - 1), 10 ** D - 1);
    const ds = digitsOf(n);
    const terms = ds.map((d, i) => d * 10 ** (D - 1 - i)).filter(Boolean);
    const squeezed = Number(ds.filter(d => d).join(''));
    const q = { ...base, text: `${terms.map(v => show(v, true)).join(' + ')} = ?`, textEn: `${terms.map(v => show(v, false)).join(' + ')} = ?`,
      answer: out(n), steps: [terms.map(v => show(v, true)).join(' + '), `= ${show(n, true)}`], stepsEn: [terms.map(v => show(v, false)).join(' + '), `= ${show(n, false)}`], check: show(n, lang === 'fr') };
    const wrong = [squeezed, n + 10 ** rnd(0, D - 2) * 9, Number([...ds.slice(0, -1), ds[D - 1] ? 0 : 1].join('')), n * 10, Math.floor(n / 10)];
    q.choices = asText ? textChoices(q.answer, wrong.filter(v => v !== n && v > 0).map(v => show(v, lang === 'fr')))
      : mistakeChoices({ answer: n }, { low: 1, high: 10 ** D, mistakes: wrong });
    return q;
  }
  if (form === 'more') {
    const p = rnd(year <= 1 ? 0 : 1, Math.max(1, D - 2)), k = 10 ** p;
    const less = t === 2 && Math.random() < 0.5;
    if (less) n = Math.max(n, k + 10 ** (D - 1));
    const ans = less ? n - k : n + k;
    const q = { ...base, text: `${show(k, true)} de ${less ? 'moins' : 'plus'} que ${show(n, true)} ?`, textEn: `${show(k, false)} ${less ? 'less' : 'more'} than ${show(n, false)}?`,
      answer: out(ans), steps: [`${show(n, true)} ${less ? '−' : '+'} ${show(k, true)} = ${show(ans, true)}`], stepsEn: [`${show(n, false)} ${less ? '−' : '+'} ${show(k, false)} = ${show(ans, false)}`], check: show(ans, lang === 'fr') };
    const wrong = [less ? n - k / 10 : n + k / 10, less ? n - k * 10 : n + k * 10, less ? n + k : n - k, less ? n - 1 : n + 1].filter(v => Number.isInteger(v) && v > 0 && v !== ans);
    q.choices = asText ? textChoices(q.answer, wrong.map(v => show(v, lang === 'fr'))) : mistakeChoices({ answer: ans }, { low: 0, high: 10 ** (D + 1), mistakes: wrong });
    return q;
  }
  // round: to the thousand (tier 0), ten thousand (1), hundred thousand (2)
  const p = [3, 4, 5][t], U = 10 ** p;
  n = rnd(10 ** 5, 10 ** 6 - 1);
  if (n % U === 0) n += 10 ** (p - 1) * 3;
  const next = Math.floor(n / (U / 10)) % 10, lower = Math.floor(n / U) * U, ans = next >= 5 ? lower + U : lower;
  const fr = lang === 'fr';
  const where = { 3: ['au millier près', 'to the nearest thousand'], 4: [country === 'france' ? 'à la dizaine de milliers près' : 'à la dizaine de mille près', 'to the nearest ten thousand'],
    5: [country === 'france' ? 'à la centaine de milliers près' : 'à la centaine de mille près', 'to the nearest hundred thousand'] }[p];
  const wrong = [ans === lower ? lower + U : lower, Math.floor(n / (U / 10)) * (U / 10), Math.round(n / (U * 10)) * U * 10 || U * 10, ans + U, ans - U, ans + 2 * U]
    .filter(v => v > 0 && v <= 10 ** 6);
  return { ...base, form: 'round', text: `${show(n, true)} arrondi ${where[0]} ?`, textEn: `${show(n, false)} rounded ${where[1]}?`,
    answer: show(ans, fr), choices: textChoices(show(ans, fr), wrong.filter(v => v !== ans).map(v => show(v, fr))),
    tip: { fr: 'Regarde le chiffre juste après : de 0 à 4, on garde ; de 5 à 9, on monte.', en: 'Look at the next digit: 0 to 4, keep it; 5 to 9, round up.' },
    steps: [`${show(n, true)} : le chiffre suivant est ${next}`, `→ ${show(ans, true)}`], stepsEn: [`${show(n, false)}: the next digit is ${next}`, `→ ${show(ans, false)}`], check: show(ans, fr) };
}

// ── GROUPES ET PARTAGES ────────────────────────────────────────────────────
// 2e année: the meaning of × and ÷ with drawn groups (no tables yet).
const GROUPS_TIP = {
  fr: '3 groupes de 4, c’est 4 + 4 + 4 = 3 × 4. Partager, c’est faire des groupes égaux.',
  en: '3 groups of 4 is 4 + 4 + 4 = 3 × 4. Sharing means making equal groups.',
};
export function groupsQuestion(year = 2, tier = 1) {
  const t = clampT(tier);
  const small = year <= 2;
  const gMax = small ? [3, 4, 5][t] : [5, 6, 8][t], nMax = small ? [4, 5, 5][t] : [6, 9, 10][t];
  const g = rnd(2, gMax), n = rnd(2, nMax), total = g * n;
  const forms = small ? (t === 0 ? ['times', 'times', 'add'] : ['times', 'share', 'add']) : ['times', 'share'];
  const form = pick(forms);
  const fig = total <= 30 ? { kind: 'groups', g, n, share: form === 'share' } : null;
  const base = { op: 'groups', form, a: 0, b: 0, tip: GROUPS_TIP, figure: fig || undefined };
  if (form === 'share') {
    const q = { ...base, text: `${total} avions en ${g} groupes égaux : combien dans chaque groupe ?`, textEn: `${total} planes in ${g} equal groups: how many in each group?`,
      answer: n, steps: [`${total} ÷ ${g} = ${n}`, `${g} × ${n} = ${total}`], check: `${g} × ${n} = ${total}` };
    q.choices = mistakeChoices(q, { low: 1, high: 100, mistakes: [g, total - g, n + 1, n - 1] });
    return q;
  }
  if (form === 'add') {
    const q = { ...base, figure: undefined, text: `${Array(g).fill(n).join(' + ')} = ? × ${n}`, textEn: `${Array(g).fill(n).join(' + ')} = ? × ${n}`,
      answer: g, steps: [`${g} fois ${n}`, `${Array(g).fill(n).join(' + ')} = ${g} × ${n} = ${total}`], stepsEn: [`${g} times ${n}`, `${Array(g).fill(n).join(' + ')} = ${g} × ${n} = ${total}`], check: `${g} × ${n} = ${total}` };
    q.choices = mistakeChoices(q, { low: 1, high: 20, mistakes: [total, n, g + 1, g - 1] });
    return q;
  }
  const q = { ...base, text: `${g} groupes de ${n} avions : combien d’avions en tout ?`, textEn: `${g} groups of ${n} planes: how many planes in all?`,
    answer: total, steps: [`${Array(g).fill(n).join(' + ')} = ${total}`, `${g} × ${n} = ${total}`], check: `${g} × ${n} = ${total}` };
  q.choices = mistakeChoices(q, { low: 1, high: 200, mistakes: [g + n, total + n, total - n, g * (n + 1)] });
  return q;
}

// ── FRACTION D'UNE FIGURE ──────────────────────────────────────────────────
// 2e année: ½, ⅓, ¼ (and ¾, ⅔); 3e-4e: up to tenths, more or less than ½;
// 5e-6e: the equal (simplified) fraction of a grid.
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const fstr = (n, d) => `${n}/${d}`;
const simp = (n, d) => { const g = gcd(n, d); return fstr(n / g, d / g); };
const fval = s => { const [n, d] = s.split('/').map(Number); return n / d; };
// Wrong fractions until there are enough choices: close values, never one
// worth the same as the answer, always less than 1.
function fillFractions(ans, list, d) {
  const out = [...list];
  for (const dd of [d, d + 1, d - 1, d * 2, 4, 5, 6, 8, 3, 10]) for (let nn = 1; nn < dd && out.length < 6; nn++) {
    const w = fstr(nn, dd);
    if (gcd(nn, dd) === 1 && w !== ans && !out.includes(w) && Math.abs(fval(w) - fval(ans)) > 1e-9) out.push(w);
  }
  return out;
}
const PIC_TIP = {
  fr: 'Le bas de la fraction : en combien de parts égales on a coupé. Le haut : combien sont coloriées.',
  en: 'The bottom number: how many equal parts. The top number: how many are coloured.',
};
export function fracPicQuestion(year = 2, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier);
  const fr = lang === 'fr';
  if (year >= 3 && year <= 4 && t >= 1 && Math.random() < 0.4) {
    // more or less than one half
    const d = pick([4, 5, 6, 8, 10]);
    let n = rnd(1, d - 1);
    const W = fr ? ['plus petit que ½', 'égal à ½', 'plus grand que ½'] : ['less than ½', 'equal to ½', 'more than ½'];
    const ans = 2 * n < d ? W[0] : 2 * n === d ? W[1] : W[2];
    return { op: 'pic', form: 'half', a: 0, b: 0, tip: { fr: 'La moitié de la figure, c’est la moitié des parts.', en: 'Half the shape is half of the parts.' },
      text: 'La partie coloriée est…', textEn: 'The coloured part is…', answer: ans, choices: W,
      steps: [`${n}/${d} ; ${fr ? 'la moitié de' : 'half of'} ${d} = ${d / 2}`, `→ ${ans}`], stepsEn: [`${n}/${d}; half of ${d} = ${d / 2}`, `→ ${ans}`], check: ans,
      figure: { kind: 'fracPic', shape: pick(['bar', 'pie']), d, n } };
  }
  if (year >= 5 && t >= 1 && Math.random() < 0.5) {
    // equal fraction of a grid (6/8 → 3/4)
    let d, n;
    do { d = pick([4, 6, 8, 9, 10, 12]); n = rnd(1, d - 1); } while (gcd(n, d) === 1);
    const ans = simp(n, d);
    const wrong = [simp(d - n, d), n < d - n ? simp(n, d - n) : null, fstr(n / gcd(n, d), d), fstr(n, d / gcd(n, d) + 1), fstr(1, d / gcd(n, d))]
      .filter(w => w && fval(w) < 1 && fval(w) > 0 && Math.abs(fval(w) - fval(ans)) > 1e-9);
    return { op: 'pic', form: 'equiv', a: 0, b: 0, tip: { fr: 'Divise le haut et le bas par le même nombre.', en: 'Divide the top and the bottom by the same number.' },
      text: 'Quelle fraction est égale à la partie coloriée ?', textEn: 'Which fraction equals the coloured part?', answer: ans, choices: textChoices(ans, fillFractions(ans, wrong, d / gcd(n, d))),
      steps: [`${n}/${d}`, `${n} ÷ ${gcd(n, d)} = ${n / gcd(n, d)}, ${d} ÷ ${gcd(n, d)} = ${d / gcd(n, d)}`, `→ ${ans}`],
      stepsEn: [`${n}/${d}`, `${n} ÷ ${gcd(n, d)} = ${n / gcd(n, d)}, ${d} ÷ ${gcd(n, d)} = ${d / gcd(n, d)}`, `→ ${ans}`], check: `${n}/${d} = ${ans}`,
      figure: { kind: 'fracPic', shape: 'grid', d, n } };
  }
  let d, n;
  if (year <= 2) { [n, d] = pick(t === 0 ? [[1, 2], [1, 4], [1, 3]] : t === 1 ? [[1, 2], [1, 3], [1, 4], [3, 4]] : [[1, 3], [2, 3], [1, 4], [3, 4]]); }
  else { do { d = pick(year <= 4 ? [2, 3, 4, 5, 6, 8, 10] : [3, 4, 5, 6, 8, 9, 10, 12]); n = rnd(1, d - 1); } while (gcd(n, d) !== 1); }
  const ans = fstr(n, d);
  const pool = year <= 2 ? ['1/2', '1/3', '1/4', '3/4', '2/3'] : [];
  const wrong = [fstr(d - n, d), n < d - n ? fstr(n, d - n) : null, fstr(n, d + 1), fstr(1, d), fstr(n + 1, d), ...shuffle(pool)]
    .filter(w => w && fval(w) < 1 && fval(w) > 0 && w !== ans && Math.abs(fval(w) - fval(ans)) > 1e-9 && gcd(...w.split('/').map(Number)) === 1);
  const shape = d === 9 || d === 12 ? 'grid' : pick(year <= 2 ? ['pie', 'bar'] : ['pie', 'bar', ...(GRIDS.includes(d) ? ['grid'] : [])]);
  return { op: 'pic', form: 'read', a: 0, b: 0, tip: PIC_TIP, text: 'Quelle fraction de la figure est coloriée ?', textEn: 'What fraction of the shape is coloured?',
    answer: ans, choices: textChoices(ans, year <= 2 ? wrong : fillFractions(ans, wrong, d)),
    steps: [`${d} ${fr ? 'parts égales' : 'equal parts'}, ${n} ${fr ? (n > 1 ? 'coloriées' : 'coloriée') : 'coloured'}`, `→ ${ans}`],
    stepsEn: [`${d} equal parts, ${n} coloured`, `→ ${ans}`], check: ans, figure: { kind: 'fracPic', shape, d, n } };
}
const GRIDS = [4, 6, 8, 9, 10, 12];

// ── SOLIDES ────────────────────────────────────────────────────────────────
// 1re-2e: name the solid, does it roll? 3e-4e: faces, edges, vertices;
// stacked cubes from 4e; 5e-6e: nets, prisms and pyramids with any base.
const SOLID_NAMES = {
  cube: ['cube', 'cube'], prism: ['prisme', 'prism'], pyramid: ['pyramide', 'pyramid'], cylinder: ['cylindre', 'cylinder'], cone: ['cône', 'cone'], sphere: ['boule', 'sphere'],
};
const solidFull = (s, country, fr) => ({
  cube: fr ? 'cube' : 'cube',
  prism: fr ? (country === 'france' ? 'pavé droit' : 'prisme à base rectangulaire') : 'rectangular prism',
  triPrism: fr ? 'prisme à base triangulaire' : 'triangular prism',
  pyramid: fr ? 'pyramide à base carrée' : 'square pyramid',
  triPyramid: fr ? 'pyramide à base triangulaire' : 'triangular pyramid',
  cylinder: fr ? 'cylindre' : 'cylinder', cone: fr ? 'cône' : 'cone', sphere: fr ? 'boule' : 'sphere',
}[s]);
const COUNTS = { cube: [6, 12, 8], prism: [6, 12, 8], triPrism: [5, 9, 6], pyramid: [5, 8, 5], triPyramid: [4, 6, 4] };
const SOLID_TIP = {
  fr: 'Face : une surface plate. Arête : là où deux faces se touchent. Sommet : un coin.',
  en: 'Face: a flat surface. Edge: where two faces meet. Vertex: a corner.',
};
export function solidsQuestion(year = 1, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier);
  const fr = lang === 'fr';
  const forms = year <= 2 ? (t === 0 ? ['name'] : ['name', 'roll']) : year === 3 ? ['name', 'count'] : year === 4 ? ['name', 'count', 'cubes'] : ['net', 'count', 'cubes', 'base'];
  const form = pick(forms);
  const base = { op: 'solids', form, a: 0, b: 0, tip: SOLID_TIP };
  if (form === 'name') {
    const set = year <= 2 ? ['cube', 'prism', 'pyramid', 'cylinder', 'cone', 'sphere'] : ['cube', 'prism', 'triPrism', 'pyramid', 'triPyramid', 'cylinder', 'cone'];
    const s = pick(set);
    const nm = x => (year <= 2 ? SOLID_NAMES[x][fr ? 0 : 1] : solidFull(x, country, fr));
    const near = { cube: ['prism'], prism: ['cube', 'triPrism'], triPrism: ['triPyramid', 'prism'], pyramid: ['cone', 'triPyramid', 'triPrism'], triPyramid: ['pyramid', 'triPrism'],
      cylinder: ['cone', 'sphere'], cone: ['pyramid', 'cylinder'], sphere: ['cylinder', 'cone'] }[s].filter(x => set.includes(x));
    const ans = nm(s);
    return { ...base, text: 'Quel est ce solide ?', textEn: 'What is this solid?', answer: ans, choices: textChoices(ans, [...near, ...shuffle(set)].map(nm)),
      steps: [`→ ${ans}`], stepsEn: [`→ ${nm(s)}`], check: ans, figure: { kind: 'solid', s } };
  }
  if (form === 'roll') {
    const s = pick(['cube', 'prism', 'pyramid', 'cylinder', 'cone', 'sphere']);
    const W = fr ? ['Il roule', 'Il glisse', 'Il roule et il glisse'] : ['It rolls', 'It slides', 'It rolls and slides'];
    const ans = s === 'sphere' ? W[0] : s === 'cylinder' || s === 'cone' ? W[2] : W[1];
    return { ...base, text: 'Ce solide…', textEn: 'This solid…', answer: ans, choices: W,
      tip: { fr: 'Une surface courbe roule ; une face plate glisse.', en: 'A curved surface rolls; a flat face slides.' },
      steps: [`${SOLID_NAMES[s][0]} → ${ans}`], stepsEn: [`${SOLID_NAMES[s][1]} → ${ans}`], check: ans, figure: { kind: 'solid', s } };
  }
  if (form === 'count') {
    const s = pick(year <= 3 ? ['cube', 'prism', 'pyramid'] : ['cube', 'prism', 'triPrism', 'pyramid', 'triPyramid']);
    const k = rnd(0, 2), [F, A, S] = COUNTS[s], ans = COUNTS[s][k];
    const what = [['faces', 'faces'], ['arêtes', 'edges'], ['sommets', 'vertices']][k];
    const q = { ...base, text: `Combien de ${what[0]} a ce solide ?`, textEn: `How many ${what[1]} does this solid have?`,
      answer: ans, steps: [`${solidFull(s, country, true)} : ${F} faces, ${A} arêtes, ${S} sommets`, `→ ${ans}`],
      stepsEn: [`${solidFull(s, country, false)}: ${F} faces, ${A} edges, ${S} vertices`, `→ ${ans}`], check: `${ans} ${what[fr ? 0 : 1]}`, figure: { kind: 'solid', s } };
    q.choices = mistakeChoices(q, { low: 1, high: 30, mistakes: [F, A, S, ans - 1, ans + 2].filter(v => v !== ans) });
    return q;
  }
  if (form === 'cubes') {
    const a = rnd(2, t === 2 ? 4 : 3), b = rnd(2, 3), c = rnd(t === 0 ? 1 : 2, t === 0 ? 2 : 3), ans = a * b * c;
    const seen = a * b + (b - 1) * c + (a - 1) * c - (a + b - 1) + (c > 0 ? a + b - 1 : 0);   // visible little cubes
    const q = { ...base, text: 'Combien de petits cubes forment ce solide ?', textEn: 'How many small cubes make this solid?',
      tip: { fr: 'Compte les cubes d’un étage (longueur × largeur), puis multiplie par le nombre d’étages.', en: 'Count one layer (length × width), then multiply by the number of layers.' },
      answer: ans, steps: [`${fr ? 'Un étage' : 'One layer'} : ${a} × ${b} = ${a * b}`, `${a * b} × ${c} = ${ans}`], stepsEn: [`One layer: ${a} × ${b} = ${a * b}`, `${a * b} × ${c} = ${ans}`],
      check: `${a} × ${b} × ${c} = ${ans}`, figure: { kind: 'cubes', a, b, c } };
    q.choices = mistakeChoices(q, { low: 1, high: 100, mistakes: [a + b + c, a * b + c, seen, a * b, ans + a].filter(v => v !== ans) });
    return q;
  }
  if (form === 'net') {
    const s = pick(['cube', 'pyramid', 'triPrism', 'cylinder', 'triPyramid']);
    const ans = solidFull(s, country, fr);
    return { ...base, text: 'Quel solide forme ce développement ?', textEn: 'Which solid does this net make?', answer: ans,
      tip: { fr: 'Compte les faces et regarde leur forme : la base, puis les côtés.', en: 'Count the faces and look at their shapes: the base, then the sides.' },
      choices: textChoices(ans, shuffle(['cube', 'pyramid', 'triPrism', 'cylinder', 'triPyramid', 'cone', 'prism']).map(x => solidFull(x, country, fr))),
      steps: [`→ ${ans}`], stepsEn: [`→ ${solidFull(s, country, false)}`], check: ans, figure: { kind: 'net', s } };
  }
  // base: a prism or a pyramid with a base of n sides
  const nSides = pick([5, 6, 8]), pyr = Math.random() < 0.5, k = rnd(0, 2);
  const baseFr = { 5: 'pentagonale', 6: 'hexagonale', 8: 'octogonale' }[nSides], baseEn = { 5: 'pentagonal', 6: 'hexagonal', 8: 'octagonal' }[nSides];
  const counts = pyr ? [nSides + 1, 2 * nSides, nSides + 1] : [nSides + 2, 3 * nSides, 2 * nSides];
  const what = [['faces', 'faces'], ['arêtes', 'edges'], ['sommets', 'vertices']][k];
  const ans = counts[k];
  const why = pyr ? [`1 base + ${nSides} triangles = ${counts[0]}`, `${nSides} + ${nSides} = ${counts[1]}`, `${nSides} + 1 = ${counts[2]}`]
    : [`2 bases + ${nSides} rectangles = ${counts[0]}`, `${nSides} + ${nSides} + ${nSides} = ${counts[1]}`, `${nSides} + ${nSides} = ${counts[2]}`];
  const q = { ...base, text: `${pyr ? 'Une pyramide' : 'Un prisme'} à base ${baseFr} : combien de ${what[0]} ?`, textEn: `A ${baseEn} ${pyr ? 'pyramid' : 'prism'}: how many ${what[1]}?`,
    answer: ans, steps: [why[k]], check: `${ans} ${what[fr ? 0 : 1]}` };
  q.choices = mistakeChoices(q, { low: 1, high: 40, mistakes: [...counts, nSides, ans + 1].filter(v => v !== ans) });
  return q;
}

// ── FIGURES PLANES ─────────────────────────────────────────────────────────
const SHAPE_NAME = {
  carre: ['carré', 'square'], rectangle: ['rectangle', 'rectangle'], triangle: ['triangle', 'triangle'], cercle: ['cercle', 'circle'],
  losange: ['losange', 'rhombus'], trapeze: ['trapèze', 'trapezoid'], parallelogramme: ['parallélogramme', 'parallelogram'],
  pentagone: ['pentagone', 'pentagon'], hexagone: ['hexagone', 'hexagon'], octogone: ['octogone', 'octagon'],
  triEqui: ['triangle équilatéral', 'equilateral triangle'], triIso: ['triangle isocèle', 'isosceles triangle'],
  triRect: ['triangle rectangle', 'right triangle'], triScal: ['triangle scalène', 'scalene triangle'],
};
const SIDES = { carre: 4, rectangle: 4, triangle: 3, losange: 4, trapeze: 4, parallelogramme: 4, pentagone: 5, hexagone: 6, octogone: 8 };
// a square is also a rectangle and a rhombus: never a right name among the wrong choices
const ALSO = { carre: ['rectangle', 'losange', 'parallelogramme'], rectangle: ['parallelogramme'], losange: ['parallelogramme'], triEqui: ['triIso'], triRect: ['triScal'] };
export function shapesQuestion(year = 1, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier);
  const fr = lang === 'fr';
  const L = fr ? 0 : 1;
  const forms = year <= 2 ? ['name', 'sides'] : year <= 4 ? ['name', 'lines'] : ['name', 'sides', 'polyName'];
  const form = pick(forms);
  const base = { op: 'shapes', form, a: 0, b: 0, tip: { fr: 'Compte les côtés et regarde les côtés égaux et les angles droits.', en: 'Count the sides and look for equal sides and right angles.' } };
  if (form === 'lines') {
    const rel = pick(['par', 'perp', 'sec']);
    const W = fr ? { par: 'parallèles', perp: 'perpendiculaires', sec: 'sécantes' } : { par: 'parallel', perp: 'perpendicular', sec: 'intersecting' };
    return { ...base, text: 'Ces deux droites sont…', textEn: 'These two lines are…', answer: W[rel], choices: shuffle(Object.values(W)),
      tip: { fr: 'Parallèles : elles ne se croisent jamais. Perpendiculaires : elles se croisent en faisant un angle droit.', en: 'Parallel: they never cross. Perpendicular: they cross at a right angle.' },
      steps: [`→ ${W[rel]}`], check: W[rel], figure: { kind: 'lines', rel } };
  }
  if (form === 'polyName') {
    const s = pick(['pentagone', 'hexagone', 'octogone']), n = SIDES[s];
    const q = { ...base, text: `Combien de côtés a un ${SHAPE_NAME[s][0]} ?`, textEn: `How many sides does a ${SHAPE_NAME[s][1]} have?`, answer: n,
      steps: [`penta = 5, hexa = 6, octo = 8`, `→ ${n}`], check: String(n) };
    q.choices = mistakeChoices(q, { low: 3, high: 12, mistakes: [5, 6, 8, 7].filter(v => v !== n) });
    return q;
  }
  const set = year <= 1 ? ['carre', 'rectangle', 'triangle', 'cercle'] : year === 2 ? ['carre', 'rectangle', 'triangle', 'cercle', 'losange', 'hexagone']
    : year <= 4 ? ['carre', 'rectangle', 'losange', 'trapeze', 'parallelogramme'] : ['triEqui', 'triIso', 'triRect', 'triScal', 'pentagone', 'hexagone', 'octogone'];
  if (form === 'sides') {
    const s = pick(set.filter(x => SIDES[x]));
    const n = SIDES[s];
    const q = { ...base, text: 'Combien de côtés a cette figure ?', textEn: 'How many sides does this shape have?', answer: n,
      steps: [`${SHAPE_NAME[s][0]} : ${n} côtés`], stepsEn: [`${SHAPE_NAME[s][1]}: ${n} sides`], check: String(n), figure: { kind: 'shape', s } };
    q.choices = mistakeChoices(q, { low: 3, high: 10, mistakes: [n + 1, n - 1, n + 2] });
    return q;
  }
  const s = pick(set);
  const bad = ALSO[s] || [];
  const others = [...shuffle(set.filter(x => x !== s && !bad.includes(x))), ...shuffle(['trapeze', 'pentagone', 'hexagone', 'triangle']).filter(x => x !== s && !bad.includes(x))];
  const ans = SHAPE_NAME[s][L];
  void t;
  return { ...base, text: 'Quelle est cette figure ?', textEn: 'What is this shape?', answer: ans, choices: textChoices(ans, others.map(x => SHAPE_NAME[x][L])),
    steps: [`→ ${ans}`], stepsEn: [`→ ${SHAPE_NAME[s][1]}`], check: ans, figure: { kind: 'shape', s, marks: true } };
}

// ── FRISES ET DALLAGES ─────────────────────────────────────────────────────
// 1re-2e: what comes next in the pattern; 3e-4e: the reflection;
// 5e-6e: the translation, which transformation.
const TOKENS = ['circle', 'square', 'tri'];
const TOKEN_NAME = { circle: ['rond', 'circle'], square: ['carré', 'square'], tri: ['triangle', 'triangle'] };
const COLOR_NAME = [['rouge', 'red'], ['bleu', 'blue'], ['vert', 'green'], ['jaune', 'yellow']];
const POLYS = [
  [[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
  [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]], [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2]], [[0, 0], [1, 0], [1, 1], [1, 2], [2, 1]],
];
const norm = cells => { const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1])); return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); };
const key = cells => JSON.stringify(norm(cells));
const mirror = cells => { const w = Math.max(...cells.map(c => c[0])); return norm(cells.map(([x, y]) => [w - x, y])); };
const rot180 = cells => { const w = Math.max(...cells.map(c => c[0])), h = Math.max(...cells.map(c => c[1])); return norm(cells.map(([x, y]) => [w - x, h - y])); };
const rot90 = cells => { const h = Math.max(...cells.map(c => c[1])); return norm(cells.map(([x, y]) => [h - y, x])); };
export function patternQuestion(year = 1, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier);
  const fr = lang === 'fr';
  const L = fr ? 0 : 1;
  const reflWord = fr ? (country === 'france' ? 'symétrie axiale' : 'réflexion') : 'reflection';
  if (year <= 2) {
    const len = year <= 1 ? (t === 0 ? 2 : pick([2, 3])) : pick([3, 4]);
    let unit;
    do { unit = Array.from({ length: len }, () => [pick(TOKENS), rnd(0, 3)]); } while (new Set(unit.map(u => u.join())).size < Math.min(len, 3) || new Set(unit.map(u => u.join())).size < 2);
    const shown = rnd(Math.max(len + 2, 5), 7);
    const seq = Array.from({ length: shown }, (_, i) => unit[i % len]);
    const next = unit[shown % len];
    const wrong = [[next[0], (next[1] + 1 + rnd(0, 2)) % 4], [TOKENS[(TOKENS.indexOf(next[0]) + 1) % 3], next[1]], unit[(shown + 1) % len], unit[(shown + len - 1) % len]]
      .filter(w => w.join() !== next.join());
    const opts = [next];
    for (const w of wrong) if (opts.length < 3 && !opts.some(o => o.join() === w.join())) opts.push(w);
    while (opts.length < 3) { const w = [pick(TOKENS), rnd(0, 3)]; if (!opts.some(o => o.join() === w.join())) opts.push(w); }
    const order = shuffle(opts), ans = 'ABC'[order.findIndex(o => o.join() === next.join())];
    const word = ([sh, c]) => `${TOKEN_NAME[sh][L]} ${COLOR_NAME[c][L]}`;
    return { op: 'pattern', form: 'next', a: 0, b: 0, tip: { fr: 'Trouve le petit motif qui se répète, puis continue-le.', en: 'Find the little pattern that repeats, then continue it.' },
      text: 'Quelle forme vient ensuite ?', textEn: 'Which shape comes next?', answer: ans, choices: ['A', 'B', 'C'],
      steps: [`${fr ? 'Le motif' : 'The pattern'} : ${unit.map(word).join(', ')}`, `→ ${ans} (${word(next)})`], stepsEn: [`The pattern: ${unit.map(u => `${TOKEN_NAME[u[0]][1]} ${COLOR_NAME[u[1]][1]}`).join(', ')}`, `→ ${ans}`],
      check: `${ans} : ${word(next)}`, figure: { kind: 'pattern', seq, opts: order } };
  }
  // a figure where the 3 images are all different
  let cells;
  do { cells = pick(POLYS); if (Math.random() < 0.5) cells = rot90(cells); } while (new Set([key(cells), key(mirror(cells)), key(rot180(cells))]).size < 3);
  cells = norm(cells);
  if (year >= 5 && Math.random() < 0.5) {
    const kind = pick(['translation', 'reflection', 'rotation', ...(year >= 7 ? ['homothety', 'homothety'] : [])]);
    const scale2 = c => c.flatMap(([x, y]) => [[2 * x, 2 * y], [2 * x + 1, 2 * y], [2 * x, 2 * y + 1], [2 * x + 1, 2 * y + 1]]);
    const image = kind === 'translation' ? cells : kind === 'reflection' ? mirror(cells) : kind === 'rotation' ? rot180(cells) : scale2(cells);
    const W = fr ? { translation: 'translation', reflection: reflWord, rotation: 'rotation', ...(year >= 7 ? { homothety: 'homothétie' } : {}) }
      : { translation: 'translation', reflection: 'reflection', rotation: 'rotation', ...(year >= 7 ? { homothety: 'dilation' } : {}) };
    return { op: 'pattern', form: 'which', a: 0, b: 0,
      tip: { fr: 'Translation : la figure glisse sans tourner. Réflexion : elle est retournée comme dans un miroir. Rotation : elle tourne.', en: 'Translation: the shape slides without turning. Reflection: it flips as in a mirror. Rotation: it turns.' },
      text: 'De l’orange au bleu : quelle transformation ?', textEn: 'From orange to blue: which transformation?',
      answer: W[kind], choices: shuffle(Object.values(W)), steps: [`→ ${W[kind]}`], check: W[kind], figure: { kind: 'transform', mode: 'which', cells, image } };
  }
  const reflect = year <= 4 || Math.random() < 0.5;
  const right = reflect ? mirror(cells) : cells;
  const opts = shuffle([mirror(cells), cells, rot180(cells)]);
  const ans = 'ABC'[opts.findIndex(o => key(o) === key(right))];
  return { op: 'pattern', form: reflect ? 'reflect' : 'translate', a: 0, b: 0,
    tip: reflect ? { fr: 'Dans un miroir, la figure est retournée : ce qui était à gauche passe à droite.', en: 'In a mirror the shape is flipped: what was on the left goes to the right.' }
      : { fr: 'Une translation fait glisser la figure : elle garde le même sens.', en: 'A translation slides the shape: it keeps the same direction.' },
    text: reflect ? 'Quelle image est le reflet dans le miroir bleu ?' : 'Quelle image est une translation de la figure ?',
    textEn: reflect ? 'Which picture is the reflection in the blue mirror?' : 'Which picture is a translation of the shape?',
    answer: ans, choices: ['A', 'B', 'C'], steps: [`→ ${ans}`], check: ans, figure: { kind: 'transform', mode: reflect ? 'reflect' : 'translate', cells, opts } };
}

// ── REPÉRAGE ───────────────────────────────────────────────────────────────
// 1re-2e: a cell (B3); 3e-4e: coordinates in the first quadrant (3, 2);
// 5e-6e: four quadrants (−2, 3).
export function locateQuestion(year = 1, tier = 1, country = 'quebec', lang = 'fr') {
  const sep = country === 'france' && lang === 'fr' ? ' ; ' : ', ';
  const pt = (x, y) => `(${sn(x)}${sep}${sn(y)})`;
  if (year <= 2) {
    const x = rnd(0, 3), y = rnd(0, 3), cell = (i, j) => `${'ABCD'[i]}${j + 1}`, ans = cell(x, y);
    const wrong = [y !== x ? cell(y, x) : null, cell((x + 1) % 4, y), cell(x, (y + 1) % 4), cell((x + 3) % 4, y), cell(x, (y + 3) % 4)];
    return { op: 'locate', form: 'cells', a: 0, b: 0, tip: { fr: 'La lettre de la colonne d’abord, puis le chiffre de la rangée.', en: 'The column letter first, then the row number.' },
      text: 'Dans quelle case est l’avion ?', textEn: 'Which square is the plane in?', answer: ans, choices: textChoices(ans, wrong),
      steps: [`${lang === 'fr' ? 'Colonne' : 'Column'} ${'ABCD'[x]}, ${lang === 'fr' ? 'rangée' : 'row'} ${y + 1}`, `→ ${ans}`], stepsEn: [`Column ${'ABCD'[x]}, row ${y + 1}`, `→ ${ans}`], check: ans,
      figure: { kind: 'locate', mode: 'cells', x, y } };
  }
  const q4 = year >= 5;
  let x, y;
  do { x = q4 ? rnd(-4, 4) : rnd(0, 6); y = q4 ? rnd(-4, 4) : rnd(0, 6); } while (x === y || (q4 && (x === 0 || y === 0 || (x > 0 && y > 0 && Math.random() < 0.7))) || (!q4 && (x === 0 || y === 0) && Math.random() < 0.6));
  const ans = pt(x, y);
  const wrong = [pt(y, x), q4 ? pt(-x, y) : pt(x + 1, y), q4 ? pt(x, -y) : pt(x, y + 1), q4 ? pt(-x, -y) : pt(x - 1, y)];
  return { op: 'locate', form: q4 ? 'q4' : 'q1', a: 0, b: 0, tip: { fr: 'D’abord x (on avance sur l’axe horizontal), puis y (on monte ou on descend).', en: 'First x (along the horizontal axis), then y (up or down).' },
    text: 'Quelles sont les coordonnées du point ?', textEn: 'What are the coordinates of the point?', answer: ans, choices: textChoices(ans, wrong),
    steps: [`x = ${sn(x)}`, `y = ${sn(y)}`, `→ ${ans}`], check: ans, figure: { kind: 'locate', mode: q4 ? 'q4' : 'q1', x, y } };
}

// ── LE TEMPS ───────────────────────────────────────────────────────────────
// 1re: o'clock, half past, days; 2e: quarters, months; 3e-4e: minutes,
// durations; 5e-6e: durations across noon, minutes ↔ hours and minutes.
const DAYS = [['lundi', 'Monday'], ['mardi', 'Tuesday'], ['mercredi', 'Wednesday'], ['jeudi', 'Thursday'], ['vendredi', 'Friday'], ['samedi', 'Saturday'], ['dimanche', 'Sunday']];
const MONTHS = [['janvier', 'January'], ['février', 'February'], ['mars', 'March'], ['avril', 'April'], ['mai', 'May'], ['juin', 'June'], ['juillet', 'July'], ['août', 'August'], ['septembre', 'September'], ['octobre', 'October'], ['novembre', 'November'], ['décembre', 'December']];
const pad = m => String(m).padStart(2, '0');
const clockStr = (h, m, fr) => (fr ? `${h} h${m ? ` ${pad(m)}` : ''}` : `${h}:${pad(m)}`);
const dur = (min, fr) => { const h = Math.floor(min / 60), m = min % 60; return h ? `${h} h${m ? ` ${pad(m)} min` : ''}` : `${m} min`; };
const TIME_TIP = { fr: 'La petite aiguille montre l’heure, la grande les minutes (chaque chiffre = 5 minutes).', en: 'The short hand shows the hour, the long hand the minutes (each number = 5 minutes).' };
export function timeQuestion(year = 1, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier);
  const fr = lang === 'fr';
  const L = fr ? 0 : 1;
  const forms = year <= 1 ? (t === 2 ? ['clock', 'days'] : ['clock', 'clock', 'days']) : year === 2 ? ['clock', 'months', 'days']
    : year <= 4 ? ['clock', 'duration'] : ['duration', 'convert', 'duration'];
  const form = pick(forms);
  if (form === 'days' || form === 'months') {
    const list = form === 'days' ? DAYS : MONTHS, i = rnd(0, list.length - 1), before = t >= 1 && Math.random() < 0.4;
    const j = (i + (before ? list.length - 1 : 1)) % list.length, ans = list[j][L];
    const what = form === 'days' ? ['jour', 'day'] : ['mois', 'month'];
    return { op: 'time', form, a: 0, b: 0, tip: { fr: form === 'days' ? 'Lundi, mardi, mercredi, jeudi, vendredi, samedi, dimanche.' : 'Janvier, février, mars, avril, mai, juin, juillet, août, septembre, octobre, novembre, décembre.', en: form === 'days' ? 'Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday.' : 'January to December.' },
      text: `Quel ${what[0]} vient ${before ? 'avant' : 'après'} ${list[i][0]} ?`, textEn: `Which ${what[1]} comes ${before ? 'before' : 'after'} ${list[i][1]}?`,
      answer: ans, choices: textChoices(ans, [list[(j + 1) % list.length][L], list[(j + list.length - 1) % list.length][L], list[(i + list.length - (before ? -1 : 1)) % list.length][L], list[(j + 2) % list.length][L]]),
      steps: [`${list[i][L]} → ${ans}`], check: ans };
  }
  if (form === 'clock') {
    const h = rnd(1, 12);
    const mins = year <= 1 ? (t === 0 ? [0] : [0, 30]) : year === 2 ? [0, 15, 30, 45] : t === 0 ? [0, 15, 30, 45] : [5, 10, 20, 25, 35, 40, 50, 55, 15, 45];
    const m = pick(mins), ans = clockStr(h, m, fr);
    const hn = h % 12 + 1, hp = (h + 10) % 12 + 1;
    const swapped = m === 0 ? clockStr(12, (h % 12) * 5, fr) : null;                 // hands read the other way
    const wrong = [m >= 30 ? clockStr(hn, m, fr) : clockStr(hp, m, fr), swapped, clockStr(h, m === 30 ? 0 : 30, fr), clockStr(h, (m + 15) % 60, fr), clockStr(hn, 0, fr), clockStr(h, (60 - m) % 60, fr)];
    return { op: 'time', form: 'clock', a: 0, b: 0, tip: TIME_TIP, text: 'Quelle heure est-il ?', textEn: 'What time is it?', answer: ans, choices: textChoices(ans, wrong),
      steps: [`Petite aiguille : ${m ? `entre ${h} et ${hn}` : `sur le ${h}`}`, `Grande aiguille : ${m} min`, `→ ${ans}`],
      stepsEn: [`Short hand: ${m ? `between ${h} and ${hn}` : `on ${h}`}`, `Long hand: ${m} min`, `→ ${clockStr(h, m, false)}`], check: ans, figure: { kind: 'clock', h, m, minutes: year >= 3 } };
  }
  if (form === 'convert') {
    const total = rnd(2, 4) * 60 + pick([10, 15, 20, 30, 40, 45, 50]);
    const ans = dur(total, fr);
    const h = Math.floor(total / 60), m = total % 60;
    const wrong = [`${Math.floor(total / 100)} h ${pad(total % 100)} min`, dur(total - 60, fr), dur(total + 60, fr), `${h} h ${pad((m + 30) % 60)} min`];
    return { op: 'time', form: 'convert', a: 0, b: 0, tip: { fr: '1 h = 60 min, pas 100 min.', en: '1 h = 60 min, not 100 min.' },
      text: `${total} min = ? h ? min`, textEn: `${total} min = ? h ? min`, answer: ans, choices: textChoices(ans, wrong),
      steps: [`${h} × 60 = ${h * 60}`, `${total} − ${h * 60} = ${m}`, `→ ${ans}`], check: ans };
  }
  // duration: start and end times
  const noon = year >= 5;
  const step = year <= 3 ? 15 : 5;
  const startH = noon ? rnd(9, 11) : rnd(1, 10), startM = step * rnd(0, 60 / step - 1);
  const D = year <= 3 ? step * rnd(1, 3) + (t === 2 ? 60 : 0) : noon ? 60 * rnd(1, 3) + 5 * rnd(1, 11) : 5 * rnd(3, 11) + (t >= 1 ? 60 : 0);
  const end = startH * 60 + startM + D, endH = Math.floor(end / 60), endM = end % 60;
  const show = (hh, mm) => (fr ? clockStr(hh, mm, true) : `${hh > 12 ? hh - 12 : hh}:${pad(mm)}${noon ? (hh >= 12 ? ' p.m.' : ' a.m.') : ''}`);
  const asMin = D < 60 || (!noon && year <= 4 && D <= 120 && Math.random() < 0.5);
  const fakeDec = (endH * 100 + endM) - (startH * 100 + startM);   // times subtracted like decimal numbers
  const ansStr = dur(D, fr);
  const q = { op: 'time', form: 'duration', a: 0, b: 0, tip: { fr: 'Avance jusqu’à l’heure juste, puis compte les heures, puis les minutes qui restent.', en: 'Go to the next o’clock, then count the hours, then the minutes left.' },
    text: `De ${show(startH, startM)} à ${show(endH, endM)}, combien de temps ?${asMin ? ' (en minutes)' : ''}`, textEn: `From ${show(startH, startM)} to ${show(endH, endM)}, how long?${asMin ? ' (in minutes)' : ''}`,
    steps: [`${show(startH, startM)} → ${show(endH, endM)}`, `= ${ansStr}${asMin && D >= 60 ? ` = ${D} min` : ''}`], stepsEn: [`${show(startH, startM)} → ${show(endH, endM)}`, `= ${dur(D, false)}${asMin && D >= 60 ? ` = ${D} min` : ''}`] };
  if (asMin) {
    q.answer = D; q.check = `${D} min`;
    q.choices = mistakeChoices(q, { low: 1, high: 300, mistakes: [fakeDec, D + 10, D - 10, D + 60, 60 - D].filter(v => v > 0 && v !== D) });
  } else {
    q.answer = ansStr; q.check = ansStr;
    q.choices = textChoices(ansStr, [dur(D + 60, fr), dur(D - 60 > 0 ? D - 60 : D + 120, fr), dur(D + 20, fr), dur(Math.max(5, D - 20), fr)]);
  }
  return q;
}

// ── LA TEMPÉRATURE ─────────────────────────────────────────────────────────
// 1re-2e: read a thermometer (positive); 3e: rises and falls; from 4e in
// Québec (5e elsewhere): below 0, the coldest, the change across 0.
export function tempQuestion(year = 1, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier);
  const fr = lang === 'fr';
  const neg = year >= (isQc(country) ? 4 : 5);
  const forms = year <= 2 ? ['read', 'read', 'warmer'] : !neg ? ['read', 'change'] : year <= 4 ? ['read', 'colder', 'change'] : ['read', 'change', 'diff'];
  const form = pick(forms);
  const TIP = { fr: 'Chaque petit trait vaut le même nombre de degrés. Sous 0, plus on descend, plus il fait froid.', en: 'Each small mark is worth the same number of degrees. Below 0, the lower, the colder.' };
  const scale = neg ? { min: -20, max: 20, step: 2, label: 10 } : year <= 1 ? { min: 0, max: 40, step: 5, label: 10 } : { min: 0, max: 40, step: 2, label: 10 };
  const C = v => `${sn(v)} °C`;
  if (form === 'read') {
    const mult = year <= 1 ? (t === 0 ? 10 : 5) : neg ? 2 : (t === 0 ? 10 : 2);
    let v;
    do { v = mult * rnd(Math.ceil(scale.min / mult), Math.floor(scale.max / mult)); } while (v === 0 || (neg && v > 0 && Math.random() < 0.6));
    const q = { op: 'temp', form, a: 0, b: 0, tip: TIP, text: 'Quelle température indique le thermomètre ? (°C)', textEn: 'What temperature does the thermometer show? (°C)', answer: v,
      steps: [`${fr ? 'Un petit trait' : 'One small mark'} = ${scale.step} °C`, `→ ${C(v)}`], check: C(v), figure: { kind: 'thermo', ...scale, value: v } };
    q.choices = mistakeChoices(q, { low: scale.min, high: scale.max, mistakes: [-v, v + scale.step, v - scale.step, v + scale.label / 2, v < 0 ? v + 10 : v - 10].filter(x => x !== v && x >= scale.min && x <= scale.max) });
    return q;
  }
  if (form === 'warmer' || form === 'colder') {
    const vals = new Set();
    while (vals.size < 4) vals.add(form === 'colder' ? 1 * rnd(-15, 10) : 5 * rnd(0, 8));
    const list = [...vals], ans = form === 'colder' ? Math.min(...list) : Math.max(...list);
    return { op: 'temp', form, a: 0, b: 0, tip: TIP, text: form === 'colder' ? 'Quelle température est la plus froide ?' : 'Quelle température est la plus chaude ?',
      textEn: form === 'colder' ? 'Which temperature is the coldest?' : 'Which temperature is the warmest?', answer: C(ans), choices: shuffle(list.map(C)),
      steps: [`${[...list].sort((a, b) => a - b).map(C).join(' < ')}`, `→ ${C(ans)}`], check: C(ans) };
  }
  if (form === 'change') {
    const up = Math.random() < 0.5;
    const a = neg ? rnd(-10, 10) : rnd(5, 25), k = rnd(3, neg ? 12 : 10), r = up ? a + k : a - k;
    const q = { op: 'temp', form, a: 0, b: 0, tip: TIP,
      text: `Il fait ${C(a)}. La température ${up ? 'monte' : 'baisse'} de ${k} degrés. Quelle température fait-il ? (°C)`,
      textEn: `It is ${C(a)}. The temperature ${up ? 'rises' : 'falls'} ${k} degrees. What is the temperature now? (°C)`, answer: r,
      steps: [`${sn(a)} ${up ? '+' : '−'} ${k} = ${sn(r)}`, `→ ${C(r)}`], check: C(r) };
    q.choices = mistakeChoices(q, { low: -40, high: 50, mistakes: [up ? a - k : a + k, -r, r + 1, Math.abs(a) + (up ? k : -k)].filter(x => x !== r) });
    return q;
  }
  const a = rnd(2, 9), b = -rnd(2, 9), D = a - b;
  const q = { op: 'temp', form: 'diff', a: 0, b: 0, tip: { fr: 'Compte jusqu’à 0, puis sous 0 : de 4 à 0, puis de 0 à −6.', en: 'Count down to 0, then below 0: from 4 to 0, then from 0 to −6.' },
    text: `La température passe de ${C(a)} à ${C(b)}. De combien de degrés a-t-elle baissé ?`, textEn: `The temperature goes from ${C(a)} to ${C(b)}. By how many degrees did it fall?`, answer: D,
    steps: [`${a} → 0 : ${a}`, `0 → ${sn(b)} : ${-b}`, `${a} + ${-b} = ${D}`], check: `${D} °C` };
  q.choices = mistakeChoices(q, { low: 1, high: 40, mistakes: [a + b, Math.abs(a + b), D + 1, D - 2].filter(x => x > 0 && x !== D) });
  return q;
}

// ── MESURER AVEC UNE RÈGLE ─────────────────────────────────────────────────
// 1re: from 0 in cm; 2e: not from 0; 3e: cm and mm; 4e+: decimal cm.
export function rulerQuestion(year = 1, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier);
  const fr = lang === 'fr';
  const TIP = { fr: 'Place le 0 de la règle au bout de l’objet. Sinon, enlève le nombre du début.', en: 'Put the 0 of the ruler at the end of the object. If not, take away the starting number.' };
  if (year <= 2) {
    const from = year <= 1 || t === 0 ? 0 : rnd(1, 4), len = rnd(2, 10 - from), to = from + len;
    const q = { op: 'ruler', form: from ? 'offset' : 'zero', a: 0, b: 0, tip: TIP, text: 'Combien mesure le crayon ? (cm)', textEn: 'How long is the pencil? (cm)', answer: len,
      steps: from ? [`${to} − ${from} = ${len}`, `→ ${len} cm`] : [`${fr ? 'De 0 à' : 'From 0 to'} ${to}`, `→ ${len} cm`], check: `${len} cm`, figure: { kind: 'ruler', len: 10, from, to, mm: false } };
    q.choices = mistakeChoices(q, { low: 1, high: 12, mistakes: [to, len + 1, len - 1, to + from].filter(v => v !== len) });
    return q;
  }
  const from = t === 2 ? rnd(1, 3) : 0, cm = rnd(2, 9 - from), mm = rnd(1, 9), to = from + cm + mm / 10;
  if (year === 3 || Math.random() < 0.3) {
    const ans = cm * 10 + mm;
    const q = { op: 'ruler', form: 'mm', a: 0, b: 0, tip: { fr: '1 cm = 10 mm.', en: '1 cm = 10 mm.' }, text: 'Combien mesure le crayon ? (mm)', textEn: 'How long is the pencil? (mm)', answer: ans,
      steps: [`${cm} cm ${mm} mm`, `${cm} × 10 + ${mm} = ${ans}`, `→ ${ans} mm`], check: `${ans} mm`, figure: { kind: 'ruler', len: 10, from, to, mm: true } };
    q.choices = mistakeChoices(q, { low: 1, high: 120, mistakes: [cm + mm, cm * 10, ans + 10, from ? ans + from * 10 : ans - 10].filter(v => v !== ans && v > 0) });
    return q;
  }
  const ans = Number((cm + mm / 10).toFixed(1));
  const q = { op: 'ruler', form: 'cm', a: 0, b: 0, tip: TIP, text: 'Combien mesure le crayon ? (cm)', textEn: 'How long is the pencil? (cm)', answer: ans,
    steps: from ? [`${String(to).replace('.', fr ? ',' : '.')} − ${from} = ${String(ans).replace('.', fr ? ',' : '.')}`, `→ ${String(ans).replace('.', fr ? ',' : '.')} cm`] : [`${cm} cm ${mm} mm = ${String(ans).replace('.', fr ? ',' : '.')} cm`],
    stepsEn: from ? [`${to} − ${from} = ${ans}`, `→ ${ans} cm`] : [`${cm} cm ${mm} mm = ${ans} cm`], check: `${ans} cm`, figure: { kind: 'ruler', len: 10, from, to, mm: true } };
  q.choices = mistakeChoices(q, { low: 0.1, high: 20, mistakes: [Number((cm + 1 + mm / 10).toFixed(1)), Number((to).toFixed(1)), Number((cm + (10 - mm) / 10).toFixed(1)), Number((cm - 1 + mm / 10).toFixed(1))].filter(v => v !== ans && v > 0) });
  return q;
}

// ── TABLEAUX ET DIAGRAMMES ─────────────────────────────────────────────────
// 1re-2e: a pictogram of coloured planes; 3e-6e: a bar graph with a scale
// (2, 5, 10, 20), how many more, the total, the biggest.
export function chartQuestion(year = 1, tier = 1, country = 'quebec', lang = 'fr') {
  const t = clampT(tier);
  const fr = lang === 'fr';
  const L = fr ? 0 : 1;
  const COLF = [['rouges', 'red'], ['bleus', 'blue'], ['verts', 'green'], ['jaunes', 'yellow']];
  const COL1 = [['rouge', 'red'], ['bleu', 'blue'], ['vert', 'green'], ['jaune', 'yellow']];
  if (year <= 2) {
    const nRows = year <= 1 ? 3 : 4, each = year === 2 && t === 2 ? 2 : 1;
    const cols = shuffle([0, 1, 2, 3]).slice(0, nRows);
    let counts;
    do { counts = cols.map(() => rnd(1, year <= 1 ? 5 : 6)); } while (new Set(counts).size < nRows);
    const rows = cols.map((c, i) => [c, counts[i]]);
    const forms = year <= 1 ? (t === 0 ? ['count', 'most'] : ['count', 'most', 'more']) : ['count', 'more', 'total', 'most'];
    const form = pick(forms);
    const fig = { kind: 'picto', rows, each };
    const TIP = { fr: each > 1 ? 'Chaque avion dessiné vaut 2 avions.' : 'Compte les avions de chaque rangée.', en: each > 1 ? 'Each plane drawn is worth 2 planes.' : 'Count the planes in each row.' };
    if (form === 'most') {
      const i = counts.indexOf(Math.max(...counts)), ans = COL1[cols[i]][L];
      return { op: 'chart', form, a: 0, b: 0, tip: TIP, text: 'Quelle couleur a le plus d’avions ?', textEn: 'Which colour has the most planes?', answer: ans, choices: shuffle(cols.map(c => COL1[c][L])),
        steps: [rows.map(([c, k]) => `${COL1[c][L]} : ${k * each}`).join(', '), `→ ${ans}`], stepsEn: [rows.map(([c, k]) => `${COL1[c][1]}: ${k * each}`).join(', '), `→ ${COL1[cols[i]][1]}`], check: ans, figure: fig };
    }
    const i = rnd(0, nRows - 1);
    let j = (i + rnd(1, nRows - 1)) % nRows;
    if (form === 'more' && counts[j] > counts[i]) j = counts.indexOf(Math.min(...counts));
    const [ci, ki] = rows[i], [cj, kj] = rows[j];
    let text, textEn, ans, steps, mistakes;
    if (form === 'count') { ans = ki * each; text = `Combien d’avions ${COLF[ci][0]} ?`; textEn = `How many ${COLF[ci][1]} planes?`; steps = [each > 1 ? `${ki} × ${each} = ${ans}` : `${ans}`]; mistakes = [ki, ans + each, ans - each, kj * each]; }
    else if (form === 'more') {
      const [a, b] = ki >= kj ? [i, j] : [j, i], [ca, ka] = rows[a], [cb, kb] = rows[b];
      ans = (ka - kb) * each; text = `Combien d’avions ${COLF[ca][0]} de plus que d’avions ${COLF[cb][0]} ?`; textEn = `How many more ${COLF[ca][1]} planes than ${COLF[cb][1]} planes?`;
      steps = [`${ka * each} − ${kb * each} = ${ans}`]; mistakes = [(ka + kb) * each, ka * each, kb * each, ans + 1];
      if (ans === 0) return chartQuestion(year, tier, country, lang);
    } else { ans = counts.reduce((s, k) => s + k, 0) * each; text = 'Combien d’avions en tout ?'; textEn = 'How many planes in all?'; steps = [`${counts.map(k => k * each).join(' + ')} = ${ans}`]; mistakes = [ans - counts[0] * each, ans + 1, ans - 1, counts.length]; }
    const q = { op: 'chart', form, a: 0, b: 0, tip: TIP, text, textEn, answer: ans, steps, check: String(ans), figure: fig };
    q.choices = mistakeChoices(q, { low: 0, high: 100, mistakes: mistakes.filter(v => v !== ans) });
    return q;
  }
  const step = year <= 3 ? 2 : year === 4 ? 5 : year === 5 ? 10 : 20;
  const unit = year >= 5 && t >= 1 ? step / 2 : step;            // halfway between two lines from 5e
  const n = year <= 3 ? 4 : 5;
  const labels = (fr ? ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']).slice(0, n);
  const daysFull = DAYS.slice(0, n).map(d => d[L]);
  let values;
  do { values = labels.map(() => unit * rnd(1, Math.floor((step * 5) / unit))); } while (new Set(values).size < n);
  const max = step * 5;
  const fig = { kind: 'barChart', labels, values, step, max };
  const form = pick(['read', 'more', 'total', 'most']);
  const TIP = { fr: `Chaque ligne vaut ${step}. Suis le haut de la bande jusqu’à l’échelle.`, en: `Each line is worth ${step}. Follow the top of the bar to the scale.` };
  const intro = '';
  if (form === 'most') {
    const i = values.indexOf(Math.max(...values)), ans = daysFull[i];
    return { op: 'chart', form, a: 0, b: 0, tip: TIP, text: `${intro}Quel jour a eu le plus de vols ?`, textEn: 'Which day had the most flights?',
      answer: ans, choices: textChoices(ans, shuffle(daysFull)), steps: [`${labels.map((l, k) => `${l} : ${values[k]}`).join(', ')}`, `→ ${ans}`], check: ans, figure: fig };
  }
  let i = rnd(0, n - 1);
  let j = (i + rnd(1, n - 1)) % n;
  let text, textEn, ans, steps, mistakes;
  if (form === 'more' && values[j] > values[i]) [i, j] = [j, i];
  if (form === 'read') { ans = values[i]; text = `${intro}Combien de vols le ${daysFull[i]} ?`; textEn = `How many flights on ${daysFull[i]}?`; steps = [`${labels[i]} : ${ans}`]; mistakes = [ans + unit, ans - unit, ans + step, values[j]]; }
  else if (form === 'more') {
    ans = values[i] - values[j]; text = `${intro}Combien de vols de plus le ${daysFull[i]} que le ${daysFull[j]} ?`; textEn = `How many more flights on ${daysFull[i]} than on ${daysFull[j]}?`;
    steps = [`${values[i]} − ${values[j]} = ${ans}`]; mistakes = [values[i] + values[j], values[i], values[j], ans + unit];
  } else { ans = values.reduce((s, v) => s + v, 0); text = `${intro}Combien de vols en tout cette semaine ?`; textEn = 'How many flights in all this week?'; steps = [`${values.join(' + ')} = ${ans}`]; mistakes = [ans - values[0], ans + unit, ans - unit, ans + step]; }
  const q = { op: 'chart', form, a: 0, b: 0, tip: TIP, text, textEn, answer: ans, steps, check: String(ans), figure: fig, timeFactor: form === 'total' ? 1.4 : 1.2 };
  q.choices = mistakeChoices(q, { low: 0, high: 1000, mistakes: mistakes.filter(v => v !== ans && v >= 0) });
  return q;
}
