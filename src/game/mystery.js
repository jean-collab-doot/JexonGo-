// MYSTERY BOXES (plan validated 2026-12-06): a spinning box floats in the sky
// above the question panel. A correct answer sends a missile to it ("the box
// first": the first missile of the shooting window flies to the box, the
// other shots stay free); the box bursts and gives one of 10 timed items.
// Never bought: earned only by playing. No item gives an answer, skips a
// question or changes the calculations.
// Pictures: assets/mystery/<key>.png, 10 frames of 32 x 32 side by side (a
// full turn), drawn without smoothing; <key>-icon.png is the fixed icon.
// Times are counted in frames (60 a second) and stop while a question waits
// for its answer, like the airdrop gadgets (the game passes `paused`).
// game.js decides when a box comes (question plan), and gives the effects
// what they need (env: kill an enemy, add a life, launch the nuke...).
import { G } from '../state.js';
import { SFX } from '../audio/sound.js';
import { spawnExplosion, spawnMissileExplosion } from './particles.js';

const FPS = 60;
const SPIN_FPS = 12;                 // sprite frames per second
const BOX_LIFE = 270;                // frames of play (not counting questions) before it leaves
const REVEAL_FRAMES = 100;           // the item turns twice (20 frames at 12 fps)
const FLY_FRAMES = 26;               // then flies to the HUD
const RAINBOW = ['#ff5fa2', '#ffb13b', '#ffe14d', '#5ee87a', '#4cc9ff', '#9b7bff'];

// The 10 items: key, names, chance (%), length (frames, or count).
export const ITEMS = {
  shield:    { fr: 'BOUCLIER', en: 'SHIELD', w: 20, frames: 8 * FPS },
  xp2:       { fr: 'XP ×2', en: 'DOUBLE XP', w: 20, count: 5 },
  laser:     { fr: 'TIRS LASER', en: 'LASER SHOTS', w: 10, frames: 10 * FPS },
  jam:       { fr: 'BROUILLAGE RADAR', en: 'RADAR JAMMING', w: 9, frames: 10 * FPS },
  torch:     { fr: 'CHALUMEAU', en: 'BLOWTORCH', w: 9, frames: 6 * FPS },
  flares:    { fr: 'LEURRES', en: 'FLARES', w: 9, frames: 8 * FPS },
  second:    { fr: 'SECONDE CHANCE', en: 'SECOND CHANCE', w: 9, count: 1 },
  life:      { fr: 'VIE SUPPLÉMENTAIRE', en: 'EXTRA LIFE', w: 6 },
  lightning: { fr: 'ÉCLAIR', en: 'LIGHTNING', w: 6 },
  bomb:      { fr: 'BOMBE NUCLÉAIRE', en: 'NUKE', w: 2, kidFr: 'MÉGA-BOMBE', kidEn: 'MEGA BOMB' },
};
export const ITEM_KEYS = Object.keys(ITEMS);
// Names the test URL accepts (?boite=1&item=eclair).
const TEST_NAMES = { bouclier: 'shield', shield: 'shield', vie: 'life', life: 'life', laser: 'laser', bombe: 'bomb', bomb: 'bomb', eclair: 'lightning', 'éclair': 'lightning',
  lightning: 'lightning', brouillage: 'jam', jam: 'jam', chalumeau: 'torch', torch: 'torch', leurres: 'flares', flares: 'flares', seconde: 'second', second: 'second', xp2: 'xp2', xp: 'xp2' };
// Items of the whole screen: in online co-op they reach the teammate too.
export const TEAM_ITEMS = ['bomb', 'lightning', 'jam', 'flares'];

// ── Pictures ───────────────────────────────────────────────────────────────
const _img = {};
function sheet(key) {
  if (!_img[key]) { _img[key] = new Image(); _img[key].src = `/assets/mystery/${key}.png`; }
  return _img[key];
}
export const iconUrl = key => `/assets/mystery/${key}-icon.png`;
export function preloadMystery() { ['box', ...ITEM_KEYS].forEach(sheet); }
function drawSprite(ctx, key, frame, x, y, size) {
  const im = sheet(key);
  if (!im.complete || !im.naturalWidth) return;
  const f = ((Math.floor(frame) % 10) + 10) % 10;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, f * 32, 0, 32, 32, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
  ctx.restore();
}

