// A big bank of word problems (Problèmes > Petits problèmes), so the same
// story with other numbers does not come back all the time: about 50
// stories, each with random first names, objects and places, from
// 1re année to secondaire 5. Each one returns { form, text, textEn, r,
// steps, stepsEn, wrong } (r a number), or r a string with wrongStr.
// Used by game/challenges.js wordQuestion.

const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = list => list[rnd(0, list.length - 1)];
const sn = n => (n < 0 ? `−${-n}` : String(n));
const dec = (v, fr) => String(Number(v.toFixed(2))).replace('.', fr ? ',' : '.');

// First names used in both languages, with he / she.
const NAMES = [['Léa', 'f'], ['Tom', 'm'], ['Inès', 'f'], ['Noah', 'm'], ['Zoé', 'f'], ['Adam', 'm'], ['Maya', 'f'], ['Sami', 'm'], ['Jade', 'f'], ['Hugo', 'm'],
  ['Lina', 'f'], ['Malik', 'm'], ['Emma', 'f'], ['Liam', 'm'], ['Chloé', 'f'], ['Félix', 'm'], ['Aya', 'f'], ['Nathan', 'm'], ['Rosalie', 'f'], ['William', 'm']];
const person = (not) => {
  let p; do { p = pick(NAMES); } while (not && p[0] === not.n);
  const f = p[1] === 'f';
  return { n: p[0], il: f ? 'elle' : 'il', Il: f ? 'Elle' : 'Il', he: f ? 'she' : 'he', He: f ? 'She' : 'He', his: f ? 'her' : 'his' };
};
// Things to count (FR plural, EN plural).
const THINGS = [['billes', 'marbles'], ['cartes de hockey', 'hockey cards'], ['autocollants', 'stickers'], ['crayons', 'pencils'], ['livres', 'books'], ['biscuits', 'cookies'],
  ['pommes', 'apples'], ['timbres', 'stamps'], ['coquillages', 'seashells'], ['petites voitures', 'toy cars'], ['avions en papier', 'paper planes'], ['ballons', 'balloons'],
  ['perles', 'beads'], ['figurines', 'figurines'], ['bonbons', 'candies'], ['fleurs', 'flowers']];
const money = (v, country, fr) => { const s = dec(v, fr); return country === 'france' ? (fr ? `${s} €` : `€${s}`) : fr ? `${s} $` : `$${s}`; };

