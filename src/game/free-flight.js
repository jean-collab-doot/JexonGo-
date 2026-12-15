// FREE FLIGHT (pilotage libre). The player's plane always flies forward at
// a constant speed and turns left / right freely (360°). The camera follows
// it: the plane stays near the middle of the screen and the world (map,
// clouds, enemies, coins, boxes...) moves the other way.
// Everything stays in screen pixels, like the straight mode: each frame the
// world is shifted by F.sx / F.sy (shiftWorld), the plane's own motion seen
// from the camera. RÉGLAGE > CONTRÔLES > PILOTAGE goes back to the old
// straight mode (game.js).
//
// Tuning (also see the report to the user):
//   FREE_QUESTION_SPEED  world speed while a question waits (0.30 = 30 %)
//   FREE_TURN_DEG        turn speed of the plane, in degrees per second
//   FREE_SPEED_PLANES    forward speed, in plane lengths per second
import { SFX } from '../audio/sound.js';
import { isTouchMobile } from '../utils/device.js';

export const FREE_QUESTION_SPEED = 0.30;
export const FREE_TURN_DEG = 110;
export const FREE_SPEED_PLANES = 2.2;
// The map is far below: it moves slower than the planes and the coins.
export const FREE_MAP_PARALLAX = 0.5;

const F = {
  on: false, heading: 0, turn: 0, vx: 0, vy: 0, sx: 0, sy: 0,
  v0: 2, lag: 0, esc: 0, ready: false,
};

export const freeOn = () => F.on;
// The setting RÉGLAGE > CONTRÔLES > PILOTAGE: free flight (default) or not.
// Co-op games still fly straight (game.js).
export function freeFlightChosen() {
  try { return (JSON.parse(localStorage.getItem('jexongo_settings') || '{}') || {}).flightMode !== 'straight'; }
  catch (_) { return true; }
}
export const freeHeading = () => F.heading;
export const freeTurn = () => F.turn;
export const freeShift = () => ({ x: F.sx, y: F.sy });
export const freeVelocity = () => ({ x: F.vx, y: F.vy });
// The plane's heading, followed with a little delay (escort planes).
export const freeLag = () => F.lag;

export function resetFree(on) {
  F.on = !!on;
  F.heading = 0; F.turn = 0; F.vx = 0; F.vy = 0; F.sx = 0; F.sy = 0;
  F.lag = 0; F.esc = 0; F.ready = false;
}

// 60 fps steps per second (computers run DESKTOP_GAME_SPEED = 1.7 times more).
const stepsPerSec = () => (isTouchMobile() ? 60 : 102);
// The plane's speed in px per step.
export const baseSpeed = playerSize => (playerSize * FREE_SPEED_PLANES) / stepsPerSec();

export const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const dirOf = a => ({ x: Math.sin(a), y: -Math.cos(a) });   // 0 = up, clockwise

// One frame of piloting. input: -1 (left) .. 1 (right).
export function steerFree({ step, input = 0, turnMult = 1, speedMult = 1, playerSize, windX = 0, windY = 0 }) {
  F.turn += (input - F.turn) * Math.min(1, 0.18 * step);
  if (Math.abs(F.turn) < 0.002) F.turn = 0;
  F.heading = angDiff(F.heading + F.turn * (FREE_TURN_DEG * Math.PI / 180) / stepsPerSec() * turnMult * step, 0);
  F.v0 = baseSpeed(playerSize);
  const v = F.v0 * speedMult;
  F.vx = Math.sin(F.heading) * v + windX;
  F.vy = -Math.cos(F.heading) * v + windY;
  F.ready = true;
  F.lag += angDiff(F.heading, F.lag) * Math.min(1, 0.08 * step);
  F.esc += angDiff(F.heading, F.esc) * Math.min(1, 0.025 * step);
}

