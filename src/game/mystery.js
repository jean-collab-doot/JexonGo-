// MYSTERY BOXES (plan validated 2026-12-06): a spinning box sits on the map
// like a coin and comes down with the scenery above the question panel. Only
// a missile opens it. A correct answer sends a missile to it ("the box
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
const SCROLL = 1.05;                 // px per frame: how fast the scenery (and the map coins) comes down
const REVEAL_FRAMES = 100;           // the item turns twice (20 frames at 12 fps)
const FLY_FRAMES = 26;               // then flies to the HUD
const RAINBOW = ['#ff5fa2', '#ffb13b', '#ffe14d', '#5ee87a', '#4cc9ff', '#9b7bff'];

// The 10 items: key, names, chance (%), length (frames, or count).
export const ITEMS = {
  shield:    { fr: 'BOUCLIER', en: 'SHIELD', w: 14, frames: 25 * FPS, dFr: 'Bloque le prochain tir', dEn: 'Blocks the next hit' },
  xp2:       { fr: 'XP ×2', en: 'DOUBLE XP', w: 7, count: 8, dFr: '8 bonnes réponses à XP ×2', dEn: '8 correct answers at double XP' },
  laser:     { fr: 'LASER', en: 'LASER', w: 12, frames: 12 * FPS, dFr: 'Un rayon laser que tu vises', dEn: 'A laser beam you aim' },
  jam:       { fr: 'BROUILLAGE RADAR', en: 'RADAR JAMMING', w: 11, frames: 18 * FPS, dFr: 'Les ennemis ne te trouvent plus', dEn: 'The enemies lose track of you' },
  torch:     { fr: 'CHALUMEAU', en: 'BLOWTORCH', w: 11, frames: 15 * FPS, dFr: 'Un jet de flammes que tu vises', dEn: 'A jet of flames you aim' },
  flares:    { fr: 'LEURRES', en: 'FLARES', w: 11, frames: 18 * FPS, dFr: 'Les missiles ennemis sont trompés', dEn: 'Enemy missiles are fooled' },
  second:    { fr: 'SECONDE CHANCE', en: 'SECOND CHANCE', w: 10, count: 1, dFr: 'Ta prochaine erreur est pardonnée', dEn: 'Your next mistake is forgiven' },
  life:      { fr: 'VIE SUPPLÉMENTAIRE', en: 'EXTRA LIFE', w: 9, dFr: '+1 cœur', dEn: '+1 heart' },
  lightning: { fr: 'ÉCLAIR', en: 'LIGHTNING', w: 10, dFr: 'Chaque ennemi est foudroyé', dEn: 'Every enemy is struck' },
  bomb:      { fr: 'BOMBE NUCLÉAIRE', en: 'NUKE', w: 5, kidFr: 'MÉGA-BOMBE', kidEn: 'MEGA BOMB', dFr: 'Tout explose !', dEn: 'Everything blows up!' },
};
export const ITEM_KEYS = Object.keys(ITEMS);
// DUEL (game/duel.js DUEL_ITEMS): what the attack items do to the other pilot.
const DUEL_TEXT = {
  jam:       { fr: "L'avion de ton adversaire tourne sur lui-même", en: "Your opponent's plane spins out of control" },
  torch:     { fr: "Vise l'adversaire : il perd des cœurs", en: 'Aim at your opponent: it loses hearts' },
  laser:     { fr: "Vise l'adversaire : il perd des cœurs", en: 'Aim at your opponent: it loses hearts' },
  lightning: { fr: "La foudre frappe ton adversaire", en: 'Lightning strikes your opponent' },
};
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
// An item turning in its strip (the airdrop crate's heart uses it too).
export function drawMysteryItem(ctx, key, frame, x, y, size) { drawSprite(ctx, key, frame, x, y, size); }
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
    item: null,           // { key, x, y, t, size }: the item out of the box, to pick up
    reveal: null,         // { key, x, y, t, fromX, fromY, ally }
    queue: [],            // DUEL: items taken while a card was showing (one after another)
    active: {},           // key -> { left (frames) | count }
    beams: [], bolts: [], flares: [], pops: [], sparks: [],
    lightningQueue: [], lightningGap: 0, noSpawn: 0,
    torchT: 0, jetT: 0,
    gentle: false, lang: 'fr', duel: false, forceItem: null, forceEvery: false,
    hud: null, hudT: 0,
  };
}
export function resetMystery({ gentle = false, lang = 'fr', duel = false } = {}) {
  endJam();
  if (typeof document !== 'undefined') hideBanner();
  S = fresh();
  S.gentle = gentle;
  S.duel = duel;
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
// only: the items allowed (DUEL, game/duel.js DUEL_ITEMS), or all of them.
export function rollItem({ livesFull = false, nukeBusy = false, only = null } = {}) {
  if (S?.forceItem && (!only || only.includes(S.forceItem))) return S.forceItem;
  const keys = only ? ITEM_KEYS.filter(k => only.includes(k)) : ITEM_KEYS;
  for (let i = 0; i < 20; i++) {
    const total = keys.reduce((s, k) => s + ITEMS[k].w, 0);
    let r = Math.random() * total, key = 'shield';
    for (const k of keys) { if (r < ITEMS[k].w) { key = k; break; } r -= ITEMS[k].w; }
    if (key === 'life' && livesFull) continue;
    if (key === 'bomb' && nukeBusy) continue;
    // Never the blowtorch and the laser at the same time (the user's rule).
    if (key === 'torch' && itemOwned('laser')) continue;
    if (key === 'laser' && itemOwned('torch')) continue;
    return key;
  }
  return 'shield';
}

// The player has this item now, or gets it soon (its card, the queue, the
// item lying out of its box).
function itemOwned(key) {
  if (!S) return false;
  return itemActive(key) || S.reveal?.key === key || S.item?.key === key || S.queue.includes(key);
}

// ── The box ────────────────────────────────────────────────────────────────
export const mysteryBoxVisible = () => !!(S?.box && !S.box.opened);
export function mysteryBoxTarget() { return mysteryBoxVisible() ? { x: S.box.x, y: S.box.y } : null; }
export const mysteryLootPos = () => (S?.box ? S.box : S?.item ? S.item : null);
// Off-screen markers (free flight, game.js): 'box' or 'item', and the same
// turning picture as on the map.
export const mysteryLootKind = () => (S?.box ? 'box' : S?.item ? 'item' : null);
export function drawLootIcon(ctx, x, y, size) {
  if (S?.box) drawSprite(ctx, 'box', (S.box.t / FPS) * SPIN_FPS, x, y, size);
  else if (S?.item) drawSprite(ctx, S.item.key, (S.item.t / FPS) * SPIN_FPS, x, y, size);
}
export const mysteryBusy = () => !!(S && (S.box || S.item || S.reveal));

// A new box flies in from one side of the sky.
// at: free flight, where it appears (off the screen, game.js).
export function spawnMysteryBox(cw, skyTop, skyBottom, coinSize = 32, at = null) {
  if (!S || S.box || S.item || S.reveal) return false;
  const size = coinSize;   // the size of a map coin
  // Like a map coin: it sits still on the map and comes down from the top
  // of the screen with the scenery as the plane flies on. Only a missile
  // opens it (flying into it does nothing).
  const margin = Math.max(size, Math.min(90, cw * 0.14));
  const x = margin + Math.random() * Math.max(1, cw - margin * 2);
  S.box = at ? { x: at.x, y: at.y, t: 0, size } : { x, y: -size * 0.6, t: 0, size };
  return true;
}

// A missile reached the box: it bursts and the item comes out.
export function hitMysteryBox(missile, roll) {
  const b = S?.box;
  if (!b || b.opened) return false;
  const r = Math.max(26, b.size * 0.8);   // small like a coin: a little help to hit it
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
  // The item comes out where the box was and comes down with the scenery
  // like a map coin: the plane has to fly into it to get it.
  S.item = { key, x, y, t: 0, size: b ? b.size : 32 };
}
// The plane picked the item up: its card shows, then it starts.
function collectItem(key, ally = false) {
  S.reveal = { key, t: 0, ally };
  showBanner(key, ally);
  SFX.airdropPickup?.();
}
// DUEL (game/duel.js): the plane flew into a box of the arena; its item's
// card shows at once, or after the card already on screen.
export function giveMysteryItem(key) {
  if (!S || !key) return;
  if (S.reveal) S.queue.push(key);
  else collectItem(key);
}
// The teammate opened a box with a team item (online co-op): it shows here too.
export function allyItem(key, cw, skyTop, skyBottom) {
  if (!S || !TEAM_ITEMS.includes(key) || S.reveal) return false;
  S.reveal = { key, x: cw / 2, y: skyTop + (skyBottom - skyTop) * 0.4, t: REVEAL_FRAMES * 0.4, ally: true };
  showBanner(key, true);
  SFX.airdropPickup?.();
  return true;
}

// ── Items in use ───────────────────────────────────────────────────────────
export const itemActive = key => !!(S?.active[key] && (S.active[key].left > 0 || S.active[key].count > 0));
export const mysteryNoSpawn = () => !!(S && (S.noSpawn > 0 || S.lightningQueue.length));
// (not while a question waits: the jamming is paused then)
export const mysteryJamActive = () => itemActive('jam') && !S.hudPaused;

function activate(key, env) {
  const it = ITEMS[key];
  if (key === 'life') { env.addLife(); burst(env.player.x, env.player.y, '#ff4d6d'); return; }
  if (key === 'bomb') { env.nuke(); return; }
  // DUEL: BROUILLAGE and ÉCLAIR act at once on the other pilot (game/duel.js).
  if (env.duelItem?.(key)) return;
  if (key === 'lightning') {
    S.lightningQueue = G.enemies.filter(e => e.active && !e.turncoat).sort((a, b) => a.x - b.x);
    // a bolt also strikes the crate and a mystery box on screen
    for (const o of [S.box, env.crateTarget?.()]) if (o) S.bolts.push({ x: o.x, y: o.y, t: 0, seed: Math.random() * 1000 });
    weaponOpen(env, () => true);
    S.lightningGap = 0;
    S.noSpawn = 8 * FPS;
    SFX.thunder?.();
    return;
  }
  const cur = S.active[key] || {};
  if (it.count) S.active[key] = { count: (cur.count || 0) + it.count };
  else {
    const frames = env.itemFrames?.(key) || it.frames;   // DUEL: shorter aimed items
    S.active[key] = { left: Math.max(cur.left || 0, 0) + frames, total: frames };
  }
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
// The laser no longer fires on correct answers: it shines all the time
// while it lasts (laserStep). Kept so game.js can still call it.
export function mysteryOnCorrect() {}

// The aimed ray of the blowtorch and the laser: from the plane's nose in
// the player's aim (env.aimAngle: 0 = straight up, + = to the right, the
// same aim as the shots), to the edge of the screen.
function aimRay(env) {
  const a = env.aimAngle || 0, p = env.player;
  const dx = Math.sin(a), dy = -Math.cos(a);
  const ox = p.x + dx * env.playerSize * 0.5, oy = p.y + dy * env.playerSize * 0.5;
  return { ox, oy, dx, dy, len: Math.hypot(env.width, env.height || env.skyBottom + 400) };
}
// The weapon items (laser, blowtorch, lightning, nuke) also open the airdrop
// crate and a mystery box on screen. true = something was opened.
function weaponOpen(env, hits) {
  let opened = false;
  const b = S.box;
  if (b && hits(b, b.size * 0.6)) { openBox((env.roll || rollItem)()); opened = true; }
  const c = env.crateTarget?.();
  if (c && hits(c, 50) && env.openCrate?.()) opened = true;
  return opened;
}
// A box or the crate on screen is opened at once (the nuke).
export function mysteryWeaponOpenAll(env) {
  if (!S) return;
  weaponOpen(env, () => true);
}
// Distance from an enemy to the ray (Infinity behind the plane).
function rayDist(r, e) {
  const t = (e.x - r.ox) * r.dx + (e.y - r.oy) * r.dy;
  if (t < 0 || t > r.len) return Infinity;
  return Math.abs((e.x - r.ox) * r.dy - (e.y - r.oy) * r.dx);
}

function fizzle(m) {
  spawnExplosion(G.particles, m.x, m.y, '#9fd8ff', 4);
}
function burst(x, y, color) {
  if (S.gentle) spawnExplosion(G.particles, x, y, color, 10);   // JexonGo's kid burst (glitter)
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 2.5;
    S.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: 30 + Math.random() * 20, c: S.gentle ? RAINBOW[i % 6] : color });
  }
}

