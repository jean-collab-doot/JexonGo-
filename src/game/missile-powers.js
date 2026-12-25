// Powers of the 4 shop missiles (user asked, 2026-12-24). The missile still
// leaves only on a right answer; when it hits, its power starts:
//   fire — the plane burns, then explodes; the fire jumps to planes nearby.
//   ice  — the target bursts into crystals, the planes nearby freeze.
//   ray  — the ray bounces from the plane hit to the nearest ones.
//   nuke — a blast (zone 1), then a ring of air that pushes planes back
//          (zone 2); it reloads in 2 right answers (normal missiles meanwhile).
// The streak of right answers (G.streak, back to 0 on a mistake) makes the
// power stronger. No power in Endless mode (fair leaderboard); MULTI keeps them.
// Youngest players (glitter.js gentle mode, 1st-4th grade): the same powers,
// drawn gentle — sparkles instead of fire, a rainbow ray, a glitter mega bomb,
// snowflakes, soft sounds and kinder names.
//
import { drawFrame, preloadSprite } from './sprites.js';
import { gentleFx, drawGlitterBurst } from './glitter.js';

// ── ALL THE SETTINGS ARE HERE ───────────────────────────────────────────────
// Distances are in "plane sizes" (the player's plane), so they are the same
// on a small phone and on a big screen.
export const POWER_SETTINGS = {
  fire: {
    burnMs: 1500,            // how long a plane burns before it explodes
    spreadRadius: 2.5,       // the fire jumps to planes closer than this (plane sizes)
    // How many planes the fire can jump to, by streak: [streak from, planes]
    spreadByStreak: [[5, 3], [3, 2], [1, 1]],
    jumpMs: 260,             // how long the flame "jump" between two planes shows
    bossTicks: 3,            // on a boss: a few small burns instead
    bossTickDamage: 0.25,    // (a normal missile does 1)
    bossTickMs: 500,
    aloneBonusCoins: 2,      // nothing around to burn: this many extra coins
  },
  ice: {
    freezeRadius: 2.5,       // planes closer than this freeze (plane sizes)
    // How long they stay frozen (ms), by streak: [streak from, ms]
    freezeMsByStreak: [[5, 4000], [3, 3000], [1, 2000]],
    bossSlowMs: 3000,        // a boss is only slowed down, this long...
    bossSlowFactor: 0.45,    // ...to this share of its speed
    ringMs: 350,             // the frost wave
    aloneBonusCoins: 2,
  },
  ray: {
    bounceRadius: 3.2,       // the ray jumps to a plane closer than this (plane sizes)
    // How many bounces, by streak: [streak from, bounces]
    bouncesByStreak: [[5, 3], [3, 2], [1, 1]],
    bounceDelayMs: 110,      // time between two bounces
    beamMs: 420,             // how long a beam stays on screen
    damage: 1,               // each bounce hits like a normal missile
    bossSecondHitMs: 180,    // on a boss: a second hit after this...
    bossSecondHitDamage: 1,  // ...this strong
    aloneBonusCoins: 2,
  },
  nuke: {
    // A normal missile's blast is about 1 plane size; zone 1 is 2 times
    // that (never more), zone 2 (the ring of air) about 2 times zone 1.
    blastRadius: 2.0,        // zone 1: every plane inside explodes (plane sizes)
    pushRadius: 4.0,         // zone 2 outer edge (plane sizes)
    pushDistance: 1.6,       // how far a plane is pushed, near zone 1 (less further out)
    pushMs: 300,             // the push lasts this long
    noFireMs: 1000,          // planes in zone 2 cannot shoot this long
    ringMs: 550,             // the flash and the ring of air
    reloadAnswers: 2,        // right answers to reload (2 boxes in the HUD)
    bossDamageShare: 0.35,   // share of a boss's life taken (never all of it)
    aloneBonusCoins: 3,
  },
};

// Shop and HUD texts, one per missile id (shop.js MISSILE_TYPES). Each text
// is read when shown: the youngest players get the gentle one (GENTLE_INFO).
const NORMAL_INFO = {
  fire: { title: { fr: 'Roquette de flamme', en: 'Flame Rocket' },
    line: { fr: 'Le feu se propage', en: 'Fire spreads' },
    detail: { fr: 'L’avion touché brûle, puis explose. Le feu passe aux avions proches : plus ta série de bonnes réponses est longue, plus il passe à d’avions.',
      en: 'The plane hit burns, then explodes. The fire jumps to nearby planes: the longer your streak of right answers, the more planes it reaches.' } },
  ice: { title: { fr: 'Roquette de glace', en: 'Ice Rocket' },
    line: { fr: 'Gèle les avions proches', en: 'Freezes nearby planes' },
    detail: { fr: 'La cible éclate en cristaux et gèle les avions proches : ils deviennent bleus, ne bougent plus et ne tirent plus (2 à 4 s selon ta série). Touche un avion gelé : il se brise.',
      en: 'The target bursts into crystals and freezes nearby planes: they turn blue, stop moving and stop shooting (2 to 4 s with your streak). Hit a frozen plane: it shatters.' } },
  ray: { title: { fr: 'Rayon laser', en: 'Laser Ray' },
    line: { fr: 'Rebondit sur les avions', en: 'Bounces between planes' },
    detail: { fr: 'Le rayon touche un avion, puis rebondit sur le plus proche : 1 à 3 rebonds selon ta série de bonnes réponses.',
      en: 'The ray hits a plane, then bounces to the nearest one: 1 to 3 bounces with your streak of right answers.' } },
  nuke: { title: { fr: 'Bombe nucléaire', en: 'Nuclear Bomb' },
    line: { fr: 'Explose et repousse', en: 'Blasts and pushes back' },
    detail: { fr: 'Une grosse explosion détruit les avions tout près, puis un anneau d’air repousse les autres et les empêche de tirer. Elle se recharge en 2 bonnes réponses (tu tires des missiles normaux pendant ce temps).',
      en: 'A big blast destroys the planes close by, then a ring of air pushes the others back and stops their guns. It reloads in 2 right answers (you fire normal missiles meanwhile).' } },
};
const GENTLE_INFO = {
  fire: { title: { fr: 'Roquette étincelle', en: 'Sparkle Rocket' },
    line: { fr: 'Les étincelles se propagent', en: 'Sparkles spread' },
    detail: { fr: 'L’avion touché se couvre d’étincelles arc-en-ciel, puis part en paillettes. Les étincelles passent aux avions proches : plus ta série de bonnes réponses est longue, plus elles passent à d’avions.',
      en: 'The plane hit is covered in rainbow sparkles, then turns into glitter. The sparkles jump to nearby planes: the longer your streak of right answers, the more planes they reach.' } },
  ice: { title: { fr: 'Roquette flocon', en: 'Snowflake Rocket' },
    line: { fr: 'Gèle les avions proches', en: 'Freezes nearby planes' },
    detail: { fr: 'La cible part en flocons et gèle les avions proches : ils deviennent bleus, ne bougent plus et ne tirent plus (2 à 4 s selon ta série). Touche un avion gelé : il part en flocons.',
      en: 'The target turns into snowflakes and freezes nearby planes: they turn blue, stop moving and stop shooting (2 to 4 s with your streak). Hit a frozen plane: it turns into snowflakes.' } },
  ray: { title: { fr: 'Rayon arc-en-ciel', en: 'Rainbow Ray' },
    line: { fr: 'Rebondit sur les avions', en: 'Bounces between planes' },
    detail: { fr: 'Le rayon arc-en-ciel touche un avion, puis rebondit sur le plus proche : 1 à 3 rebonds selon ta série de bonnes réponses.',
      en: 'The rainbow ray hits a plane, then bounces to the nearest one: 1 to 3 bounces with your streak of right answers.' } },
  nuke: { title: { fr: 'Méga-bombe à paillettes', en: 'Glitter Mega Bomb' },
    line: { fr: 'Paillettes et coup de vent', en: 'Glitter and a gust of wind' },
    detail: { fr: 'Une grosse pluie de paillettes fait disparaître les avions tout près, puis un coup de vent repousse les autres et les empêche de tirer. Elle se recharge en 2 bonnes réponses (tu tires des missiles normaux pendant ce temps).',
      en: 'A big shower of glitter makes the planes close by disappear, then a gust of wind pushes the others back and stops their guns. It reloads in 2 right answers (you fire normal missiles meanwhile).' } },
};
// info.title.fr etc. pick the gentle or the normal text at the moment they are read.
const pickText = (id, key) => ({
  get fr() { return (gentleFx() ? GENTLE_INFO : NORMAL_INFO)[id][key].fr; },
  get en() { return (gentleFx() ? GENTLE_INFO : NORMAL_INFO)[id][key].en; },
});
export const POWER_INFO = Object.fromEntries(Object.keys(NORMAL_INFO).map(id =>
  [id, { title: pickText(id, 'title'), line: pickText(id, 'line'), detail: pickText(id, 'detail') }]));