// ── State ──────────────────────────────────────────────────────────────────
let S = null;
function fresh() {
  return {
    box: null,            // { x, y, vx, phase, life, t, size }
    reveal: null,         // { key, x, y, t, fromX, fromY, ally }
    active: {},           // key -> { left (frames) | count }
    beams: [], bolts: [], flares: [], pops: [], sparks: [],
    lightningQueue: [], lightningGap: 0, noSpawn: 0,
    torchT: 0, jetT: 0,
    gentle: false, lang: 'fr', forceItem: null, forceEvery: false,
    hud: null, hudT: 0,
  };
}
export function resetMystery({ gentle = false, lang = 'fr' } = {}) {
  endJam();
  S = fresh();
  S.gentle = gentle;
  S.lang = lang;
  // Test version only: ?boite=1 (a box at every question), &item=eclair.
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
  if (q && mysteryTestAllowed()) {
    S.forceEvery = q.get('boite') === '1' || q.get('box') === '1';
    S.forceItem = TEST_NAMES[(q.get('item') || '').toLowerCase()] || null;
  }
  preloadMystery();
  buildHud();
}
let _testAllowed = false;
export function setMysteryTestAllowed(on) { _testAllowed = !!on; }
function mysteryTestAllowed() { return _testAllowed && typeof location !== 'undefined' && !/(^|\.)jexongo\.app$/.test(location.hostname); }
export const mysteryForcedEveryQuestion = () => !!S?.forceEvery;

export const itemName = (key, fr) => {
  const it = ITEMS[key];
  if (!it) return '';
  if (S?.gentle && it.kidFr) return fr ? it.kidFr : it.kidEn;
  return fr ? it.fr : it.en;
};

// One item, with the chances of the plan (an extra life when the hearts are
// full, or a nuke while one is flying, is drawn again).
export function rollItem({ livesFull = false, nukeBusy = false } = {}) {
  if (S?.forceItem) return S.forceItem;
  for (let i = 0; i < 20; i++) {
    const total = ITEM_KEYS.reduce((s, k) => s + ITEMS[k].w, 0);
    let r = Math.random() * total, key = 'shield';
    for (const k of ITEM_KEYS) { if (r < ITEMS[k].w) { key = k; break; } r -= ITEMS[k].w; }
    if (key === 'life' && livesFull) continue;
    if (key === 'bomb' && nukeBusy) continue;
    return key;
  }
  return 'shield';
}

// ── The box ────────────────────────────────────────────────────────────────
export const mysteryBoxVisible = () => !!(S?.box && !S.box.opened);
export function mysteryBoxTarget() { return mysteryBoxVisible() ? { x: S.box.x, y: S.box.y } : null; }
export const mysteryBusy = () => !!(S && (S.box || S.reveal));

// A new box flies in from one side of the sky.
export function spawnMysteryBox(cw, skyTop, skyBottom) {
  if (!S || S.box || S.reveal) return false;
  const size = Math.round(Math.max(48, Math.min(84, cw * 0.13)) / 16) * 16;
  const fromLeft = Math.random() < 0.5;
  const y = skyTop + (skyBottom - skyTop) * (0.25 + Math.random() * 0.35);
  // it pops in near one side and floats across
  S.box = { x: fromLeft ? size * 0.9 : cw - size * 0.9, y, baseY: y, vx: (fromLeft ? 1 : -1) * Math.max(0.7, cw / 700), phase: Math.random() * 6, life: BOX_LIFE, t: 0, size, entering: false };
  return true;
}

