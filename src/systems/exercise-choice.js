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
import { placeQuestion, groupsQuestion, fracPicQuestion, solidsQuestion, shapesQuestion, patternQuestion, locateQuestion, timeQuestion, tempQuestion, rulerQuestion, chartQuestion } from '../game/primary.js';
import * as SEC from '../game/secondary.js';
import { getLang } from '../i18n.js';

// Kinds of each category and the school year each one starts.
export const EXERCISE_CATEGORIES = {
  num:  { topic: null, types: { place: 1, order: 7, primes: 7, gcd: 7, divis: 7, write: 7, irr: 9 } },
  ops:  { topic: null, types: { '+': 1, '-': 2, '*': 3, '/': 3, blanks: 1, groups: 2, chain: 3, prio: 5, props: 7 } },
  dec:  { topic: 'decimals', types: { '+': 4, '-': 4, '*': 5, '/': 5 } },
  frac: { topic: 'fractions', types: { pic: 2, of: 3, add: 3, equiv: 5, compare: 5, sub: 5, simplify: 7, mul: 7, div: 10 } },
  meas: { topic: null, types: { ruler: 1, time: 1, temp: 1, conv: 3, round: 3 } },
  stats: { topic: null, types: { chart: 1, proba: 1, mean: 6, count: 7, venn: 7, spread: 7, pgeo: 9, perm: 9, scatter: 9, centile: 10, odds: 11 } },
  prob: { topic: null, types: { word: 1, compare: 1, riddle: 1, prop: 5, rate: 7, inverse: 7 } },
  geo: { topic: null, types: { shapes: 1, solids: 1, pattern: 1, locate: 1, geo: 3, angle: 4, poly: 7, areas: 7, lines: 7, surf: 8, pyth: 8, vol3: 9, similar: 9, metric: 10, equifig: 11 } },
  pct:  { topic: 'percentages', types: { of: 5, change: 7, tax: 7, which: 10, reverse: 10 } },
  exp:  { topic: 'exponent', types: { squares: 6, powers: 6, pexpr: 6, roots: 8, rules: 8, sci: 9, cubes: 9, fracexp: 11, log: 11 } },
  alg:  { topic: 'algebra', types: { one: 7, subst: 7, reduce: 7, seq: 7, two: 8, expand: 9, func: 9, factor: 9, ineq: 9, system: 9, invvar: 9,
    quad: 10, expo: 10, step: 10, piece: 10, optim: 11, compose: 11, eqs: 11, fgraph: 11 } },
  an:   { topic: null, types: { analytic: 10, trig: 10, halfplane: 10, trigc: 11, vector: 11, conic: 11 } },
  fin:  { topic: null, types: { interest: 11, graph: 11 } },
};
export const CATEGORY_ORDER = ['num', 'ops', 'dec', 'frac', 'pct', 'meas', 'geo', 'stats', 'prob', 'exp', 'alg', 'an', 'fin'];
export const RANGES = [10, 20, 50, 100];