// Powers in the game (all 4 since 2026-12-24).
export const POWERS_READY = ['fire', 'ice', 'ray', 'nuke'];
export const powerReady = id => POWERS_READY.includes(id);

// Plain note for the shop and the Endless mode.
export const ENDLESS_NOTE = {
  fr: 'Les pouvoirs des missiles ne marchent pas en mode Infini (classement juste pour tous).',
  en: 'Missile powers are off in Endless mode (a fair leaderboard for everyone).',
};

// ── PIXEL ART (icons and effects) ───────────────────────────────────────────
// Retro 16-bit pixel art in the JexonGo FX style (same colour ramps as the
// explosion sheets in assets/fx): one letter = one pixel, a dark outline,
// 4-5 tones from dark edge to bright core. Drawn once into small canvases,
// then scaled up with no smoothing (crisp pixels, cheap on small phones).
// The grids were made with a script (scratchpad icons2/make2.py, fx.py).
const PAL = {
  k: '#2b0d05', r: '#8e1f0b', R: '#d8401a', O: '#ff8a1c', Y: '#ffd23f', W: '#fff6c9',   // fire
  n: '#0c2550', d: '#1f5fbf', b: '#3fa2ee', B: '#93dcff', w: '#ffffff',                 // ice
  v: '#1a0f4a', p: '#6a2ee0', P: '#b05cff', c: '#2fd8ff', C: '#c8f7ff',                 // laser
  s: '#3b2a22', S: '#6b4a36',                                                           // smoke
  // gentle mode (youngest players): rainbow colours, each with a light tone
  x: '#2a1244', m: '#ff5fa2', M: '#ffb3d9', o: '#ffb13b', y: '#ffe14d',
  g: '#5ee87a', G: '#c4ffcf', q: '#4cc9ff', Q: '#c8f1ff', u: '#9b7bff', U: '#dcd0ff',
};
// Shop / HUD icons (32 x 32): flames, snowflakes, laser beam, mushroom cloud.
const ICONS = {
  fire: [
    '...............k...kOk..........',
    '...........k..krk...k........k..',
    '..........kYk.krk...........kYk.',
    '...k.......k..krrk...........k..',
    '..kOk.........krRrk.............',
    '...k..........krRrk......k......',
    '..............krRrk.....krk.....',
    '.............krRRrk....krrk.....',
    '......k.....krRYRrk....krrk.....',
    '.....krk....krRYRrk....krRrk....',
    '....krrk....krRORrk....krRrk....',
    '....krrk....krROORrk...krRRrk.k.',
    '....krRrk...krOOYORrk..krRRrkkOk',
    '.k..krRRrkk.kROYYYOOrkkrRORrk.k.',
    'kYk..krRrkrkkROYYYYORkrRORrk....',
    '.k...krRRrRRROYYYYYYOrROORrk....',
    '....krROOROOOYYWWWWYYOOYORrk....',
    '....krROYOYYYYWWWWWYYYYYYORrk...',
    '...krROYYYYYYWWWWWWWYYYYYORrk...',
    '...krROYYYWYWWWWWWWWWYWYYORrk...',
    '...krROYYWWWWWWWWWWWWWWYYORrk...',
    '...krROYYWWWWWWWWWWWWWWYYORrk...',
    '....krROYYWWWWWWWWWWWWWYYORrk...',
    '...krROYYWWWWWWWWWWWWWWYYORrk...',
    '...krROYYWYWWWWWWWWWWYWYYORrk...',
    '...krROYYYYYYYWWWWYYYYYYYORrk...',
    '....krROYYYYYYWWWWYYYYYYYORrk...',
    '....krROOOOOYYYYYYYYOOOOORrk....',
    '.....krRRRRROOYYYYOORRRRRrk.....',
    '......krrrkkkkOOOOkkkkrrrk......',
    '.......kkk....kkkk....kkk.......',
    '................................',
  ],
  ice: [
    '................................',
    '..........................n.n...',
    '........................nnbnBnn.',
    '..........n.nnn.n......nBnnBnnBn',
    '.........nbnbbBnbn......nbnbnBn.',
    '.........nBbBBBdBn.....nbBbwBBdn',
    '.....n....nnBBbnn....n..nbnBnbn.',
    '....nBn...nndBBnn...nbnnbnndnnbn',
    '...nnbn.nnBbBBBbBnn.nbn.nnbnBnn.',
    '..nBdbnnbnnnBBdnnnBnnBbn..n.n...',
    '..nbBBbnBn.nbBBn.nbnBBBBn.......',
    '..nnBbBBbnnnbBbnnnbBBdBnn.......',
    '.ndBbnBBBBbnBBbnbdBBbndbBn......',
    '..nnnnbbBbBBwwwbBBdbBnnnn.......',
    '....nbbnnnBwwwwwBnnnbbn.........',
    '.....nn...nwwwwwn...nn..........',
    '....nBdnnnbwwwwwdnnnBdn.........',
    '..nnnnbBbbBbwwwbBdbBbnnnn.......',
    '.nbBbnBBBBbnBBbnbbBBbnbdBn......',
    '..nndBBbBnnnbBBnnnbdBbbnn.......',
    '..nbBBbnbn.nbBbn.nbndBBbn.......',
    '...nbbnnbnnnBBbnnnBnnBbbn.n.n...',
    '....nBn.nnbBBbnbbnn.nbnnnnBnbnn.',
    '....nbn...nnbBnnn...nbnnbnnbnnbn',
    '.....n....nnBBdnn....n..nbnBndn.',
    '.........ndBBBBdbn.....nbBBwbBdn',
    '.........nBnbBnnBn......nBnbnbn.',
    '..........n.nn..n......nBnnBnnBn',
    '........................nnBndnn.',
    '..........................n.n...',
    '................................',
    '................................',
  ],
  ray: [
    '.......................vPv......',
    '..................v....vPv......',
    '.................vPvv..vPv..v.v.',
    '..................vvPv.vcv.vPvCv',
    '....................vPvvcvvPv.v.',
    '....................vpcvcvcv....',
    '.................vvvpPcCCCvvvvvv',
    '................vPPPcccCCCcccPPP',
    '.................vpPcCCCCCvvvvvv',
    '................vpPcCCcccpcv....',
    '...............vpPcCCCcPcvvPv...',
    '..............vpPcCCCcPpcv.vPv..',
    '.............vpPcCCCcPpvPv..vv..',
    '............vpPcCCCcPpvvPv..vcv.',
    '...........vpPcCCCcPpv.vPv...v..',
    '..........vpPcCCCcPpv...v.......',
    '.........vpPcCCCcPpv............',
    '........vPPcCCCcPpv.............',
    '.......vpPcCCCcPpv..............',
    '......vpPcCCCcPpv...............',
    '.....vpPcCCCcPpv................',
    '....vpPcCCCcPpv.................',
    '...vpPcCCCcPpv..................',
    '..vpPcCCCcPpv...................',
    '.vpPcCCCcPpv..v.................',
    'vpPcCCCcPpv..vcv................',
    'pPcCCCcPpv....v.................',
    'PcCCCcPpv.......................',
    'vCCCcPpv........................',
    '.vCcPpv.........................',
    '..vPpv..........................',
    '...vv...........................',
  ],
  nuke: [
    '.............kkkkkk.............',
    '..........kkkRRRRRRkkk..........',
    '....k....kRRRRRRRRRRRRk....k....',
    '...kSk..kRRRRRRRRRRRRRRk..kSk...',
    '....k..kRRRRRROOOOORRRRRk..k....',
    '.......kRRRROOOOOOOOORRRk.......',
    '.......kRRROOOOOOOOOOORRk.......',
    '.....kkRRROOOOYYYYYOOOORRkk..k..',
    '...kkRRRROOOOYYYWYYYOOOORRRkkSk.',
    '..kSkSRRROOOYYWWWWWYYOOORRRk.k..',
    '...kkRRRROOOYYWWWWWYYOOORRSk....',
    '...kRRRRROOOYYWWWWWYYOOORRRSk...',
    '..kRRRRRROOOOYYYWYYYOOOORRRRSk..',
    '..kRRRRRRROOOOYYYYYOOOORRRRRRk..',
    '...kRRRRRRSRRROOOOSRRRSRRRRRk...',
    '....kRRSkkkkkkYOOYkkkkkkRRRk....',
    '.....kkk....kOYWWYOk....kkk.....',
    '............kOYWWYOk............',
    '............kOYWWYOk............',
    '............kOYWWYOk............',
    '............kOYWWYOk............',
    '............kOYWWYOk............',
    '............kOYWWYOk............',
    '...........kkOYWWYOkk...........',
    '......kkkkkROOYWWYOORkkkkk......',
    '.....kRRsRRSSOOOOOOSSRRsRRk.....',
    '...kkRSSSSSROOOOOOOOOSSSSSRkk...',
    '..ksSSRRRRRRRRRRRRRRRRRRRRSsSk..',
    '.ksSSSSSSSSSSRRRRRRSSSSSSSSSSsk.',
    '..kSsSSsSSsSSSSSSSSsSSsSSsSSsk..',
    '...kkkkkkkkkkSSsSSskkkkkkkkkk...',
    '.............kkkkkk.............',
  ],
};
// A burning plane's flames (4 frames, 14 x 18) and the fireball that jumps.
const FLAME_FRAMES = [
  [
    '.......k......',
    '......krk.....',
    '......krk.....',
    '.....krrk.....',
    '....krRrk.....',
    '....krRRrk....',
    '..k.krRRrkk...',
    '.krkkrRYRrrk..',
    'krrkkROYYRRrk.',
    'krRrROYWWYRrk.',
    'krRROYWWWWORrk',
    'krRYYWWWWWYRrk',
    'krRYWWWWWWYRrk',
    'krRYWWWWWWYRrk',
    'krRYYWWWWYYRrk',
    'krRROOYYOORRrk',
    '.krrRRRRRRrrk.',
    '..kkkkkkkkkk..',
  ],
  [
    '..............',
    '......k.......',
    '.....krk......',
    '.....krk...k..',
    '.....krrk.krk.',
    '.....krRrkrk..',
    '....krRORrRrk.',
    '..k.krRYORRrk.',
    '.krkrOYWWOORrk',
    '.krrOYWWWYORrk',
    '.krRYWWWWWORrk',
    'krRYWWWWWWYRrk',
    'krRYWWWWWWYRrk',
    'krRYWWWWWWYRrk',
    'krRYYWWWWYYRrk',
    'krRROOYYOORRrk',
    '.krrRRRRRRrrk.',
    '..kkkkkkkkkk..',
  ],
  [
    '......k.......',
    '.....krk......',
    '.....krrk.....',
    '.....krRrk....',
    '.....krRrk....',
    '..k.krRRrk.k..',
    '.krkkrRRrkkrk.',
    '.krrrRYRrkkrrk',
    '.krRRYWYOrrRrk',
    '.krRYWWWYORRrk',
    'krROWWWWWYRrk.',
    'krRYWWWWWWYRrk',
    'krRYWWWWWWYRrk',
    'krRYWWWWWWYRrk',
    'krRYYWWWWYYRrk',
    'krRROOYYOORRrk',
    '.krrRRRRRRrrk.',
    '..kkkkkkkkkk..',
  ],
  [
    '..............',
    '.......k......',
    '......krk.....',
    '......krk.....',
    '.....krrk.....',
    '...kkrRrk.....',
    '..krrRORrk.k..',
    '.krRROYRrkkrk.',
    '.krROWWYOrrrk.',
    'krROYWWWYORrk.',
    'krROWWWWWYORrk',
    'krRYWWWWWWYRrk',
    'krRYWWWWWWYRrk',
    'krRYWWWWWWYRrk',
    'krRYYWWWWYYRrk',
    'krRROOYYOORRrk',
    '.krrRRRRRRrrk.',
    '..kkkkkkkkkk..',
  ],
];
const FIREBALL = [
  '...kRk...',
  '..kkRkk..',
  '.kRRRRRk.',
  'kROOYOORk',
  'kROYWYORk',
  'kRYWWWYRk',
  'kROYWYORk',
  '.kOOYOOk.',
  '..kkkkk..',
];

