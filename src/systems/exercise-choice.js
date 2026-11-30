// "MES EXERCICES": the player picks a category, then one or more kinds of
// calculation in it (screens/exercise-picker.js). Saved in the profile
// (G.exerciseChoice, cloud-save PERSIST_KEYS), on the device for a guest.
//   { cat: 'mix' | 'ops' | 'dec' | 'frac' | 'pct' | 'exp' | 'alg',
//     types: [...]   kinds ticked in the category ([] = all of the category),
//     mode: 'tables' | 'random', tables: [7], order: 'ordered' | 'random',
//     range: 10 | 20 | 50 | 100 }        (mode / tables / order / range: ops)
// 'mix' keeps the game's own questions of the player's level (as before).
// Each kind is shown from its school year (Québec / France / USA / other all
// map to the same years: 3e année = CE2 = 3rd grade = Grade 3).
import { G, saveAll } from '../state.js';
import { load, save } from '../utils/storage.js';
import { schoolYearOfLevel, topicFromSchoolYear } from './school-questions.js';
import { makeFractionQuestion } from '../game/fractions.js';
import { makePercentQuestion } from '../game/percentages.js';
import { makeSchoolAlgebraQuestion } from '../game/algebra.js';
import { makeDecimalQuestion, decimalSettings } from '../game/decimals.js';
import { mistakeChoices } from '../game/tips.js';
import {
  tableQuestion, randomQuestion, compareFractionQuestion, exponentRuleQuestion,
  scientificQuestion, substituteQuestion, expandQuestion,
} from '../game/exercise-extra.js';
import { chainQuestion, prioQuestion, powerExprQuestion, rootQuestion, roundQuestion, convQuestion, meanQuestion, propQuestion, wordQuestion, probaQuestion, geoQuestion, angleQuestion, pythQuestion, riddleQuestion, compareQuestion, blanksQuestion, funcQuestion } from '../game/challenges.js';
import { getLang } from '../i18n.js';

// Kinds of each category and the school year each one starts.
export const EXERCISE_CATEGORIES = {
  ops:  { topic: null, types: { '+': 1, '-': 2, '*': 3, '/': 3, blanks: 1, chain: 3, prio: 5 } },
  dec:  { topic: 'decimals', types: { '+': 5, '-': 5, '*': 5, '/': 5 } },
  frac: { topic: 'fractions', types: { of: 3, add: 3, equiv: 5, compare: 5, sub: 5, simplify: 7, mul: 7, div: 10 } },
  meas: { topic: null, types: { conv: 3, round: 3 } },
  stats: { topic: null, types: { mean: 6, proba: 3 } },
  prob: { topic: null, types: { word: 1, compare: 1, riddle: 1, prop: 5 } },
  geo: { topic: null, types: { geo: 3, angle: 4, pyth: 8 } },
  pct:  { topic: 'percentages', types: { of: 5, change: 7, which: 10, reverse: 10 } },
  exp:  { topic: 'exponent', types: { squares: 6, powers: 6, pexpr: 6, roots: 8, rules: 8, sci: 9 } },
  alg:  { topic: 'algebra', types: { one: 7, subst: 7, two: 8, expand: 9, func: 9 } },
};
export const CATEGORY_ORDER = ['ops', 'dec', 'frac', 'pct', 'meas', 'geo', 'stats', 'prob', 'exp', 'alg'];
export const RANGES = [10, 20, 50, 100];