// Jamming: the enemies spin and drift at random, never aim or fire, never
// follow the player (they do not know where the player is), and explode when
// two of them crash. Touching one still costs a life (game.js).
function jamStep(step, env) {
  const live = G.enemies.filter(e => e.active && !e.turncoat && e.type !== 'boss');
  // free flight: they stay in the world (it moves under the player), they
  // do not stick to the screen
  if (env.free) env.shiftList(live.filter(e => e.mysJam));
  for (const e of live) {
    if (!e.mysJam) {
      e.mysJam = { vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 1.8, spin: Math.random() * 6, had: Number.isFinite(e.headingAngle), prev: e.headingAngle };
    }
    const j = e.mysJam;
    if (Math.random() < 0.02 * step) { j.vx = (Math.random() - 0.5) * 3.2; j.vy = (Math.random() - 0.5) * 1.8; }
    e.x += j.vx * step;
    e.y += j.vy * step;
    if (!env.free) {
      if (e.x < 24) { e.x = 24; j.vx = Math.abs(j.vx); }
      if (e.x > env.width - 24) { e.x = env.width - 24; j.vx = -Math.abs(j.vx); }
      if (e.y < 30) { e.y = 30; j.vy = Math.abs(j.vy); }
      if (e.y > env.skyBottom - 30) { e.y = env.skyBottom - 30; j.vy = -Math.abs(j.vy); }
    }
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

// Blowtorch: a jet of flames from the plane, in a line, where the player
// aims (like the shots); the enemies it touches burn, then explode. It does
// not burn while a question waits (its time is stopped too).
function torchStep(step, env) {
  S.torchT += step;
  S.jetT += step;
  if (env.paused) return;
  const r = aimRay(env);
  weaponOpen(env, (o, rad) => rayDist(r, o) < env.playerSize * 0.25 + rad);
  for (const e of G.enemies) {
    if (!e.active || e.turncoat || e.mysBurn) continue;
    const inJet = rayDist(r, e) < env.playerSize * 0.25 + env.enemySize(e) * 0.3;
    if (inJet) e.mysBurn = e.type === 'boss' ? -1 : 36;
    if (e.mysBurn === -1) { env.kill(e, 1, 'fire'); e.mysBurn = 0; }
  }
  // DUEL: the other pilot's plane in the flames loses a heart (game/duel.js).
  const f = env.foeTarget?.();
  if (f && rayDist(r, f) < env.playerSize * 0.25 + f.r) {
    if (Math.random() < 0.6 * step) S.sparks.push({ x: f.x + (Math.random() - 0.5) * f.r * 2, y: f.y + (Math.random() - 0.5) * f.r, vx: (Math.random() - 0.5) * 0.6, vy: -1 - Math.random(), t: 0, life: 24, c: flameColor() });
    env.hitFoe?.('torch');
  }
}
// Laser: a beam where the player aims, all the time while it lasts; an
// enemy in the beam is destroyed after a short moment (a boss loses one
// life point every half second).
function laserStep(step, env) {
  if (env.paused) return;
  const r = aimRay(env);
  weaponOpen(env, (o, rad) => rayDist(r, o) < env.playerSize * 0.18 + rad);
  for (const e of G.enemies) {
    if (!e.active || e.turncoat) continue;
    if (rayDist(r, e) < env.playerSize * 0.18 + env.enemySize(e) * 0.32) {
      e.mysLaser = (e.mysLaser || 0) + step;
      if (Math.random() < 0.4 * step) S.sparks.push({ x: e.x + (Math.random() - 0.5) * 24, y: e.y + (Math.random() - 0.5) * 24, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2, t: 0, life: 16, c: S.gentle ? RAINBOW[Math.floor(Math.random() * 6)] : '#bff3ff' });
      if (e.type === 'boss') { if (e.mysLaser >= 30) { e.mysLaser = 0; env.kill(e, 1, 'ray'); } }
      else if (e.mysLaser >= 8) env.kill(e, 99, 'ray');
    } else if (e.mysLaser) e.mysLaser = Math.max(0, e.mysLaser - step);
  }
  // DUEL: the other pilot's plane held in the beam a moment loses a heart.
  const f = env.foeTarget?.();
  if (f && rayDist(r, f) < env.playerSize * 0.18 + f.r) {
    S.foeLaser = (S.foeLaser || 0) + step;
    if (Math.random() < 0.5 * step) S.sparks.push({ x: f.x + (Math.random() - 0.5) * f.r * 2, y: f.y + (Math.random() - 0.5) * f.r * 2, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2, t: 0, life: 16, c: S.gentle ? RAINBOW[Math.floor(Math.random() * 6)] : '#bff3ff' });
    if (S.foeLaser >= 12) { S.foeLaser = 0; env.hitFoe?.('laser'); }
  } else if (S.foeLaser) S.foeLaser = Math.max(0, S.foeLaser - step);
  S.laserHum = (S.laserHum || 0) - step;
  if (S.laserHum <= 0) { S.laserHum = 20; SFX.missile?.('laser'); }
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
    if (m.type === 'enemy-homing') m.type = 'enemy-lured';   // the game no longer steers it at the plane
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
  // Free flight (game.js env.free): the box and the item stay at their place
  // on the map (env.move); the plane opens the box by flying into it (it
  // cannot aim at it any more); they go away after 30 s seen on the screen
  // (onT), so one left behind is still there when the plane comes back.
  if (env.free) for (const list of [S.flares, S.sparks, S.bolts, S.pops]) env.shiftList(list);
  const b = S.box;
  if (b) {
    b.t += step;
    if (env.free) {
      env.move(b, step);
      const p = env.player, reach = Math.max(24, env.playerSize * 0.38) + b.size * 0.6;
      if (b.onT > 30 * FPS) S.box = null;
      else if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 <= reach * reach) openBox((env.roll || rollItem)());
    } else {
      b.y += SCROLL * step;   // the scenery's speed (the map coins' speed)
      // like a map coin: it slides on down until it has left the screen
      if (b.y > env.height + b.size) S.box = null;
    }
  }
  const it = S.item;
  if (it) {
    it.t += step;
    if (env.free) env.move(it, step); else it.y += SCROLL * step;
    const p = env.player;
    const reach = Math.max(24, env.playerSize * 0.38) + it.size * 0.6;   // the coins' pick-up reach, a bit wider
    const dx = it.x - p.x, dy = it.y - p.y;
    if (it.t > 12 && dx * dx + dy * dy <= reach * reach) { S.item = null; collectItem(it.key); }
    else if (env.free ? it.onT > 30 * FPS : it.y > env.height + it.size) S.item = null;   // missed: gone off the screen
  }
  const r = S.reveal;
  if (r) {
    // A question is waiting: the item's card stays on screen and the item
    // starts only once the question is answered.
    if (!(env.paused && r.t >= REVEAL_FRAMES - 1)) r.t += step;
    if (r.t >= REVEAL_FRAMES && !r.leaving) { r.leaving = true; leaveBanner(); }
    if (r.t >= REVEAL_FRAMES + FLY_FRAMES) {
      hideBanner();
      S.reveal = null;
      activate(r.key, env);
      env.onActivate?.(r.key, r.ally);
    }
  }
  if (!S.reveal && S.queue.length) collectItem(S.queue.shift());
  // timers (paused while a question waits)
  for (const key of Object.keys(S.active)) {
    const a = S.active[key];
    if (a.left > 0 && !env.paused) {
      a.left -= step;
      if (a.left <= 0 && key === 'jam') endJam();
    }
  }
  // While a question waits for its answer, every effect stops (the items'
  // time too) and starts again once it is answered.
  if (env.paused) {
    // the jammed planes stay jammed (they must never find the player), only
    // the item's time stops
    S.hudPaused = true;
  } else S.hudPaused = false;
  if (S.noSpawn > 0 && !env.paused) S.noSpawn -= step;
  // lightning: one strike after another
  if (S.lightningQueue.length && !env.paused) {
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
  if (itemActive('jam')) jamStep(step, env);   // questions too: still lost
  if (!env.paused) {
    if (itemActive('torch')) torchStep(step, env);
    if (itemActive('laser')) laserStep(step, env);
    burnStep(step, env);
    if (itemActive('flares')) flareStep(step, env);
  }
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
function rect(ctx, x, y, s, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); }
// Effect dots. Youngest players (rainbow mode): JexonGo's glitter instead
// of squares (they looked like an explosion of cubes): a four-pointed
// sparkle with a white heart, like the kid explosions (glitter.js).
function px(ctx, x, y, s, c) {
  if (!S?.gentle) { rect(ctx, x, y, s, c); return; }
  const r = s * 0.9, inner = r * 0.3;
  ctx.fillStyle = c;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 ? inner : r, a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
  if (s >= 5) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, Math.max(1, s * 0.16), 0, Math.PI * 2); ctx.fill(); }
}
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
  // blowtorch: one jet of flames in a line, where the player aims
  if (itemActive('torch') && !env.paused) {
    const r = aimRay(env), w = env.playerSize * 0.4;
    for (let d = 0; d < r.len; d += 6) {
      const x = r.ox + r.dx * d, y = r.oy + r.dy * d;
      if (x < -20 || x > env.width + 20 || y < -20) break;
      const off = (Math.random() - 0.5) * w * Math.min(1, 0.4 + d / 300);
      px(ctx, x - r.dy * off, y + r.dx * off, 11, flameColor());
    }
  }
  // laser: the beam where the player aims
  if (itemActive('laser') && !env.paused) {
    const r = aimRay(env), x1 = r.ox + r.dx * r.len, y1 = r.oy + r.dy * r.len;
    const flick = 1 + Math.sin(t / 40) * 0.12;
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.strokeStyle = S.gentle ? RAINBOW[Math.floor(t / 120) % 6] : '#1EC8FF';
    ctx.globalAlpha = 0.85; ctx.lineWidth = Math.max(10, env.playerSize * 0.16) * flick;
    ctx.beginPath(); ctx.moveTo(r.ox, r.oy); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 1; ctx.lineWidth = Math.max(3, env.playerSize * 0.05);
    ctx.beginPath(); ctx.moveTo(r.ox, r.oy); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.restore();
  }
  // shield bubble
  if (itemActive('shield')) {
    const p = env.player, r = env.playerSize * 0.72 * (1 + Math.sin(t / 160) * 0.04);
    ctx.save();
    ctx.fillStyle = S.gentle ? 'rgba(255,180,240,.16)' : 'rgba(30,200,255,.16)';
    ctx.strokeStyle = S.gentle ? RAINBOW[Math.floor(t / 200) % 6] : '#7fe3ff';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    rect(ctx, p.x - r * 0.45, p.y - r * 0.5, 6, '#ffffff'); rect(ctx, p.x - r * 0.3, p.y - r * 0.62, 4, '#ffffff');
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
  for (const s of S.sparks) { ctx.globalAlpha = 1 - s.t / s.life; px(ctx, s.x, s.y, S.gentle ? 8 : 4, s.c); }
  ctx.globalAlpha = 1;
  // the box
  const b = S.box;
  if (b) {
    drawSprite(ctx, 'box', (b.t / FPS) * SPIN_FPS, b.x, b.y, b.size);
  }
  // the item out of the box, waiting to be picked up: it pops out a little
  // bigger, then turns on itself and bobs gently while it comes down
  const it = S.item;
  if (it) {
    const pop = it.t < 14 ? 0.5 + 0.7 * (it.t / 14) : 1.2 - 0.1 * Math.min(1, (it.t - 14) / 10);
    const bob = Math.sin(it.t * 0.09) * 3;
    if (S.gentle && Math.floor(it.t) % 6 === 0) S.sparks.push({ x: it.x + (Math.random() - 0.5) * it.size, y: it.y + (Math.random() - 0.5) * it.size, vx: 0, vy: -0.4, t: 0, life: 18, c: RAINBOW[Math.floor(Math.random() * 6)] });
    drawSprite(ctx, it.key, (it.t / FPS) * SPIN_FPS, it.x, it.y + bob, Math.round(it.size * pop));
  }
}