// Youngest players (glitter.js gentle mode, 1st-4th grade): sparkles,
// a rainbow wand and a glitter mega bomb (ice keeps its snowflakes).
const ICONS_GENTLE = {
  fire: [
    '................................',
    '.....x..................x.......',
    '....xgx........x.......xyx......',
    '....xgx.......xqx......xyx......',
    '..xxgwgxx......x......xyyyx.....',
    '.xggwwwggx..x.........xyWyx.....',
    '..xxgwgxx..xmx......xxxWWWxxx...',
    '....xgx....xmx....xxyyWWwWWyyxx.',
    '....xgx...xmmmx..xyyyWWwwwWWyyyx',
    '.....x....xmmmx...xxyyWWwWWyyxx.',
    '..........xmmmx.....xxxWWWxxx...',
    '..........xmmmx.......xyWyx.....',
    '.........xmmMmmx......xyyyx.....',
    '.........xmMMMmx.......xyx......',
    '.......xxxMMMMMxxx..x..xyx...x..',
    '...xxxxmmMMMMMMMmmxxux..x...xgx.',
    '.xxmmmmmMMMMwMMMMmmmmmxx.....x..',
    'xmmmmmmMMMMwwwMMMMmmmmmmx.......',
    '.xxmmmmmMMMMwMMMMmmmmmxx.x......',
    '...xxxxmmMMMMMMMmmxxxx..xqx.....',
    '.......xxxMMMMMxxx......xqx.....',
    '.........xmMMMmx.......xqqqx....',
    '.........xmmMmmx......xxqQqxx...',
    '..........xmmmx.....xxqqQwQqqxx.',
    '..........xmmmx....xqqqQwwwQqqqx',
    '..........xmmmx.....xxqqQwQqqxx.',
    '..........xmmmx.......xxqQqxx...',
    '...x.......xmx.........xqqqx....',
    '..xyx......xmx..........xqx.....',
    '...x........x...........xqx.....',
    '.........................x......',
    '................................',
  ],
  ray: [
    '.......................xux......',
    '.......................xux...x..',
    '......................xuuux.xgx.',
    '................x.....xuuux..x..',
    '...............xyx....xuUux.....',
    '................x..xxxxUUUxxxx..',
    '.................xxuuuUUwUUuuuxx',
    '................xuuuuUUwwwUUuuuu',
    '.................xxuuuUUwUUuuuxx',
    '...................xuuwUUUxxxx..',
    '..................xuuwuuUux.....',
    '.................xquwuuuuux.....',
    '................xqqwwuxuuux.....',
    '...............xqqwuuuxxux......',
    '..............xqqwqqxx.xux......',
    '.............xgqwqqx....x.......',
    '...........xxggwqqx.........x...',
    '..........xgggwggx.........xmx..',
    '..........xgwwggx...........x...',
    '.........xygwggx................',
    '........xyywyyx.................',
    '.......xyywyyx..................',
    '......xoywyyx...................',
    '.....xoowyyx....................',
    '....xoowoox.....................',
    '...xmowoox......................',
    '..xmmwwox.......................',
    '.xmmwooox.......................',
    'xmmwmmxx........................',
    'xmwmmx..........................',
    'xmmmx...........................',
    '.xxx............................',
  ],
  nuke: [
    '................................',
    '...........x.........x..........',
    '..........xqx.......xmx.........',
    '..........xqx.......xmx.........',
    '........xxqwqxx...xxmwmxx.......',
    '.......xqqwwwqqxxxmmwwwmmx......',
    '........xxqwqxxxyxxxmwmxx.......',
    '.....x....xqx..xyx..xmx....x....',
    '....xmx..xxqx.xyyyx.xmxx..xox...',
    '....xmx.x.xx..xyyyx..xx.x.xox...',
    '..xxmwmxxxox..xyyyx..xoxxxowoxx.',
    '.xmmwwwmmxxox.xyWyx.xoxxoowwwoox',
    '..xxmwmxx..xoxyWWWyxox..xxowoxx.',
    '....xmx.....xYWWWWWYx.....xox...',
    '....xmx.xxxxyWWWWWWWyxxxx.xox...',
    '.....xxxyyyyWWWWwWWWWyyyyxxx....',
    '.....xyyyyyWWWWwwwWWWWyyyyyx....',
    '.....xxxyyyyWWWWwWWWWyyyyxxx....',
    '....xux.xxxxyWWWWWWWyxxxx.xyx...',
    '....xux.....xYWWWWWYx.....xyx...',
    '..xxuwuxx..xoxyWWWyxox..xxywyxx.',
    '.xuuwwwuuxxox.xyWyx.xoxxyywwwyyx',
    '..xxuwuxxxox..xyyyx..xoxxxywyxx.',
    '....xux.x.xx..xyyyx..xx.x.xyx...',
    '....xux..xxqx.xyyyx.xgxx..xyx...',
    '.....x....xqx..xyx..xgx....x....',
    '........xxqwqxxxyxxxgwgxx.......',
    '.......xqqwwwqqxxxggwwwggx......',
    '........xxqwqxx...xxgwgxx.......',
    '..........xqx.......xgx.........',
    '..........xqx.......xgx.........',
    '...........x.........x..........',
  ],
};