// The camera: the plane eases to its resting spot (restX, restY); the world
// moves by what the plane flew, minus what the camera moved.
export function cameraFree({ player, step, restX, restY, frozen = false }) {
  const ox = player.x, oy = player.y;
  const k = Math.min(1, 0.04 * step);
  player.x += (restX - player.x) * k;
  player.y += (restY - player.y) * k;
  if (frozen) { F.sx = player.x - ox; F.sy = player.y - oy; return; }
  F.sx = (player.x - ox) - F.vx * step;
  F.sy = (player.y - oy) - F.vy * step;
}
// Only the plane's flight (cutscenes: the camera does not move).
export function flyOnlyFree(step) { F.sx = -F.vx * step; F.sy = -F.vy * step; }

export function shiftWorld(o, k = 1) { o.x += F.sx * k; o.y += F.sy * k; }
export function shiftAll(list, k = 1) { if (list) for (const o of list) { o.x += F.sx * k; o.y += F.sy * k; } }

// ── Escort frame (tanker, C-17, air support): a frame turned by `angle`
// around the pivot (the player). Its "up" is the direction `angle`.
export const escortAngle = () => F.esc;
export function setEscortAngle(a) { F.esc = a; }
export function toScreen(x, y, px, py, a) {
  const c = Math.cos(a), s = Math.sin(a), dx = x - px, dy = y - py;
  return { x: px + dx * c - dy * s, y: py + dx * s + dy * c };
}
export function toFrame(x, y, px, py, a) { return toScreen(x, y, px, py, -a); }
export function withFrame(ctx, px, py, a, draw) {
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(a);
  ctx.translate(-px, -py);
  draw();
  ctx.restore();
}

// ── Places off the screen, all around the player ──────────────────────────
// Distance from (px, py) to the screen edge going along (dx, dy).
export function edgeDist(px, py, dx, dy, cw, ch) {
  let t = Infinity;
  if (dx > 1e-6) t = Math.min(t, (cw - px) / dx);
  if (dx < -1e-6) t = Math.min(t, -px / dx);
  if (dy > 1e-6) t = Math.min(t, (ch - py) / dy);
  if (dy < -1e-6) t = Math.min(t, -py / dy);
  return Math.max(0, Number.isFinite(t) ? t : 0);
}
export const onScreen = (o, cw, ch, m = 0) => o.x > -m && o.x < cw + m && o.y > -m && o.y < ch + m;

// A point just off the screen: in front of the plane more often (`ahead`
// share within ±70°), anywhere around it otherwise.
export function spawnAround(cw, ch, px, py, margin, ahead = 0.55) {
  const rel = Math.random() < ahead ? (Math.random() - 0.5) * 2.4 : Math.random() * Math.PI * 2;
  const ang = F.heading + rel;
  const d = dirOf(ang);
  const r = edgeDist(px, py, d.x, d.y, cw, ch) + margin;
  return { x: px + d.x * r, y: py + d.y * r, ang };
}
// Just off the screen straight ahead, `side` px to the right of the nose line.
export function spawnAhead(cw, ch, px, py, margin, side = 0) {
  const f = dirOf(F.heading);
  const r = edgeDist(px, py, f.x, f.y, cw, ch) + margin;
  return { x: px + f.x * r - f.y * side, y: py + f.y * r + f.x * side };
}

// ── Loot (box, item, can, crate, coins): it stays on the map, comes toward
// the player, slowly on the screen, faster when it is off the screen, so
// it never gets lost: the player turns to fly into it.
export function moveLoot(o, step, cw, ch, player, size = 32, near = 0.3, far = 1.25) {
  o.x += F.sx; o.y += F.sy;
  const dx = player.x - o.x, dy = player.y - o.y;
  const d = Math.hypot(dx, dy) || 1;
  if (d < size) return;
  const sp = (onScreen(o, cw, ch, -size * 0.5) ? near : far) * F.v0;
  o.x += (dx / d) * sp * step;
  o.y += (dy / d) * sp * step;
}

// ── Enemy planes ───────────────────────────────────────────────────────────
// Each one gets e.fly = { h (heading, 0 = up), mode, t, passes, side, k }.
// They come from off the screen, fly past the player (a little to one side),
// fly on, turn back for another pass, then leave. Kamikazes lock on and
// charge; the Apache keeps a spot near the player for its burst, then
// leaves. Formations fly in a straight line through the screen.
const TURN = { basic: 1.1, turner: 1.45, interceptor: 1.0, fast: 1.6, tank: 2 };   // rad / s
const SPEED = { basic: 0.95, turner: 1.0, interceptor: 1.1, fast: 1.15, tank: 0.9 };
const MAX_PASSES = 2;
const MAX_AGE_S = 16;

