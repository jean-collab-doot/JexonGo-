// C-17: the special enemy plane. It does not cross the screen like the
// others: it overtakes the player from below (banking into place), holds in
// front of the player's plane at the same speed, opens its rear door and
// drops three little paratroopers, once or more, then closes the door and
// leaves. The paratroopers are real targets (G.enemies, type 'soldier', see
// game/enemies.js): they come down slowly and fire machine-gun bullets. The
// C-17 itself cannot be hit: the shots go for its soldiers.
// Pictures (made from the player's art, 5 columns of 256 x 256):
//   c17-fly:  10 bank left, 10 bank right, 10 air swirls behind the engines
//   c17-drop: 10 door opens, 10 soldiers run, 10 jump, 10 door closes
import { drawFrame } from './sprites.js';

export const C17_FIRST_MIN_MS = 9000;   // flight time before the first one
export const C17_FIRST_MAX_MS = 15000;
export const C17_NEXT_MIN_MS = 20000;    // and between two of them
export const C17_NEXT_MAX_MS = 35000;

const FRAME = 6;             // steps (60 fps) per picture of the animations
const ENTER = 130, HOLD = 110, LEAVE = 110, BETWEEN = 150, STAY = 80;
// Where the three parachutes are in the last picture of the jump (cell 256).
const CHUTES = [{ x: 165, y: 222 }, { x: 128, y: 238 }, { x: 91, y: 216 }];

const C = { phase: 'idle', due: 0, t: 0, side: 1, x: 0, y: 0, vx: 0, size: 256, holdY: 0, fromY: 0, drops: 1, dropped: 0, count: 0, loop: 0 };

export function resetC17() { C.phase = 'idle'; C.due = 0; C.t = 0; C.count = 0; }
export function scheduleC17(ms) { C.phase = 'scheduled'; C.due = ms; }
export function scheduleFirstC17() { scheduleC17(C17_FIRST_MIN_MS + Math.random() * (C17_FIRST_MAX_MS - C17_FIRST_MIN_MS)); }
// A short game: come now rather than never (game.js, 40 % of the questions).
export function hurryC17() { if (C.phase === 'scheduled' && C.count === 0) C.due = 0; }
export const c17OnScreen = () => C.phase !== 'idle' && C.phase !== 'scheduled';
export const c17Phase = () => C.phase;
// Straight mode: where the C-17 is (its wing-tip trails, game.js).
export const c17Pose = () => (c17OnScreen() ? { x: C.x, y: C.y, size: C.size } : null);
export function callC17Now(drops = 1) {
  C.phase = 'enter'; C.t = 0; C.side = Math.random() < 0.5 ? -1 : 1;
  C.drops = drops; C.dropped = 0; C.count++; C.loop = 0; C.vx = 0;
}

const smooth = t => t * t * (3 - 2 * t);
const go = phase => { C.phase = phase; C.t = 0; };

// env: { width, height, playerSize, flying, clear, paused, drops, release }
//  flying: the delay before it comes only counts then; clear: the sky is free
//  for it; paused: a question waits, no new jump starts;
//  release(x, y, i, k): soldier i leaves at x, y (k = screen px per art px).
// Returns 'arrive', 'gone' or ''.
export function updateC17(step, ms, env) {
  if (C.phase === 'idle') return '';
  let ev = '';
  if (C.phase === 'scheduled') {
    if (env.flying) C.due -= ms;
    if (C.due > 0 || !env.clear || !env.flying) return '';
    callC17Now(env.drops);
    ev = 'arrive';
  }
  const { width: w, height: h } = env;
  // free: free flight (game.js), in its own turned frame centred on the
  // player { x, y, reach }: it holds just ahead of the player's nose.
  const fr = env.free;
  C.size = Math.min(env.playerSize * 3.5, h * 0.46, w * 0.86);
  C.holdY = fr ? fr.y - C.size * 0.5 - env.playerSize * 1.6 : Math.max(C.size * 0.5 + h * 0.05, h * 0.25);
  const midX = fr ? fr.x : w / 2;
  C.t += step;
  C.loop += step;
  const sway = Math.sin(C.loop / 110) * w * 0.012, bob = Math.sin(C.loop / 80) * 3;
  const prevX = C.x;
  if (C.phase === 'enter') {
    const p = Math.min(1, C.t / ENTER);
    const startY = fr ? fr.y + fr.reach + C.size * 0.6 : h + C.size * 0.6;
    C.x = midX + C.side * Math.min(w * 0.34, C.size * 1.2) * (1 - smooth(p)) + sway * p;
    C.y = startY + (C.holdY - startY) * (1 - (1 - p) ** 2.4) + bob * p;
    C.vx = C.t <= step ? 0 : (C.x - prevX) / Math.max(step, 0.001);
    if (p >= 1) go('hold');
    return ev;
  }
  C.x = midX + sway;
  if (C.phase === 'leave') {
    const p = Math.min(1, C.t / LEAVE);
    const toY = fr ? fr.y - fr.reach - C.size * 0.7 : -C.size * 0.7;
    C.y = C.fromY + (toY - C.fromY) * p * p * p;
    if (p >= 1) { C.phase = 'idle'; return 'gone'; }
    return '';
  }
  C.y = C.holdY + bob;
  const over = C.t >= FRAME * 10;
  if (C.phase === 'hold') { if (C.t >= HOLD && !env.paused) go('open'); }
  else if (C.phase === 'open') { if (over && !env.paused) go('run'); }
  else if (C.phase === 'run') { if (over) go('jump'); }
  else if (C.phase === 'jump') {
    if (over) {
      const k = C.size / 256;
      CHUTES.forEach((c, i) => env.release(C.x + (c.x - 128) * k, C.y + (c.y - 128) * k, i, k));
      C.dropped++;
      go(C.dropped < C.drops ? 'between' : 'stay');
    }
  } else if (C.phase === 'between') { if (C.t >= BETWEEN && !env.paused) go('run'); }
  else if (C.phase === 'stay') { if (C.t >= STAY) go('close'); }
  else if (C.phase === 'close') { if (over) { C.fromY = C.y; go('leave'); } }
  return '';
}