const NAMES = {
  cat: {
    mix: ['Tout mélanger', 'Mix everything'], ops: ['Les 4 opérations', 'The 4 operations'], dec: ['Nombres à virgule', 'Decimals'],
    frac: ['Fractions', 'Fractions'], pct: ['Pourcentages', 'Percentages'], meas: ['Mesures', 'Measures'], stats: ['Statistiques et probabilités', 'Statistics and probability'], prob: ['Problèmes', 'Problems'], geo: ['Géométrie', 'Geometry'], exp: ['Exposants', 'Exponents'], alg: ['Algèbre', 'Algebra'],
  },
  ops: { '+': ['Addition', 'Addition'], '-': ['Soustraction', 'Subtraction'], '*': ['Multiplication', 'Multiplication'], '/': ['Division', 'Division'],
    blanks: ['Équations à trous', 'Fill the boxes'], chain: ['Calculs à 3 nombres', '3-number calculations'], prio: ['Priorité des opérations', 'Order of operations'] },
  frac: {
    of: ['Fraction d’un nombre', 'Fraction of a number'], add: ['Additionner', 'Add'], equiv: ['Fractions égales', 'Equal fractions'],
    compare: ['Comparer', 'Compare'], sub: ['Soustraire', 'Subtract'], simplify: ['Simplifier', 'Simplify'],
    mul: ['Multiplier', 'Multiply'], div: ['Diviser', 'Divide'],
  },
  pct: { of: ['Pourcentage d’un nombre', 'Percent of a number'], change: ['Augmentation ou réduction', 'Increase or decrease'],
    which: ['Trouver le pourcentage', 'Find the percentage'], reverse: ['Trouver le nombre de départ', 'Find the starting number'] },
  meas: { conv: ['Conversions', 'Unit conversions'], round: ['Arrondis', 'Rounding'] },
  stats: { mean: ['Moyennes', 'Averages'], proba: ['Probabilités', 'Probability'] },
  prob: { word: ['Petits problèmes', 'Word problems'], compare: ['Comparer et raisonner', 'Compare and reason'], riddle: ['Énigmes d’avions', 'Plane riddles'], prop: ['Proportions', 'Proportions'] },
  geo: { geo: ['Périmètre, aire et volume', 'Perimeter, area and volume'], angle: ['Angles', 'Angles'], pyth: ['Pythagore', 'Pythagoras'] },
  exp: { squares: ['Carrés', 'Squares'], pexpr: ['Calculs avec puissances', 'Calculations with powers'], roots: ['Racines carrées', 'Square roots'], powers: ['Puissances', 'Powers'], rules: ['Règles des exposants', 'Exponent rules'], sci: ['Notation scientifique', 'Scientific notation'] },
  alg: { one: ['Équation en une étape', 'One-step equation'], subst: ['Remplacer une lettre', 'Substitute a letter'],
    two: ['Équation en deux étapes', 'Two-step equation'], expand: ['Développer et réduire', 'Expand and simplify'], func: ['Fonctions', 'Functions'] },
};
const nm = (pair, fr) => (pair ? pair[fr ? 0 : 1] : '');
export const categoryName = (cat, fr) => nm(NAMES.cat[cat], fr);
// (France says « priorités opératoires », Québec « priorité des opérations ».)
export const typeName = (cat, type, fr) => (type === 'prio' && fr && G.playerCountry === 'france' ? 'Priorités opératoires'
  : nm((NAMES[cat === 'dec' ? 'ops' : cat] || {})[type], fr));

// Examples shown under each kind's button.
const TYPE_EXAMPLE = {
  ops: { '+': '7 + 5', '-': '12 − 7', '*': '7 × 6', '/': '42 ÷ 7', blanks: '☐ + ☐ = 10', chain: '24 − 16 + 36', prio: '3 + 4 × 2' },
  dec: { '+': '3,5 + 2,4', '-': '7,2 − 1,8', '*': '0,5 × 6', '/': '4,8 ÷ 2' },
  frac: { of: '1/4 de 20', add: '1/5 + 2/5', equiv: '1/2 = ?/10', compare: '3/4 ou 2/3', sub: '5/6 − 1/6', simplify: '6/8 = ?', mul: '2/3 × 12', div: '1/2 ÷ 1/4' },
  pct: { of: '25 % de 80', change: '60 − 20 %', which: '15 = ? % de 60', reverse: '30 % de ? = 12' },
  meas: { conv: '3 km = ? m', round: '47 → 50' },
  stats: { mean: 'moyenne de 4, 6, 8', proba: 'un 6 avec un dé ?' },
  prob: { word: '24 billes, elle en donne 9', compare: 'lequel va le plus vite ?', riddle: 'SR-71 − T-6 = ? m', prop: '3 cahiers = 6 $ → 5 ?' },
  geo: { geo: 'aire d’un rectangle', angle: '50° + 60° + ? = 180°', pyth: '6, 8 → ?' },
  exp: { squares: '7²', pexpr: '3² + 4²', roots: '√81 + √16', powers: '2³', rules: 'x² × x³', sci: '3 000 = 3 × 10^?' },
  alg: { one: 'x + 5 = 12', subst: 'si x = 3, 2x + 1', two: '3x + 2 = 11', expand: '3(x + 2)', func: 'y = 2x + 3' },
};
export const typeExample = (cat, type, fr) => {
  const ex = TYPE_EXAMPLE[cat]?.[type] || '';
  return fr ? ex : ex.replace(/,(\d)/g, '.$1').replace(' de ', ' of ').replace(' ou ', ' or ').replace('si x', 'if x');
};