// ── 1re-2e année ───────────────────────────────────────────────────────────
function small(year, tier) {
  const max = year === 1 ? [10, 15, 20][tier] : [30, 60, 100][tier];
  const P = person(), Q = person(P), [tf, te] = pick(THINGS);
  const forms = ['join', 'separate', 'compare', 'missing', 'start', 'together', 'pages', 'tree'];
  if (year >= 2) forms.push('twoStep', 'bus', 'double', 'twoStep');
  const f = pick(forms);
  const a = rnd(Math.max(3, Math.round(max / 3)), max - 2), b = rnd(2, Math.min(a - 1, max - a > 1 ? Math.max(2, max - a) : a - 1));
  if (f === 'join') return { form: f, text: `${P.n} a ${a} ${tf}. ${P.Il} en reçoit ${b} de plus. Combien en a-t-${P.il} maintenant ?`, textEn: `${P.n} has ${a} ${te}. ${P.He} gets ${b} more. How many does ${P.he} have now?`, r: a + b, steps: [`${a} + ${b} = ${a + b}`], wrong: [a - b, a + b + 1, a + b - 1, a + b + 10] };
  if (f === 'separate') return { form: f, text: `${P.n} a ${a} ${tf}. ${P.Il} en donne ${b} à ${Q.n}. Combien lui en reste-t-il ?`, textEn: `${P.n} has ${a} ${te}. ${P.He} gives ${b} to ${Q.n}. How many are left?`, r: a - b, steps: [`${a} − ${b} = ${a - b}`], wrong: [a + b, a - b + 1, a - b - 1, b] };
  if (f === 'compare') return { form: f, text: `${P.n} a ${a} ${tf} et ${Q.n} en a ${b}. Combien ${P.n} en a-t-${P.il} de plus que ${Q.n} ?`, textEn: `${P.n} has ${a} ${te} and ${Q.n} has ${b}. How many more does ${P.n} have than ${Q.n}?`, r: a - b, steps: [`${a} − ${b} = ${a - b}`], wrong: [a + b, a, b, a - b + 1] };
  if (f === 'missing') return { form: f, text: `${P.n} veut ${a} ${tf}. ${P.Il} en a déjà ${b}. Combien lui en manque-t-il ?`, textEn: `${P.n} wants ${a} ${te}. ${P.He} already has ${b}. How many more does ${P.he} need?`, r: a - b, steps: [`${b} + ? = ${a}`, `${a} − ${b} = ${a - b}`], wrong: [a + b, a, a - b + 2, b] };
  if (f === 'start') return { form: f, text: `${P.n} reçoit ${b} ${tf}. Maintenant, ${P.il} en a ${a}. Combien en avait-${P.il} au début ?`, textEn: `${P.n} gets ${b} ${te}. Now ${P.he} has ${a}. How many did ${P.he} have at the start?`, r: a - b, steps: [`? + ${b} = ${a}`, `${a} − ${b} = ${a - b}`], wrong: [a + b, a, a - b + 1, b] };
  if (f === 'together') return { form: f, text: `${P.n} a ${a - b} ${tf}, ${Q.n} en a ${b}. Combien en ont-ils ensemble ?`, textEn: `${P.n} has ${a - b} ${te}, ${Q.n} has ${b}. How many do they have together?`, r: a, steps: [`${a - b} + ${b} = ${a}`], wrong: [Math.abs(a - 2 * b) || a + 2, a + 1, a - 1, a + 10] };
  if (f === 'pages') return { form: f, text: `${P.n} lit ${a - b} pages lundi et ${b} pages mardi. Combien de pages en tout ?`, textEn: `${P.n} reads ${a - b} pages on Monday and ${b} on Tuesday. How many pages in all?`, r: a, steps: [`${a - b} + ${b} = ${a}`], wrong: [Math.abs(a - 2 * b) || a + 3, a + 1, a - 1, a + 10] };
  if (f === 'tree') return { form: f, text: `Il y a ${a} oiseaux dans un arbre. ${b} s’envolent. Combien d’oiseaux restent dans l’arbre ?`, textEn: `There are ${a} birds in a tree. ${b} fly away. How many birds stay in the tree?`, r: a - b, steps: [`${a} − ${b} = ${a - b}`], wrong: [a + b, a - b + 1, a - b - 1, b] };
  if (f === 'double') { const x = rnd(3, year === 1 ? 5 : 12); return { form: f, text: `${P.n} a ${x} ${tf}. ${Q.n} en a le double. Combien ${Q.n} en a-t-${Q.il} ?`, textEn: `${P.n} has ${x} ${te}. ${Q.n} has twice as many. How many does ${Q.n} have?`, r: 2 * x, steps: [`${x} + ${x} = ${2 * x}`], wrong: [x + 2, x, 2 * x + 1, 3 * x] }; }
  if (f === 'bus') { const c = rnd(2, Math.max(2, Math.round(max / 4))); return { form: f, text: `Dans l’avion, il y a ${a} passagers. À l’escale, ${b} descendent et ${c} montent. Combien de passagers maintenant ?`, textEn: `There are ${a} passengers on the plane. At the stop, ${b} get off and ${c} get on. How many passengers now?`, r: a - b + c, steps: [`${a} − ${b} = ${a - b}`, `${a - b} + ${c} = ${a - b + c}`], wrong: [a - b - c, a + b + c, a - b, a + c] }; }
  const c = rnd(1, Math.max(1, Math.min(a + b - 1, Math.round(max / 3))));
  return { form: 'twoStep', text: `${P.n} a ${a} ${tf}. ${P.Il} en gagne ${b}, puis en perd ${c}. Combien en a-t-${P.il} ?`, textEn: `${P.n} has ${a} ${te}. ${P.He} wins ${b}, then loses ${c}. How many does ${P.he} have?`, r: a + b - c, steps: [`${a} + ${b} = ${a + b}`, `${a + b} − ${c} = ${a + b - c}`], wrong: [a - b + c, a + b + c, a + b, a - c] };
}

