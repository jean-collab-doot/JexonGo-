// ── SPRITE-ONLY AIRCRAFT RENDERING ───────────────────────────────────────────
import { drawFrame, drawFrameCrisp, shipSpriteKey } from './sprites.js';
import { isPhone, isTablet, isTouchMobile } from '../utils/device.js';

const ENGINE_OFFSETS = {
  f16:  [{ x:  0,     y:  0.38 }],
  f35:  [{ x:  0,     y:  0.38 }],
  f18:  [{ x: -0.12,  y:  0.35 }, { x:  0.12,  y:  0.35 }],
  f22:  [{ x: -0.13,  y:  0.35 }, { x:  0.13,  y:  0.35 }],
  sr71: [{ x: -0.18,  y:  0.28 }, { x:  0.18,  y:  0.28 }],
  a10:  [{ x: -0.08,  y:  0.22 }, { x:  0.08,  y:  0.22 }],
  b2:   [{ x: -0.08,  y:  0.36 }, { x:  0.08,  y:  0.36 }],
};

let _spriteCanvasW = 0;
let _cachedPlayerSize = 0, _cachedPlayerSizeW = -1;
let _cachedEnemyScale = 0, _cachedEnemyScaleW = -1;
let _cachedEnemySize = 0, _cachedEnemySizeW = -1;

let _spriteCanvasH = 0;

export function setSpriteCanvasWidth(w, h = 0) {
  _spriteCanvasW = w || 0;
  _spriteCanvasH = h || 0;
  _cachedPlayerSizeW = -1;
  _cachedEnemyScaleW = -1;
  _cachedEnemySizeW = -1;
}

function _layoutWidth() {
  return _spriteCanvasW || window.innerWidth;
}

function _clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function getPlayerSize() {
  const w = _layoutWidth();
  if (_cachedPlayerSizeW !== w) {
    _cachedPlayerSizeW = w;
    if (isTouchMobile()) {
      // phones: a little smaller (user asked, 2026-12-16: 54 px on a 390 px phone, was 62)
      const min = isPhone() ? 44 : 58;   // tablets: ~20% smaller than before (72-96)
      const max = isPhone() ? 54 : 78;
      _cachedPlayerSize = Math.round(_clamp(w * (isPhone() ? 0.15 : 0.18), min, max));
    } else {
      const narrow = w <= 520;
      _cachedPlayerSize = narrow ? 64 : 90;   // computers: ~20% smaller than before (112)
    }
  }
  return _cachedPlayerSize;
}

function getEnemyScale() {
  const w = _layoutWidth();
  if (_cachedEnemyScaleW !== w) {
    _cachedEnemyScaleW = w;
    if (isTouchMobile()) {
      _cachedEnemyScale = isPhone() ? 2.35 : isTablet() ? 2.85 : 3.2;
    } else {
      const narrow = w <= 520;
      _cachedEnemyScale = narrow ? 3.2 : 4.8;
    }
  }
  return _cachedEnemyScale;
}

function getTouchEnemySize() {
  const w = _layoutWidth();
  if (_cachedEnemySizeW !== w) {
    _cachedEnemySizeW = w;
    // phones: smaller (62 px on a 390 px phone, was 76)
    const min = isPhone() ? 48 : 90;
    const max = isPhone() ? 62 : 120;
    _cachedEnemySize = Math.round(_clamp(w * (isPhone() ? 0.16 : 0.22), min, max));
  }
  return _cachedEnemySize;
}

export function getEnemyDrawSize(enemy) {
  if (enemy?.a330Boss || enemy?.b52Boss || enemy?.kawasakiBoss || enemy?.c5Boss || enemy?.spaceShuttleBoss) {
    const w = _layoutWidth();
    const size = isTouchMobile()
      ? (isPhone() ? _clamp(w * 0.34, 100, 150) : _clamp(w * 0.40, 115, 170))
      : _clamp(w * 0.34, 180, 300);
    // Never bigger than the playfield allows: on a short / landscape screen
    // the width-based size alone pushed the boss half off the top.
    const h = _spriteCanvasH || window.innerHeight;
    return Math.round(Math.min(size, h * 0.34, w * 0.9));
  }
  // The An-225: a giant, about three times the player's plane.
  if (enemy?.type === 'an225') {
    const w = _layoutWidth(), h = _spriteCanvasH || window.innerHeight;
    return Math.round(Math.min(getPlayerSize() * 3.3, w * 0.62, h * 0.4));
  }
  if (enemy?.type === 'soldier') return isTouchMobile() ? getTouchEnemySize() * 0.86 : enemy.size * getEnemyScale();
  return isTouchMobile() ? getTouchEnemySize() : enemy.size * getEnemyScale();
}