export function playerYear() {
  return schoolYearOfLevel(G.schoolLevel || '') || Number(G.playerGrade) || 0;
}
// Kinds of a category the player's year allows (unknown year: all).
export function typesFor(cat, year = playerYear()) {
  const t = EXERCISE_CATEGORIES[cat]?.types || {};
  return Object.keys(t).filter(k => !year || year >= t[k]);
}
export function categoriesFor(year = playerYear()) {
  return CATEGORY_ORDER.filter(c => typesFor(c, year).length);
}
// "Conseillé": tables in primary school (years 1-6), random numbers after.
export const recommendedMode = (year = playerYear()) => (year && year <= 6 ? 'tables' : 'random');

export function normalizeChoice(raw, year = playerYear()) {
  const c = raw && typeof raw === 'object' ? raw : {};
  const cat = c.cat === 'mix' || categoriesFor(year).includes(c.cat) ? c.cat : 'mix';
  const allowed = cat === 'mix' ? [] : typesFor(cat, year);
  const types = Array.isArray(c.types) ? c.types.filter(t => allowed.includes(t)) : [];
  const tables = Array.isArray(c.tables) ? [...new Set(c.tables.map(Number).filter(n => n >= 1 && n <= 12))].sort((a, b) => a - b) : [];
  return {
    cat, types,
    mode: c.mode === 'random' || c.mode === 'tables' ? c.mode : recommendedMode(year),
    tables: tables.length ? tables : [year && year <= 2 ? 2 : 7],
    order: c.order === 'ordered' ? 'ordered' : 'random',
    range: RANGES.includes(Number(c.range)) ? Number(c.range) : (year === 1 ? 10 : year === 2 ? 20 : 100),
  };
}

// Read at start so the cloud save always carries it (exportSaveSnapshot).
if (G.exerciseChoice === undefined) G.exerciseChoice = load('exerciseChoice', null);

export function getExerciseChoice() {
  if (G.exerciseChoice === undefined) G.exerciseChoice = load('exerciseChoice', null);
  return normalizeChoice(G.exerciseChoice);
}