const NAMES = {
  cat: {
    mix: ['Tout mélanger', 'Mix everything'], num: ['Nombres', 'Numbers'], ops: ['Les 4 opérations', 'The 4 operations'], dec: ['Nombres à virgule', 'Decimals'],
    frac: ['Fractions', 'Fractions'], pct: ['Pourcentages', 'Percentages'], meas: ['Mesures', 'Measures'], stats: ['Statistiques et probabilités', 'Statistics and probability'], prob: ['Problèmes', 'Problems'], geo: ['Géométrie', 'Geometry'], exp: ['Exposants', 'Exponents'], alg: ['Algèbre', 'Algebra'],
    an: ['Géométrie analytique et trigonométrie', 'Analytic geometry and trigonometry'], fin: ['Finances et graphes', 'Finance and graphs'],
  },
  ops: { '+': ['Addition', 'Addition'], '-': ['Soustraction', 'Subtraction'], '*': ['Multiplication', 'Multiplication'], '/': ['Division', 'Division'],
    blanks: ['Équations à trous', 'Fill the boxes'], groups: ['Groupes et partages', 'Groups and sharing'], chain: ['Calculs à 3 nombres', '3-number calculations'], prio: ['Priorité des opérations', 'Order of operations'], props: ['Propriétés des opérations', 'Properties of operations'] },
  num: { place: ['Lire et comparer les nombres', 'Reading and comparing numbers'], order: ['Ordonner des nombres', 'Ordering numbers'], primes: ['Nombres premiers et facteurs', 'Primes and factors'],
    gcd: ['PGCD et PPCM', 'GCF and LCM'], divis: ['Critères de divisibilité', 'Divisibility rules'], write: ['Fraction, décimal, %', 'Fraction, decimal, %'], irr: ['Rationnels et irrationnels', 'Rational and irrational'] },
  frac: {
    pic: ['Fraction d’une figure', 'Fraction of a shape'], of: ['Fraction d’un nombre', 'Fraction of a number'], add: ['Additionner', 'Add'], equiv: ['Fractions égales', 'Equal fractions'],
    compare: ['Comparer', 'Compare'], sub: ['Soustraire', 'Subtract'], simplify: ['Simplifier', 'Simplify'],
    mul: ['Multiplier', 'Multiply'], div: ['Diviser', 'Divide'],
  },
  pct: { of: ['Pourcentage d’un nombre', 'Percent of a number'], change: ['Augmentation ou réduction', 'Increase or decrease'],
    which: ['Trouver le pourcentage', 'Find the percentage'], reverse: ['Trouver le nombre de départ', 'Find the starting number'], tax: ['Taxes et rabais', 'Tax and discounts'] },
  meas: { ruler: ['Mesurer avec une règle', 'Measuring with a ruler'], time: ['Le temps', 'Time'], temp: ['La température', 'Temperature'], conv: ['Conversions', 'Unit conversions'], round: ['Arrondis', 'Rounding'] },
  stats: { chart: ['Tableaux et diagrammes', 'Tables and graphs'], mean: ['Moyennes', 'Averages'], proba: ['Probabilités', 'Probability'], count: ['Dénombrement', 'Counting'], venn: ['Diagrammes de Venn', 'Venn diagrams'],
    spread: ['Médiane, mode, étendue', 'Median, mode, range'], pgeo: ['Probabilité géométrique', 'Geometric probability'], perm: ['Permutations et combinaisons', 'Permutations and combinations'],
    scatter: ['Nuage de points', 'Scatter plots'], centile: ['Rang centile', 'Percentile rank'], odds: ['Chances et espérance', 'Odds and expected value'] },
  prob: { word: ['Petits problèmes', 'Word problems'], compare: ['Comparer et raisonner', 'Compare and reason'], riddle: ['Énigmes d’avions', 'Plane riddles'], prop: ['Proportions', 'Proportions'], rate: ['Rapports et taux', 'Ratios and rates'], inverse: ['Proportionnalité inverse', 'Inverse proportion'] },
  geo: { shapes: ['Figures planes', 'Plane figures'], solids: ['Solides', 'Solids'], pattern: ['Frises et transformations', 'Patterns and transformations'], locate: ['Repérage', 'Finding a place'], geo: ['Périmètre, aire et volume', 'Perimeter, area and volume'], angle: ['Angles', 'Angles'], pyth: ['Pythagore', 'Pythagoras'],
    poly: ['Polygones', 'Polygons'], areas: ['Aires des quadrilatères', 'Areas of quadrilaterals'], lines: ['Angles et parallèles', 'Angles and parallel lines'], surf: ['Aire des solides', 'Surface area'],
    vol3: ['Volume des solides', 'Volume of solids'], similar: ['Figures semblables', 'Similar figures'], metric: ['Triangles et relations métriques', 'Triangles and metric relations'], equifig: ['Figures équivalentes', 'Equivalent figures'] },
  exp: { squares: ['Carrés', 'Squares'], pexpr: ['Calculs avec puissances', 'Calculations with powers'], roots: ['Racines carrées', 'Square roots'], powers: ['Puissances', 'Powers'], rules: ['Règles des exposants', 'Exponent rules'], sci: ['Notation scientifique', 'Scientific notation'],
    cubes: ['Cubes et racines cubiques', 'Cubes and cube roots'], fracexp: ['Exposants fractionnaires', 'Fractional exponents'], log: ['Logarithmes', 'Logarithms'] },
  alg: { one: ['Équation en une étape', 'One-step equation'], subst: ['Remplacer une lettre', 'Substitute a letter'],
    two: ['Équation en deux étapes', 'Two-step equation'], expand: ['Développer et réduire', 'Expand and simplify'], func: ['Fonctions', 'Functions'],
    reduce: ['Réduire une expression', 'Simplify an expression'], seq: ['Suites', 'Sequences'], factor: ['Factorisation', 'Factoring'], ineq: ['Inéquations', 'Inequalities'],
    system: ['Systèmes d’équations', 'Systems of equations'], invvar: ['Variation inverse', 'Inverse variation'], quad: ['Fonction de degré 2', 'Quadratic functions'],
    expo: ['Fonction exponentielle', 'Exponential functions'], step: ['Escalier et partie entière', 'Step functions'], piece: ['Par parties et périodiques', 'Piecewise and periodic'],
    optim: ['Optimisation', 'Optimization'], compose: ['Opérations sur les fonctions', 'Operations on functions'], eqs: ['Équations exponentielles et autres', 'Exponential and other equations'],
    fgraph: ['Reconnaître une fonction', 'Recognizing functions'] },
  an: { analytic: ['Distance, milieu, pente', 'Distance, midpoint, slope'], trig: ['Trigonométrie', 'Trigonometry'], halfplane: ['Demi-plans', 'Half-planes'],
    trigc: ['Cercle trigonométrique', 'Unit circle'], vector: ['Vecteurs', 'Vectors'], conic: ['Coniques', 'Conics'] },
  fin: { interest: ['Intérêt simple et composé', 'Simple and compound interest'], graph: ['Graphes', 'Graphs'] },
};
const nm = (pair, fr) => (pair ? pair[fr ? 0 : 1] : '');
export const categoryName = (cat, fr) => nm(NAMES.cat[cat], fr);
// (France says « priorités opératoires », Québec « priorité des opérations ».)
export const typeName = (cat, type, fr) => (type === 'prio' && fr && G.playerCountry === 'france' ? 'Priorités opératoires'
  : nm((NAMES[cat === 'dec' ? 'ops' : cat] || {})[type], fr));

