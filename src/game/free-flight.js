// FREE FLIGHT (pilotage libre). The player's plane always flies forward at
// a constant speed and turns left / right freely (360°). The camera follows
// it: the plane stays near the middle of the screen and the world (map,
// clouds, enemies, coins, boxes...) moves the other way.
// Everything stays in screen pixels, like the straight mode: each frame the
// world is shifted by F.sx / F.sy (shiftWorld), the plane's own motion seen
// from the camera. The lobby's LIBRE / DROIT button goes back to the old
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
// The enemies never follow the player in free flight: more of them keep the
// game as hard (game.js adaptiveMaxEnemies / adaptiveSpawnRate).
export const FREE_ENEMY_MULT = 1.6;   // more planes at once
export const FREE_SPAWN_MULT = 0.7;   // shorter wait between two spawns

const F = {
  on: false, heading: 0, turn: 0, vx: 0, vy: 0, sx: 0, sy: 0,
  v0: 2, lag: 0, esc: 0, ready: false,
};

export const freeOn = () => F.on;
// The lobby's LIBRE / DROIT button (settings.js): free flight (default) or not.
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

// DUEL (game/duel.js): the plane starts pointing a given way (0 = up).
export function setFreeHeading(h) { F.heading = F.lag = F.esc = Number(h) || 0; }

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

// The camera: the plane eases to its resting spot (restX, restY, the middle
// of the screen) and then stays exactly there; the world moves by what the
// plane flew, minus what the camera moved.
export function cameraFree({ player, step, restX, restY, frozen = false }) {
  const ox = player.x, oy = player.y;
  // Eases in from where the plane flew in, then stays locked on the spot.
  const far = Math.hypot(restX - player.x, restY - player.y);
  const k = far < 2 ? 1 : Math.min(1, 0.08 * step);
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
  // Never right behind the plane (±45°): an enemy there could not catch up.
  const rel = Math.random() < ahead ? (Math.random() - 0.5) * 2.4 : (Math.random() - 0.5) * 2 * (Math.PI * 0.75);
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

// ── Loot (box, item, can, crate, coins): it stays at its own place on the
// map and never follows the plane. When the plane flies away it leaves the
// screen; when the plane comes back, it is still there. o.onT counts only
// the time it was ON the screen (its life: game.js, mystery.js, fuel.js,
// airdrop.js), so a piece left behind waits for the player.
export function moveLoot(o, step, cw, ch, player, size = 32) {
  o.x += F.sx; o.y += F.sy;
  if (onScreen(o, cw, ch, size * 0.5)) o.onT = (o.onT || 0) + step;
}

// ── Enemy planes ───────────────────────────────────────────────────────────
// Each one gets e.fly = { h (heading, 0 = up), mode, k, age, seen, ... }.
// Most of them do not follow the player: when it appears, each plane picks its own
// course, one that crosses the screen near the player (a little to one
// side) as the camera flies, and keeps it. Once it has crossed, it may make
// ONE turn (a gentle one, or a half turn for the agile ones), banking into it
// and rolling out like a real plane, then flies on and leaves. Kamikazes pick
// their line when they lock and charge straight along it (turning away makes
// them miss); the Apache holds a spot of the map (not of the screen) for its
// burst, then leaves. Formations fly their straight line through the screen.
// Some lone planes (CHASE: chance and length depend on the type) DO tail the
// player for a while (5 to 30 s), banking after it from behind, then break
// off with a turn and leave.
const TURN = { basic: 0.9, turner: 1.25, interceptor: 0.85, fast: 1.4, tank: 2, an225: 0.45 };   // rad / s at full bank
const SPEED = { basic: 0.95, turner: 1.0, interceptor: 1.1, fast: 1.15, tank: 0.9, an225: 0.6 };
// Chance of a half turn (instead of a gentle one) after crossing the screen.
const HALF_TURN = { basic: 0.08, turner: 0.35, interceptor: 0.15, fast: 0.3, an225: 0 };
const TURN_CHANCE = 0.7;      // chance of one turn after crossing the screen
const MAX_UNSEEN_S = 8;       // never came on the screen: gone
// A plane that never came on the screen and only gets farther (the player
// flies away from it, faster than it): gone at once, so a new one comes near
// the player. The same number of planes everywhere on the map.
const BEHIND_PLANES = 1.5;    // farther than its nearest by this many plane sizes
const ROLL = 0.06;            // how fast a plane rolls into / out of a turn
// Lone planes that tail the player: chance, and how long (seconds, min - max).
const CHASE = {
  basic:       { chance: 0.2,  s: [5, 10] },
  turner:      { chance: 0.35, s: [8, 15] },
  interceptor: { chance: 0.5,  s: [10, 30] },
  fast:        { chance: 0.4,  s: [5, 12] },
  tank:        { chance: 0.15, s: [15, 30] },
};
const CHASE_TURN = 0.8;       // share of the type's turn rate while tailing

function aimHeading(e, x, y) { return Math.atan2(x - e.x, -(y - e.y)); }

// The course (0 = up) of a plane flying at `s` px per step from (x, y) that
// crosses the screen through (tx, ty) as seen by the camera, which itself
// flies at F.vx, F.vy: its own speed minus the camera's must point at the
// target. Straight at the target when no such course exists.
function courseTo(x, y, tx, ty, s) {
  const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy) || 1;
  const ux = dx / d, uy = dy / d;
  const a = F.vx * ux + F.vy * uy;
  const disc = a * a - (F.vx * F.vx + F.vy * F.vy) + s * s;
  if (disc < 0) return Math.atan2(dx, -dy);
  const lam = -a + Math.sqrt(disc);
  if (lam <= 0) return Math.atan2(dx, -dy);
  return Math.atan2(F.vx + lam * ux, -(F.vy + lam * uy));
}