const _gridCache = new Map();
/** A grid drawn into a canvas, 1 px per cell (cached). */
function gridCanvas(rows) {
  let c = _gridCache.get(rows);
  if (c || typeof document === 'undefined') return c || null;
  c = document.createElement('canvas');
  c.width = rows[0].length; c.height = rows.length;
  const ctx = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '.') { ctx.fillStyle = PAL[ch]; ctx.fillRect(x, y, 1, 1); }
  }));
  _gridCache.set(rows, c);
  return c;
}
/** Draws a grid centred on (x, y), px screen pixels per cell, crisp. */
function drawGrid(ctx, rows, x, y, px, alpha = 1) {
  const c = gridCanvas(rows);
  if (!c) return;
  const w = c.width * px, h = c.height * px;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha *= alpha;
  ctx.drawImage(c, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
  ctx.restore();
}

const _iconCache = {};
/** Data URL of a power's pixel icon (1 px per cell; show it with image-rendering: pixelated). */
export function powerIconUrl(id) {
  const rows = (gentleFx() && ICONS_GENTLE[id]) || ICONS[id];
  if (!rows) return '';
  const key = rows === ICONS[id] ? id : `${id}-gentle`;
  if (_iconCache[key]) return _iconCache[key];
  const c = gridCanvas(rows);
  return c ? (_iconCache[key] = c.toDataURL()) : '';
}
/** <img> tag of the icon, height in CSS px (width follows). */
export function powerIconImg(id, height = 22, cls = 'power-icon') {
  const url = powerIconUrl(id);
  return url ? `<img class="${cls}" src="${url}" alt="" style="height:${height}px" draggable="false">` : '';
}

// ── IN GAME ─────────────────────────────────────────────────────────────────
// game.js gives the few things the powers need (initMissilePowers each game).
let env = null;
let _clock = 0;         // ms since the game started (for the timed events)
let _events = [];       // { at, run } laser bounces, boss second hits
let _jumps = [];        // flame jumps on screen: { x1, y1, x2, y2, t }
let _rings = [];        // frost waves: { x, y, r, t }
let _beams = [];        // laser segments: { x1, y1, x2, y2, t }
let _blasts = [];       // nuke flash + force ring: { x, y, r1, r2, t }
let _shards = [];       // ice pieces flying: { x, y, vx, vy, t, big }
// Nuke reload: ready, or how many right answers since it was fired.
let _nuke = { ready: true, charge: 0, firedAt: -1, readyAt: 0 };
let _answerId = 0;
export function initMissilePowers(e) {
  env = e; _clock = 0; _events = []; _jumps = []; _rings = []; _beams = []; _blasts = []; _shards = [];
  _nuke = { ready: true, charge: POWER_SETTINGS.nuke.reloadAnswers, firedAt: -1, readyAt: 0 };
  _answerId = 0;
}

const fromStreak = (table, streak) => (table.find(([from]) => streak >= from) || table[table.length - 1])[1];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const later = (ms, run) => _events.push({ at: _clock + ms, run });
// Planes a power can reach: active, not the boss, not a turned ally.
const plane = o => o.active && o.type !== 'boss' && !o.turncoat;

/** The power a pilot missile brings, or null (none equipped, Endless, special gun...). */
export function missilePower(missile) {
  if (!env || !missile?.byPilot || env.powersOff()) return null;
  const id = missile.type;
  return powerReady(id) ? id : null;
}

// ── NUKE RELOAD ── game.js: powerCorrectStart() before the shots of a right
// answer, powerShotType() for each new missile, powerCorrectEnd() after.
// Fired on answer A: B and C fire normal missiles and fill the 2 boxes,
// D fires the nuke again.
export function powerCorrectStart() { _answerId++; }
export function powerShotType(type) {
  if (type !== 'nuke' || !env || env.powersOff()) return type;
  // Reloaded on an answer: it leaves from the next right answer on.
  if (!_nuke.ready || _answerId < _nuke.readyAt) return 'default';
  _nuke.ready = false; _nuke.charge = 0; _nuke.firedAt = _answerId;
  env.onCharge?.();
  return 'nuke';
}
export function powerCorrectEnd() {
  if (!env || _nuke.ready || _nuke.firedAt === _answerId) return;
  _nuke.charge++;
  if (_nuke.charge >= POWER_SETTINGS.nuke.reloadAnswers) { _nuke.ready = true; _nuke.readyAt = _answerId + 1; }
  env.onCharge?.();
}
/** For the HUD boxes: { ready, charge, need }. */
export function nukeCharge() {
  return { ready: _nuke.ready, charge: _nuke.ready ? POWER_SETTINGS.nuke.reloadAnswers : _nuke.charge, need: POWER_SETTINGS.nuke.reloadAnswers };
}

// A missile hit a plane. Returns true when the power took over the hit
// (game.js then skips its normal damage).
export function powerHit(enemy, missile) {
  if (!env) return false;
  // A frozen plane breaks into pieces at the first hit (any missile).
  if (enemy.powerFreeze && enemy.type !== 'boss') {
    enemy.powerFreeze = null;
    shatter(enemy.x, enemy.y, 7);
    env.sound('ice');
    env.destroy(enemy, 'ice');
    return true;
  }
  const id = missilePower(missile);
  if (id === 'fire') return hitFire(enemy);
  if (id === 'ice') return hitIce(enemy);
  if (id === 'ray') return hitRay(enemy, missile);
  if (id === 'nuke') return hitNuke(enemy);
  return false;
}

// ── FIRE ──
function hitFire(enemy) {
  const cfg = POWER_SETTINGS.fire;
  if (enemy.type === 'boss') {
    // A boss is not set on fire for good: the normal hit, then a few small burns.
    enemy.powerBossBurn = { ticks: cfg.bossTicks, nextMs: cfg.bossTickMs };
    return false;
  }
  if (enemy.powerBurn) return false;   // already burning: the normal hit finishes it
  const shot = { left: fromStreak(cfg.spreadByStreak, env.streak()), spread: 0, first: enemy };
  ignite(enemy, shot);
  env.sound('fire');
  return true;
}
function ignite(enemy, shot) {
  enemy.powerBurn = { leftMs: POWER_SETTINGS.fire.burnMs, shot };
  enemy.shakeTick = 7;
}

// ── ICE ── the target bursts into crystals, the planes around freeze.
function hitIce(enemy) {
  const cfg = POWER_SETTINGS.ice;
  const ms = fromStreak(cfg.freezeMsByStreak, env.streak());
  env.sound('ice');
  if (enemy.type === 'boss') {
    // A boss is only slowed down (plus the normal hit).
    enemy.powerSlow = { leftMs: cfg.bossSlowMs };
    _rings.push({ x: enemy.x, y: enemy.y, r: env.planeSize() * 1.4, t: 0 });
    return false;
  }
  const at = { x: enemy.x, y: enemy.y };
  const reach = cfg.freezeRadius * env.planeSize();
  let frozen = 0;
  for (const o of [...env.enemies()]) {
    if (o === enemy || !plane(o) || o.powerBurn || dist(o, at) > reach) continue;
    o.powerFreeze = { leftMs: ms, ms };
    o.powerNoFireMs = 0;
    frozen++;
  }
  _rings.push({ x: at.x, y: at.y, r: reach, t: 0 });
  shatter(at.x, at.y, 10);
  if (!frozen) env.bonusCoins(at.x, at.y, cfg.aloneBonusCoins);
  env.destroy(enemy, 'ice');
  return true;
}
function shatter(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, v = 2.2 + Math.random() * 2.4;
    _shards.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.2, t: 0, big: i % 3 === 0 });
  }
}