export { getPlayerSize };

export function drawAircraftSprite(ctx, aircraftId, cx, cy, frame, alpha = 1, bankAngle = 0, skinFilter = '', skin = undefined) {
  const key = shipSpriteKey(aircraftId, '', skin);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  if (alpha !== 1)  ctx.globalAlpha = alpha;
  if (skinFilter) ctx.filter = skinFilter;
  const sz = getPlayerSize();
  drawFrame(ctx, key, frame, cx, cy, sz, sz, { rotate: bankAngle });
  ctx.restore();
}

// Free flight: the plane turned toward `heading`, crisp (no blur).
export function drawAircraftCrisp(ctx, aircraftId, cx, cy, size, frame, alpha = 1, heading = 0, scaleX = 1, keyDir = '') {
  drawFrameCrisp(ctx, shipSpriteKey(aircraftId, keyDir), frame, cx, cy, size, size, { rotate: heading, alpha, scaleX });
}

export function drawAircraftSpriteSized(ctx, aircraftId, cx, cy, size, frame, alpha = 1, bankAngle = 0, skinFilter = '', skin = undefined) {
  const key = shipSpriteKey(aircraftId, '', skin);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  if (alpha !== 1) ctx.globalAlpha = alpha;
  if (skinFilter) ctx.filter = skinFilter;
  drawFrame(ctx, key, frame, cx, cy, size, size, { rotate: bankAngle });
  ctx.restore();
}

// The bosses' sheets (sprites.js): 0-9 bank left, 10-19 bank right, 20-29
// the loop. e.bossBank (-1..1, > 0: the left sheet, like sheetFrame below)
// and e.bossLoop (0..9) are set by game.js.
const isBossSheet = e => e?.a330Boss || e?.b52Boss || e?.kawasakiBoss || e?.c5Boss || e?.spaceShuttleBoss;
function bossSheetFrame(e) {
  const b = e.bossBank || 0;
  const k = Math.min(9, Math.round(Math.abs(b) * 9));
  if (k > 0) return (b > 0 ? 0 : 10) + k;
  return 20 + Math.max(0, Math.min(9, Math.floor(e.bossLoop || 0)));
}

// The new F-14 / F-15 / Typhoon sheets: 0-9 bank left, 10-19 bank right,
// 20-29 afterburner (the last two loop), F-14: 30-39 wings folding.
// The plane fills more of its picture than in the older sheets.
const SHEET_SCALE = 0.8;
function sheetFrame(e) {
  if (e.pathType === 'interceptor' && !e.entryAnimationComplete) return 30 + Math.min(9, Math.floor(e.entryAnimationProgress || 0));
  const signal = e.bankVis || 0;
  const bank = Math.min(9, Math.round(Math.abs(signal) * 6));
  if (bank > 0) return (signal > 0 ? 0 : 10) + bank;   // drawn upside down: screen right = the plane's left
  const f = Math.floor((e.burnT || 0) / 7);
  return 20 + (f < 10 ? f : 8 + f % 2);
}

// A paratrooper: upright, swinging under its canopy; it grows from the small
// canopy seen behind the C-17. Pictures 4-5: its gun fires.
function drawSoldier(ctx, e, size) {
  const t = e.dropT || 0;
  const k = 0.45 + 0.55 * Math.min(1, t / 50);
  const frame = e.muzzleT > 0 ? 4 + Math.floor(e.muzzleT / 3) % 2 : Math.floor(t / 14) % 4;
  drawFrame(ctx, 'enemy-soldier', frame, e.x, e.y, size * k * 40 / 48, size * k, { rotate: e.headingAngle || 0 });
}

