// Powers of the 4 shop missiles (user asked, 2026-12-24). The missile still
// leaves only on a right answer; when it hits, its power starts:
//   fire — the plane burns, then explodes; the fire jumps to planes nearby.
//   ice / ray / nuke — coming next, one at a time (the user tests each one).
// The streak of right answers (G.streak, back to 0 on a mistake) makes the
// power stronger. No power in Endless mode (fair leaderboard); MULTI keeps them.
//
import { drawFrame, preloadSprite } from './sprites.js';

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
};

// Shop and HUD texts, one per missile id (shop.js MISSILE_TYPES).
export const POWER_INFO = {
  fire: { title: { fr: 'Roquette de flamme', en: 'Flame Rocket' },
    line: { fr: 'Le feu se propage', en: 'Fire spreads' },
    detail: { fr: 'L’avion touché brûle, puis explose. Le feu passe aux avions proches : plus ta série de bonnes réponses est longue, plus il passe à d’avions.',
      en: 'The plane hit burns, then explodes. The fire jumps to nearby planes: the longer your streak of right answers, the more planes it reaches.' } },
  ice: { title: { fr: 'Roquette de glace', en: 'Ice Rocket' },
    line: { fr: 'Gèle les avions proches', en: 'Freezes nearby planes' },
    detail: { fr: 'La cible éclate en cristaux et gèle les avions proches.', en: 'The target bursts into crystals and freezes nearby planes.' } },
  ray: { title: { fr: 'Rayon laser', en: 'Laser Ray' },
    line: { fr: 'Rebondit sur les avions', en: 'Bounces between planes' },
    detail: { fr: 'Le rayon touche un avion, puis rebondit sur le plus proche.', en: 'The ray hits a plane, then bounces to the nearest one.' } },
  nuke: { title: { fr: 'Bombe nucléaire', en: 'Nuclear Bomb' },
    line: { fr: 'Explose et repousse', en: 'Blasts and pushes back' },
    detail: { fr: 'Une grosse explosion, puis un champ de force qui repousse les avions.', en: 'A big blast, then a force field that pushes planes back.' } },
};
// Powers already in the game (the others still fire their missile, with its
// old explosion, until their turn comes).
export const POWERS_READY = ['fire'];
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
  if (_iconCache[id]) return _iconCache[id];
  const c = ICONS[id] && gridCanvas(ICONS[id]);
  return c ? (_iconCache[id] = c.toDataURL()) : '';
}
/** <img> tag of the icon, height in CSS px (width follows). */
export function powerIconImg(id, height = 22, cls = 'power-icon') {
  const url = powerIconUrl(id);
  return url ? `<img class="${cls}" src="${url}" alt="" style="height:${height}px" draggable="false">` : '';
}

// ── IN GAME ─────────────────────────────────────────────────────────────────
// game.js gives the few things the powers need (initMissilePowers each game).
let env = null;
let _jumps = [];        // flame jumps on screen: { x1, y1, x2, y2, t }
export function initMissilePowers(e) { env = e; _jumps = []; }

const fromStreak = (table, streak) => (table.find(([from]) => streak >= from) || table[table.length - 1])[1];

/** The power a pilot missile brings, or null (none equipped, Endless, special gun...). */
export function missilePower(missile) {
  if (!env || !missile?.byPilot || env.powersOff()) return null;
  const id = missile.type;
  return powerReady(id) ? id : null;
}