// A missile reached the box: it bursts and the item comes out.
export function hitMysteryBox(missile, roll) {
  const b = S?.box;
  if (!b || b.opened) return false;
  const r = b.size * 0.62;
  const dx = missile.x - b.x, dy = missile.y - b.y;
  if (dx * dx + dy * dy > r * r) return false;
  openBox(roll());
  return true;
}
function openBox(key, ally = false) {
  const b = S.box;
  const x = b ? b.x : 0, y = b ? b.y : 0;
  if (b) {
    spawnMissileExplosion(G.particles, x, y, 'default', 22);
    spawnExplosion(G.particles, x, y, '#ffb13b', 18);
    SFX.airdropBreak?.();
  }
  S.box = null;
  S.reveal = { key, x, y, t: 0, ally };
  setTimeout(() => SFX.airdropPickup?.(), 120);
}
// The teammate opened a box with a team item (online co-op): it shows here too.
export function allyItem(key, cw, skyTop, skyBottom) {
  if (!S || !TEAM_ITEMS.includes(key) || S.reveal) return false;
  S.reveal = { key, x: cw / 2, y: skyTop + (skyBottom - skyTop) * 0.4, t: REVEAL_FRAMES * 0.4, ally: true };
  SFX.airdropPickup?.();
  return true;
}

// ── Items in use ───────────────────────────────────────────────────────────
export const itemActive = key => !!(S?.active[key] && (S.active[key].left > 0 || S.active[key].count > 0));
export const mysteryNoSpawn = () => !!(S && (S.noSpawn > 0 || S.lightningQueue.length));
export const mysteryJamActive = () => itemActive('jam');

function activate(key, env) {
  const it = ITEMS[key];
  if (key === 'life') { env.addLife(); burst(env.player.x, env.player.y, '#ff4d6d'); return; }
  if (key === 'bomb') { env.nuke(); return; }
  if (key === 'lightning') {
    S.lightningQueue = G.enemies.filter(e => e.active && !e.turncoat).sort((a, b) => a.x - b.x);
    S.lightningGap = 0;
    S.noSpawn = 5 * FPS;
    SFX.thunder?.();
    return;
  }
  const cur = S.active[key] || {};
  if (it.count) S.active[key] = { count: (cur.count || 0) + it.count };
  else S.active[key] = { left: Math.max(cur.left || 0, 0) + it.frames, total: it.frames };
  if (key === 'shield') S.active.shield.hits = 1;
  if (key === 'jam') G.enemyMissiles.forEach(m => fizzle(m));
}

// Shield: blocks the next enemy shot or collision. true = blocked.
export function mysteryShieldBlock(px, py, size) {
  if (!itemActive('shield')) return false;
  S.active.shield = { left: 0 };
  S.pops.push({ x: px, y: py, r: size * 0.8, t: 0 });
  SFX.bonusHeart?.();
  return true;
}
// Second chance: the next mistake costs no heart. true = used.
export function mysteryUseSecondChance() {
  if (!itemActive('second')) return false;
  S.active.second.count--;
  return true;
}
// Double XP: true = this correct answer counts twice.
export function mysteryTakeDoubleXp() {
  if (!itemActive('xp2')) return false;
  S.active.xp2.count--;
  return true;
}

// A correct answer: with the laser, a beam goes up through every enemy in
// its line.
export function mysteryOnCorrect(env) {
  if (!S || !itemActive('laser')) return;
  const p = env.player, half = Math.max(26, env.playerSize * 0.42);
  for (const e of G.enemies) {
    if (!e.active || e.turncoat || e.y > p.y) continue;
    const reach = half + env.enemySize(e) * 0.35;
    if (Math.abs(e.x - p.x) <= reach) env.kill(e, e.type === 'boss' ? 2 : 99, 'ray');
  }
  S.beams.push({ x: p.x, y: p.y - env.playerSize * 0.45, t: 0 });
  SFX.missile?.('laser');
}

function fizzle(m) {
  spawnExplosion(G.particles, m.x, m.y, '#9fd8ff', 4);
}
function burst(x, y, color) {
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 2.5;
    S.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: 30 + Math.random() * 20, c: S.gentle ? RAINBOW[i % 6] : color });
  }
}