// ── 3e-6e année ────────────────────────────────────────────────────────────
function middle(year, tier, country, lang) {
  const fr = lang === 'fr';
  const P = person(), Q = person(P), [tf, te] = pick(THINGS);
  const M = v => money(v, country, true), Me = v => money(v, country, false);
  const forms = ['change', 'ceil', 'remain', 'times', 'fracOf', 'fence', 'tiles', 'age', 'twoItems', 'unit', 'fill', 'floors'];
  if (year >= 4) forms.push('elapsed', 'bus', 'distance', 'trip', 'save');
  if (year >= 5) forms.push('average', 'recipe', 'discount', 'fracOf2', 'compareTimes');
  const f = pick(forms);
  const big = year >= 5 ? 2 : 1;
  if (f === 'change') {
    const cents = year >= 4 ? pick([0, 25, 50, 75]) / 100 : 0, p = rnd(2, 15 * big) + cents, bill = [5, 10, 20, 50].find(x => x > p + 1) || 50, r = Number((bill - p).toFixed(2));
    return { form: f, text: `${P.n} achète un jeu à ${M(p)} et paie avec ${M(bill)}. Combien lui rend-on ?`, textEn: `${P.n} buys a game for ${Me(p)} and pays with ${Me(bill)}. How much change?`, r,
      steps: [`${dec(bill, fr)} − ${dec(p, fr)} = ${dec(r, fr)}`], wrong: [Number((bill - p + 1).toFixed(2)), Number((p - (bill - p)).toFixed(2)) > 0 ? Number((p - (bill - p)).toFixed(2)) : r + 2, Number((r + 0.5).toFixed(2)), bill] };
  }
  if (f === 'ceil') {
    const k = pick([4, 5, 6, 8, 10, 12]), t = k * rnd(2, 8) + rnd(1, k - 1), r = Math.ceil(t / k);
    return { form: f, text: `${t} élèves partent en sortie. Une fourgonnette a ${k} places. Combien de fourgonnettes faut-il au minimum ?`, textEn: `${t} students go on a trip. A van has ${k} seats. At least how many vans are needed?`, r,
      steps: [`${t} ÷ ${k} = ${Math.floor(t / k)} ${fr ? 'reste' : 'remainder'} ${t % k}`, `${fr ? 'Il faut une fourgonnette de plus pour les' : 'One more van for the'} ${t % k} → ${r}`], wrong: [r - 1, t - k, r + 1, t % k] };
  }
  if (f === 'remain') {
    const k = pick([3, 4, 5, 6, 8, 10]), t = k * rnd(2, 9) + rnd(1, k - 1), r = t % k;
    return { form: f, text: `${P.n} range ${t} ${tf} en paquets de ${k}. Combien en reste-t-il quand ${P.il} a fait le plus de paquets possible ?`, textEn: `${P.n} packs ${t} ${te} in packs of ${k}. How many are left over after making as many packs as possible?`, r,
      steps: [`${t} ÷ ${k} = ${Math.floor(t / k)} ${fr ? 'reste' : 'remainder'} ${r}`], wrong: [Math.floor(t / k), k - r, r + 1, Math.ceil(t / k)] };
  }
  if (f === 'times') {
    const a = rnd(3, 12 * big), k = rnd(2, 5), r = a + a * k;
    return { form: f, text: `${P.n} a ${a} ${tf}. ${Q.n} en a ${k} fois plus. Combien en ont-ils ensemble ?`, textEn: `${P.n} has ${a} ${te}. ${Q.n} has ${k} times as many. How many do they have together?`, r,
      steps: [`${Q.n} : ${a} × ${k} = ${a * k}`, `${a} + ${a * k} = ${r}`], wrong: [a * k, a + k, r + a, a * (k - 1)] };
  }
  if (f === 'fracOf' || f === 'fracOf2') {
    const k = pick([2, 3, 4, 5, 6, 8, 10]), n = f === 'fracOf2' ? rnd(2, k - 1) : 1, t = k * rnd(2, 10 * big), r = (t / k) * n;
    return { form: f, text: `Un avion transporte ${t} passagers. ${n}/${k} d’entre eux sont des enfants. Combien d’enfants ?`, textEn: `A plane carries ${t} passengers. ${n}/${k} of them are children. How many children?`, r,
      steps: [`${t} ÷ ${k} = ${t / k}`, ...(n > 1 ? [`${t / k} × ${n} = ${r}`] : [])], wrong: [t - r, t / k + n, t * n, r + k].filter(v => v !== r) };
  }
  if (f === 'fence') {
    const l = rnd(5, 20 * big), w = rnd(3, l - 1), r = 2 * (l + w);
    return { form: f, text: `Un jardin rectangulaire mesure ${l} m sur ${w} m. Combien de mètres de clôture pour en faire le tour ?`, textEn: `A rectangular garden is ${l} m by ${w} m. How many metres of fence to go all around it?`, r,
      steps: [`2 × (${l} + ${w}) = ${r} m`], wrong: [l * w, l + w, r + 2, 2 * l + w] };
  }
  if (f === 'tiles') {
    const l = rnd(3, 12), w = rnd(2, 9), r = l * w;
    return { form: f, text: `Une salle mesure ${l} m sur ${w} m. Une tuile couvre 1 m². Combien de tuiles faut-il ?`, textEn: `A room is ${l} m by ${w} m. One tile covers 1 m². How many tiles are needed?`, r,
      steps: [`${l} × ${w} = ${r} m² → ${r}`], wrong: [2 * (l + w), l + w, r + l, r - w] };
  }
  if (f === 'age') {
    const a = rnd(6, 12), b = rnd(2, 9), c = rnd(2, 10), r = a + b + c;
    return { form: f, text: `${P.n} a ${a} ans. Sa cousine a ${b} ans de plus. Quel âge aura sa cousine dans ${c} ans ?`, textEn: `${P.n} is ${a}. ${P.His || P.his} cousin is ${b} years older. How old will the cousin be in ${c} years?`.replace(`${P.his} cousin`, `${P.his[0].toUpperCase() + P.his.slice(1)} cousin`), r,
      steps: [`${a} + ${b} = ${a + b}`, `${a + b} + ${c} = ${r}`], wrong: [a + c, a + b, r - b, b + c] };
  }
  if (f === 'twoItems') {
    const a = rnd(2, 6), p = rnd(1, 4), b = rnd(2, 5), q = rnd(3, 9), r = a * p + b * q;
    return { form: f, text: `${P.n} achète ${a} crayons à ${M(p)} et ${b} cahiers à ${M(q)}. Combien paie-t-${P.il} en tout ?`, textEn: `${P.n} buys ${a} pencils at ${Me(p)} and ${b} notebooks at ${Me(q)}. How much does ${P.he} pay in all?`, r,
      steps: [`${a} × ${p} = ${a * p}`, `${b} × ${q} = ${b * q}`, `${a * p} + ${b * q} = ${r}`], wrong: [a + p + b + q, (a + b) * (p + q), a * p + q, r + p] };
  }
  if (f === 'unit') {
    const u = rnd(2, 9), k = rnd(2, 6), m = rnd(2, 10); if (m === k) return middle(year, tier, country, lang);
    return { form: f, text: `${k} ${tf} coûtent ${M(u * k)}. Combien coûtent ${m} ${tf} ?`, textEn: `${k} ${te} cost ${Me(u * k)}. How much do ${m} ${te} cost?`, r: u * m,
      steps: [`1 : ${u * k} ÷ ${k} = ${u}`, `${m} × ${u} = ${u * m}`], wrong: [u * k + (m - k), u * k * m, u + m, u * m + u] };
  }
  if (f === 'fill') {
    const v = rnd(2, 9), t = v * rnd(3, 12);
    return { form: f, text: `Un robinet verse ${v} L par minute. Combien de minutes pour remplir un bac de ${t} L ?`, textEn: `A tap pours ${v} L per minute. How many minutes to fill a ${t} L tub?`, r: t / v,
      steps: [`${t} ÷ ${v} = ${t / v} min`], wrong: [t * v, t - v, t / v + 1, v] };
  }
  if (f === 'floors') {
    const fl = rnd(3, 12), w = rnd(4, 9), c = rnd(2, 4), r = fl * w * c;
    return { form: f, text: `Un immeuble a ${fl} étages. À chaque étage, il y a ${w} appartements avec ${c} fenêtres chacun. Combien de fenêtres en tout ?`, textEn: `A building has ${fl} floors. On each floor there are ${w} flats with ${c} windows each. How many windows in all?`, r,
      steps: [`${fl} × ${w} = ${fl * w}`, `${fl * w} × ${c} = ${r}`], wrong: [fl + w + c, fl * w, fl * c, r + w] };
  }
  if (f === 'elapsed') {
    const h = rnd(1, 9), m = pick([0, 10, 15, 20, 30, 40, 45]), d = pick([45, 50, 75, 80, 90, 95, 105, 110, 120]);
    const end = h * 60 + m + d, eh = Math.floor(end / 60), em = end % 60;
    const T = (hh, mm) => (fr ? `${hh} h ${String(mm).padStart(2, '0')}` : `${hh}:${String(mm).padStart(2, '0')}`);
    return { form: f, text: `Un film commence à ${T(h, m)} et dure ${d} minutes. À quelle heure finit-il ?`, textEn: `A movie starts at ${T(h, m)} and lasts ${d} minutes. What time does it end?`, rStr: T(eh, em),
      steps: [`${d} min = ${Math.floor(d / 60)} h ${d % 60} min`, `${T(h, m)} + ${Math.floor(d / 60)} h ${d % 60} min = ${T(eh, em)}`],
      wrongStr: [T(h + Math.floor(d / 100), (m + d % 100) % 60), T(eh + 1, em), T(eh, (em + 30) % 60), T(h + 1, m)] };
  }
  if (f === 'bus') {
    const k = pick([5, 10, 12, 15, 20, 30]), r = 60 / k + 1;
    return { form: f, text: `Un autobus passe toutes les ${k} minutes. Le premier passe à 8 h. Combien d’autobus passent de 8 h à 9 h, les deux compris ?`, textEn: `A bus comes every ${k} minutes. The first one comes at 8:00. How many buses come from 8:00 to 9:00, both included?`, r,
      steps: [`60 ÷ ${k} = ${60 / k}`, `${60 / k} + 1 (${fr ? 'celui de 8 h' : 'the 8:00 one'}) = ${r}`], wrong: [r - 1, k, r + 1, 60 - k] };
  }
  if (f === 'distance') {
    const v = pick([200, 300, 400, 500, 600, 800]), h = rnd(2, 5), r = v * h;
    return { form: f, text: `Un avion vole à ${v} km/h pendant ${h} heures. Quelle distance parcourt-il ?`, textEn: `A plane flies at ${v} km/h for ${h} hours. How far does it go?`, r, steps: [`${v} × ${h} = ${r} km`], wrong: [v + h, v / h, r + v, v * (h - 1)].filter(Number.isInteger) };
  }
  if (f === 'trip') {
    const d = pick([250, 400, 500, 600, 750, 800]), k = pick([5, 10, 20]), r = 2 * d * k;
    return { form: f, text: `L’école est à ${d} m de chez ${P.n}. ${P.Il} fait l’aller-retour chaque jour. Combien de mètres en ${k} jours ?`, textEn: `School is ${d} m from ${P.n}’s home. ${P.He} goes there and back every day. How many metres in ${k} days?`, r,
      steps: [`${fr ? 'Aller-retour' : 'There and back'} : 2 × ${d} = ${2 * d} m`, `${2 * d} × ${k} = ${r} m`], wrong: [d * k, 2 * d, r / 2 + d, d + k] };
  }
  if (f === 'save') {
    const s = pick([5, 6, 8, 10, 12, 15]), t = s * rnd(4, 12) - rnd(1, s - 1), r = Math.ceil(t / s);
    return { form: f, text: `${P.n} met ${M(s)} de côté chaque semaine. Combien de semaines pour acheter un vélo à ${M(t)} ?`, textEn: `${P.n} saves ${Me(s)} every week. How many weeks to buy a ${Me(t)} bike?`, r,
      steps: [`${t} ÷ ${s} = ${(t / s).toFixed(1).replace('.', fr ? ',' : '.')}`, `→ ${r} ${fr ? 'semaines (il faut une semaine complète de plus)' : 'weeks (one full week more)'}`], wrong: [r - 1, t - s, r + 1, s].filter(v => v > 0) };
  }
  if (f === 'average') {
    let v; do { v = [rnd(60, 95), rnd(60, 95), rnd(60, 95)]; } while ((v[0] + v[1] + v[2]) % 3);
    const r = (v[0] + v[1] + v[2]) / 3;
    return { form: f, text: `${P.n} a eu ${v[0]}, ${v[1]} et ${v[2]} à ses trois examens. Quelle est sa moyenne ?`, textEn: `${P.n} got ${v[0]}, ${v[1]} and ${v[2]} on three tests. What is ${P.his} average?`, r,
      steps: [`${v.join(' + ')} = ${v[0] + v[1] + v[2]}`, `${v[0] + v[1] + v[2]} ÷ 3 = ${r}`], wrong: [v[0] + v[1] + v[2], Math.max(...v), r + 1, Math.round((v[0] + v[1] + v[2]) / 2)] };
  }
  if (f === 'recipe') {
    const [a, b] = pick([[4, 6], [4, 8], [2, 6], [6, 9], [4, 10], [8, 12]]), g = pick([100, 200, 300, 400, 120, 240]), r = (g / a) * b;
    if (!Number.isInteger(r)) return middle(year, tier, country, lang);
    return { form: f, text: `Une recette de crêpes demande ${g} g de farine pour ${a} personnes. Combien de grammes pour ${b} personnes ?`, textEn: `A pancake recipe needs ${g} g of flour for ${a} people. How many grams for ${b} people?`, r,
      steps: [`1 ${fr ? 'personne' : 'person'} : ${g} ÷ ${a} = ${g / a} g`, `${b} × ${g / a} = ${r} g`], wrong: [g + (b - a), g * b, g / a + b, r + g / a] };
  }
  if (f === 'discount') {
    const p = pick([20, 40, 60, 80, 120, 200]), pc = pick([10, 25, 50, 20]), r = (p * pc) / 100;
    return { form: f, text: `Un chandail coûte ${M(p)}. Il est à ${pc} % de rabais. Combien économise-t-on ?`, textEn: `A sweater costs ${Me(p)}. It is ${pc}% off. How much do you save?`, r,
      steps: [`${pc} % ${fr ? 'de' : 'of'} ${p} = ${r}`], wrong: [p - r, pc, p - pc, r * 2] };
  }
  const a = rnd(20, 60) * 10, k = rnd(2, 4);
  return { form: 'compareTimes', text: `Un hélicoptère vole à ${a} m d’altitude. Un avion vole ${k} fois plus haut. De combien de mètres l’avion est-il plus haut ?`, textEn: `A helicopter flies at ${a} m. A plane flies ${k} times higher. How many metres higher is the plane?`, r: a * k - a,
    steps: [`${a} × ${k} = ${a * k}`, `${a * k} − ${a} = ${a * k - a}`], wrong: [a * k, a * (k + 1), a + k, a] };
}