// ── LASER ── the normal hit, then the ray bounces to the nearest planes.
function hitRay(enemy, missile) {
  const cfg = POWER_SETTINGS.ray;
  env.sound('ray');
  if (enemy.type === 'boss') {
    // On a boss: a second hit a moment later.
    later(cfg.bossSecondHitMs, () => {
      if (!enemy.active) return;
      _beams.push({ x1: enemy.x - env.planeSize() * 0.5, y1: enemy.y + env.planeSize() * 0.6, x2: enemy.x, y2: enemy.y, t: 0 });
      env.damage(enemy, cfg.bossSecondHitDamage, 'ray');
    });
    return false;
  }
  const hit = new Set([enemy]);
  const reach = cfg.bounceRadius * env.planeSize();
  let left = fromStreak(cfg.bouncesByStreak, env.streak());
  const bounce = (from, first) => {
    const next = env.enemies()
      .filter(o => plane(o) && !hit.has(o) && dist(o, from) <= reach)
      .sort((p, q) => dist(p, from) - dist(q, from))[0];
    if (!next) { if (first) env.bonusCoins(from.x, from.y, cfg.aloneBonusCoins); return; }
    hit.add(next);
    left--;
    later(cfg.bounceDelayMs, () => {
      if (!next.active) return;
      _beams.push({ x1: from.x, y1: from.y, x2: next.x, y2: next.y, t: 0 });
      const at = { x: next.x, y: next.y };
      env.sound('ray');
      if (next.powerFreeze) { next.powerFreeze = null; shatter(at.x, at.y, 6); env.destroy(next, 'ice'); }
      else env.damage(next, (missile?.damage || 1) * cfg.damage, 'ray');
      if (left > 0) bounce(at, false);
    });
  };
  bounce({ x: enemy.x, y: enemy.y }, true);
  return false;
}

// ── NUKE ── zone 1: every plane explodes; zone 2 (ring around it): planes
// pushed outward and silent for a moment; enemy shots in both disappear.
// The player's plane is never touched.
function hitNuke(enemy) {
  const cfg = POWER_SETTINGS.nuke;
  const size = env.planeSize();
  const at = { x: enemy.x, y: enemy.y };
  const r1 = cfg.blastRadius * size, r2 = cfg.pushRadius * size;
  env.sound('nuke');
  env.explode(at.x, at.y, 'nuke', Math.round((r1 * 2.3) / 8.2));
  _blasts.push({ x: at.x, y: at.y, r1, r2, t: 0 });
  env.clearEnemyShots(at.x, at.y, r2);
  let others = 0;
  // A copy: destroying a plane can tidy the game's list while we go through it.
  for (const o of [...env.enemies()]) {
    if (!o.active || o.turncoat) continue;
    const d = dist(o, at);
    if (o.type === 'boss') {
      // Big damage, never the whole boss at once, and it is not pushed.
      if (o === enemy || d <= r1 + size) env.damage(o, Math.max(0.5, (o.maxHp || o.hp || 4) * cfg.bossDamageShare), 'nuke');
      continue;
    }
    if (o === enemy || d <= r1) {
      if (o !== enemy) others++;
      o.powerFreeze = null; o.powerBurn = null;
      env.destroy(o, 'default');
    } else if (d <= r2) {
      others++;
      // Pushed harder near the centre.
      const k = 1 - (d - r1) / (r2 - r1) * 0.6;
      const push = cfg.pushDistance * size * k, a = Math.atan2(o.y - at.y, o.x - at.x);
      o.powerPush = { vx: Math.cos(a) * push / cfg.pushMs, vy: Math.sin(a) * push / cfg.pushMs, leftMs: cfg.pushMs };
      o.powerNoFireMs = cfg.noFireMs;
    }
  }
  if (!others && enemy.type !== 'boss') env.bonusCoins(at.x, at.y, cfg.aloneBonusCoins);
  return true;
}

/** Planes that cannot shoot now (burning, frozen, stunned by the nuke ring). */
export function powerHoldsFire(enemy) {
  return !!(enemy.powerBurn || enemy.powerFreeze || enemy.powerNoFireMs > 0);
}
/** A plane that explodes on contact instead of hurting the player. */
export function powerBeaten(enemy) {
  return !!(enemy.powerBurn || enemy.powerFreeze);
}

// ── MOVES ── game.js calls these around its enemy update: frozen planes
// stay where they are (they still move with the world in free flight). A
// slowed boss: game.js gives its own move a shorter step.
export function powerBeforeEnemyMove() {
  if (!env) return;
  for (const e of env.enemies()) if (e.powerFreeze || (e.powerSlow && e.type !== 'boss')) e._powerPos = { x: e.x, y: e.y };
}
export function powerAfterEnemyMove(shift = { x: 0, y: 0 }) {
  if (!env) return;
  const slow = POWER_SETTINGS.ice.bossSlowFactor;
  for (const e of env.enemies()) {
    const p = e._powerPos;
    if (!p) continue;
    e._powerPos = null;
    if (e.powerFreeze) { e.x = p.x + shift.x; e.y = p.y + shift.y; }
    else if (e.powerSlow) {
      e.x = p.x + shift.x + (e.x - p.x - shift.x) * slow;
      e.y = p.y + shift.y + (e.y - p.y - shift.y) * slow;
    }
  }
}

/** Every frame (step = frames at 60 fps). */
export function updateMissilePowers(step) {
  if (!env) return;
  const ms = step * (1000 / 60);
  _clock += ms;
  for (let i = 0; i < _events.length; i++) {
    if (_events[i].at <= _clock) { const ev = _events.splice(i--, 1)[0]; ev.run(); }
  }
  const cfg = POWER_SETTINGS.fire;
  const reach = cfg.spreadRadius * env.planeSize();
  const enemies = [...env.enemies()];   // a copy (see hitNuke)
  for (const e of enemies) {
    if (!e.active) { e.powerBurn = e.powerFreeze = e.powerSlow = e.powerPush = e.powerBossBurn = null; continue; }
    if (e.powerFreeze && (e.powerFreeze.leftMs -= ms) <= 0) e.powerFreeze = null;
    if (e.powerSlow && (e.powerSlow.leftMs -= ms) <= 0) e.powerSlow = null;
    if (e.powerNoFireMs > 0) e.powerNoFireMs -= ms;
    if (e.powerPush) {
      const p = e.powerPush, d = Math.min(ms, p.leftMs);
      e.x += p.vx * d; e.y += p.vy * d;
      if ((p.leftMs -= ms) <= 0) e.powerPush = null;
    }
    if (e.powerBossBurn) {
      const b = e.powerBossBurn;
      b.nextMs -= ms;
      if (b.nextMs <= 0) {
        b.ticks--; b.nextMs = cfg.bossTickMs;
        env.damage(e, cfg.bossTickDamage, 'fire');
        if (b.ticks <= 0) e.powerBossBurn = null;
      }
      continue;
    }
    const burn = e.powerBurn;
    if (!burn) continue;
    // The fire jumps to a plane close enough, while there is fire left.
    if (burn.shot.left > 0) {
      // Nearest planes first.
      const near = enemies
        .filter(o => o !== e && plane(o) && !o.powerBurn && dist(o, e) <= reach)
        .sort((p, q) => dist(p, e) - dist(q, e));
      for (const o of near) {
        burn.shot.left--; burn.shot.spread++;
        o.powerFreeze = null;
        ignite(o, burn.shot);
        _jumps.push({ x1: e.x, y1: e.y, x2: o.x, y2: o.y, t: 0 });
        env.sound('fire');
        if (burn.shot.left <= 0) break;
      }
    }
    burn.leftMs -= ms;
    if (burn.leftMs <= 0) {
      e.powerBurn = null;
      // Nothing around to burn: a few extra coins at the target.
      if (burn.shot.first === e && burn.shot.spread === 0) env.bonusCoins(e.x, e.y, cfg.aloneBonusCoins);
      env.destroy(e, 'fire');
    }
  }
  const age = (list, max) => { for (let i = list.length - 1; i >= 0; i--) if ((list[i].t += ms) > max) list.splice(i, 1); };
  age(_jumps, cfg.jumpMs);
  age(_rings, POWER_SETTINGS.ice.ringMs);
  age(_beams, POWER_SETTINGS.ray.beamMs);
  age(_blasts, POWER_SETTINGS.nuke.ringMs);
  for (const s of _shards) { s.x += s.vx * step; s.y += s.vy * step; s.vy += 0.12 * step; }
  age(_shards, 650);
}