export function drawEnemySprite(ctx, enemy, bankAngle = 0) {
  const size = getEnemyDrawSize(enemy);
  const rotation = Number.isFinite(enemy.headingAngle) ? enemy.headingAngle : bankAngle;
  const spawnAlpha = Math.max(0, Math.min(1, enemy.spawnAlpha ?? 1));
  if (spawnAlpha < 1) {
    ctx.save();
    ctx.globalAlpha *= spawnAlpha;
  }
  if (isBossSheet(enemy)) {
    drawFrame(ctx, enemy.spriteKey, bossSheetFrame(enemy), enemy.x, enemy.y, size, size,
      { rotate: Math.PI + (Number.isFinite(enemy.headingAngle) ? enemy.headingAngle : 0) });
    if (spawnAlpha < 1) ctx.restore();
    return;
  }
  if (enemy.type === 'soldier' || enemy.sheetKey) {
    if (enemy.type === 'soldier') drawSoldier(ctx, enemy, size);
    else {
      const s = size * SHEET_SCALE;
      drawFrame(ctx, enemy.sheetKey, sheetFrame(enemy), enemy.x, enemy.y, s, s,
        { rotate: Math.PI + (Number.isFinite(enemy.headingAngle) ? enemy.headingAngle : 0) });
    }
    if (spawnAlpha < 1) ctx.restore();
    return;
  }
  // Banking enemies (fast / turner): when moving sideways hard enough, swap the
  // level-flight sheet for a dedicated bank pose. Sheet row 0 = bank right,
  // row 1 = bank left; the enemy is drawn 180°-flipped so a screen-right turn
  // needs the source's LEFT-bank pose (row 1) and vice-versa.
  // Drive the bank pose off a smoothed signal (bankVis) rather than the raw
  // per-frame vx: without it the plane snapped from a deep bank straight to
  // level — and briefly to a yaw the opposite way — the instant a turn ended.
  const bankSignal = enemy.bankSpriteKey ? (enemy.bankVis ?? enemy.vx ?? 0) : 0;
  const bankLevel = enemy.bankSpriteKey
    ? Math.min(4, Math.round(Math.abs(bankSignal) * 3.2))
    : 0;
  if (bankLevel > 0) {
    const row = bankSignal > 0 ? 5 : 0;
    const drawWidth = size;
    const drawEnemyFrame = () => drawFrame(
      ctx, enemy.bankSpriteKey, row + bankLevel, enemy.x, enemy.y, drawWidth, size,
      // Kamikazes, free-flight planes and planes on a real turn bank while
      // pointing their nose along their heading.
      { rotate: Math.PI + (enemy.kamikaze || enemy.fly || enemy.headed ? rotation : 0) });
    if (enemy.spriteFilter) {
      ctx.save();
      ctx.filter = enemy.spriteFilter;
      drawEnemyFrame();
      ctx.restore();
    } else {
      drawEnemyFrame();
    }
    if (spawnAlpha < 1) ctx.restore();
    return;
  }

  const drawEnemyFrame = () => {
    if (enemy.interpolateFrames) {
      const current = Math.floor(enemy.animFrame || 0);
      const next = Math.min(11, current + 1);
      const blend = Math.max(0, Math.min(1, (enemy.animFrame || 0) - current));
      const drawWidth = size;
      drawFrame(ctx, enemy.spriteKey, current, enemy.x, enemy.y, drawWidth, size,
        { rotate: Math.PI + rotation, alpha: 1 - blend });
      if (blend > 0.001 && next !== current) {
        drawFrame(ctx, enemy.spriteKey, next, enemy.x, enemy.y, drawWidth, size,
          { rotate: Math.PI + rotation, alpha: blend });
      }
    } else {
      const drawWidth = size;
      const frame = enemy.animFrame;
      drawFrame(ctx, enemy.spriteKey, frame, enemy.x, enemy.y, drawWidth, size,
        { rotate: Math.PI + rotation });
    }
  };
  if (enemy.spriteFilter) {
    ctx.save();
    ctx.filter = enemy.spriteFilter;
    drawEnemyFrame();
    ctx.restore();
  } else {
    drawEnemyFrame();
  }

  if (spawnAlpha < 1) ctx.restore();

}

export function drawEngineFire(ctx, aircraftId, cx, cy, tick, bankAngle = 0) {
  const offsets = ENGINE_OFFSETS[aircraftId];
  if (!offsets) return;
  const sz    = getPlayerSize();
  const fw    = aircraftId === 'b2' ? sz * 0.2 : sz * 0.28;
  const fh    = aircraftId === 'b2' ? sz * 0.22 : sz * 0.16;
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const frame = Math.floor((now / 1000) * 30) % 3;

  ctx.save();
  ctx.translate(cx, cy);
  if (bankAngle) ctx.rotate(bankAngle);

  for (const off of offsets) {
    ctx.save();
    ctx.translate(off.x * sz, off.y * sz);
    ctx.rotate(-Math.PI / 2);
    drawFrame(ctx, 'fire-ball', frame, 0, 0, fw, fh);
    ctx.restore();
  }

  ctx.restore();
}
