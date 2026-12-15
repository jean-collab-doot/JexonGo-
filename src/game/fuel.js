// Fuel of the player's plane during a game (values in data/fuel.js): the
// tank burns while the plane flies (game.js calls burnFuel only when the
// plane really flies: never while a question or the correction is on screen,
// in pause or during cutscenes), an enemy missile costs a share of the tank,
// and some destroyed enemies drop a fuel can that refills part of it.
// The can on the map turns on itself like a map coin (assets/fx/Fuel/
// bidon-spin.png: 10 pictures of 32 x 32), the size of the coins and the
// mystery boxes, drawn without smoothing; it comes down with the scenery
// and stays until picked up or out of the screen.
// The gauge on screen is screens/fuel-gauge.js; the empty tank (engine stop,
// crash, a heart lost) is handled by game.js.
import {
  planeFuel, HIT_COST, CAN_REFILL, CAN_DROP_CHANCE, SAFETY_BELOW, SAFETY_KILLS,
  RESPAWN_FUEL, HALF_ALERT, LOW_ALERT, CRITICAL_ALERT, GENTLE, LEAK_MS, LEAK_BURN,
} from '../data/fuel.js';

const CAN_SRC = '/assets/fx/Fuel/bidon-spin.png';
const CAN_PX = 32;
const CAN_FRAMES = 10;          // pictures in the strip, side by side
const CAN_FRAME_MS = 80;        // one turn in 0.8 s (the coins: 70 ms a picture)
const CAN_FALL = 1.05;          // px per 60 fps frame: the scenery's speed, like the map coins
const MAX_CANS = 3;             // on screen at once

let _img = null;
function canImage() {
  if (!_img) { _img = new Image(); _img.src = CAN_SRC; }
  return _img;
}

const S = {
  on: false, gentle: false,
  tank: 60, burn: 1, fuel: 60,
  killsSinceCan: 0, canChance: 1, leakChance: 0, leakLeft: 0,
  halfAlerted: false, lowAlerted: false, criticalAlerted: false,
  cans: [],
};

// New game / new life. on = false: no fuel in this mode (practice, tutorial).
// canChance: multiplier of the can drop chance (hangar upgrade PLUS DE BIDONS).
// tankMult: RÉSERVOIR AGRANDI; leakChance: chance a hit pierces the tank.
export function resetFuel(planeId, { on = true, gentle = false, share = 1, canChance = 1, tankMult = 1, leakChance = 0 } = {}) {
  const p = planeFuel(planeId);
  S.on = on;
  S.gentle = gentle;
  S.tank = p.tank * tankMult;     // a bigger tank: the same burn lasts longer
  S.burn = p.burn;
  S.fuel = S.tank * share;
  S.leakChance = leakChance;
  S.leakLeft = 0;
  S.killsSinceCan = 0;
  S.canChance = canChance;
  S.halfAlerted = S.lowAlerted = S.criticalAlerted = false;
  S.cans = [];
  canImage();
}

export const fuelOn = () => S.on;
export const fuelShare = () => (S.on ? Math.max(0, Math.min(1, S.fuel / S.tank)) : 1);
export const fuelEmpty = () => S.on && S.fuel <= 0;

// Alerts crossed by the last change: 'half' (half the tank gone), 'low'
// (under 25 %), 'critical' (under 10 %). Each again after a refill above it.
function checkAlerts() {
  const share = fuelShare();
  const out = [];
  if (share >= HALF_ALERT) { S.halfAlerted = false; S.lowAlerted = false; S.criticalAlerted = false; }
  else if (share >= LOW_ALERT) { S.lowAlerted = false; S.criticalAlerted = false; }
  else if (share >= CRITICAL_ALERT) S.criticalAlerted = false;
  if (share < HALF_ALERT && share >= LOW_ALERT && !S.halfAlerted) { S.halfAlerted = true; out.push('half'); }
  if (share < LOW_ALERT) S.halfAlerted = true;
  if (share < LOW_ALERT && share > 0 && !S.lowAlerted) { S.lowAlerted = true; out.push('low'); }
  if (share < CRITICAL_ALERT && share > 0 && !S.criticalAlerted) { S.criticalAlerted = true; out.push('critical'); }
  return out;
}

// Flying for `ms`: returns the alerts crossed (see checkAlerts).
export function burnFuel(ms) {
  if (!S.on || S.fuel <= 0) return [];
  const leak = S.leakLeft > 0 ? LEAK_BURN : 1;
  if (S.leakLeft > 0) S.leakLeft = Math.max(0, S.leakLeft - ms);
  S.fuel = Math.max(0, S.fuel - S.burn * (S.gentle ? GENTLE.burn : 1) * leak * ms / 1000);
  return checkAlerts();
}

