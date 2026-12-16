// Wing-tip trails: little white pixel squares left in the air by the two
// wing tips of every plane of the game (the player's, the enemies, the
// tanker, the A400M, the C-17s, the An-225, the bosses), all the time, also
// in a straight line, a little brighter in a turn. The squares stay in the
// air: in free flight the world moves them (like the clouds), in straight
// mode they drift down with the scenery, so they stream behind each plane.
// The tips come from the pictures themselves (game/sprites.js measures the
// widest opaque columns of each frame), so they sit right on the wing ends.
// game.js: updateTrails() at the start of the frame, then each plane drawn
// calls emitPts() with its two tips on the screen, drawTrails() below them.

const LIFE_MS = 1100;       // how long a square lasts (real time)
const MAX_PTS = 60;         // squares per wing tip
const T = new Map();        // plane -> { l: [], r: [], seen }
let _tick = 0;

export function resetTrails() { T.clear(); }

// key: the plane (any object or name); l, r: its two wing tips on the
// screen ({ x, y }); turn: 0..1 how hard it turns; gap: px between squares;
// vel: its squares' own drift in px per step, on top of the air's (the
// straight-mode bosses hold their place nose down: their trail goes back).
// hot: the turbo (game.js): the squares are flames (yellow, orange, red).
export function emitPts(key, l, r, turn = 0, gap = 4, vel = null, hot = false) {
  let t = T.get(key);
  if (!t) { t = { l: [], r: [], seen: 0 }; T.set(key, t); }
  t.seen = _tick;
  const last = t.l[t.l.length - 1];
  if (last && Math.hypot(l.x - last.x, l.y - last.y) < gap) return;   // not far enough yet
  const p = Math.min(1, 0.8 + turn * 0.2);
  const vx = vel?.x || 0, vy = vel?.y || 0;
  t.l.push({ x: l.x, y: l.y, life: 1, p: hot ? 1 : p, vx, vy, hot });
  t.r.push({ x: r.x, y: r.y, life: 1, p: hot ? 1 : p, vx, vy, hot });
  if (t.l.length > MAX_PTS) { t.l.shift(); t.r.shift(); }
}

// ms: real time of this frame; dx, dy: how far the air moved on the screen;
// step: the frame's step (the squares' own drift).
export function updateTrails(ms, dx, dy, step = 1) {
  _tick++;
  const fade = ms / LIFE_MS;
  for (const [key, t] of T) {
    for (const side of [t.l, t.r]) {
      for (const p of side) { p.life -= fade; p.x += dx + p.vx * step; p.y += dy + p.vy * step; }
      while (side.length && side[0].life <= 0) side.shift();
    }
    if (!t.l.length && t.seen < _tick - 1) T.delete(key);
  }
}

// unit: canvas px per CSS px (the squares keep the same size on every screen).
export function drawTrails(ctx, unit = 1) {
  ctx.save();
  for (const pass of [0, 1]) {          // 0: a dark edge (seen on white clouds), 1: the white square
    let cur = pass ? '#ffffff' : '#1b2a44';
    ctx.fillStyle = cur;
    for (const t of T.values()) {
      for (const side of [t.l, t.r]) {
        for (const p of side) {
          const a = Math.min(1, p.life * 1.4) * p.p;
          if (a < 0.04) continue;
          // 4 px squares near the wing, then 3, then 2 at the end of the trail
          const s = Math.max(1, Math.round((p.life > 0.66 ? 4 : p.life > 0.33 ? 3 : 2) * unit));
          const e = pass ? 0 : Math.max(1, Math.round(unit));
          if (pass) {
            const c = p.hot ? (p.life > 0.66 ? '#ffe066' : p.life > 0.33 ? '#ff8a1f' : '#ff3b1f') : '#ffffff';
            if (c !== cur) ctx.fillStyle = cur = c;
          }
          ctx.globalAlpha = pass ? Math.min(0.95, a) : a * 0.35;
          ctx.fillRect(Math.round(p.x - s / 2) - e, Math.round(p.y - s / 2) - e, s + 2 * e, s + 2 * e);
        }
      }
    }
  }
  ctx.restore();
}
// How many squares are in the air (tests).
export const trailCount = () => [...T.values()].reduce((n, t) => n + t.l.length + t.r.length, 0);
