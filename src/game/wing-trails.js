// Wing-tip trails: little white pixel squares left in the air by the two
// wing tips of every plane of the game (the player's, the enemies, the
// tanker, the A400M, the C-17s, the bosses), all the time, also in a
// straight line, a little brighter in a turn. The squares stay in the air:
// in free flight the world moves them (like the clouds), in straight mode
// they drift down with the scenery, so they stream behind each plane.
// game.js: updateTrails() once a frame, emitTrail() for each plane, then
// drawTrails().

const LIFE_MS = 1100;       // how long a square lasts (real time)
const MAX_PTS = 60;         // squares per wing tip
const T = new Map();        // plane -> { l: [], r: [], seen }
let _tick = 0;

export function resetTrails() { T.clear(); }

// key: the plane (any object); x, y: its centre on the screen; nose: where
// it points (0 = up, clockwise); half: half its wing span in px; fwd: the
// tips are this many px ahead of the centre; turn: 0..1 how hard it turns;
// gap: px between two squares.
export function emitTrail(key, x, y, nose, half, fwd = 0, turn = 0, gap = 4) {
  let t = T.get(key);
  if (!t) { t = { l: [], r: [], seen: 0 }; T.set(key, t); }
  t.seen = _tick;
  const fx = Math.sin(nose), fy = -Math.cos(nose);   // forward
  const rx = Math.cos(nose), ry = Math.sin(nose);    // toward the right wing
  const lx = x - rx * half + fx * fwd, ly = y - ry * half + fy * fwd;
  const last = t.l[t.l.length - 1];
  if (last && Math.hypot(lx - last.x, ly - last.y) < gap) return;   // not far enough yet
  const p = Math.min(1, 0.8 + turn * 0.2);
  t.l.push({ x: lx, y: ly, life: 1, p });
  t.r.push({ x: x + rx * half + fx * fwd, y: y + ry * half + fy * fwd, life: 1, p });
  if (t.l.length > MAX_PTS) { t.l.shift(); t.r.shift(); }
}

// ms: real time of this frame; dx, dy: how far the air moved on the screen.
export function updateTrails(ms, dx, dy) {
  _tick++;
  const fade = ms / LIFE_MS;
  for (const [key, t] of T) {
    for (const side of [t.l, t.r]) {
      for (const p of side) { p.life -= fade; p.x += dx; p.y += dy; }
      while (side.length && side[0].life <= 0) side.shift();
    }
    if (!t.l.length && t.seen !== _tick) T.delete(key);
  }
}

// unit: canvas px per CSS px (the squares keep the same size on every screen).
export function drawTrails(ctx, unit = 1) {
  ctx.save();
  for (const pass of [0, 1]) {          // 0: a dark edge (seen on white clouds), 1: the white square
    ctx.fillStyle = pass ? '#ffffff' : '#1b2a44';
    for (const t of T.values()) {
      for (const side of [t.l, t.r]) {
        for (const p of side) {
          const a = Math.min(1, p.life * 1.4) * p.p;
          if (a < 0.04) continue;
          // 4 px squares near the wing, then 3, then 2 at the end of the trail
          const s = Math.max(1, Math.round((p.life > 0.66 ? 4 : p.life > 0.33 ? 3 : 2) * unit));
          const e = pass ? 0 : Math.max(1, Math.round(unit));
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