// Examples shown under each kind's button.
const TYPE_EXAMPLE = {
  num: { place: '3 dizaines et 4 unités', order: '−0,5 ; 1/4 ; 0,3', primes: '36 = 2² × 3²', gcd: 'PGCD de 12 et 18', divis: 'divisible par 9 ?', write: '3/4 = 75 %', irr: '√2 ou √9 ?' },
  ops: { '+': '7 + 5', '-': '12 − 7', '*': '7 × 6', '/': '42 ÷ 7', blanks: '☐ + ☐ = 10', groups: '3 groupes de 4', chain: '24 − 16 + 36', prio: '3 + 4 × 2', props: '7 × 99' },
  dec: { '+': '3,5 + 2,4', '-': '7,2 − 1,8', '*': '0,5 × 6', '/': '4,8 ÷ 2' },
  frac: { pic: 'partie coloriée', of: '1/4 de 20', add: '1/5 + 2/5', equiv: '1/2 = ?/10', compare: '3/4 ou 2/3', sub: '5/6 − 1/6', simplify: '6/8 = ?', mul: '2/3 × 12', div: '1/2 ÷ 1/4' },
  pct: { of: '25 % de 80', change: '60 − 20 %', which: '15 = ? % de 60', reverse: '30 % de ? = 12', tax: 'rabais de 25 %' },
  meas: { ruler: 'le crayon mesure ? cm', time: 'quelle heure est-il ?', temp: 'le thermomètre', conv: '3 km = ? m', round: '47 → 50' },
  stats: { chart: 'lire un diagramme', mean: 'moyenne de 4, 6, 8', proba: 'un 6 avec un dé ?', count: 'pile ou face 3 fois', venn: 'hockey ET soccer', spread: 'médiane de 3, 8, 5',
    pgeo: 'toucher la cible', perm: '4! = ?', scatter: 'la tendance ?', centile: 'ton rang centile', odds: 'chances pour 3 : 5' },
  prob: { word: '24 billes, elle en donne 9', compare: 'lequel va le plus vite ?', riddle: 'SR-71 − T-6 = ? m', prop: '3 cahiers = 6 $ → 5 ?', rate: '120 km en 2 h', inverse: '4 pilotes en 6 h → 8 ?' },
  geo: { shapes: 'carré, losange…', solids: 'cube, cône, prisme…', pattern: 'quelle forme ensuite ?', locate: 'B3, (3, 2)', geo: 'aire d’un rectangle', angle: '50° + 60° + ? = 180°', pyth: '6, 8 → ?', poly: 'angles d’un hexagone', areas: 'aire d’un trapèze', lines: 'angles alternes-internes',
    surf: 'aire totale d’un cube', vol3: 'volume d’un cône', similar: 'rapport 2 → aire × ?', metric: 'CCC, CAC, ACA', equifig: 'carré de même aire' },
  exp: { squares: '7²', pexpr: '3² + 4²', roots: '√81 + √16', powers: '2³', rules: 'x² × x³', sci: '3 000 = 3 × 10^?', cubes: '∛64', fracexp: '8^(1/3)', log: 'log₂ 8' },
  alg: { one: 'x + 5 = 12', subst: 'si x = 3, 2x + 1', two: '3x + 2 = 11', expand: '3(x + 2)', func: 'y = 2x + 3', reduce: '3x + 2x', seq: '3, 7, 11, …', factor: '6x + 9 = 3(…)', ineq: '2x + 3 < 11',
    system: 'x + y = 10, x − y = 2', invvar: 'xy = 12', quad: 'y = (x − 2)² + 3', expo: 'y = 100 × 2ˣ', step: '[2,7] = ?', piece: 'période ?', optim: 'Z = 2x + 3y',
    compose: 'f(g(2))', eqs: '2ˣ = 16', fgraph: 'quelle courbe ?' },
  an: { analytic: '(1, 2) et (3, 6)', trig: 'sin 30°', halfplane: 'y > 2x + 1', trigc: 'sin(π/6)', vector: '(2, 3) + (1, −1)', conic: 'x² + y² = 25' },
  fin: { interest: '1 000 $ à 5 %', graph: 'chemin le plus court' },
};
const TYPE_EXAMPLE_EN = { place: '3 tens and 4 ones', groups: '3 groups of 4', pic: 'coloured part', ruler: 'the pencil is ? cm', time: 'what time is it?', temp: 'the thermometer',
  chart: 'read a graph', shapes: 'square, rhombus…', solids: 'cube, cone, prism…', pattern: 'which shape next?',
  order: '−0.5, 1/4, 0.3', gcd: 'GCF of 12 and 18', divis: 'divisible by 9?', irr: '√2 or √9?', tax: '25% off', count: 'a coin 3 times', venn: 'hockey AND soccer',
  spread: 'median of 3, 8, 5', pgeo: 'hit the target', scatter: 'the trend?', centile: 'your percentile rank', odds: 'odds for 3 : 5', rate: '120 km in 2 h',
  inverse: '4 pilots in 6 h → 8?', poly: 'angles of a hexagon', areas: 'area of a trapezoid', lines: 'alternate interior angles', surf: 'surface of a cube',
  vol3: 'volume of a cone', similar: 'factor 2 → area × ?', metric: 'SSS, SAS, ASA', equifig: 'square with the same area', piece: 'period?', fgraph: 'which curve?',
  analytic: '(1, 2) and (3, 6)', interest: '$1,000 at 5%', graph: 'shortest path' };
