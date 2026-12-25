// Powers of the 4 shop missiles (user asked, 2026-12-24). The missile still
// leaves only on a right answer; when it hits, its power starts:
//   fire — the plane burns, then explodes; the fire jumps to planes nearby.
//   ice / ray / nuke — coming next, one at a time (the user tests each one).
// The streak of right answers (G.streak, back to 0 on a mistake) makes the
// power stronger. No power in Endless mode (fair leaderboard); MULTI keeps them.
//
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

// ── PIXEL ICONS ─────────────────────────────────────────────────────────────
// Drawn from small grids (one letter = one pixel), a dark outline added
// around, then kept as a picture (data URL) shown with pixelated scaling.
const PAL = { K: '#3a2200', G: '#b0bac8', W: '#ffffff', O: '#ff8a00', Y: '#ffd640', R: '#e8401c',
  B: '#8cdcff', b: '#46a0e6', C: '#3cf0ff' };
const PLANE = ['......G......', '.....GGG.....', '.....GbG.....', '....GGGGG....', '..GGGGGGGGG..',
  'GGGGGGGGGGGGG', '.....GGG.....', '.....GGG.....', '....GGGGG....', '...GG...GG...'];
const SMALL = ['....G....', '...GGG...', '..GGGGG..', 'GGGGGGGGG', '...GGG...', '...GGG...', '..GG.GG..'];
const FLAME = ['...Y...', '..YOY..', '.YOROY.', '.ORRRO.', 'ORRYRRO', '.ORRRO.', '..OOO..'];
const FLAME_S = ['.Y.', 'YOY', 'ORO', '.O.'];
const FLAKE = ['....b....', '.b..b..b.', '..b.b.b..', '...bbb...', 'bbbbWbbbb', '...bbb...', '..b.b.b..', '.b..b..b.', '....b....'];