// A point a little to one side of the player, where a course crosses.
function passPoint(player, size, side) {
  const r = dirOf(F.heading + Math.PI / 2);
  const off = size * (1.2 + Math.random() * 2.2) * side;
  return { x: player.x + r.x * off, y: player.y + r.y * off };
}
// A course of its own (0 = up) from (x, y), at `speed` px per step, that
// crosses the screen near the player (the C-17s, game/c17.js). It never
// changes after: the plane does not follow the player.
export function crossCourse(x, y, player, size, speed) {
  const t = passPoint(player, size, Math.random() < 0.5 ? -1 : 1);
  return courseTo(x, y, t.x, t.y, speed);
}

// ── The boss (game.js) ───────────────────────────────────────────────────
// A big plane that always chases the player: it aims at a point on the
// player's tail and turns toward it like a real plane (rolls in, turns at
// most BOSS_TURN, rolls out). It turns slower than the player (110°/s), so
// the player can turn inside it and get behind it. Its speed: the player's,
// more when it is far, less when it sits on the tail (it stays behind).
export const BOSS_TURN = 0.75;          // rad / s at full bank
const BOSS_SPEED = { far: 1.3, near: 1.08, tail: 0.92 };
export function bossChase(e, env) {
  const { step, player, playerSize, size } = env;
  const b = e.bf || (e.bf = { h: (e.headingAngle || 0) + Math.PI, tr: 0 });
  e.x += F.sx; e.y += F.sy;             // the world moves under the camera
  const back = dirOf(F.heading);
  const d = playerSize * 2.2 + size * 0.45;
  const tx = player.x - back.x * d, ty = player.y - back.y * d;
  const dTail = Math.hypot(tx - e.x, ty - e.y);
  const dist = Math.hypot(player.x - e.x, player.y - e.y);
  let k = dTail > size * 3 ? BOSS_SPEED.far : dTail > size ? BOSS_SPEED.near : BOSS_SPEED.tail;
  if (dist < size * 0.55 + playerSize * 0.5) k = Math.min(k, 0.8);   // never through the player
  const sp = F.v0 * k;
  const left = angDiff(courseTo(e.x, e.y, tx, ty, sp), b.h);
  const want = Math.max(-BOSS_TURN, Math.min(BOSS_TURN, left * 2.2)) / stepsPerSec();
  b.tr += (want - b.tr) * Math.min(1, ROLL * step);
  let dh = b.tr * step;
  if (Math.abs(dh) > Math.abs(left)) dh = left;
  b.h += dh;
  e.x += Math.sin(b.h) * sp * step;
  e.y += -Math.cos(b.h) * sp * step;
  e.headingAngle = b.h + Math.PI;
  // Its bank (its sheet, > 0: banking left): full at BOSS_TURN.
  const rate = step ? dh / step : 0;
  e.bossBankWant = Math.max(-1, Math.min(1, -rate * stepsPerSec() / BOSS_TURN));
}