export const typeExample = (cat, type, fr) => {
  const ex = TYPE_EXAMPLE[cat]?.[type] || '';
  if (!fr && TYPE_EXAMPLE_EN[type] && cat !== 'prob') return TYPE_EXAMPLE_EN[type];
  return fr ? ex : ex.replace(/,(\d)/g, '.$1').replace(' de ', ' of ').replace(' ou ', ' or ').replace('si x', 'if x');
};

export function playerYear() {
  const year = schoolYearOfLevel(G.schoolLevel || '') || Number(G.playerGrade) || 0;
  const course = usCourse();
  return course ? course.year : year;
}

// ── Séquence (Québec secondaire 4-5), spécialité (France 1re / Terminale),
// cours (USA Grade 8-12): saved as G.mathTrack (cloud-save PERSIST_KEYS).
// It only changes the notions of the questions, never the age-based numbers.
if (G.mathTrack === undefined) G.mathTrack = load('mathTrack', null);
const US_COURSES = { alg1: { year: 9, cats: ['alg', 'exp', 'num', 'ops', 'stats', 'prob'] }, geom: { year: 10, cats: ['geo', 'an', 'meas'] },
  alg2: { year: 11, cats: ['alg', 'exp', 'stats', 'prob', 'fin'] }, precalc: { year: 12, cats: ['an', 'alg', 'exp'] } };