const grid = (w, h) => Array.from({ length: h }, () => Array(w).fill(null));
function stamp(g, pat, x, y, recolor = {}) {
  pat.forEach((row, j) => [...row].forEach((c, i) => {
    if (c !== '.' && g[y + j] && x + i >= 0 && x + i < g[0].length) g[y + j][x + i] = recolor[c] || c;
  }));
}
function line(g, x0, y0, x1, y1, c) {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy;
  for (;;) {
    if (g[y0] && x0 >= 0 && x0 < g[0].length) g[y0][x0] = c;
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x0 += sx; }
    if (e2 <= dx) { e += dx; y0 += sy; }
  }
}
function outline(g) {
  const h = g.length, w = g[0].length, out = g.map(r => r.slice());
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (g[y][x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx])) out[y][x] = 'K';
  }
  return out;
}
const ICON_GRIDS = {
  // A burning plane, the fire jumping to the next one.
  fire: () => {
    let g = grid(32, 18); stamp(g, PLANE, 1, 7); stamp(g, FLAME, 4, 1); stamp(g, PLANE, 18, 7); stamp(g, FLAME_S, 23, 4);
    g = outline(g);
    [[12, 3, 'O'], [14, 2, 'Y'], [16, 2, 'O'], [18, 2, 'Y'], [20, 3, 'O']].forEach(([x, y, c]) => { g[y][x] = c; });
    return g;
  },
  // A frozen (blue) plane with a snowflake on it.
  ice: () => { let g = grid(22, 18); stamp(g, PLANE, 1, 7, { G: 'B', b: 'W' }); g = outline(g); stamp(g, FLAKE, 11, 0); return g; },
  // A ray bouncing from plane to plane (zigzag).
  ray: () => {
    let g = grid(32, 18); stamp(g, SMALL, 1, 10); stamp(g, SMALL, 12, 1); stamp(g, SMALL, 22, 10); g = outline(g);
    [[0, 17, 5, 13], [5, 13, 16, 4], [16, 4, 26, 13]].forEach(([a, b, c, d]) => line(g, a, b, c, d, 'C'));
    [[5, 13], [16, 4], [26, 13]].forEach(([x, y]) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]
      .forEach(([dx, dy]) => { if (g[y + dy]) g[y + dy][x + dx] = 'W'; }));
    return g;
  },
  // A full circle in the centre, a ring around it.
  nuke: () => {
    let g = grid(19, 19);
    for (let y = 0; y < 19; y++) for (let x = 0; x < 19; x++) {
      const r = Math.hypot(x - 9, y - 9);
      g[y][x] = r <= 1.3 ? 'W' : r <= 2.4 ? 'Y' : r <= 3.5 ? 'O' : r <= 4.3 ? 'R'
        : (r >= 7.2 && r <= 8.6) ? ((x + y) % 3 ? 'B' : 'W') : null;
    }
    return outline(g);
  },
};
const _iconCache = {};
/** Data URL of a power's pixel icon (1 px per cell; show it with image-rendering: pixelated). */
export function powerIconUrl(id) {
  if (_iconCache[id]) return _iconCache[id];
  const make = ICON_GRIDS[id];
  if (!make || typeof document === 'undefined') return '';
  const g = make();
  const c = document.createElement('canvas');
  c.width = g[0].length; c.height = g.length;
  const ctx = c.getContext('2d');
  g.forEach((row, y) => row.forEach((cell, x) => { if (cell) { ctx.fillStyle = PAL[cell]; ctx.fillRect(x, y, 1, 1); } }));
  return (_iconCache[id] = c.toDataURL());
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

// Flames on a burning plane (drawn by game.js right after the plane).
export function drawPowerOnEnemy(ctx, e, size) {
  if (!e.powerBurn && !e.powerBossBurn) return;
  const t = performance.now() / 90;
  const s = size * (e.powerBossBurn ? 0.5 : 0.42);
  ctx.save();
  // Normal blending (not "lighter"): bright maps (ice, clouds) washed the
  // flames out to white.
  for (let i = 0; i < 3; i++) {
    const ox = (i - 1) * s * 0.42 + Math.sin(t + i * 2.1) * s * 0.06;
    const h = s * (0.75 + 0.25 * Math.sin(t * 1.7 + i));
    const x = e.x + ox, y = e.y - s * 0.05;
    ctx.fillStyle = 'rgba(190,30,10,0.8)';
    ctx.beginPath(); ctx.ellipse(x, y - h * 0.4, s * 0.26, h * 0.58, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,100,20,0.92)';
    ctx.beginPath(); ctx.ellipse(x, y - h * 0.35, s * 0.2, h * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,210,60,0.85)';
    ctx.beginPath(); ctx.ellipse(x, y - h * 0.22, s * 0.1, h * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Flame jumps between planes (drawn once per frame by game.js).
export function drawMissilePowers(ctx) {
  if (!_jumps.length) return;
  const cfg = POWER_SETTINGS.fire;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const j of _jumps) {
    const p = Math.min(1, j.t / cfg.jumpMs);
    const dots = 7;
    for (let k = 0; k <= dots; k++) {
      const u = k / dots;
      if (u > p + 0.15) break;
      // A little arc between the two planes, like a jumping flame.
      const x = j.x1 + (j.x2 - j.x1) * u;
      const y = j.y1 + (j.y2 - j.y1) * u - Math.sin(u * Math.PI) * 26;
      ctx.fillStyle = k % 2 ? 'rgba(255,214,64,0.95)' : 'rgba(255,110,20,0.9)';
      const r = 4 + 2 * Math.sin(u * Math.PI);
      ctx.fillRect(Math.round(x - r / 2), Math.round(y - r / 2), Math.round(r), Math.round(r));
    }
  }
  ctx.restore();
}

// ── SHOP DEMO (plays without buying) ────────────────────────────────────────
// A tiny looping scene on a canvas: our missile goes up, hits a plane and
// the power shows. Only for the powers already in the game.
export function playPowerDemo(canvas, id) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  let raf = 0, start = performance.now();
  const drawPlane = (x, y, s, tint, noseUp = false) => {
    // Small pixel plane, top view: nose down for an enemy, up for ours.
    const rows = SMALL;
    const px = s / rows[0].length;
    rows.forEach((row, j) => [...row].forEach((c, i) => {
      if (c === '.') return;
      ctx.fillStyle = tint || '#b0bac8';
      const yy = noseUp ? y - s / 2 + j * px : y + s / 2 - (j + 1) * px;
      ctx.fillRect(Math.round(x - s / 2 + i * px), Math.round(yy), Math.ceil(px), Math.ceil(px));
    }));
  };
  const flames = (x, y, s, k) => {
    for (let i = 0; i < 3; i++) {
      const h = s * (0.5 + 0.2 * Math.sin(k / 80 + i));
      ctx.fillStyle = 'rgba(255,90,20,0.85)';
      ctx.fillRect(x - s * 0.35 + i * s * 0.28, y - h, s * 0.18, h);
      ctx.fillStyle = 'rgba(255,214,64,0.95)';
      ctx.fillRect(x - s * 0.31 + i * s * 0.28, y - h * 0.6, s * 0.1, h * 0.6);
    }
  };
  const boom = (x, y, r) => {
    ctx.fillStyle = '#ffd640'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff8a00'; ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, Math.PI * 2); ctx.fill();
  };
  const frame = now => {
    const k = (now - start) % 4200;   // loop of 4.2 s
    ctx.fillStyle = '#0b2140'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 12; i++) ctx.fillRect((i * 53) % W, ((i * 97) + k / 20) % H, 2, 2);
    const s = Math.round(H * 0.2);
    const A = { x: W * 0.36, y: H * 0.34 }, B = { x: W * 0.68, y: H * 0.3 }, me = { x: W * 0.5, y: H * 0.85 };
    if (id === 'fire') {
      // 0-700: missile flies; 700-2200: A burns, fire jumps to B at 1100;
      // 2200: A explodes; B burns until 2600 then explodes.
      if (k < 700) {
        const u = k / 700;
        ctx.fillStyle = '#ff5a1e';
        ctx.fillRect(me.x + (A.x - me.x) * u - 2, me.y + (A.y - me.y) * u - 6, 4, 12);
      }
      if (k < 2200) drawPlane(A.x, A.y, s);
      if (k >= 700 && k < 2200) flames(A.x, A.y + s * 0.2, s, k);
      if (k >= 2200 && k < 2600) boom(A.x, A.y, s * 0.4 * (1 + (k - 2200) / 400));
      if (k < 2600) drawPlane(B.x, B.y, s);
      if (k >= 1100 && k < 1400) {
        const u = (k - 1100) / 300;
        for (let d = 0; d <= 6; d++) {
          if (d / 6 > u) break;
          const x = A.x + (B.x - A.x) * d / 6, y = A.y + (B.y - A.y) * d / 6 - Math.sin(d / 6 * Math.PI) * s * 0.5;
          ctx.fillStyle = d % 2 ? '#ffd640' : '#ff6e14'; ctx.fillRect(x - 3, y - 3, 6, 6);
        }
      }
      if (k >= 1400 && k < 2600) flames(B.x, B.y + s * 0.2, s, k);
      if (k >= 2600 && k < 3000) boom(B.x, B.y, s * 0.4 * (1 + (k - 2600) / 400));
    }
    drawPlane(me.x, me.y, s, '#ffd640', true);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