// ── The item's card (JexonGo UI: the yellow card with the orange border) ───
// The item turns in its own picture strip (CSS steps), its name and what it
// does; then the card slides to the items on the left of the screen.
function showBanner(key, ally) {
  const host = typeof document !== 'undefined' ? document.getElementById('s-game') : null;
  if (!host) return;
  hideBanner();
  const fr = S.lang === 'fr', it = ITEMS[key];
  const el = document.createElement('div');
  el.id = 'mystery-banner';
  el.className = `mystery-banner${S.gentle ? ' is-gentle' : ''}`;
  const name = (ally ? (fr ? 'ALLIÉ : ' : 'ALLY: ') : '') + itemName(key, fr);
  el.innerHTML = `<span class="mystery-banner-icon" style="background-image:url('/assets/mystery/${key}.png')"></span>`
    + `<span class="mystery-banner-text"><b></b><small></small></span>`;
  el.querySelector('b').textContent = name;
  const dt = S.duel && DUEL_TEXT[key];
  el.querySelector('small').textContent = dt ? (fr ? dt.fr : dt.en) : (fr ? it.dFr : it.dEn);
  host.appendChild(el);
}
function leaveBanner() { document.getElementById('mystery-banner')?.classList.add('is-leaving'); }
function hideBanner() { document.getElementById('mystery-banner')?.remove(); }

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
    const val = a.count ? (k === 'second' ? '1' : `×${a.count}`) : `${Math.ceil(a.left / FPS)} s`;
    return `${k}|${val}`;
  });
  const sig = list.join(',') + (S.hudPaused ? '|p' : '');
  el.classList.toggle('is-paused', !!S.hudPaused);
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
  hideBanner();
  clearMysteryHud();
  S = null;
}

// For the tests: what is on screen and in use.
export function mysteryDebug() {
  if (!S) return null;
  return { box: S.box ? { x: Math.round(S.box.x), y: Math.round(S.box.y) } : null,
    item: S.item ? { key: S.item.key, x: Math.round(S.item.x), y: Math.round(S.item.y) } : null,
    reveal: S.reveal ? { key: S.reveal.key, t: Math.round(S.reveal.t) } : null,
    active: Object.fromEntries(Object.entries(S.active).map(([k, a]) => [k, a.count ?? Math.round(a.left / FPS)])),
    updates: S.updates || 0, paused: S.lastPaused, step: S.lastStep, bolts: S.bolts.length, beams: S.beams.length, queue: S.lightningQueue.length, noSpawn: Math.round(S.noSpawn) };
}