// A burning plane: pixel flames (4-frame loop), embers and smoke puffs, all
// on the same pixel grid (px = screen pixels per art pixel). Used in game
// and in the shop demo.
function drawBurning(ctx, x, y, size, now, seed = 0, big = false) {
  if (gentleFx()) { drawSparkling(ctx, x, y, size, now, seed, big); return; }
  // Smaller than the plane, so the plane still shows under its flames.
  const px = Math.max(1, Math.round(size / (big ? 26 : 40)));
  const f = Math.floor(now / 95 + seed) % 4;
  // smoke first (behind the flames): grey pixel puffs rising, fading
  for (let i = 0; i < 3; i++) {
    const life = ((now + seed * 300 + i * 330) % 1000) / 1000;
    const sx = x + Math.sin(seed + i * 2.3) * size * 0.18 + life * size * 0.08;
    const sy = y - size * 0.25 - life * size * 0.55;
    const a = (1 - life) * 0.8;
    const c = Math.max(1, Math.round(1 + life * 2));   // the puff grows
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.fillStyle = PAL.S;
    ctx.fillRect(Math.round(sx - c * px), Math.round(sy - (c - 1) * px), c * 2 * px, (c * 2 - 2) * px || px);
    ctx.fillRect(Math.round(sx - (c - 1) * px), Math.round(sy - c * px), ((c - 1) * 2 || 1) * px, c * 2 * px);
    ctx.fillStyle = PAL.s;
    ctx.fillRect(Math.round(sx - c * px), Math.round(sy + (c - 1) * px), c * 2 * px, px);
    ctx.restore();
  }
  // the main flame on the body, a smaller one on a wing
  const side = (Math.floor(seed * 10) % 2) ? 1 : -1;
  const small = Math.max(1, Math.round(px * 0.7));
  drawGrid(ctx, FLAME_FRAMES[(f + 2) % 4], x + side * size * 0.2, y - size * 0.02, small);
  drawGrid(ctx, FLAME_FRAMES[(f + 1) % 4], x - side * size * 0.12, y + size * 0.12, small);
  drawGrid(ctx, FLAME_FRAMES[f], x + side * size * 0.03, y - size * 0.1, px);
  // embers: single bright pixels jumping up
  for (let i = 0; i < 3; i++) {
    const life = ((now * 1.3 + seed * 500 + i * 410) % 800) / 800;
    const ex = x + Math.sin(seed * 3 + i * 1.9) * size * 0.3;
    const ey = y - size * 0.2 - life * size * 0.5;
    ctx.fillStyle = i % 2 ? PAL.Y : PAL.O;
    ctx.globalAlpha = 1 - life;
    ctx.fillRect(Math.round(ex), Math.round(ey), px, px);
  }
  ctx.globalAlpha = 1;
}

// The fireball jumping from a burning plane to the next one (a small arc),
// with a trail of ember pixels.
function drawFireJump(ctx, x1, y1, x2, y2, p, px) {
  const gentle = gentleFx();
  const at = u => ({
    x: x1 + (x2 - x1) * u,
    y: y1 + (y2 - y1) * u - Math.sin(u * Math.PI) * Math.max(24, Math.hypot(x2 - x1, y2 - y1) * 0.25),
  });
  for (let k = 1; k <= 4; k++) {
    const u = p - k * 0.07;
    if (u <= 0) break;
    const q = at(u);
    ctx.globalAlpha = 1 - k * 0.2;
    ctx.fillStyle = gentle ? PAL[RAINBOW[k % RAINBOW.length][0]] : (k % 2 ? PAL.O : PAL.R);
    ctx.fillRect(Math.round(q.x - px / 2), Math.round(q.y - px / 2), px, px);
  }
  ctx.globalAlpha = 1;
  const b = at(Math.min(1, p));
  // Gentle mode: a sparkle star flies over instead of a fireball.
  drawGrid(ctx, gentle ? STARS.L[Math.floor(p * 6) % RAINBOW.length] : FIREBALL, b.x, b.y, px);
}

// ── GENTLE MODE ART ── rainbow sparkle stars on the same pixel grid.
// RAINBOW: [colour, light tone] letters of PAL. STARS.L / STARS.S: a big and
// a small 4-point star in each colour (made once, so the grid cache keeps them).
const RAINBOW = [['m', 'M'], ['y', 'W'], ['g', 'G'], ['q', 'Q'], ['u', 'U'], ['o', 'W']];
const STAR_L = ['....x....', '...xCx...', '...xCx...', '.xxCLCxx.', 'xCCLwLCCx', '.xxCLCxx.', '...xCx...', '...xCx...', '....x....'];
const STAR_S = ['..x..', '.xCx.', 'xCwCx', '.xCx.', '..x..'];
const tintStar = (rows, [c, l]) => rows.map(r => r.replace(/C/g, c).replace(/L/g, l));
const STARS = { L: RAINBOW.map(t => tintStar(STAR_L, t)), S: RAINBOW.map(t => tintStar(STAR_S, t)) };
// Snowflakes instead of sharp ice pieces.
const FLAKE = ['...w...', '.w.B.w.', '..wBw..', 'wBBwBBw', '..wBw..', '.w.B.w.', '...w...'];
const FLAKE_S = ['.w.', 'wBw', '.w.'];

// A plane covered in sparkles (gentle "burning"): stars around it that
// twinkle (big, small, gone) in turn, and rainbow pixels rising.
function drawSparkling(ctx, x, y, size, now, seed = 0, big = false) {
  const px = Math.max(2, Math.round(size / (big ? 22 : 28)));
  const spots = [[-0.28, -0.12], [0.26, -0.2], [0.05, 0.22], [-0.05, -0.32], [0.3, 0.15]];
  spots.forEach(([dx, dy], i) => {
    const phase = Math.floor(now / 140 + seed * 2 + i * 1.7) % 4;   // 0-1 big, 2 small, 3 gone
    if (phase === 3) return;
    const col = (i + Math.floor(seed * 3)) % RAINBOW.length;
    drawGrid(ctx, phase < 2 ? STARS.L[col] : STARS.S[col], x + dx * size, y + dy * size, px);
  });
  for (let i = 0; i < 4; i++) {
    const life = ((now * 1.2 + seed * 500 + i * 300) % 900) / 900;
    ctx.fillStyle = PAL[RAINBOW[(i + Math.floor(now / 200)) % RAINBOW.length][0]];
    ctx.globalAlpha = 1 - life;
    ctx.fillRect(Math.round(x + Math.sin(seed * 3 + i * 1.9) * size * 0.32), Math.round(y - size * 0.15 - life * size * 0.5), px, px);
  }
  ctx.globalAlpha = 1;
}

// Ice pieces, frost twinkles and the nuke ring's stun sparks (same pixel rules).
const SHARD = ['..n..', '.nwn.', 'nwBbn', 'nBbdn', 'nBbdn', '.nbn.', '..n..'];
const SHARD_S = ['.n.', 'nwn', 'nbn', '.n.'];
const TWINKLE = ['..w..', '..B..', 'wBwBw', '..B..', '..w..'];
const STUN = ['.Y.', 'YWY', '.Y.'];
// Gentle mode: snowflakes instead of sharp ice pieces, a little star on a ray hit.
const shardGrid = big => (gentleFx() ? (big ? FLAKE : FLAKE_S) : (big ? SHARD : SHARD_S));
const hitTwinkle = (seed = 0) => (gentleFx() ? STARS.S[Math.abs(Math.floor(seed)) % RAINBOW.length] : TWINKLE);
// The nuke's flash and ring colours (gentle: pastel pink flash, rainbow ring).
const nukeLook = () => (gentleFx()
  ? { flash: ['#ffd6ec', '#ffffff'], ring: ['#ff5fa2', '#ffe14d', '#5ee87a', '#4cc9ff', '#9b7bff'], inner: ['#ffd6ec'] }
  : { flash: [PAL.W, '#ffffff'], ring: ['#ffffff', '#c9ecff', '#8fd3ff'], inner: ['#c9ecff'] });

const snap = (v, px) => Math.round(v / px) * px;
// A filled pixel disc (one rectangle per row of art pixels).
function drawPixelDisc(ctx, x, y, r, px, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  const n = Math.ceil(r / px);
  for (let j = -n; j < n; j++) {
    const yy = (j + 0.5) * px;
    const hw = Math.sqrt(Math.max(0, r * r - yy * yy));
    const w = snap(hw, px);
    if (w > 0) ctx.fillRect(snap(x, px) - w, snap(y, px) + j * px, w * 2, px);
  }
  ctx.restore();
}
// A pixel ring: squares along the circle, two colours alternating.
function drawPixelRing(ctx, x, y, r, px, colors, alpha = 1, thick = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  const n = Math.max(12, Math.floor((2 * Math.PI * r) / (px * 1.6)));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(snap(x + Math.cos(a) * r, px) - px / 2, snap(y + Math.sin(a) * r, px) - px / 2, px * thick, px * thick);
  }
  ctx.restore();
}
// A laser segment: dark violet edge, violet, cyan, white core, on the pixel grid.
function drawPixelBeam(ctx, x1, y1, x2, y2, px, alpha = 1) {
  const len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.ceil(len / px));
  // Gentle mode: a rainbow ray (the colour changes every 3 pixels), white core.
  const gentle = gentleFx();
  ctx.save();
  ctx.globalAlpha *= alpha;
  [[PAL.p, 3, 0], [PAL.c, 2, 1], [PAL.C, 1, 2]].forEach(([col, w, layer]) => {
    ctx.fillStyle = col;
    for (let i = 0; i <= n; i++) {
      if (gentle) ctx.fillStyle = layer === 2 ? '#ffffff' : PAL[RAINBOW[Math.floor(i / 3) % RAINBOW.length][layer]];
      const x = snap(x1 + (x2 - x1) * i / n, px), y = snap(y1 + (y2 - y1) * i / n, px);
      ctx.fillRect(x - (w * px) / 2, y - (w * px) / 2, w * px, w * px);
    }
  });
  ctx.restore();
}