// A missile hit a plane. Returns true when the power took over the hit
// (game.js then skips its normal destruction).
export function powerHit(enemy, missile) {
  const id = missilePower(missile);
  if (id !== 'fire') return false;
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

/** Burning planes do not shoot any more (game.js enemy fire). */
export function powerHoldsFire(enemy) {
  return !!enemy.powerBurn;
}

/** Every frame (step = frames at 60 fps). */
export function updateMissilePowers(step) {
  if (!env) return;
  const ms = step * (1000 / 60);
  const cfg = POWER_SETTINGS.fire;
  const reach = cfg.spreadRadius * env.planeSize();
  const enemies = env.enemies();
  for (const e of enemies) {
    if (e.powerBossBurn) {
      if (!e.active) { e.powerBossBurn = null; continue; }
      const b = e.powerBossBurn;
      b.nextMs -= ms;
      if (b.nextMs <= 0) {
        b.ticks--; b.nextMs = cfg.bossTickMs;
        env.damageBoss(e, cfg.bossTickDamage);
        if (b.ticks <= 0) e.powerBossBurn = null;
      }
      continue;
    }
    const burn = e.powerBurn;
    if (!burn) continue;
    if (!e.active) { e.powerBurn = null; continue; }
    // The fire jumps to a plane close enough, while there is fire left.
    if (burn.shot.left > 0) {
      // Nearest planes first.
      const near = enemies
        .filter(o => o !== e && o.active && !o.powerBurn && o.type !== 'boss' && !o.turncoat
          && Math.hypot(o.x - e.x, o.y - e.y) <= reach)
        .sort((p, q) => Math.hypot(p.x - e.x, p.y - e.y) - Math.hypot(q.x - e.x, q.y - e.y));
      for (const o of near) {
        burn.shot.left--; burn.shot.spread++;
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
  for (let i = _jumps.length - 1; i >= 0; i--) {
    _jumps[i].t += ms;
    if (_jumps[i].t > cfg.jumpMs) _jumps.splice(i, 1);
  }
}

// A burning plane: pixel flames (4-frame loop), embers and smoke puffs, all
// on the same pixel grid (px = screen pixels per art pixel). Used in game
// and in the shop demo.
function drawBurning(ctx, x, y, size, now, seed = 0, big = false) {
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
  const at = u => ({
    x: x1 + (x2 - x1) * u,
    y: y1 + (y2 - y1) * u - Math.sin(u * Math.PI) * Math.max(24, Math.hypot(x2 - x1, y2 - y1) * 0.25),
  });
  for (let k = 1; k <= 4; k++) {
    const u = p - k * 0.07;
    if (u <= 0) break;
    const q = at(u);
    ctx.globalAlpha = 1 - k * 0.2;
    ctx.fillStyle = k % 2 ? PAL.O : PAL.R;
    ctx.fillRect(Math.round(q.x - px / 2), Math.round(q.y - px / 2), px, px);
  }
  ctx.globalAlpha = 1;
  const b = at(Math.min(1, p));
  drawGrid(ctx, FIREBALL, b.x, b.y, px);
}

// Flames on a burning plane (drawn by game.js right after the plane).
export function drawPowerOnEnemy(ctx, e, size) {
  if (!e.powerBurn && !e.powerBossBurn) return;
  if (e._burnSeed == null) e._burnSeed = Math.random() * 4;
  drawBurning(ctx, e.x, e.y, size * (e.powerBossBurn ? 0.6 : 1), performance.now(), e._burnSeed, !!e.powerBossBurn);
}

// Flame jumps between planes (drawn once per frame by game.js).
export function drawMissilePowers(ctx) {
  if (!_jumps.length || !env) return;
  const cfg = POWER_SETTINGS.fire;
  const px = Math.max(2, Math.round(env.planeSize() / 24));
  for (const j of _jumps) drawFireJump(ctx, j.x1, j.y1, j.x2, j.y2, Math.min(1, j.t / cfg.jumpMs), px);
}

// ── SHOP DEMO (plays without buying) ────────────────────────────────────────
// A tiny looping scene with the game's own art (ocean map, enemy jets, the
// T-6, the flame rocket and its explosion sheet): our rocket goes up, hits a
// plane, the power shows. Only for the powers already in the game.
let _ocean = null;
export function playPowerDemo(canvas, id) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ['enemy-basic-new', 'ship-t6', 'missile-fire', 'explosion-fire'].forEach(k => preloadSprite(k).catch(() => {}));
  if (!_ocean) { _ocean = new Image(); _ocean.src = '/assets/Maps/ocean.png'; }
  let raf = 0;
  const start = performance.now();
  const S = Math.round(H * 0.3);                                   // plane size
  const A = { x: W * 0.34, y: H * 0.3 }, B = { x: W * 0.62, y: H * 0.24 }, C = { x: W * 0.86, y: H * 0.42 };
  const me = { x: W * 0.34, y: H * 0.82 };
  const enemy = (p, alpha = 1) => drawFrame(ctx, 'enemy-basic-new', 0, p.x, p.y, S, S, { rotate: Math.PI, alpha });
  const boom = (p, k0, k) => {   // explosion sheet, frames 4..11 over 560 ms
    const fr = 4 + Math.floor((k - k0) / 70);
    if (k >= k0 && fr <= 11) drawFrame(ctx, 'explosion-fire', fr, p.x, p.y, S * 1.5, S * 1.5);
  };
  const back = k => {
    if (_ocean.complete && _ocean.naturalWidth) {
      const sw = _ocean.naturalWidth / 4, sh = _ocean.naturalHeight / 3, fr = Math.floor(k / 110) % 12;
      const sc = Math.max(W / sw, H / sh);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(_ocean, (fr % 4) * sw, Math.floor(fr / 4) * sh, sw, sh, (W - sw * sc) / 2, (H - sh * sc) / 2, sw * sc, sh * sc);
      ctx.fillStyle = 'rgba(2,7,19,0.3)'; ctx.fillRect(0, 0, W, H);
    } else { ctx.fillStyle = '#0b3f8a'; ctx.fillRect(0, 0, W, H); }
  };
  const frame = now => {
    const k = (now - start) % 4400;   // loop of 4.4 s
    back(now - start);
    if (id === 'fire') {
      // 0-600: the rocket flies up to A. 600-2000: A burns; at 900 the fire
      // jumps to B (260 ms). 2000: A explodes; B burns until 2400. C is too
      // far: the fire does not reach it. 3600: new planes fade in.
      const fade = k >= 3600 ? (k - 3600) / 500 : 1;
      if (k < 2000 || k >= 3600) enemy(A, k >= 3600 ? fade : 1);
      if (k < 2400 || k >= 3600) enemy(B, k >= 3600 ? fade : 1);
      enemy(C);
      if (k < 600) {
        const u = k / 600;
        drawFrame(ctx, 'missile-fire', Math.floor(k / 60) % 12, me.x, me.y - S * 0.6 + (A.y - me.y + S * 0.6) * u, S * 0.55, S * 0.55);
      }
      if (k >= 600 && k < 2000) drawBurning(ctx, A.x, A.y, S, now, 0.7);
      if (k >= 900 && k < 1160) drawFireJump(ctx, A.x, A.y, B.x, B.y, (k - 900) / 260, Math.max(2, Math.round(S / 24)));
      if (k >= 1160 && k < 2400) drawBurning(ctx, B.x, B.y, S, now, 2.1);
      boom(A, 2000, k);
      boom(B, 2400, k);
    }
    drawFrame(ctx, 'ship-t6', Math.floor((now - start) / 80) % 10, me.x, me.y, S * 1.1, S * 1.1);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