// New enemies of one spawn: placed off the screen around the player.
// env: { cw, ch, player, size(e), speedK }
export function placeFreeEnemies(spawned, env) {
  if (!spawned.length) return;
  const { cw, ch, player } = env;
  const v0 = F.v0;
  const groups = new Map();
  for (const e of spawned) {
    const key = e.crossSide ? `x${e.crossSide}` : e.wave ? 'w' : `s${e.id}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(e);
  }
  // A crossing X: both lines come from the same side, angled apart.
  const crossBase = spawnAround(cw, ch, player.x, player.y, 0, 0.85);
  for (const [key, list] of groups) {
    const size = env.size(list[0]);
    const k = env.speedK * (SPEED[list[0].type] || 1);
    if (list.length === 1 && !key.startsWith('x')) {
      const e = list[0];
      const delay = e.kamikaze ? Math.max(0, -e.y - size) : 0;   // spawnEnemy put later kamikazes higher
      const p = spawnAround(cw, ch, player.x, player.y, size * 0.8 + delay * 0.6, 0.75);
      e.x = p.x; e.y = p.y;
      const side = Math.random() < 0.5 ? -1 : 1;
      const t = e.kamikaze ? player : passPoint(player, size, side);
      e.fly = { h: courseTo(e.x, e.y, t.x, t.y, v0 * k), mode: 'in', k, age: 0, side, tr: 0, seen: false, near: Infinity };
      const c = !e.kamikaze && e.pathType !== 'apache-ambush' && CHASE[e.type];
      if (c && Math.random() < c.chance) e.fly.chase = c.s[0] + Math.random() * (c.s[1] - c.s[0]);
      if (e.pathType === 'apache-ambush') {
        // Its spot: a place of the map near the player now (it stays there).
        const a = Math.random() * Math.PI * 2;
        const r = size * (2.4 + Math.random() * 1.4);
        e.fly.spot = { x: player.x + Math.sin(a) * r, y: player.y - Math.cos(a) * r };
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
      const f = dirOf(crossBase.ang);
      const r = edgeDist(player.x, player.y, f.x, f.y, cw, ch) + size;
      p = { x: player.x + f.x * r + d.x * s * size * 2.2, y: player.y + f.y * r + d.y * s * size * 2.2 };
      h = courseTo(p.x, p.y, player.x, player.y, v0 * k) - s * 0.35;
    } else {
      p = spawnAround(cw, ch, player.x, player.y, size * 1.2, 0.8);
      const t = passPoint(player, size, Math.random() < 0.5 ? -1 : 1);
      h = courseTo(p.x, p.y, t.x, t.y, v0 * k);
    }
    const g = { x: p.x, y: p.y, h, k, stamp: -1, size };
    for (const e of list) {
      const lane = key.startsWith('x') ? (e.crossLane || 0) : 0;
      e.fly = {
        grp: g,
        lx: key.startsWith('x') ? 0 : -(e.x - cx),
        lf: key.startsWith('x') ? -lane * size * 1.3 : e.y - front,
        mode: 'wave', k, age: 0, seen: false,
      };
      e.pathType = e.pathType === 'interceptor' ? 'interceptor' : 'wave';
      posInGroup(e);
    }
  }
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

// A real turn: the plane rolls in (its turn rate grows), turns, then rolls
// out as the turn ends. f.left: what is left of the turn (signed, rad).
function bankedTurn(e, maxPerSec, step) {
  const f = e.fly;
  const want = Math.max(-maxPerSec, Math.min(maxPerSec, f.left * 2.2)) / stepsPerSec();
  f.tr += (want - f.tr) * Math.min(1, ROLL * step);
  let dh = f.tr * step;
  if (Math.abs(dh) > Math.abs(f.left)) dh = f.left;
  f.h += dh;
  f.left -= dh;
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
    if (visible) f.seen = true;
    let dh = 0;
    if (f.grp) {
      const g = f.grp;
      if (g.stamp !== env.tick) {
        g.stamp = env.tick;
        g.x += Math.sin(g.h) * v0 * g.k * step + F.sx;
        g.y += -Math.cos(g.h) * v0 * g.k * step + F.sy;
      }
      const before = f.h;
      posInGroup(e);
      dh = f.h - before;
      if (f.seen && !visible && dist > diag * 0.6) e.active = false;
    } else if (e.kamikaze || e.pathType === 'kamikaze') {
      dh = kamikazeStep(e, env, step, dist, visible);
    } else if (e.pathType === 'apache-ambush') {
      apacheStep(e, env, step, dist, visible);
    } else {
      const sp = v0 * f.k;
      if (f.mode === 'in' && f.chase && visible) {
        f.mode = 'chase'; f.chaseLeft = f.chase * sps;
      }
      if (f.mode === 'chase') {
        // Tails the player: aims at a point behind it, a little to its side,
        // and banks after it (never a snap turn). Then breaks off.
        const b = dirOf(F.heading), r = dirOf(F.heading + Math.PI / 2);
        const tx = player.x - b.x * env.playerSize * 2.2 + r.x * env.playerSize * 0.8 * f.side;
        const ty = player.y - b.y * env.playerSize * 2.2 + r.y * env.playerSize * 0.8 * f.side;
        f.left = angDiff(courseTo(e.x, e.y, tx, ty, sp), f.h);
        dh = bankedTurn(e, (TURN[e.type] || 1.1) * CHASE_TURN, step);
        f.chaseLeft -= step;
        if (f.chaseLeft <= 0) {
          f.left = f.side * (0.7 + Math.random() * 0.7);
          f.mode = 'turn';
        }
      } else if (f.mode === 'in') {
        // Its own course: it only watches when it has crossed (the player
        // gets farther again), then maybe makes its one turn.
        if (f.seen) {
          if (dist < f.near) f.near = dist;
          else if (dist > f.near + env.playerSize * 0.6) {
            if (Math.random() < TURN_CHANCE) {
              const half = Math.random() < (HALF_TURN[e.type] || 0.1);
              f.left = (Math.random() < 0.5 ? -1 : 1) * (half ? Math.PI : 0.45 + Math.random() * 0.6);
              f.mode = 'turn';
            } else f.mode = 'leave';
          }
        }
      } else if (f.mode === 'turn') {
        dh = bankedTurn(e, TURN[e.type] || 1.1, step);
        if (Math.abs(f.left) < 0.005) { f.left = 0; f.mode = 'leave'; }
      } else if (Math.abs(f.tr) > 1e-5) {
        f.tr *= Math.max(0, 1 - ROLL * step);   // rolls level
      }
      moveAlong(e, sp, step);
      if (f.seen && !visible && dist > diag * (f.mode === 'chase' ? 1.1 : 0.6)) e.active = false;
    }
    if (!f.seen && f.age > MAX_UNSEEN_S * sps) e.active = false;
    if (!f.seen && e.pathType !== 'apache-ambush') {
      f.dMin = Math.min(f.dMin ?? Infinity, dist);
      if (dist > f.dMin + env.playerSize * BEHIND_PLANES) e.active = false;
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
  let dh = 0;
  e.kamikazeTimer = (e.kamikazeTimer || 0) + step;
  if (e.kamikazePhase === 'pass') {
    if (Math.abs(f.tr) > 1e-5) f.tr *= Math.max(0, 1 - ROLL * step);
    moveAlong(e, v0 * 1.2, step);
    if (f.seen && !visible && dist > Math.hypot(cw, ch) * 0.6) e.active = false;
  } else if (e.kamikazePhase === 'enter') {
    // On its own line toward where the player was (it does not follow).
    moveAlong(e, v0 * f.k, step);
    if (visible && dist < Math.min(cw, ch) * 0.45) {
      e.kamikazePhase = 'lock';
      e.kamikazeTimer = 0;
      SFX.kamikazeLock?.();
    }
    if (f.seen && !visible && dist > Math.hypot(cw, ch) * 0.6) e.active = false;
  } else if (e.kamikazePhase === 'lock') {
    // Brakes in the sky (the map takes it along) and turns its nose to the
    // player: its charge line.
    const want = Math.atan2(player.x - e.x, -(player.y - e.y));
    const d = angDiff(want, f.h);
    dh = d * Math.min(1, 0.12 * step);
    f.h += dh;
    moveAlong(e, v0 * 0.15, step);
    if (e.kamikazeTimer >= env.lockFrames) {
      e.kamikazePhase = 'dive';
      e.kamikazeTimer = 0;
      e.diveSpeed = v0 * 1.1;
      SFX.kamikazeDive?.();
    }
  } else {
    // The charge: straight along its line, faster and faster; turning away
    // makes it miss. Then it flies off the screen.
    e.diveSpeed = Math.min(v0 * 1.9, (e.diveSpeed || v0) + v0 * 0.03 * step);
    moveAlong(e, e.diveSpeed, step);
    if (!visible && dist > Math.min(cw, ch) * 0.5) e.active = false;
  }
  return dh;
}

// The Apache: flies to its spot of the map (chosen when it came, near the
// player then), hovers there for its bursts (game.js, phase 'hover'), then
// flies away. If the player flies off, it stays behind.
function apacheStep(e, env, step, dist, visible) {
  const f = e.fly, { player, cw, ch } = env;
  e.apacheTimer += step;
  f.spot.x += F.sx; f.spot.y += F.sy;
  e.x += F.sx; e.y += F.sy;
  const sx = f.spot.x, sy = f.spot.y;
  let face = Math.atan2(player.x - e.x, -(player.y - e.y));
  if (e.apachePhase === 'enter') {
    const ddx = sx - e.x, ddy = sy - e.y, dd = Math.hypot(ddx, ddy) || 1;
    const sp = Math.min(dd, F.v0 * 1.1 * step);
    e.x += ddx / dd * sp; e.y += ddy / dd * sp;
    face = Math.atan2(ddx, -ddy);
    if (dd < 8 || e.apacheTimer > 420) { e.apachePhase = 'hover'; e.apacheTimer = 0; }
  } else if (e.apachePhase === 'hover') {
    e.x += (sx - e.x) * Math.min(1, 0.05 * step);
    e.y += (sy - e.y) * Math.min(1, 0.05 * step) + Math.sin(e.apacheTimer * 0.055) * 0.4;
    // Its burst is over, or the player has flown far from it.
    if (e.apacheTimer >= 245 || (!visible && dist > Math.hypot(cw, ch) * 0.7)) { e.apachePhase = 'exit'; e.apacheTimer = 0; f.ex = face + Math.PI; }
  } else {
    const a = f.ex ?? 0;
    const sp = F.v0 * (0.5 + Math.min(1.2, e.apacheTimer * 0.02));
    e.x += Math.sin(a) * sp * step;
    e.y += -Math.cos(a) * sp * step;
    face = a;
    if (!onScreen(e, cw, ch, env.playerSize * 2)) e.active = false;
  }
  // Its nose turns smoothly (a helicopter yaws, it does not snap).
  f.h += angDiff(face, f.h) * Math.min(1, 0.08 * step);
  e.headingAngle = f.h + Math.PI;
}

// Can this enemy fire at the player? On the screen, its nose toward the
// player (it never fires backwards), not right on top of it.
export function freeCanFire(e, cw, ch, player, playerSize) {
  if (!onScreen(e, cw, ch, -20)) return false;
  const h = Number.isFinite(e.headingAngle) ? e.headingAngle - Math.PI : 0;
  const want = Math.atan2(player.x - e.x, -(player.y - e.y));
  return Math.abs(angDiff(want, h)) < 0.85 && Math.hypot(player.x - e.x, player.y - e.y) > playerSize * 1.4;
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
// A marker: the same arrow as the enemy's, and behind it a circle of the
// item's colour with the item's own animated picture (drawIcon(ctx, x, y,
// size) draws it centred). Nothing when the thing is on the screen.
// label: a text under the marker, inside the screen (the distance, white,
// in the game's pixel font).
export function drawEdgeMarker(ctx, o, player, box, color, now, drawIcon, label = '') {
  if (o.x > box.left && o.x < box.right && o.y > box.top && o.y < box.bottom) return;
  const dx = o.x - player.x, dy = o.y - player.y;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d, uy = dy / d;
  const r = isTouchMobile() ? 15 : 20;            // the circle's radius
  const t = edgeDist(player.x - box.left, player.y - box.top, ux, uy, box.right - box.left, box.bottom - box.top);
  const back = r + 16;                            // room for the arrow beyond the circle
  const cx = Math.round(player.x + ux * Math.max(0, t - back)), cy = Math.round(player.y + uy * Math.max(0, t - back));
  ctx.save();
  ctx.globalAlpha = 0.85 + 0.15 * Math.sin(now / 160);
  ctx.fillStyle = 'rgba(10, 16, 40, .72)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2); ctx.clip();
  ctx.imageSmoothingEnabled = false;
  if (drawIcon) drawIcon(ctx, cx, cy, Math.round(r * 1.5));
  ctx.restore();
  // The arrow, just beyond the circle, pointing at the thing.
  drawEdgeArrow(ctx, { x: cx + ux, y: cy + uy }, { x: cx, y: cy }, box, color, now, r + 9);
  if (label) {
    const fs = isTouchMobile() ? 7 : 9;
    const lx = Math.round(cx - ux * (r + fs + 4)), ly = Math.round(cy - uy * (r + fs + 4));
    ctx.save();
    ctx.font = `${fs}px 'Press Start 2P', monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(10, 16, 40, .9)';
    ctx.strokeText(label, lx, ly);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, lx, ly);
    ctx.restore();
  }
}

export function drawEdgeArrow(ctx, o, player, box, color, now, at = 0) {
  if (!at && o.x > box.left && o.x < box.right && o.y > box.top && o.y < box.bottom) return;
  const dx = o.x - player.x, dy = o.y - player.y;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d, uy = dy / d;
  let x, y;
  if (at) { x = player.x + ux * at; y = player.y + uy * at; }   // fixed distance from a marker's circle
  else {
    const t = edgeDist(player.x - box.left, player.y - box.top, ux, uy, box.right - box.left, box.bottom - box.top);
    x = player.x + ux * Math.max(0, t - 18); y = player.y + uy * Math.max(0, t - 18);
  }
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