// Fuel leak: a hit may pierce the tank (it then burns twice as fast for
// LEAK_MS of flight); a can or the tanker repairs it.
export const fuelLeaking = () => S.on && S.leakLeft > 0;
export function repairLeak() { S.leakLeft = 0; }
// Test version only (F + U in game.js): pierces the tank now.
export function leakForTest() { if (!S.on || S.fuel <= 0) return false; S.leakLeft = LEAK_MS; return true; }
// The tanker fills the tank smoothly: sets the level (share of the tank).
export function setFuelShare(share) {
  if (!S.on) return;
  S.fuel = S.tank * Math.max(0, Math.min(1, share));
  checkAlerts();
}

// Hit by an enemy missile. The alerts crossed, plus 'leak' when the hit
// pierced the tank.
export function hitFuel() {
  if (!S.on || S.fuel <= 0) return [];
  S.fuel = Math.max(0, S.fuel - S.tank * HIT_COST * (S.gentle ? GENTLE.hit : 1));
  const out = checkAlerts();
  if (S.fuel > 0 && S.leakLeft <= 0 && Math.random() < S.leakChance) { S.leakLeft = LEAK_MS; out.push('leak'); }
  return out;
}

// Back with part of the tank (after an empty tank, revived in co-op).
export function refuelTo(share = RESPAWN_FUEL) {
  if (!S.on) return;
  S.fuel = Math.max(S.fuel, S.tank * share);
  checkAlerts();
}

// Test version only (game.js): almost empty, to see the alerts and the crash.
export function drainForTest(share = 0.03) {
  if (!S.on) return;
  S.fuel = S.tank * share;
  S.halfAlerted = S.lowAlerted = S.criticalAlerted = false;
}

// An enemy plane was destroyed at (x, y): maybe it drops a can.
// boss: a boss always drops one.
export function enemyDestroyed(x, y, { boss = false } = {}) {
  if (!S.on) return false;
  const chance = Math.min(0.85, (S.gentle ? GENTLE.drop : CAN_DROP_CHANCE) * S.canChance);
  const safety = fuelShare() < SAFETY_BELOW && S.killsSinceCan >= SAFETY_KILLS;
  if (!boss && !safety && Math.random() >= chance) { S.killsSinceCan++; return false; }
  if (S.cans.length >= MAX_CANS) S.cans.shift();
  S.cans.push({ x, y });
  S.killsSinceCan = 0;
  return true;
}


// Moves the cans, picks up the one the plane touches, draws them. A can stays
// on screen until it is picked up or has floated down out of the screen (no
// time limit); it falls only while the plane flies (still during a question),
// and none is picked up while `noPickup` (the plane crashing).
// Returns { gained, x, y } for a can picked up this frame, else null.
// size: the map coins' size (game.js: 32 px on phones, 48 on computers).
// move(can, step): free flight (game.js), the can stays at its place on the
// map; it goes away after CAN_FREE_LIFE steps seen on the screen (c.onT).
const CAN_FREE_LIFE = 25 * 60;
export const fuelCans = () => S.cans;
// The turning can in an off-screen marker (free flight, game.js).
export function drawCanIcon(ctx, x, y, size, now) {
  const img = canImage();
  if (!img.complete || !img.naturalWidth) return;
  const f = Math.floor(now / CAN_FRAME_MS) % CAN_FRAMES;
  ctx.drawImage(img, f * CAN_PX, 0, CAN_PX, CAN_PX, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
}
export function updateAndDrawCans(ctx, { now, ms, step, height, player, playerRadius, size = 32, frozen = false, noPickup = false, move = null }) {
  if (!S.on || !S.cans.length) return null;
  const img = canImage();
  let picked = null;
  for (let i = S.cans.length - 1; i >= 0; i--) {
    const c = S.cans[i];
    if (c.spin == null) c.spin = Math.floor(Math.random() * CAN_FRAMES);
    if (move) {
      move(c, frozen ? 0 : step);
      if (c.onT > CAN_FREE_LIFE) { S.cans.splice(i, 1); continue; }
    } else {
      if (!frozen) c.y += CAN_FALL * step;
      if (c.y - size > height) { S.cans.splice(i, 1); continue; }
    }
    // turns on itself like a map coin
    if (img.complete && img.naturalWidth) {
      const f = (Math.floor(now / CAN_FRAME_MS) + c.spin) % CAN_FRAMES;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, f * CAN_PX, 0, CAN_PX, CAN_PX, Math.round(c.x - size / 2), Math.round(c.y - size / 2), size, size);
      ctx.restore();
    }
    if (noPickup || picked) continue;
    // Pick-up: like a map coin (the plane's circle against the can's).
    const dx = c.x - player.x, dy = c.y - player.y;
    if (dx * dx + dy * dy <= (playerRadius + size * 0.34) ** 2) {
      S.cans.splice(i, 1);
      const before = S.fuel;
      S.fuel = Math.min(S.tank, S.fuel + S.tank * CAN_REFILL);
      S.leakLeft = 0;          // a can also repairs a leak
      checkAlerts();
      picked = { gained: (S.fuel - before) / S.tank, x: c.x, y: c.y };
    }
  }
  return picked;
}

export function clearCans() { S.cans = []; }