export function trackChoices(level = G.schoolLevel || '', fr = getLang() === 'fr') {
  const none = { label: fr ? 'JE NE SAIS PAS' : 'NOT SURE', sub: fr ? 'Un peu de tout' : 'A bit of everything', value: 'both', wide: true };
  if (/^qc-sec[45]$/.test(level)) return [
    { label: 'CST', sub: fr ? 'Maths appliquées, statistiques, finances' : 'Applied math, statistics, finance', value: 'cst' },
    { label: 'SN', sub: fr ? 'Algèbre, fonctions, trigonométrie' : 'Algebra, functions, trigonometry', value: 'sn' }, none];
  if (level === 'fr-1re') return [
    { label: fr ? 'SPÉCIALITÉ MATHS' : 'MATHS SPECIALITY', sub: fr ? 'Second degré, suites, trigonométrie' : 'Quadratics, sequences, trigonometry', value: 'spe' },
    { label: fr ? 'TRONC COMMUN' : 'COMMON CORE', sub: fr ? 'Pourcentages, statistiques, probabilités' : 'Percentages, statistics, probability', value: 'tc' }, none];
  if (level === 'fr-term') return [
    { label: fr ? 'SPÉCIALITÉ' : 'SPECIALITY', sub: fr ? 'Analyse, probabilités, géométrie' : 'Analysis, probability, geometry', value: 'spe' },
    { label: fr ? 'SPÉ + EXPERTES' : 'SPECIALITY + EXPERT', sub: fr ? 'En plus : vecteurs, coniques' : 'Plus: vectors, conics', value: 'expert' },
    { label: fr ? 'COMPLÉMENTAIRES' : 'COMPLEMENTARY', sub: fr ? 'Maths appliquées' : 'Applied maths', value: 'comp' },
    { label: fr ? 'PAS DE MATHS' : 'NO MATHS', sub: fr ? 'Révision du tronc commun' : 'Common core review', value: 'none' }, none];
  if (/^us-(8|9|10|11|12)$/.test(level)) return [
    { label: 'ALGEBRA 1', sub: fr ? 'Équations, pente, systèmes' : 'Equations, slope, systems', value: 'alg1' },
    { label: 'GEOMETRY', sub: fr ? 'Triangles, trigonométrie, volumes' : 'Triangles, trigonometry, volume', value: 'geom' },
    { label: 'ALGEBRA 2', sub: fr ? 'Fonctions, exponentielles, logarithmes' : 'Functions, exponentials, logs', value: 'alg2' },
    { label: 'PRECALCULUS', sub: fr ? 'Cercle trigonométrique, vecteurs, coniques' : 'Unit circle, vectors, conics', value: 'precalc' }, none];
  return [];
}
function usCourse() {
  if (!/^us-(8|9|10|11|12)$/.test(G.schoolLevel || '')) return null;
  return US_COURSES[G.mathTrack] || null;
}
// 'cst' | 'sn' | 'both': which secondaire 4-5 notions the player sees.
export function playerTrack() {
  const level = G.schoolLevel || '', t = G.mathTrack;
  if (!trackChoices(level, true).length) return 'both';
  if (t === 'cst' || t === 'sn') return t;
  if (t === 'spe' || t === 'expert' || t === 'alg1' || t === 'alg2' || t === 'precalc') return 'sn';
  if (t === 'tc' || t === 'comp' || t === 'none') return 'cst';
  return 'both';
}
// Kinds of only one sequence, and kinds whose year depends on it.
const TRACK_ONLY = { 'stats:centile': 'cst', 'stats:odds': 'cst', 'alg:piece': 'cst', 'alg:optim': 'cst', 'geo:equifig': 'cst', 'fin:interest': 'cst', 'fin:graph': 'cst',
  'alg:compose': 'sn', 'alg:eqs': 'sn', 'alg:fgraph': 'sn', 'exp:fracexp': 'sn', 'an:trigc': 'sn', 'an:vector': 'sn', 'an:conic': 'sn' };