// A frozen plane: drawn into a small canvas, tinted ice blue there (only on
// the plane's own pixels), then put back. One shared canvas, cheap.
let _tint = null;
export function drawFrozenPlane(ctx, e, size, draw) {
  if (typeof document === 'undefined') { draw(ctx); return; }
  const k = Math.max(1, Math.min(3, ctx.getTransform?.().a || 1));
  const S = Math.ceil(size * 1.7), P = Math.ceil(S * k);
  if (!_tint) _tint = document.createElement('canvas');
  if (_tint.width < P || _tint.height < P) { _tint.width = Math.max(_tint.width, P); _tint.height = Math.max(_tint.height, P); }
  const t = _tint.getContext('2d');
  t.setTransform(1, 0, 0, 1, 0, 0);
  t.globalCompositeOperation = 'source-over';
  t.clearRect(0, 0, P, P);
  t.setTransform(k, 0, 0, k, P / 2 - e.x * k, P / 2 - e.y * k);
  draw(t);
  t.setTransform(1, 0, 0, 1, 0, 0);
  t.globalCompositeOperation = 'source-atop';
  t.fillStyle = 'rgba(70, 165, 235, 0.62)';
  t.fillRect(0, 0, P, P);
  t.globalCompositeOperation = 'source-over';
  ctx.drawImage(_tint, 0, 0, P, P, e.x - S / 2, e.y - S / 2, S, S);
}
// Ice crystals stuck on a frozen plane, and a twinkle now and then.
function drawFrozenBits(ctx, x, y, size, now, seed = 0, left = 1) {
  const px = Math.max(2, Math.round(size / 26));
  drawGrid(ctx, shardGrid(true), x - size * 0.22, y - size * 0.05, px);
  drawGrid(ctx, shardGrid(false), x + size * 0.24, y + size * 0.08, px);
  drawGrid(ctx, shardGrid(false), x + size * 0.02, y + size * 0.26, px);
  const tw = Math.floor(now / 160 + seed * 3) % 5;
  if (tw < 2) drawGrid(ctx, TWINKLE, x + (tw ? 0.18 : -0.12) * size, y - 0.22 * size, px);
  // About to thaw: it blinks.
  if (left < 0.2 && Math.floor(now / 90) % 2) drawGrid(ctx, TWINKLE, x, y, px);
}

// Burning, frozen, slowed or stunned: drawn by game.js right after the plane.
export function drawPowerOnEnemy(ctx, e, size) {
  if (e._burnSeed == null) e._burnSeed = Math.random() * 4;
  const now = performance.now();
  if (e.powerBurn || e.powerBossBurn) drawBurning(ctx, e.x, e.y, size * (e.powerBossBurn ? 0.6 : 1), now, e._burnSeed, !!e.powerBossBurn);
  if (e.powerFreeze) drawFrozenBits(ctx, e.x, e.y, size, now, e._burnSeed, e.powerFreeze.leftMs / e.powerFreeze.ms);
  if (e.powerSlow) {
    // A slowed boss: frost twinkles around it.
    const px = Math.max(2, Math.round(size / 30));
    for (let i = 0; i < 4; i++) {
      const a = now / 700 + i * Math.PI / 2;
      drawGrid(ctx, i % 2 ? TWINKLE : shardGrid(false), e.x + Math.cos(a) * size * 0.45, e.y + Math.sin(a) * size * 0.35, px);
    }
  }
  if (e.powerNoFireMs > 0) {
    // Stunned by the nuke ring: little sparks turning over it.
    const px = Math.max(1, Math.round(size / 34));
    for (let i = 0; i < 3; i++) {
      const a = now / 180 + i * 2.1;
      drawGrid(ctx, STUN, e.x + Math.cos(a) * size * 0.3, e.y - size * 0.35 + Math.sin(a) * size * 0.08, px);
    }
  }
}

// The fly-around effects (drawn once per frame by game.js).
function drawPowerFx(ctx, size, lists) {
  const px = Math.max(2, Math.round(size / 24));
  const { jumps, rings, beams, blasts, shards } = lists;
  const S = POWER_SETTINGS;
  for (const j of jumps) drawFireJump(ctx, j.x1, j.y1, j.x2, j.y2, Math.min(1, j.t / S.fire.jumpMs), px);
  for (const r of rings) {
    // Frost wave: grows to the freeze distance, fading.
    const p = Math.min(1, r.t / S.ice.ringMs);
    drawPixelRing(ctx, r.x, r.y, r.r * (0.25 + 0.75 * p), px, [PAL.w, PAL.B, PAL.b], 1 - p * 0.7, 2);
    drawPixelRing(ctx, r.x, r.y, r.r * (0.15 + 0.6 * p), px, [PAL.B, PAL.d], (1 - p) * 0.6);
  }
  for (const b of beams) {
    const p = b.t / S.ray.beamMs;
    drawPixelBeam(ctx, b.x1, b.y1, b.x2, b.y2, Math.max(2, px - 1), p < 0.6 ? 1 : (1 - p) / 0.4);
    if (p < 0.5) drawGrid(ctx, hitTwinkle(b.x2), b.x2, b.y2, px);
  }
  const look = nukeLook();
  for (const n of blasts) {
    // Zone 1: white then yellow flash. Zone 2: a growing ring of air.
    const p = Math.min(1, n.t / S.nuke.ringMs);
    if (p < 0.35) {
      drawPixelDisc(ctx, n.x, n.y, n.r1 * (0.7 + p), px, look.flash[0], (0.35 - p) / 0.35 * 0.85);
      drawPixelDisc(ctx, n.x, n.y, n.r1 * (0.45 + p), px, look.flash[1], (0.35 - p) / 0.35);
    }
    const rr = n.r1 + (n.r2 - n.r1) * p;
    drawPixelRing(ctx, n.x, n.y, rr, px, look.ring, 1 - p, 2);
    drawPixelRing(ctx, n.x, n.y, rr * 0.92, px, look.inner, (1 - p) * 0.5);
  }
  for (const s of shards) drawGrid(ctx, shardGrid(s.big), s.x, s.y, Math.max(1, px - 1), 1 - s.t / 650);
}
export function drawMissilePowers(ctx) {
  if (!env) return;
  if (!_jumps.length && !_rings.length && !_beams.length && !_blasts.length && !_shards.length) return;
  drawPowerFx(ctx, env.planeSize(), { jumps: _jumps, rings: _rings, beams: _beams, blasts: _blasts, shards: _shards });
}