// Jamming: the enemies spin and drift at random, never aim or fire, and
// explode when two of them crash.
function jamStep(step, env) {
  const live = G.enemies.filter(e => e.active && !e.turncoat && e.type !== 'boss');
  for (const e of live) {
    if (!e.mysJam) {
      e.mysJam = { vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.3) * 1.6, spin: Math.random() * 6, had: Number.isFinite(e.headingAngle), prev: e.headingAngle };
    }
    const j = e.mysJam;
    if (Math.random() < 0.02 * step) { j.vx = (Math.random() - 0.5) * 3.2; j.vy = (Math.random() - 0.4) * 1.8; }
    e.x += j.vx * step;
    e.y += j.vy * step;
    if (e.x < 24) { e.x = 24; j.vx = Math.abs(j.vx); }
    if (e.x > env.width - 24) { e.x = env.width - 24; j.vx = -Math.abs(j.vx); }
    if (e.y < 30) { e.y = 30; j.vy = Math.abs(j.vy); }
    if (e.y > env.skyBottom - 30) { e.y = env.skyBottom - 30; j.vy = -Math.abs(j.vy); }
    j.spin += 0.16 * step;
    e.headingAngle = j.spin;
    e.bankVis = 0;
    e.fireCooldown = Math.max(e.fireCooldown || 0, 30);
  }
  // no enemy shot while jammed
  if (G.enemyMissiles.length) { G.enemyMissiles.forEach(fizzle); G.enemyMissiles.length = 0; }
  // two jammed planes crashing into each other both explode
  for (let i = 0; i < live.length; i++) for (let k = i + 1; k < live.length; k++) {
    const a = live[i], b = live[k];
    if (!a.active || !b.active) continue;
    const r = (env.enemySize(a) + env.enemySize(b)) * 0.3;
    if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 < r * r) { env.kill(a, 99, 'default'); env.kill(b, 99, 'default'); }
  }
}
function endJam() {
  for (const e of (G.enemies || [])) {
    if (!e.mysJam) continue;
    if (e.mysJam.had) e.headingAngle = e.mysJam.prev; else delete e.headingAngle;
    delete e.mysJam;
  }
}

// Blowtorch: a ring of flames around the plane and a jet upward every 1.5 s;
// the enemies they touch burn for 1 s, then explode.
function torchStep(step, env) {
  const p = env.player, ring = env.playerSize * 1.1;
  S.torchT += step;
  S.jetT += step;
  const jetOn = (S.jetT % 90) < 24;
  const jetTop = p.y - Math.max(120, (p.y - env.skyTop) * 0.4);
  for (const e of G.enemies) {
    if (!e.active || e.turncoat || e.mysBurn) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    const inRing = d < ring + env.enemySize(e) * 0.3;
    const inJet = jetOn && e.y < p.y && e.y > jetTop && Math.abs(e.x - p.x) < env.playerSize * 0.4 + env.enemySize(e) * 0.3;
    if (inRing || inJet) e.mysBurn = e.type === 'boss' ? -1 : 60;
    if (e.mysBurn === -1) { env.kill(e, 1, 'fire'); e.mysBurn = 0; }
  }
}
function burnStep(step, env) {
  for (const e of G.enemies) {
    if (!e.mysBurn || e.mysBurn <= 0) continue;
    e.mysBurn -= step;
    if (Math.random() < 0.5 * step) S.sparks.push({ x: e.x + (Math.random() - 0.5) * 30, y: e.y + (Math.random() - 0.5) * 20, vx: (Math.random() - 0.5) * 0.6, vy: -1 - Math.random(), t: 0, life: 24, c: flameColor() });
    if (e.mysBurn <= 0 && e.active) { e.mysBurn = 0; env.kill(e, 99, 'fire'); }
  }
}
const flameColor = () => (S.gentle ? RAINBOW[Math.floor(Math.random() * 6)] : ['#ffe14d', '#ffb13b', '#ff6b1a', '#ff3b30'][Math.floor(Math.random() * 4)]);