export function drawC17(ctx) {
  if (!c17OnScreen()) return;
  const f = Math.min(9, Math.floor(C.t / FRAME));
  const loop = 28 + Math.floor(C.loop / FRAME) % 2;   // full swirls
  let key = 'c17-drop', frame = 0;
  if (C.phase === 'enter') {
    const bank = Math.min(9, Math.round(Math.abs(C.vx) / Math.max(1, C.size) * 1000));
    key = 'c17-fly';
    frame = bank > 0 ? (C.vx < 0 ? 0 : 10) + bank : 20 + f;
  } else if (C.phase === 'hold') {   // the swirls fade before the door opens
    key = 'c17-fly';
    frame = C.t < HOLD - 50 ? loop : 29 - Math.min(9, Math.floor((C.t - HOLD + 50) / 5));
  } else if (C.phase === 'open') frame = f;
  else if (C.phase === 'run') frame = 10 + f;
  else if (C.phase === 'jump') frame = 20 + f;
  else if (C.phase === 'between' || C.phase === 'stay') frame = 9;   // door open, empty ramp
  else if (C.phase === 'close') frame = 30 + f;
  else { key = 'c17-fly'; frame = f < 9 ? 20 + f : loop; }
  drawFrame(ctx, key, frame, C.x, C.y, C.size, C.size);
}

// ── Free flight: several C-17s, each on its own course ─────────────────────
// In free flight the C-17s do not follow the player: each one flies its own
// straight course over the map (it keeps its place in the world, like the
// items), opens its door once it is on the screen and drops its soldiers,
// three per jump (the pictures show three), until its count (3 to 12) is
// out; then it closes the door and flies on until it is far away.
// Several can be in the sky at once (game.js decides when one comes).
const FC = [];
export const freeC17s = () => FC;
export function resetFreeC17() { FC.length = 0; }
// at: { x, y, h } (h: its course, 0 = up), size in px, soldiers: 3 to 12.
export function spawnFreeC17(at, size, soldiers) {
  FC.push({ x: at.x, y: at.y, h: at.h, size, left: soldiers, phase: 'cruise', t: 0, loop: 0, onT: 0, seen: false, done: false });
}
// env: { cw, ch, shift: { x, y } (the world's move), speed (px per step),
//        paused (a question waits: no new jump), release(x, y, i, k, h) }
export function updateFreeC17s(step, env) {
  const { cw, ch } = env;
  const far = Math.hypot(cw, ch) * 1.6;
  for (let n = FC.length - 1; n >= 0; n--) {
    const c = FC[n];
    c.x += env.shift.x + Math.sin(c.h) * env.speed * step;
    c.y += env.shift.y - Math.cos(c.h) * env.speed * step;
    c.t += step; c.loop += step;
    const m = c.size * 0.25;
    const vis = c.x > m && c.x < cw - m && c.y > m && c.y < ch - m;
    if (vis) { c.seen = true; c.onT += step; }
    const over = c.t >= FRAME * 10;
    const next = phase => { c.phase = phase; c.t = 0; };
    if (c.phase === 'cruise') { if (!c.done && c.onT > 45 && !env.paused) next('open'); }
    else if (c.phase === 'open') { if (over) next('run'); }
    else if (c.phase === 'run') { if (over) next('jump'); }
    else if (c.phase === 'jump') {
      if (over) {
        const k = c.size / 256, cs = Math.cos(c.h), sn = Math.sin(c.h);
        const n3 = Math.min(3, c.left);
        for (let i = 0; i < n3; i++) {
          const lx = (CHUTES[i].x - 128) * k, ly = (CHUTES[i].y - 128) * k;
          env.release(c.x + lx * cs - ly * sn, c.y + lx * sn + ly * cs, i, k, c.h);
        }
        c.left -= n3;
        next(c.left > 0 ? 'between' : 'stay');
      }
    } else if (c.phase === 'between') { if (c.t >= 40 && !env.paused) next('run'); }
    else if (c.phase === 'stay') { if (c.t >= STAY) next('close'); }
    else if (c.phase === 'close') { if (over) { c.done = true; next('cruise'); } }
    // Gone once it has flown far from the screen (or never came on it).
    const dx = c.x - cw / 2, dy = c.y - ch / 2;
    if ((c.seen && !vis && Math.hypot(dx, dy) > far) || (!c.seen && c.loop > 25 * 60)) FC.splice(n, 1);
  }
}
export function drawFreeC17s(ctx) {
  for (const c of FC) {
    const f = Math.min(9, Math.floor(c.t / FRAME));
    const loop = 28 + Math.floor(c.loop / FRAME) % 2;
    let key = 'c17-drop', frame = 9;
    if (c.phase === 'cruise') { key = 'c17-fly'; frame = loop; }
    else if (c.phase === 'open') frame = f;
    else if (c.phase === 'run') frame = 10 + f;
    else if (c.phase === 'jump') frame = 20 + f;
    else if (c.phase === 'close') frame = 30 + f;
    drawFrame(ctx, key, frame, c.x, c.y, c.size, c.size, { rotate: c.h });
  }
}
// Its picture in an off-screen marker.
export function drawC17Icon(ctx, x, y, size, c) {
  drawFrame(ctx, 'c17-fly', 28 + Math.floor((c?.loop || 0) / FRAME) % 2, x, y, size * 1.3, size * 1.3);
}