// ── Secondaire ─────────────────────────────────────────────────────────────
function upper(year, tier, country, lang) {
  const fr = lang === 'fr';
  const P = person();
  const M = v => money(v, country, true), Me = v => money(v, country, false);
  const forms = ['triple', 'consec', 'ages', 'rect', 'taxi', 'upDown', 'needed', 'scale', 'litres', 'pctOfPct', 'proba', 'path', 'aquarium'];
  if (year >= 9) forms.push('tickets', 'plans', 'ladder', 'meet', 'speed', 'taxiBack');
  if (year >= 10) forms.push('pumps', 'growth');
  const f = pick(forms);
  if (f === 'triple') {
    const k = rnd(2, 5), x = rnd(3, 15), b = rnd(1, 12) * pick([1, -1]), s = k * x + b;
    const kf = { 2: 'double', 3: 'triple', 4: 'quadruple', 5: 'quintuple' }[k];
    return { form: f, text: `Le ${kf} d’un nombre, ${b < 0 ? 'moins' : 'plus'} ${Math.abs(b)}, donne ${s}. Quel est ce nombre ?`, textEn: `${k} times a number, ${b < 0 ? 'minus' : 'plus'} ${Math.abs(b)}, gives ${s}. What is the number?`, r: x,
      steps: [`${k}x ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${s}`, `${k}x = ${s - b}`, `x = ${x}`], wrong: [(s + b) / k, s - b, x + 1, (s / k)].filter(Number.isInteger) };
  }
  if (f === 'consec') {
    const n = rnd(3, 40), c = pick([2, 3]), s = c === 2 ? 2 * n + 1 : 3 * n + 3;
    return { form: f, text: `La somme de ${c === 2 ? 'deux' : 'trois'} nombres entiers consécutifs est ${s}. Quel est le plus petit ?`, textEn: `The sum of ${c === 2 ? 'two' : 'three'} consecutive whole numbers is ${s}. What is the smallest?`, r: n,
      steps: c === 2 ? [`x + (x + 1) = ${s}`, `2x = ${s - 1} → x = ${n}`] : [`x + (x + 1) + (x + 2) = ${s}`, `3x = ${s - 3} → x = ${n}`], wrong: [n + 1, Math.round(s / c), n - 1, s - n] };
  }
  if (f === 'ages') {
    const b = rnd(3, 12), k = rnd(2, 4), s = b * (k + 1);
    return { form: f, text: `${P.n} a ${k} fois l’âge de son petit frère. Ensemble, ils ont ${s} ans. Quel âge a le petit frère ?`, textEn: `${P.n} is ${k} times as old as ${P.his} little brother. Together they are ${s}. How old is the little brother?`, r: b,
      steps: [`x + ${k}x = ${s}`, `${k + 1}x = ${s} → x = ${b}`], wrong: [s / k, b * k, s - k, b + 1].filter(Number.isInteger) };
  }
  if (f === 'rect') {
    const w = rnd(3, 20), d = rnd(2, 10), P2 = 2 * (2 * w + d);
    return { form: f, text: `Un rectangle a un périmètre de ${P2} cm. Sa longueur dépasse sa largeur de ${d} cm. Quelle est sa largeur ?`, textEn: `A rectangle has a perimeter of ${P2} cm. Its length is ${d} cm more than its width. What is its width?`, r: w,
      steps: [`2(x + x + ${d}) = ${P2}`, `2x + ${d} = ${P2 / 2} → x = ${w}`], wrong: [w + d, P2 / 4, (P2 - d) / 2, w - 1].filter(v => Number.isInteger(v) && v > 0) };
  }
  if (f === 'taxi' || f === 'taxiBack') {
    const fix = pick([3, 4, 5]), k = pick([2, 3]), d = rnd(4, 20), T = fix + k * d;
    if (f === 'taxi') return { form: f, text: `Un taxi coûte ${M(fix)} au départ plus ${M(k)} par kilomètre. Combien coûte une course de ${d} km ?`, textEn: `A taxi costs ${Me(fix)} to start plus ${Me(k)} per kilometre. How much is a ${d} km ride?`, r: T,
      steps: [`${fix} + ${k} × ${d} = ${T}`], wrong: [(fix + k) * d, k * d, fix * d + k, T + k] };
    return { form: f, text: `Un taxi coûte ${M(fix)} au départ plus ${M(k)} par kilomètre. Une course a coûté ${M(T)}. Combien de kilomètres ?`, textEn: `A taxi costs ${Me(fix)} to start plus ${Me(k)} per kilometre. A ride cost ${Me(T)}. How many kilometres?`, r: d,
      steps: [`${fix} + ${k}x = ${T}`, `${k}x = ${T - fix} → x = ${d}`], wrong: [T / k, T - fix, (T + fix) / k, d + 1].filter(v => Number.isInteger(v) && v > 0) };
  }
  if (f === 'upDown') {
    const p = pick([10, 20, 25, 50]), base = pick([100, 200, 400, 80]), up = base * (1 + p / 100), r = up * (1 - p / 100);
    if (!Number.isInteger(r * 100)) return upper(year, tier, country, lang);
    return { form: f, text: `Un prix de ${M(base)} augmente de ${p} %, puis baisse de ${p} %. Quel est le nouveau prix ?`, textEn: `A price of ${Me(base)} goes up ${p}%, then down ${p}%. What is the new price?`, r: Number(r.toFixed(2)),
      steps: [`${base} × ${dec(1 + p / 100, fr)} = ${dec(up, fr)}`, `${dec(up, fr)} × ${dec(1 - p / 100, fr)} = ${dec(r, fr)}`], wrong: [base, Number((base * (1 - p / 100)).toFixed(2)), up, Number((base * (1 - (p * p) / 10000) + p).toFixed(2))] };
  }
  if (f === 'needed') {
    const m = pick([75, 80, 85, 70]); let a, b, c, x;
    do { a = rnd(60, 95); b = rnd(60, 95); c = rnd(60, 95); x = 4 * m - a - b - c; } while (x < 50 || x > 100);
    return { form: f, text: `${P.n} veut une moyenne de ${m} sur 4 examens. ${P.Il} a eu ${a}, ${b} et ${c}. Quelle note lui faut-il au 4e ?`, textEn: `${P.n} wants an average of ${m} over 4 tests. ${P.He} got ${a}, ${b} and ${c}. What score does ${P.he} need on the 4th?`, r: x,
      steps: [`4 × ${m} = ${4 * m}`, `${4 * m} − ${a} − ${b} − ${c} = ${x}`], wrong: [m, Math.round((a + b + c) / 3), 3 * m - a - b - c + m / 2 | 0, x + 4].filter(v => v > 0 && v !== x) };
  }
  if (f === 'scale') {
    const k = pick([100000, 200000, 250000, 50000]), d = rnd(2, 12), r = (d * k) / 100000;
    return { form: f, text: `Sur une carte à l’échelle 1 : ${k.toLocaleString(fr ? 'fr-CA' : 'en-US').replace(/ | /g, ' ')}, deux villes sont à ${d} cm. Distance réelle en km ?`, textEn: `On a 1 : ${k.toLocaleString('en-US')} map, two towns are ${d} cm apart. Real distance in km?`, r,
      steps: [`${d} × ${k} = ${d * k} cm`, `${d * k} cm = ${r} km`], wrong: [r * 10, r / 10, d * k / 1000, r + d].filter(v => v > 0) };
  }
  if (f === 'litres') {
    const a = pick([100, 150, 200, 250]), b = pick([6, 8, 9, 10, 12]), c = pick([300, 400, 500, 600, 750]), r = (b / a) * c;
    if (!Number.isInteger(r * 10)) return upper(year, tier, country, lang);
    return { form: f, text: `Une voiture utilise ${b} L d’essence pour ${a} km. Combien de litres pour ${c} km ?`, textEn: `A car uses ${b} L of gas for ${a} km. How many litres for ${c} km?`, r,
      steps: [`${c} ÷ ${a} = ${dec(c / a, fr)}`, `${b} × ${dec(c / a, fr)} = ${dec(r, fr)} L`], wrong: [b * c / 100, b + (c - a) / 10, Number(((a / b) * c / 100).toFixed(1)), Number((r + b).toFixed(1))].filter(v => v > 0) };
  }
  if (f === 'pctOfPct') {
    const p = pick([40, 50, 60, 80]), q = pick([25, 50, 75, 20]), r = (p * q) / 100;
    return { form: f, text: `${p} % des élèves font du sport. Parmi eux, ${q} % jouent au soccer. Quel pourcentage de tous les élèves joue au soccer ?`, textEn: `${p}% of the students play a sport. Of those, ${q}% play soccer. What percentage of all students play soccer?`, r,
      steps: [`${q} % ${fr ? 'de' : 'of'} ${p} % = ${dec(q / 100, fr)} × ${p} = ${r} %`], wrong: [q, p - q > 0 ? p - q : p + q, p + q > 100 ? r + 10 : p + q, Math.round((p + q) / 2)] };
  }
  if (f === 'proba') {
    const N = pick([20, 25, 50]), k = rnd(2, N / 2), r = (k / N) * 100;
    return { form: f, text: `Dans un groupe de ${N} jeunes, ${k} portent des lunettes. On en choisit un au hasard. Probabilité qu’il porte des lunettes, en % ?`, textEn: `In a group of ${N} kids, ${k} wear glasses. One is picked at random. Probability they wear glasses, in %?`, r,
      steps: [`${k} ÷ ${N} = ${dec(k / N, fr)}`, `= ${r} %`], wrong: [k, 100 - r, N - k, r + 5].filter(v => v > 0 && v < 100) };
  }
  if (f === 'path') {
    const l = rnd(6, 15), w = rnd(4, 10), r = (l + 2) * (w + 2) - l * w;
    return { form: f, text: `Un jardin de ${l} m sur ${w} m est entouré d’une allée de 1 m de large. Quelle est l’aire de l’allée en m² ?`, textEn: `A ${l} m by ${w} m garden has a 1 m wide path all around it. What is the area of the path in m²?`, r,
      steps: [`(${l} + 2) × (${w} + 2) = ${(l + 2) * (w + 2)}`, `${(l + 2) * (w + 2)} − ${l * w} = ${r} m²`], wrong: [2 * (l + w), (l + 1) * (w + 1) - l * w, r + 4, (l + 2) * (w + 2)] };
  }
  if (f === 'aquarium') {
    const l = pick([40, 50, 60, 80, 100]), w = pick([20, 25, 30, 40]), h = pick([20, 25, 30, 50]), r = (l * w * h) / 1000;
    if (!Number.isInteger(r)) return upper(year, tier, country, lang);
    return { form: f, text: `Un aquarium mesure ${l} cm × ${w} cm × ${h} cm. Combien de litres d’eau contient-il, plein ?`, textEn: `A fish tank is ${l} cm × ${w} cm × ${h} cm. How many litres of water does it hold when full?`, r,
      steps: [`${l} × ${w} × ${h} = ${l * w * h} cm³`, `1 L = 1 000 cm³ → ${r} L`], wrong: [r * 10, r / 10, l * w * h / 100, l + w + h].filter(v => v > 0) };
  }
  if (f === 'tickets') {
    const A = pick([10, 12, 15, 20]), E = pick([5, 6, 8]), a = rnd(5, 30), e = rnd(5, 30), N = a + e, T = A * a + E * e;
    return { form: f, text: `Billet adulte : ${M(A)}, billet enfant : ${M(E)}. On a vendu ${N} billets pour ${M(T)}. Combien de billets adultes ?`, textEn: `Adult ticket: ${Me(A)}, child ticket: ${Me(E)}. ${N} tickets were sold for ${Me(T)}. How many adult tickets?`, r: a,
      steps: [`x + y = ${N}`, `${A}x + ${E}y = ${T}`, `${A}x + ${E}(${N} − x) = ${T} → ${A - E}x = ${T - E * N} → x = ${a}`], wrong: [e, Math.round(T / A), N - a + 1, a + 2].filter(v => v > 0 && v !== a) };
  }
  if (f === 'plans') {
    const [a, b, c] = pick([[20, 2, 4], [30, 1, 4], [12, 3, 5], [24, 2, 5], [40, 3, 7], [15, 2, 5]]), x = a / (c - b);
    return { form: f, text: `Forfait A : ${M(a)} par mois plus ${M(b)} par Go. Forfait B : ${M(c)} par Go. Pour combien de Go les deux forfaits coûtent-ils le même prix ?`, textEn: `Plan A: ${Me(a)} a month plus ${Me(b)} per GB. Plan B: ${Me(c)} per GB. For how many GB do both plans cost the same?`, r: x,
      steps: [`${a} + ${b}x = ${c}x`, `${a} = ${c - b}x → x = ${x}`], wrong: [a / c, a / b, a / (c + b), x + 2].filter(v => Number.isInteger(v) && v > 0 && v !== x) };
  }
  if (f === 'ladder') {
    const [a, h, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]]);
    return { form: f, text: `Une échelle de ${c} m est appuyée contre un mur. Son pied est à ${a} m du mur. À quelle hauteur touche-t-elle le mur ?`, textEn: `A ${c} m ladder leans against a wall. Its foot is ${a} m from the wall. How high up the wall does it reach?`, r: h,
      steps: [`h² = ${c}² − ${a}² = ${c * c} − ${a * a} = ${h * h}`, `h = ${h} m`], wrong: [c - a, c + a, Math.round(Math.sqrt(c * c + a * a)), h + 1] };
  }
  if (f === 'meet') {
    const v1 = pick([300, 400, 500, 600]), v2 = pick([200, 300, 400, 500]), t = rnd(2, 4), d = (v1 + v2) * t;
    return { form: f, text: `Deux avions sont à ${d} km l’un de l’autre et volent l’un vers l’autre, à ${v1} km/h et ${v2} km/h. Dans combien d’heures se croisent-ils ?`, textEn: `Two planes are ${d} km apart and fly towards each other at ${v1} km/h and ${v2} km/h. In how many hours do they meet?`, r: t,
      steps: [`${fr ? 'Ils se rapprochent de' : 'They get closer by'} ${v1} + ${v2} = ${v1 + v2} km/h`, `${d} ÷ ${v1 + v2} = ${t} h`], wrong: [d / v1, t * 2, d / (v1 - v2 || 100), t + 1].filter(v => Number.isInteger(v) && v > 0 && v !== t) };
  }
  if (f === 'speed') {
    const v = 18 * rnd(2, 10), r = (v * 5) / 18;
    return { form: f, text: `Un train roule à ${v} km/h. Combien de mètres parcourt-il chaque seconde ?`, textEn: `A train goes ${v} km/h. How many metres does it travel each second?`, r,
      steps: [`${v} km/h = ${v * 1000} m ÷ 3 600 s`, `= ${r} m/s`], wrong: [v * 1000 / 60, v / 60, r * 2, v * 3.6].filter(v2 => Number.isInteger(v2) && v2 !== r) };
  }
  if (f === 'pumps') {
    const [a, b, r] = pick([[3, 6, 2], [4, 12, 3], [6, 12, 4], [10, 15, 6], [12, 24, 8], [6, 3, 2], [20, 30, 12]]);
    return { form: f, text: `Une pompe vide un bassin en ${a} h, une autre en ${b} h. Ensemble, en combien d’heures le vident-elles ?`, textEn: `One pump empties a pool in ${a} h, another in ${b} h. Together, how many hours do they take?`, r,
      steps: [`1/${a} + 1/${b} = 1/${r} ${fr ? 'du bassin par heure' : 'of the pool per hour'}`, `→ ${r} h`], wrong: [(a + b) / 2, a + b, Math.min(a, b), Math.abs(a - b)].filter(v => Number.isInteger(v) && v > 0 && v !== r) };
  }
  const p0 = pick([1000, 2000, 5000, 10000]), r = Math.round(p0 * 1.21);
  return { form: 'growth', text: `Une ville de ${p0} habitants grandit de 10 % par année. Combien d’habitants après 2 ans ?`, textEn: `A town of ${p0} people grows by 10% a year. How many people after 2 years?`, r,
    steps: [`${p0} × 1,1 = ${p0 * 1.1}`.replace(',', fr ? ',' : '.'), `${p0 * 1.1} × 1,1 = ${r}`.replace(',', fr ? ',' : '.')], wrong: [p0 * 1.2, p0 * 1.1, p0 + 2 * 10, r + p0 / 10] };
}

export function wordBank(year, tier, country = 'quebec', lang = 'fr') {
  const t = Math.max(0, Math.min(2, tier));
  return year <= 2 ? small(year, t) : year <= 6 ? middle(year, t, country, lang) : upper(year, t, country, lang);
}