// Flares: the enemy missiles go for the decoys instead of the plane.
function flareStep(step, env) {
  const p = env.player;
  S.flareT = (S.flareT || 0) + step;
  if (S.flareT >= 24) {
    S.flareT = 0;
    for (const side of [-1, 1]) S.flares.push({ x: p.x + side * 10, y: p.y + 6, vx: side * (1.4 + Math.random()), vy: 0.9 + Math.random() * 0.6, t: 0, life: 100 });
  }
  if (!S.flares.length) return;
  for (let i = G.enemyMissiles.length - 1; i >= 0; i--) {
    const m = G.enemyMissiles[i];
    let best = null, bd = 1e9;
    for (const f of S.flares) { const d = (f.x - m.x) ** 2 + (f.y - m.y) ** 2; if (d < bd) { bd = d; best = f; } }
    if (!best) continue;
    if (bd < 18 * 18) { spawnExplosion(G.particles, m.x, m.y, '#ffb13b', 8); G.enemyMissiles.splice(i, 1); continue; }
    const sp = Math.hypot(m.vx, m.vy) || 3, d = Math.sqrt(bd) || 1;
    m.vx += ((best.x - m.x) / d * sp - m.vx) * Math.min(1, 0.18 * step);
    m.vy += ((best.y - m.y) / d * sp - m.vy) * Math.min(1, 0.18 * step);
    m.homing = false;
  }
}

// ── Update ─────────────────────────────────────────────────────────────────
// env: { width, skyTop, skyBottom, player, playerSize, paused, hudX, hudY,
//        kill(e, damage, type), enemySize(e), addLife(), nuke(), onActivate(key, ally) }
export function updateMystery(step, env) {
  if (!S) return;
  S.updates = (S.updates || 0) + 1;
  S.lastPaused = !!env.paused;
  S.lastStep = step;
  const b = S.box;
  if (b) {
    b.t += step;
    if (!env.paused) b.life -= step;   // the box waits while the question is being answered
    b.phase += 0.03 * step;
    b.x += b.vx * step;
    const m = b.size * 0.7;
    if (b.entering && b.x > m && b.x < env.width - m) b.entering = false;
    if (!b.entering && b.life > 0) {
      if (b.x < m) { b.x = m; b.vx = Math.abs(b.vx); }
      if (b.x > env.width - m) { b.x = env.width - m; b.vx = -Math.abs(b.vx); }
    }
    // keep it in the sky above the panel
    const lo = env.skyTop + b.size * 0.6, hi = Math.max(lo, env.skyBottom - b.size * 0.7);
    b.baseY = Math.max(lo, Math.min(hi, b.baseY));
    b.y = b.baseY + Math.sin(b.phase * 2.1) * b.size * 0.18;
    if (b.life <= 0 && (b.x < -b.size * 1.5 || b.x > env.width + b.size * 1.5)) S.box = null;
  }
  const r = S.reveal;
  if (r) {
    r.t += step;
    if (r.t >= REVEAL_FRAMES + FLY_FRAMES) {
      S.reveal = null;
      activate(r.key, env);
      env.onActivate?.(r.key, r.ally);
    }
  }
  // timers (paused while a question waits)
  for (const key of Object.keys(S.active)) {
    const a = S.active[key];
    if (a.left > 0 && !env.paused) {
      a.left -= step;
      if (a.left <= 0 && key === 'jam') endJam();
    }
  }
  if (S.noSpawn > 0) S.noSpawn -= step;
  // lightning: one strike after another
  if (S.lightningQueue.length) {
    S.lightningGap -= step;
    if (S.lightningGap <= 0) {
      let e = S.lightningQueue.shift();
      while (e && !e.active) e = S.lightningQueue.shift();
      if (e) {
        S.bolts.push({ x: e.x, y: e.y, t: 0, seed: Math.random() * 1000 });
        env.kill(e, e.type === 'boss' ? 3 : 99, 'default');
        if (S.gentle) burst(e.x, e.y, '#ffe14d');
      }
      S.lightningGap = 9;
    }
  }
  if (itemActive('jam')) jamStep(step, env);
  if (itemActive('torch')) torchStep(step, env);
  burnStep(step, env);
  if (itemActive('flares')) flareStep(step, env);
  for (const f of S.flares) { f.x += f.vx * step; f.y += f.vy * step; f.vx *= 0.985; f.t += step; }
  S.flares = S.flares.filter(f => f.t < f.life);
  for (const s of S.sparks) { s.x += s.vx * step; s.y += s.vy * step; s.t += step; }
  S.sparks = S.sparks.filter(s => s.t < s.life);
  for (const list of [S.beams, S.bolts, S.pops]) for (const o of list) o.t += step;
  S.beams = S.beams.filter(o => o.t < 22);
  S.bolts = S.bolts.filter(o => o.t < 14);
  S.pops = S.pops.filter(o => o.t < 24);
  S.hudT -= step;
  if (S.hudT <= 0) { S.hudT = 8; refreshHud(); }
}