const TRACK_YEAR = { 'alg:expo': { cst: 10, sn: 11 }, 'an:halfplane': { sn: 10, cst: 11 } };
// Québec program (plan 2026-11-30): some kinds start at another year than
// in France / the USA (same age elsewhere): the average in 5e année, the
// order of operations and the powers in secondaire 1.
const QC_TYPE_YEAR = { 'stats:mean': 5, 'ops:prio': 7, 'exp:squares': 7, 'exp:powers': 7, 'exp:pexpr': 7, 'frac:div': 8, 'alg:expand': 8, 'geo:pyth': 9 };
export const isQuebecLevel = (level = G.schoolLevel || '') => /^qc-/.test(level);
export function typeYear(cat, k) {
  const own = EXERCISE_CATEGORIES[cat]?.types?.[k];
  if (own === undefined) return 99;
  const key = `${cat}:${k}`, track = playerTrack();
  if (TRACK_ONLY[key] && track !== 'both' && TRACK_ONLY[key] !== track) return 99;
  if (TRACK_YEAR[key] && track !== 'both') return TRACK_YEAR[key][track];
  return (isQuebecLevel() && QC_TYPE_YEAR[key]) || own;
}
// Kinds of a category the player's year allows (unknown year: all).
export function typesFor(cat, year = playerYear()) {
  const t = EXERCISE_CATEGORIES[cat]?.types || {};
  return Object.keys(t).filter(k => !year || year >= typeYear(cat, k));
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
  if (c.types.length === 1) return typeName(c.cat, c.types[0], fr);   // one kind ticked: its name only (one line in the game)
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
const SEC_TYPES = { order: SEC.orderQuestion, primes: SEC.primesQuestion, gcd: SEC.gcdQuestion, divis: SEC.divisQuestion, write: SEC.writeQuestion, irr: SEC.irrQuestion,
  props: SEC.propsQuestion, tax: SEC.taxQuestion, rate: SEC.rateQuestion, inverse: SEC.inverseQuestion, reduce: SEC.reduceQuestion, seq: SEC.seqQuestion, factor: SEC.factorQuestion,
  ineq: SEC.ineqQuestion, system: SEC.systemQuestion, invvar: SEC.invvarQuestion, quad: SEC.quadQuestion, expo: SEC.expoQuestion, step: SEC.stepQuestion, piece: SEC.pieceQuestion,
  optim: SEC.optimQuestion, compose: SEC.composeQuestion, eqs: SEC.eqsQuestion, fgraph: SEC.fgraphQuestion, cubes: SEC.cubesQuestion, fracexp: SEC.fracexpQuestion, log: SEC.logQuestion,
  count: SEC.countQuestion, venn: SEC.vennQuestion, spread: SEC.spreadQuestion, pgeo: SEC.pgeoQuestion, perm: SEC.permQuestion, scatter: SEC.scatterQuestion, centile: SEC.centileQuestion,
  odds: SEC.oddsQuestion, poly: SEC.polyQuestion, areas: SEC.areasQuestion, lines: SEC.linesQuestion, surf: SEC.surfQuestion, vol3: SEC.vol3Question, similar: SEC.similarQuestion,
  metric: SEC.metricQuestion, equifig: SEC.equivQuestion, analytic: SEC.analyticQuestion, trig: SEC.trigQuestion, halfplane: SEC.halfplaneQuestion, trigc: SEC.trigcQuestion,
  vector: SEC.vectorQuestion, conic: SEC.conicQuestion, interest: SEC.interestQuestion, graph: SEC.graphQuestion };
const CHALLENGE_TYPES = { ...SEC_TYPES, place: placeQuestion, groups: groupsQuestion, pic: fracPicQuestion, solids: solidsQuestion, shapes: shapesQuestion, pattern: patternQuestion,
  locate: locateQuestion, time: timeQuestion, temp: tempQuestion, ruler: rulerQuestion, chart: chartQuestion, chain: chainQuestion, prio: prioQuestion, pexpr: powerExprQuestion, roots: rootQuestion, round: roundQuestion, conv: convQuestion, mean: meanQuestion, prop: propQuestion, word: wordQuestion, proba: probaQuestion, geo: geoQuestion, angle: angleQuestion, pyth: pythQuestion, riddle: riddleQuestion, compare: compareQuestion, blanks: blanksQuestion, func: funcQuestion };
// The category of a new kind and the school year it starts. (Fractions has
// its own « compare », not the Problèmes one.)
export const challengeCategory = k => CATEGORY_ORDER.find(c => !(c === 'frac' && k === 'compare') && EXERCISE_CATEGORIES[c].types[k] !== undefined) || 'ops';
const challengeYear = k => typeYear(challengeCategory(k), k);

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

// ── Variety ─────────────────────────────────────────────────────────────────
// The same kind of question with other numbers should not come back right
// away: a new question is drawn again (up to 10 times) when its form is one
// of the last 2, or its text without the numbers is one of the last 10.
const _recentForms = [], _recentTexts = [];
let _lastType = '';
const formKey = q => `${q.op}|${q.form || ''}`;
const textKey = q => String(q.text || '').replace(/[−-]?\d+([.,]\d+)?/g, '#').replace(/\s+/g, ' ');
function varied(make) {
  let q = make(), best = q;
  for (let i = 0; i < 10 && q; i++) {
    const sameForm = _recentForms.slice(-2).includes(formKey(q)), sameText = _recentTexts.includes(textKey(q));
    if (!sameForm && !sameText) { best = q; break; }
    if (!sameText) best = q;   // a new text is better than nothing
    q = make();
    if (i === 9) q = null;
  }
  if (best) {
    _recentForms.push(formKey(best)); if (_recentForms.length > 6) _recentForms.shift();
    _recentTexts.push(textKey(best)); if (_recentTexts.length > 10) _recentTexts.shift();
  }
  return best;
}

// "Tout mélanger" (the level's own questions): now and then one of the new
// kinds the player's year allows (about 1 question in 8), from 3e année / CE2.
export function mixChallengeQuestion(year = playerYear()) {
  if (!year || Math.random() >= 0.125) return null;
  const course = usCourse();
  const kinds = Object.keys(CHALLENGE_TYPES).filter(k => year >= challengeYear(k) && (!course || course.cats.includes(challengeCategory(k))));
  if (!kinds.length) return null;
  const type = pick(kinds);
  const q = varied(() => CHALLENGE_TYPES[type](year, exerciseTier(), G.playerCountry, getLang(), playerTrack()));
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
  // several kinds ticked: not the same kind twice in a row
  let type = pick(types);
  for (let i = 0; i < 4 && types.length > 1 && type === _lastType; i++) type = pick(types);
  _lastType = type;
  let q = null;
  if (CHALLENGE_TYPES[type] && challengeCategory(type) === c.cat) {
    q = varied(() => CHALLENGE_TYPES[type](y, exerciseTier(), G.playerCountry, getLang(), playerTrack()));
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