// Saves the choice and keeps the older settings in step (topics of the
// levels, practice operations, decimal operations, number range).
export function setExerciseChoice(raw) {
  const year = playerYear();
  const c = normalizeChoice(raw, year);
  G.exerciseChoice = c;
  save('exerciseChoice', c);
  const types = c.types.length ? c.types : typesFor(c.cat, year);
  if (c.cat === 'mix') {
    G.focusTopics = []; G.focusOperations = []; G.focusOperation = null;
    G.practiceOps = ['+', '-', '*', '/', 'frac', 'pct', 'dec', '^', 'alg'].filter(op => !year || year >= topicFromSchoolYear(op));
  } else if (c.cat === 'ops') {
    const basic = types.filter(t => BASIC_OPS.includes(t));
    const ops = basic.length ? basic : ['+', '-', '*', '/'].filter(op => !year || year >= (EXERCISE_CATEGORIES.ops.types[op] || 0));
    G.focusTopics = [...ops]; G.focusOperations = [...ops]; G.focusOperation = ops[0] ?? null;
    G.practiceOps = [...ops];
    if (c.mode === 'random') G.numberRangeMax = c.range;
  } else if (!EXERCISE_CATEGORIES[c.cat].topic) {
    // New categories (Mesures...): the levels keep their own questions mixed.
    G.focusTopics = []; G.focusOperations = []; G.focusOperation = null;
    G.practiceOps = ['+', '-', '*', '/', 'frac', 'pct', 'dec', '^', 'alg'].filter(op => !year || year >= topicFromSchoolYear(op));
  } else {
    G.focusTopics = [EXERCISE_CATEGORIES[c.cat].topic]; G.focusOperations = []; G.focusOperation = null;
    G.practiceOps = [{ dec: 'dec', frac: 'frac', pct: 'pct', exp: '^', alg: 'alg' }[c.cat]];
    if (c.cat === 'dec') G.decimalSettings = { ...decimalSettings(G.decimalSettings), ops: types };
  }
  save('focusTopics', G.focusTopics);
  save('focusOperations', G.focusOperations);
  save('practiceOps', G.practiceOps);
  saveAll();   // also sends the profile to the cloud (signed in)
  return c;
}

// Short label of what the player works on ("Table de 7", "Mélange : 6, 7, 8",
// "Virgules : multiplication"...). '' for 'mix'.
export function choiceLabel(choice, fr) {
  const c = normalizeChoice(choice);
  if (c.cat === 'mix') return '';
  const year = playerYear();
  const all = typesFor(c.cat, year);
  const list = (c.types.length ? c.types : all).map(t => typeName(c.cat, t, fr).toLowerCase());
  const allTicked = !c.types.length || c.types.length === all.length;
  if (c.cat === 'ops' && !c.types.some(t => BASIC_OPS.includes(t)) && c.types.length) {
    // Only new kinds (3-number calculations...): their names.
    return list.map((n, i) => (i ? n : n[0].toUpperCase() + n.slice(1))).join(', ');
  }
  if (c.cat === 'ops') {
    const onlyTimes = c.mode === 'tables' && c.types.length === 1 && c.types[0] === '*';
    const ops = allTicked || onlyTimes ? '' : ` (${list.join(', ')})`;
    if (c.mode === 'random') return (fr ? `Au hasard : 0 à ${c.range}` : `Random: 0 to ${c.range}`) + ops;
    if (c.tables.length === 12) return (fr ? 'Toutes les tables' : 'All the tables') + ops;
    if (c.tables.length > 1) return (fr ? `Mélange : ${c.tables.join(', ')}` : `Mix: ${c.tables.join(', ')}`) + ops;
    return (fr ? `Table de ${c.tables[0]}` : `${c.tables[0]} times table`) + ops;
  }
  if (all.length === 1) return typeName(c.cat, all[0], fr);   // one kind in the category: its name
  const short = { dec: fr ? 'Virgules' : 'Decimals' }[c.cat] || categoryName(c.cat, fr);
  return allTicked ? categoryName(c.cat, fr) : `${short} : ${list.join(', ')}`.replace(' : ', fr ? ' : ' : ': ');
}

// For the Endless leaderboard: a short code ("X|ops|t|7,8|*") turned back into
// words in each reader's language (screens/endless.js).
export function choiceCode(choice) {
  const c = normalizeChoice(choice);
  if (c.cat === 'mix') return '';
  return ['X', c.cat, c.mode === 'random' ? `r${c.range}` : `t${c.order === 'ordered' ? 'o' : ''}`, c.tables.join(','), c.types.join(',')].join('|').slice(0, 60);
}
export function choiceFromCode(code) {
  const [x, cat, m = '', tables = '', types = ''] = String(code || '').split('|');
  if (x !== 'X') return null;
  return { cat, mode: m.startsWith('r') ? 'random' : 'tables', range: Number(m.slice(1)) || 100, order: m === 'to' ? 'ordered' : 'random',
    tables: tables ? tables.split(',').map(Number) : [], types: types ? types.split(',') : [] };
}