// ── SHOP DEMO (plays without buying) ────────────────────────────────────────
// A tiny looping scene with the game's own art (ocean map, enemy jets, the
// T-6, each rocket and its explosion sheet) and the same pixel effects as in
// the game: our rocket goes up, hits a plane, the power shows.
let _ocean = null;
const DEMO_LOOP = { fire: 4400, ice: 4800, ray: 4400, nuke: 5000 };
export function playPowerDemo(canvas, id) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ['enemy-basic-new', 'ship-t6', `missile-${id}`, `explosion-${id}`].forEach(k => preloadSprite(k).catch(() => {}));
  if (!_ocean) { _ocean = new Image(); _ocean.src = '/assets/Maps/ocean.png'; }
  let raf = 0;
  const start = performance.now();
  const S = Math.round(H * 0.3);                                   // plane size
  const px = Math.max(2, Math.round(S / 24));
  const me = { x: W * 0.36, y: H * 0.82 };
  const enemyAt = (p, alpha = 1) => drawFrame(ctx, 'enemy-basic-new', 0, p.x, p.y, S, S, { rotate: Math.PI, alpha });
  const FIRST = { fire: 4, ice: 5, ray: 4, nuke: 2 };
  const glitter = new Map();   // gentle mode: one glitter burst per plane (keeps its specks)
  const boom = (p, k0, k, scale = 1.5) => {   // the rocket's explosion sheet, about 560 ms
    if (gentleFx()) {   // youngest players: glitter, like every explosion of the game
      if (k < k0 || k > k0 + 700) { glitter.delete(p); return; }
      if (!glitter.has(p)) glitter.set(p, {});
      drawGlitterBurst(ctx, p.x, p.y, S * scale, (k - k0) / 700, glitter.get(p));
      return;
    }
    const f0 = FIRST[id], fr = f0 + Math.floor((k - k0) / (560 / (12 - f0)));
    if (k >= k0 && fr <= 11) drawFrame(ctx, `explosion-${id}`, fr, p.x, p.y, S * scale, S * scale);
  };
  const rocket = (from, to, k0, k1, k) => {
    if (k < k0 || k >= k1) return;
    const u = (k - k0) / (k1 - k0);
    drawFrame(ctx, `missile-${id}`, Math.floor(k / 60) % 12, from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u, S * 0.55, S * 0.55);
  };
  const shardsAt = (p, k0, k) => {
    const t = k - k0;
    if (t < 0 || t > 650) return;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3, v = 1.6 + (i % 3) * 0.7, f = t / 16.7;
      drawGrid(ctx, shardGrid(!(i % 3)), p.x + Math.cos(a) * v * f, p.y + (Math.sin(a) * v - 1) * f + 0.06 * f * f, px - 1, 1 - t / 650);
    }
  };
  const frozenAt = (p, now, left) => {
    drawFrozenPlane(ctx, p, S, c => drawFrame(c, 'enemy-basic-new', 0, p.x, p.y, S, S, { rotate: Math.PI }));
    drawFrozenBits(ctx, p.x, p.y, S, now, 1.3, left);
  };
  const drawBack = t => {
    if (_ocean.complete && _ocean.naturalWidth) {
      const sw = _ocean.naturalWidth / 4, sh = _ocean.naturalHeight / 3, fr = Math.floor(t / 110) % 12;
      const sc = Math.max(W / sw, H / sh);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(_ocean, (fr % 4) * sw, Math.floor(fr / 4) * sh, sw, sh, (W - sw * sc) / 2, (H - sh * sc) / 2, sw * sc, sh * sc);
      ctx.fillStyle = 'rgba(2,7,19,0.3)'; ctx.fillRect(0, 0, W, H);
    } else { ctx.fillStyle = '#0b3f8a'; ctx.fillRect(0, 0, W, H); }
  };
  const scenes = {
    // 0-600 rocket to A; A burns, at 900 the fire jumps to B; A explodes at
    // 2000, B at 2400. C is too far: the fire does not reach it.
    fire(k, now) {
      const A = { x: W * 0.34, y: H * 0.3 }, B = { x: W * 0.62, y: H * 0.24 }, C = { x: W * 0.88, y: H * 0.42 };
      const back = k >= 3600 ? (k - 3600) / 500 : 0;
      if (k < 2000 || back) enemyAt(A, back || 1);
      if (k < 2400 || back) enemyAt(B, back || 1);
      enemyAt(C);
      rocket({ x: me.x, y: me.y - S * 0.6 }, A, 0, 600, k);
      if (k >= 600 && k < 2000) drawBurning(ctx, A.x, A.y, S, now, 0.7);
      if (k >= 900 && k < 1160) drawFireJump(ctx, A.x, A.y, B.x, B.y, (k - 900) / 260, px);
      if (k >= 1160 && k < 2400) drawBurning(ctx, B.x, B.y, S, now, 2.1);
      boom(A, 2000, k); boom(B, 2400, k);
    },
    // 0-600 rocket to A: A bursts into crystals, the frost wave freezes B
    // (C is too far). 2300-2800 a rocket hits the frozen B: it breaks.
    ice(k, now) {
      const A = { x: W * 0.36, y: H * 0.3 }, B = { x: W * 0.6, y: H * 0.36 }, C = { x: W * 0.9, y: H * 0.22 };
      const back = k >= 4000 ? (k - 4000) / 500 : 0;
      const R = S * 1.9;
      if (k < 600 || back) enemyAt(A, back || 1);
      if (back) enemyAt(B, back);
      else if (k < 680) enemyAt(B);
      else if (k < 2800) frozenAt(B, now, Math.max(0, (2800 - k) / 2120));
      enemyAt(C);
      rocket({ x: me.x, y: me.y - S * 0.6 }, A, 0, 600, k);
      if (k >= 600 && k < 950) {
        const p = (k - 600) / 350;
        drawPixelRing(ctx, A.x, A.y, R * (0.25 + 0.75 * p), px, [PAL.w, PAL.B, PAL.b], 1 - p * 0.7, 2);
      }
      shardsAt(A, 600, k); boom(A, 600, k, 1.3);
      rocket({ x: me.x, y: me.y - S * 0.6 }, B, 2300, 2800, k);
      shardsAt(B, 2800, k); boom(B, 2800, k, 1.3);
    },
    // 0-500 rocket to A, A explodes; the ray jumps A -> B -> C (D too far).
    ray(k) {
      const A = { x: W * 0.3, y: H * 0.34 }, B = { x: W * 0.52, y: H * 0.2 }, C = { x: W * 0.72, y: H * 0.38 }, D = { x: W * 0.92, y: H * 0.16 };
      const back = k >= 3600 ? (k - 3600) / 500 : 0;
      if (k < 500 || back) enemyAt(A, back || 1);
      if (k < 620 || back) enemyAt(B, back || 1);
      if (k < 740 || back) enemyAt(C, back || 1);
      enemyAt(D);
      rocket({ x: me.x, y: me.y - S * 0.6 }, A, 0, 500, k);
      [[A, B, 620], [B, C, 740]].forEach(([p, q, k0]) => {
        if (k >= k0 && k < k0 + 420) {
          const t = (k - k0) / 420;
          drawPixelBeam(ctx, p.x, p.y, q.x, q.y, px - 1, t < 0.6 ? 1 : (1 - t) / 0.4);
          if (t < 0.5) drawGrid(ctx, hitTwinkle(q.x), q.x, q.y, px);
        }
      });
      boom(A, 500, k, 1.3); boom(B, 620, k, 1.3); boom(C, 740, k, 1.3);
    },
    // 0-650 rocket to A: flash and mushroom (zone 1: A and B explode), the
    // ring of air pushes C away and stops its guns; D is out of reach.
    nuke(k, now) {
      const A = { x: W * 0.42, y: H * 0.34 }, B = { x: W * 0.42 + S * 0.75, y: H * 0.3 };
      const C0 = { x: W * 0.42 - S * 1.45, y: H * 0.42 }, D = { x: W * 0.92, y: H * 0.2 };
      const r1 = S * 1.05, r2 = S * 2.1;
      const back = k >= 4200 ? (k - 4200) / 500 : 0;
      if (k < 650 || back) { enemyAt(A, back || 1); enemyAt(B, back || 1); }
      const pushT = Math.min(1, Math.max(0, (k - 650) / 300));
      const C = back ? C0 : { x: C0.x - S * 0.7 * pushT, y: C0.y + S * 0.25 * pushT };
      enemyAt(C);
      if (k >= 650 && k < 1650 && !back) {
        for (let i = 0; i < 3; i++) {
          const a = now / 180 + i * 2.1;
          drawGrid(ctx, STUN, C.x + Math.cos(a) * S * 0.3, C.y - S * 0.35 + Math.sin(a) * S * 0.08, Math.max(1, px - 1));
        }
      }
      enemyAt(D);
      rocket({ x: me.x, y: me.y - S * 0.6 }, A, 0, 650, k);
      if (k >= 650) {
        boom(A, 650, k, r1 * 2.3 / S);
        const p = Math.min(1, (k - 650) / 550);
        const look = nukeLook();
        if (p < 0.35) {
          drawPixelDisc(ctx, A.x, A.y, r1 * (0.7 + p), px, look.flash[0], (0.35 - p) / 0.35 * 0.85);
          drawPixelDisc(ctx, A.x, A.y, r1 * (0.45 + p), px, look.flash[1], (0.35 - p) / 0.35);
        }
        if (p < 1) drawPixelRing(ctx, A.x, A.y, r1 + (r2 - r1) * p, px, look.ring, 1 - p, 2);
      }
    },
  };
  const frame = now => {
    const t = now - start;
    const k = t % (DEMO_LOOP[id] || 4400);
    drawBack(t);
    scenes[id]?.(k, now);
    drawFrame(ctx, 'ship-t6', Math.floor(t / 80) % 10, me.x, me.y, S * 1.1, S * 1.1);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