function aimHeading(e, x, y) { return Math.atan2(x - e.x, -(y - e.y)); }

// New enemies of one spawn: placed off the screen around the player.
// env: { cw, ch, player, size(e), speedK }
export function placeFreeEnemies(spawned, env) {
  if (!spawned.length) return;
  const { cw, ch, player } = env;
  const sps = stepsPerSec();
  const groups = new Map();
  for (const e of spawned) {
    const key = e.crossSide ? `x${e.crossSide}` : e.wave ? 'w' : `s${e.id}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(e);
  }
  // A crossing X: both lines come from the same side, angled apart.
  const crossBase = spawnAround(cw, ch, player.x, player.y, 0, 0.8);
  for (const [key, list] of groups) {
    const size = env.size(list[0]);
    const k = env.speedK * (SPEED[list[0].type] || 1);
    if (list.length === 1 && !key.startsWith('x')) {
      const e = list[0];
      const delay = e.kamikaze ? Math.max(0, -e.y - size) : 0;   // spawnEnemy put later kamikazes higher
      const p = spawnAround(cw, ch, player.x, player.y, size * 0.8 + delay * 0.6);
      e.x = p.x; e.y = p.y;
      e.fly = { h: aimHeading(e, player.x, player.y), mode: 'in', t: 0, passes: 0, side: Math.random() < 0.5 ? -1 : 1, k, age: 0 };
      if (e.pathType === 'apache-ambush') {
        e.fly.sa = Math.random() * Math.PI * 2;   // its spot around the player
        e.apachePhase = 'enter';
        e.apacheTimer = 0;
      }
      if (e.kamikaze) e.kamikazePhase = 'enter';
      setHeading(e);
      continue;
    }
    // A formation: its places, kept from the old layout (front = lowest).
    let cx = 0, front = -Infinity;
    for (const e of list) { cx += e.x / list.length; front = Math.max(front, e.y); }
    let p, h;
    if (key.startsWith('x')) {
      const s = key === 'x-1' ? -1 : 1;
      const d = dirOf(crossBase.ang + Math.PI / 2);
      const r = edgeDist(player.x, player.y, dirOf(crossBase.ang).x, dirOf(crossBase.ang).y, cw, ch) + size;
      p = { x: player.x + dirOf(crossBase.ang).x * r + d.x * s * size * 2.2, y: player.y + dirOf(crossBase.ang).y * r + d.y * s * size * 2.2 };
      h = Math.atan2(player.x - p.x, -(player.y - p.y)) - s * 0.35;
    } else {
      p = spawnAround(cw, ch, player.x, player.y, size * 1.2, 0.7);
      h = Math.atan2(player.x - p.x, -(player.y - p.y));
    }
    const g = { x: p.x, y: p.y, h, k, steer: true, stamp: -1, size };
    for (const e of list) {
      const lane = key.startsWith('x') ? (e.crossLane || 0) : 0;
      e.fly = {
        grp: g,
        lx: key.startsWith('x') ? 0 : -(e.x - cx),
        lf: key.startsWith('x') ? -lane * size * 1.3 : e.y - front,
        mode: 'wave', t: 0, k, age: 0,
      };
      e.pathType = e.pathType === 'interceptor' ? 'interceptor' : 'wave';
      posInGroup(e);
    }
  }
  void sps;
}

function posInGroup(e) {
  const g = e.fly.grp, f = dirOf(g.h);
  // right of the flight = (-f.y, f.x)
  e.x = g.x + (-f.y) * e.fly.lx + f.x * e.fly.lf;
  e.y = g.y + f.x * e.fly.lx + f.y * e.fly.lf;
  e.fly.h = g.h;
}

function setHeading(e) { e.headingAngle = e.fly.h + Math.PI; }

// Bank signal from the turn (like the kamikaze F-5s, game/enemies.js).
function bankFrom(e, dh, step) {
  const rate = step ? dh / step : 0;
  e.bankVis = (e.bankVis || 0) + (-rate * 80 - (e.bankVis || 0)) * Math.min(1, 0.18 * step);
}

function turnToward(e, want, ratePerSec, step) {
  const lim = (ratePerSec / stepsPerSec()) * step;
  const d = angDiff(want, e.fly.h);
  const dh = Math.max(-lim, Math.min(lim, d));
  e.fly.h += dh;
  return dh;
}

function moveAlong(e, sp, step) {
  e.x += Math.sin(e.fly.h) * sp * step + F.sx;
  e.y += -Math.cos(e.fly.h) * sp * step + F.sy;
}

// env: { cw, ch, player, playerSize, speedMultFn, target (null: stealth / jam), lockFrames }
export function updateFreeEnemies(enemies, env) {
  const { cw, ch, player } = env;
  const sps = stepsPerSec();
  const diag = Math.hypot(cw, ch);
  const v0 = F.v0;
  for (const e of enemies) {
    if (!e.active || !e.fly) continue;
    const step = env.step * (env.speedMultFn ? env.speedMultFn(e) : 1);
    const f = e.fly;
    f.age += step;
    const px = e.x, py = e.y;
    const dx = player.x - e.x, dy = player.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    const visible = onScreen(e, cw, ch, -10);
    let dh = 0;
    if (f.grp) {
      const g = f.grp;
      if (g.stamp !== env.tick) {
        g.stamp = env.tick;
        if (g.steer) {
          const want = Math.atan2(player.x - g.x, -(player.y - g.y));
          const gd = Math.hypot(player.x - g.x, player.y - g.y);
          if (gd < g.size * 4 || Math.abs(angDiff(want, g.h)) > 1.6) g.steer = false;
          else {
            const lim = (0.5 / sps) * step;
            g.h += Math.max(-lim, Math.min(lim, angDiff(want, g.h)));
          }
        }
        g.x += Math.sin(g.h) * v0 * g.k * step + F.sx;
        g.y += -Math.cos(g.h) * v0 * g.k * step + F.sy;
      }
      const before = f.h;
      posInGroup(e);
      dh = f.h - before;
      if (!g.steer && !visible && dist > diag * 0.7) e.active = false;
    } else if (e.kamikaze || e.pathType === 'kamikaze') {
      dh = kamikazeStep(e, env, step, dist, visible);
    } else if (e.pathType === 'apache-ambush') {
      apacheStep(e, env, step, dist);
    } else {
      const sp = v0 * f.k * (f.mode === 'leave' ? 1.25 : visible ? 0.9 : 1.5);
      if (f.mode === 'in') {
        // Past the player, a little to one side (never straight into it).
        const nx = -dy / dist, ny = dx / dist;
        const off = env.playerSize * 1.7 * f.side;
        dh = turnToward(e, Math.atan2(player.x + nx * off - e.x, -(player.y + ny * off - e.y)), TURN[e.type] || 1.2, step);
        const fd = dirOf(f.h);
        if (dist < env.playerSize * 2.4 || (visible && fd.x * dx + fd.y * dy < 0)) { f.mode = 'out'; f.t = 0; f.out = sps * (1.1 + Math.random()); }
      } else if (f.mode === 'out') {
        f.t += step;
        if (f.t >= f.out) {
          f.passes++;
          if (f.passes >= MAX_PASSES || f.age > MAX_AGE_S * sps) f.mode = 'leave';
          else { f.mode = 'in'; f.side = -f.side; }
        }
      } else if (!visible && dist > diag * 0.75) e.active = false;
      if (f.mode !== 'leave' && f.age > (MAX_AGE_S + 6) * sps) f.mode = 'leave';
      moveAlong(e, sp, step);
    }
    if (e.pathType !== 'apache-ambush') { setHeading(e); bankFrom(e, dh, step); }
    e.vx = 0;
    // Its speed as seen on the screen (missile lead, game.js).
    e.avx = step ? (e.x - px) / step : 0;
    e.avy = step ? (e.y - py) / step : 0;
    if (dist > diag * 2.2) e.active = false;
    // Animations (the end of game/enemies.js updateEnemies).
    if (e.pathType === 'interceptor') {
      if (!e.entryAnimationStarted && visible) e.entryAnimationStarted = true;
      if (!e.entryAnimationComplete && e.entryAnimationStarted) {
        e.entryAnimationProgress += e.entryAnimationRate * step;
        if (e.entryAnimationProgress >= 10) e.entryAnimationComplete = true;
      }
    } else if (e.animFrames) {
      e.animFrame = (e.animFrame + e.animRate * step) % e.animFrames;
    }
    if (e.sheetKey) e.burnT = Math.abs(e.bankVis || 0) > 0.08 ? 0 : (e.burnT || 0) + step;
    if (e.shakeTick > 0) e.shakeTick -= step;
  }
}

function kamikazeStep(e, env, step, dist, visible) {
  const f = e.fly, { player, cw, ch } = env;
  const v0 = F.v0;
  const want = Math.atan2(player.x - e.x, -(player.y - e.y));
  let dh = 0;
  e.kamikazeTimer = (e.kamikazeTimer || 0) + step;
  if (e.kamikazePhase === 'pass') {
    moveAlong(e, v0 * 1.2, step);
    if (!visible && dist > Math.hypot(cw, ch) * 0.7) e.active = false;
  } else if (e.kamikazePhase === 'enter') {
    dh = turnToward(e, want, 1.4, step);
    moveAlong(e, v0 * (visible ? 1.0 : 1.5), step);
    if (visible && dist < Math.min(cw, ch) * 0.45) {
      e.kamikazePhase = 'lock';
      e.kamikazeTimer = 0;
      SFX.kamikazeLock?.();
    }
  } else if (e.kamikazePhase === 'lock') {
    // It keeps its place on the screen and turns its nose to the player.
    const d = angDiff(want, f.h);
    dh = d * Math.min(1, 0.12 * step);
    f.h += dh;
    e.x += Math.sin(f.h) * v0 * 0.15 * step;
    e.y += -Math.cos(f.h) * v0 * 0.15 * step;
    if (e.kamikazeTimer >= env.lockFrames) {
      e.kamikazePhase = 'dive';
      e.kamikazeTimer = 0;
      e.diveSpeed = v0 * 1.1;
      SFX.kamikazeDive?.();
    }
  } else {
    // The charge: it steers at the player until it is close, then keeps its
    // line (turning away makes it miss), and flies off the screen.
    if (env.target && dist > env.playerSize * 5 && !f.committed) dh = turnToward(e, want, 0.8, step);
    else f.committed = true;
    e.diveSpeed = Math.min(v0 * 1.9, (e.diveSpeed || v0) + v0 * 0.03 * step);
    moveAlong(e, e.diveSpeed, step);
    if (f.committed && !visible) e.active = false;
  }
  return dh;
}

// The Apache: flies to a spot near the player (it keeps it on the screen),
// fires its bursts (game.js, phase 'hover'), then flies away.
function apacheStep(e, env, step, dist) {
  const f = e.fly, { player, cw, ch } = env;
  e.apacheTimer += step;
  const d = dirOf(f.sa);
  const r = Math.min(env.playerSize * 3.6, edgeDist(player.x, player.y, d.x, d.y, cw, ch) - env.playerSize * 0.9);
  const sx = player.x + d.x * Math.max(env.playerSize * 2, r), sy = player.y + d.y * Math.max(env.playerSize * 2, r);
  if (e.apachePhase === 'enter') {
    // Comes in with the map until it is close, then holds its spot.
    if (dist > Math.hypot(cw, ch) * 0.5) { e.x += F.sx; e.y += F.sy; }
    e.x += (sx - e.x) * Math.min(1, 0.03 * step);
    e.y += (sy - e.y) * Math.min(1, 0.03 * step);
    if (Math.hypot(sx - e.x, sy - e.y) < 8 || e.apacheTimer > 150) { e.apachePhase = 'hover'; e.apacheTimer = 0; }
  } else if (e.apachePhase === 'hover') {
    e.x += (sx - e.x) * Math.min(1, 0.05 * step);
    e.y += (sy - e.y) * Math.min(1, 0.05 * step) + Math.sin(e.apacheTimer * 0.055) * 0.4;
    if (e.apacheTimer >= 245) { e.apachePhase = 'exit'; e.apacheTimer = 0; }
  } else {
    const ox = e.x - player.x, oy = e.y - player.y, od = Math.hypot(ox, oy) || 1;
    const sp = F.v0 * (0.5 + e.apacheTimer * 0.03);
    e.x += (ox / od) * sp * step;
    e.y += (oy / od) * sp * step;
    if (!onScreen(e, cw, ch, env.playerSize * 2)) e.active = false;
  }
  // Nose to the player while it is there, away from it when it leaves.
  f.h = e.apachePhase === 'exit'
    ? Math.atan2(e.x - player.x, -(e.y - player.y))
    : Math.atan2(player.x - e.x, -(player.y - e.y));
  e.headingAngle = f.h + Math.PI;
}

// Can this enemy fire at the player? On the screen, its nose toward the
// player (it never fires backwards), not right on top of it.
export function freeCanFire(e, cw, ch, player, playerSize) {
  if (!onScreen(e, cw, ch, -20)) return false;
  const h = Number.isFinite(e.headingAngle) ? e.headingAngle - Math.PI : 0;
  const want = Math.atan2(player.x - e.x, -(player.y - e.y));
  return Math.abs(angDiff(want, h)) < 0.75 && Math.hypot(player.x - e.x, player.y - e.y) > playerSize * 1.4;
}
// A point `k` sizes in front of the enemy's nose (its guns).
export function noseOf(e, size, k) {
  const h = Number.isFinite(e.headingAngle) ? e.headingAngle - Math.PI : Math.PI;
  return { x: e.x + Math.sin(h) * size * k, y: e.y - Math.cos(h) * size * k };
}

// ── Aiming of the player's missiles ───────────────────────────────────────
// The nearest enemy in front of the plane (a 60° cone), else the nearest.
export function freeTarget(enemies, player, ok = () => true) {
  const f = dirOf(F.heading);
  let best = null, bd = Infinity, any = null, ad = Infinity;
  for (const e of enemies) {
    if (!e.active || e.turncoat || e.holdEntry || !ok(e)) continue;
    const dx = e.x - player.x, dy = e.y - player.y;
    const d = dx * dx + dy * dy;
    if (d < ad) { ad = d; any = e; }
    const cos = (dx * f.x + dy * f.y) / (Math.sqrt(d) || 1);
    if (cos > Math.cos(Math.PI / 6) && d < bd) { bd = d; best = e; }
  }
  return best || any;
}
// Direction (0 = up) from (sx, sy) to hit `e` with a shot of `speed` px per
// step, leading its motion on the screen.
export function leadAngle(sx, sy, e, speed) {
  const rx = e.x - sx, ry = e.y - sy;
  const vx = e.avx || 0, vy = e.avy || 0;
  let t = Math.hypot(rx, ry) / Math.max(0.1, speed);
  for (let i = 0; i < 3; i++) t = Math.hypot(rx + vx * t, ry + vy * t) / Math.max(0.1, speed);
  t = Math.min(t, 240);
  return Math.atan2(rx + vx * t, -(ry + vy * t));
}

// ── Little arrows on the screen edge toward things off the screen ─────────
export function drawEdgeArrow(ctx, o, player, box, color, now) {
  if (o.x > box.left && o.x < box.right && o.y > box.top && o.y < box.bottom) return;
  const dx = o.x - player.x, dy = o.y - player.y;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d, uy = dy / d;
  const t = edgeDist(player.x - box.left, player.y - box.top, ux, uy, box.right - box.left, box.bottom - box.top);
  const x = player.x + ux * Math.max(0, t - 18), y = player.y + uy * Math.max(0, t - 18);
  const s = isTouchMobile() ? 9 : 12;
  const a = Math.atan2(uy, ux);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(a);
  ctx.globalAlpha = 0.75 + 0.25 * Math.sin(now / 160);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#3a1d00';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(s, 0); ctx.lineTo(-s * 0.7, -s * 0.8); ctx.lineTo(-s * 0.3, 0); ctx.lineTo(-s * 0.7, s * 0.8);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}