// ── Questions ───────────────────────────────────────────────────────────────
// "Dans l'ordre": the next step of the table, game after game it restarts.
let _seq = { key: '', n: 0 };
export function resetExerciseSequence() { _seq = { key: '', n: 0 }; }

function square(year) {
  const b = Math.floor(Math.random() * ((year >= 9 ? 15 : 12) - 1)) + 2;
  const q = { text: `${b}² = ?`, answer: b * b, a: b, b: 2, op: '^', steps: [`${b}² = ${b} × ${b}`, `= ${b * b}`], check: `${b}² = ${b * b}` };
  q.choices = mistakeChoices(q, { low: 0, high: Math.max(225, b * b + 20), mistakes: [b * 2, b + 2, b * b + b, (b - 1) * (b - 1)] });
  return q;
}

const SUPS = { 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', 10: '¹⁰' };
function power(year) {
  const forms = [() => [Math.floor(Math.random() * 4) + 2, 3], () => [2, Math.floor(Math.random() * (year >= 9 ? 7 : 4)) + 4], () => [10, Math.floor(Math.random() * 4) + 2]];
  if (year >= 9) forms.push(() => [3, 4], () => [Math.floor(Math.random() * 3) + 2, 4]);
  const [b, e] = pick(forms)();
  const answer = b ** e;
  const q = { text: `${b}${SUPS[e]} = ?`, answer, a: b, b: e, op: '^', steps: [`${b}${SUPS[e]} = ${Array(e).fill(b).join(' × ')}`, `= ${answer}`], check: `${b}${SUPS[e]} = ${answer}` };
  q.choices = mistakeChoices(q, { low: 0, high: Math.max(answer * 2, 30), mistakes: [b * e, b ** (e - 1), b ** (e + 1), answer + b] });
  return q;
}

const FRACTION_FORMS = year => ({
  of: year < 5 ? ['ofUnit'] : ['of', 'ofUnit'],
  add: year <= 4 ? ['addHalf'] : year <= 6 ? ['addSame'] : year <= 9 ? ['addSame', 'addMultiple'] : ['addMultiple', 'addDiff'],
  equiv: ['equiv'], sub: ['subSame'], simplify: ['simplify'],
  mul: year < 9 ? ['timesInt'] : ['timesInt', 'mulFrac'], div: ['divFrac'],
});
const ALGEBRA_FORMS = year => ({
  one: year >= 8 ? ['add', 'sub', 'mul', 'div'] : ['add', 'sub', 'missingMul'],
  two: year >= 10 ? ['twoStep', 'twoStepMinus', 'paren', 'bothSides'] : ['twoStep', 'twoStepMinus', 'paren'],
});
const pick = list => list[Math.floor(Math.random() * list.length)];

export const BASIC_OPS = ['+', '-', '*', '/'];
// New challenge kinds (game/challenges.js): type → generator(year, tier).
const CHALLENGE_TYPES = { chain: chainQuestion, prio: prioQuestion, pexpr: powerExprQuestion, roots: rootQuestion, round: roundQuestion, conv: convQuestion, mean: meanQuestion, prop: propQuestion, word: wordQuestion, proba: probaQuestion, geo: geoQuestion, angle: angleQuestion, pyth: pythQuestion, riddle: riddleQuestion, compare: compareQuestion, blanks: blanksQuestion, func: funcQuestion };
// The category of a new kind and the school year it starts.
export const challengeCategory = k => CATEGORY_ORDER.find(c => EXERCISE_CATEGORIES[c].types[k] !== undefined) || 'ops';
const challengeYear = k => EXERCISE_CATEGORIES[challengeCategory(k)].types[k] ?? 99;

// ── Difficulty inside the school year ──────────────────────────────────────
// 3 steps (0 easy, 1 medium, 2 hard), starting in the middle: 4 quick right
// answers in a row → one step up; 2 mistakes among the last 3 → one step
// down. The school year itself never changes.
const TIER_QUICK_S = 7;
let _tier = { tier: 1, streak: 0, recent: [] };
export const exerciseTier = () => _tier.tier;
export function noteExerciseResult(correct, seconds) {
  const t = _tier;
  t.recent = [...t.recent, !!correct].slice(-3);
  if (correct && seconds <= TIER_QUICK_S) t.streak++;
  else if (!correct) t.streak = 0;
  if (t.streak >= 4) { t.tier = Math.min(2, t.tier + 1); t.streak = 0; t.recent = []; }
  else if (t.recent.filter(ok => !ok).length >= 2) { t.tier = Math.max(0, t.tier - 1); t.streak = 0; t.recent = []; }
}

// "Tout mélanger" (the level's own questions): now and then one of the new
// kinds the player's year allows (about 1 question in 8), from 3e année / CE2.
export function mixChallengeQuestion(year = playerYear()) {
  if (!year || Math.random() >= 0.125) return null;
  const kinds = Object.keys(CHALLENGE_TYPES).filter(k => year >= challengeYear(k));
  if (!kinds.length) return null;
  const type = pick(kinds);
  const q = CHALLENGE_TYPES[type](year, exerciseTier(), G.playerCountry, getLang());
  if (q) q.exerciseType = `mix:${type}`;
  return q;
}

// A question from the player's choice, or null ('mix': the game's own).
export function exerciseQuestion(choice = getExerciseChoice(), year = playerYear()) {
  const c = normalizeChoice(choice, year);
  if (c.cat === 'mix') return null;
  const types = c.types.length ? c.types : typesFor(c.cat, year);
  if (!types.length) return null;
  const y = year || 6;
  const cap = Math.max(100, Number(G.numberRangeMax) || 0);
  const type = pick(types);
  let q = null;
  if (CHALLENGE_TYPES[type]) {
    q = CHALLENGE_TYPES[type](y, exerciseTier(), G.playerCountry, getLang());
  } else if (c.cat === 'ops') {
    if (c.mode === 'random') q = randomQuestion(type, c.range);
    else {
      let t, n;
      if (c.order === 'ordered' && c.tables.length === 1) {
        const key = `${c.tables[0]}|${types.join(',')}`;
        if (_seq.key !== key) _seq = { key, n: 0 };
        _seq.n = (_seq.n % 12) + 1;
        t = c.tables[0]; n = _seq.n;
      } else { t = pick(c.tables); n = Math.floor(Math.random() * 12) + 1; }
      q = tableQuestion(type, t, n);
    }
  } else if (c.cat === 'dec') {
    q = makeDecimalQuestion({ ...decimalSettings(G.decimalSettings), ops: types });
  } else if (c.cat === 'frac') {
    q = type === 'compare' ? compareFractionQuestion(y) : makeFractionQuestion(y, cap, FRACTION_FORMS(y)[type]);
  } else if (c.cat === 'pct') {
    q = makePercentQuestion(y, cap, [type]);
  } else if (c.cat === 'exp') {
    q = type === 'squares' ? square(y) : type === 'rules' ? exponentRuleQuestion() : type === 'sci' ? scientificQuestion() : power(y);
  } else if (c.cat === 'alg') {
    q = type === 'subst' ? substituteQuestion(cap) : type === 'expand' ? expandQuestion() : makeSchoolAlgebraQuestion(Math.max(y, 6), cap, ALGEBRA_FORMS(y)[type]);
  }
  if (q) q.exerciseType = `${c.cat}:${type}`;
  return q;
}

// Three example calculations for the picker's live preview.
export function previewExamples(choice, year = playerYear()) {
  const c = normalizeChoice(choice, year);
  if (c.cat === 'mix') return [];
  const saved = _seq;
  _seq = { key: '', n: 0 };
  const out = [];
  for (let i = 0; i < 3; i++) {
    const q = exerciseQuestion(c, year);
    if (q) out.push(q);
  }
  _seq = saved;
  return out;
}