// ── Drawing ────────────────────────────────────────────────────────────────
function px(ctx, x, y, s, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); }
function drawBolt(ctx, x0, y0, x1, y1, seed, t) {
  const n = 9, pts = [];
  let s = seed;
  const rnd = () => { s = (s * 16807 + 7) % 2147483647; return s / 2147483647; };
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    pts.push([x0 + (x1 - x0) * k + (i && i < n ? (rnd() - 0.5) * 46 : 0), y0 + (y1 - y0) * k]);
  }
  const a = 1 - t / 14;
  const glow = S.gentle ? RAINBOW[Math.floor(seed) % 6] : '#7fd8ff';
  ctx.save();
  ctx.globalAlpha = a;
  ctx.lineJoin = 'miter';
  for (const [w, c] of [[9, glow], [3, '#ffffff']]) {
    ctx.strokeStyle = c; ctx.lineWidth = w;
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  }
  ctx.restore();
}

export function drawMystery(ctx, env) {
  if (!S) return;
  const t = performance.now();
  // flares
  for (const f of S.flares) {
    const a = 1 - f.t / f.life;
    px(ctx, f.x, f.y, 12, S.gentle ? RAINBOW[Math.floor(f.t / 4) % 6] : '#fff6c2');
    ctx.globalAlpha = a * 0.6; px(ctx, f.x - f.vx * 4, f.y - f.vy * 4, 9, '#ffb13b'); px(ctx, f.x - f.vx * 8, f.y - f.vy * 8, 6, '#ff6b1a'); ctx.globalAlpha = 1;
  }
  // jammed enemies: static and a « ? »
  if (itemActive('jam')) {
    for (const e of G.enemies) {
      if (!e.active || !e.mysJam) continue;
      const sz = env.enemySize(e);
      for (let i = 0; i < 6; i++) px(ctx, e.x + (Math.random() - 0.5) * sz, e.y + (Math.random() - 0.5) * sz * 0.8, 3, Math.random() < 0.5 ? '#c8f7ff' : '#5ee87a');
      ctx.save();
      ctx.font = `800 ${Math.round(sz * 0.32)}px 'Arial Rounded MT Bold','Trebuchet MS',sans-serif`;
      ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#10182f'; ctx.fillStyle = '#5ee87a';
      ctx.strokeText('?', e.x, e.y - sz * 0.45); ctx.fillText('?', e.x, e.y - sz * 0.45);
      ctx.restore();
    }
  }
  // burning enemies
  for (const e of G.enemies) {
    if (!e.active || !(e.mysBurn > 0)) continue;
    const sz = env.enemySize(e);
    for (let i = 0; i < 5; i++) px(ctx, e.x + (Math.random() - 0.5) * sz * 0.6, e.y + (Math.random() - 0.5) * sz * 0.5, 5, flameColor());
  }
  // blowtorch ring and jet
  if (itemActive('torch')) {
    const p = env.player, ring = env.playerSize * 1.1;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + S.torchT * 0.05, rr = ring * (0.88 + Math.random() * 0.2);
      px(ctx, p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr, 9 + (i % 3) * 3, flameColor());
    }
    if ((S.jetT % 90) < 24) {
      const top = p.y - Math.max(120, (p.y - env.skyTop) * 0.4);
      for (let y = p.y - env.playerSize * 0.5; y > top; y -= 6) px(ctx, p.x + (Math.random() - 0.5) * env.playerSize * 0.5, y, 11, flameColor());
    }
  }
  // shield bubble
  if (itemActive('shield')) {
    const p = env.player, r = env.playerSize * 0.72 * (1 + Math.sin(t / 160) * 0.04);
    ctx.save();
    ctx.fillStyle = S.gentle ? 'rgba(255,180,240,.16)' : 'rgba(30,200,255,.16)';
    ctx.strokeStyle = S.gentle ? RAINBOW[Math.floor(t / 200) % 6] : '#7fe3ff';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    px(ctx, p.x - r * 0.45, p.y - r * 0.5, 6, '#ffffff'); px(ctx, p.x - r * 0.3, p.y - r * 0.62, 4, '#ffffff');
    ctx.restore();
  }
  for (const o of S.pops) {
    ctx.save(); ctx.globalAlpha = 1 - o.t / 24; ctx.strokeStyle = '#bff3ff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(o.x, o.y, o.r * (1 + o.t / 18), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  // laser beams
  for (const o of S.beams) {
    const a = 1 - o.t / 22, w = 16 * (1 - o.t / 30);
    ctx.save(); ctx.globalAlpha = a;
    const edge = S.gentle ? RAINBOW[Math.floor(o.t / 3) % 6] : '#1EC8FF';
    ctx.fillStyle = edge; ctx.fillRect(Math.round(o.x - w / 2), 0, Math.round(w), Math.round(o.y));
    ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(o.x - w / 6), 0, Math.max(2, Math.round(w / 3)), Math.round(o.y));
    ctx.restore();
  }
  // lightning
  for (const o of S.bolts) drawBolt(ctx, o.x + Math.sin(o.seed) * 40, -10, o.x, o.y, o.seed, o.t);
  if (S.bolts.length) { ctx.save(); ctx.globalAlpha = 0.08; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, env.width, env.skyBottom + 400); ctx.restore(); }
  // sparks
  for (const s of S.sparks) { ctx.globalAlpha = 1 - s.t / s.life; px(ctx, s.x, s.y, 4, s.c); }
  ctx.globalAlpha = 1;
  // the box
  const b = S.box;
  if (b) {
    const glow = 0.35 + 0.25 * Math.sin(t / 180);
    ctx.save(); ctx.globalAlpha = glow; ctx.fillStyle = S.gentle ? RAINBOW[Math.floor(t / 250) % 6] : '#ffd84d';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.size * 0.6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    const pop = Math.min(1, b.t / 18), sz = Math.round(b.size * (pop < 1 ? 0.4 + 0.6 * pop + Math.sin(pop * Math.PI) * 0.15 : 1));
    drawSprite(ctx, 'box', (b.t / FPS) * SPIN_FPS, b.x, b.y, sz);
  }
  // the item coming out, its name, then flying to the HUD
  const r = S.reveal;
  if (r) {
    const fr = S.lang === 'fr';
    const cx = env.width / 2, cy = env.skyTop + (env.skyBottom - env.skyTop) * 0.42;
    let x, y, size;
    const big = Math.round(Math.max(64, Math.min(128, env.width * 0.2)) / 32) * 32;
    if (r.t < REVEAL_FRAMES) {
      const k = Math.min(1, r.t / 30), e = 1 - (1 - k) ** 3;
      x = r.x + (cx - r.x) * e; y = r.y + (cy - r.y) * e; size = Math.round(32 + (big - 32) * e);
    } else {
      const k = (r.t - REVEAL_FRAMES) / FLY_FRAMES, e = k * k;
      x = cx + (env.hudX - cx) * e; y = cy + (env.hudY - cy) * e; size = Math.max(24, Math.round(big * (1 - e * 0.7)));
    }
    if (r.t < REVEAL_FRAMES) {
      ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = S.gentle ? RAINBOW[Math.floor(r.t / 6) % 6] : '#fff3b0';
      ctx.beginPath(); ctx.arc(x, y, size * 0.72, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      if (S.gentle && r.t % 4 < 1) burst(x, y, '#fff');
    }
    drawSprite(ctx, r.key, (r.t / FPS) * SPIN_FPS, x, y, size);
    if (r.t < REVEAL_FRAMES + 6) {
      const name = (r.ally ? (fr ? 'ALLIÉ : ' : 'ALLY: ') : '') + itemName(r.key, fr);
      const fs = Math.round(Math.max(22, Math.min(44, env.width * 0.075)));
      ctx.save();
      ctx.globalAlpha = Math.min(1, r.t / 8, (REVEAL_FRAMES + 6 - r.t) / 10);
      ctx.font = `700 ${fs}px 'Pixelify Sans','Arial Rounded MT Bold',sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(5, fs * 0.22);
      ctx.strokeStyle = '#5a2a00';
      const ty = cy - big * 0.62 - 8;
      const label = fr ? `${name} !` : `${name}!`;
      ctx.strokeText(label, cx, ty);
      ctx.fillStyle = S.gentle ? RAINBOW[Math.floor(r.t / 5) % 6] : '#ffe14d';
      ctx.fillText(label, cx, ty);
      ctx.restore();
    }
  }
}

// ── HUD: the items in use, their icon and the time left ────────────────────
function buildHud() {
  const host = typeof document !== 'undefined' ? document.getElementById('s-game') : null;
  if (!host) return;
  let el = document.getElementById('mystery-hud');
  if (!el) { el = document.createElement('div'); el.id = 'mystery-hud'; el.className = 'mystery-hud'; host.appendChild(el); }
  el.innerHTML = '';
  S.hud = el;
}
function refreshHud() {
  const el = S?.hud;
  if (!el) return;
  const list = ITEM_KEYS.filter(itemActive).map(k => {
    const a = S.active[k];
    const val = a.count ? (k === 'xp2' ? `×${a.count}` : String(a.count)) : `${Math.ceil(a.left / FPS)} s`;
    return `${k}|${val}`;
  });
  const sig = list.join(',');
  if (el.dataset.sig === sig) return;
  el.dataset.sig = sig;
  el.innerHTML = list.map(s => {
    const [k, v] = s.split('|');
    return `<div class="mystery-hud-item${S.gentle ? ' is-gentle' : ''}" title="${itemName(k, S.lang === 'fr')}"><img src="${iconUrl(k)}" alt=""><b>${v}</b></div>`;
  }).join('');
}
export function clearMysteryHud() {
  const el = typeof document !== 'undefined' ? document.getElementById('mystery-hud') : null;
  if (el) { el.innerHTML = ''; el.dataset.sig = ''; }
}
export function stopMystery() {
  endJam();
  clearMysteryHud();
  S = null;
}

// For the tests: what is on screen and in use.
export function mysteryDebug() {
  if (!S) return null;
  return { box: S.box ? { x: Math.round(S.box.x), y: Math.round(S.box.y), life: Math.round(S.box.life) } : null,
    reveal: S.reveal ? { key: S.reveal.key, t: Math.round(S.reveal.t) } : null,
    active: Object.fromEntries(Object.entries(S.active).map(([k, a]) => [k, a.count ?? Math.round(a.left / FPS)])),
    updates: S.updates || 0, paused: S.lastPaused, step: S.lastStep, bolts: S.bolts.length, beams: S.beams.length, queue: S.lightningQueue.length, noSpawn: Math.round(S.noSpawn) };
}
