// Figures of the challenge questions (number line, shapes, grids...): only
// what changes with each question is drawn here, in the game's pixel style
// (crisp 3 px lines, game colours, the cyan accent for what matters). A
// question carries a plain description (q.figure) so a replay from Erreurs
// draws the same figure.
//   { kind: 'numberline', from, to, step, value, labels: [n...], places }
const INK = '#5a2a00';
const CYAN = '#1EC8FF';
const CYAN_EDGE = '#0B5E80';
const FONT = "'Pixelify Sans','Press Start 2P',monospace";

const fmt = (n, places, fr) => {
  const s = places > 0 ? Number(n).toFixed(places) : String(Math.round(n));
  return fr ? s.replace('.', ',') : s;
};

function numberLine(f, fr) {
  const W = 320, H = 78, x0 = 22, x1 = W - 22, y = 34;
  const span = f.to - f.from;
  const X = v => x0 + ((v - f.from) / span) * (x1 - x0);
  const n = Math.round(span / f.step);
  let ticks = '';
  for (let i = 0; i <= n; i++) {
    const v = f.from + i * f.step;
    const big = i === 0 || i === n || i * 2 === n;
    ticks += `<line x1="${X(v).toFixed(1)}" y1="${y - (big ? 10 : 6)}" x2="${X(v).toFixed(1)}" y2="${y + (big ? 10 : 6)}" stroke="${INK}" stroke-width="${big ? 3 : 2}"/>`;
  }
  const labels = (f.labels || [f.from, f.to]).map(v =>
    `<text x="${X(v).toFixed(1)}" y="${y + 30}" text-anchor="middle" font-family="${FONT}" font-size="15" fill="${INK}">${fmt(v, f.places, fr)}</text>`).join('');
  const vx = X(f.value);
  return `<svg class="qfig-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${fr ? 'Droite graduée' : 'Number line'}" shape-rendering="crispEdges">
    <line x1="${x0 - 8}" y1="${y}" x2="${x1 + 8}" y2="${y}" stroke="${INK}" stroke-width="3"/>
    ${ticks}${labels}
    <g shape-rendering="auto"><circle cx="${vx.toFixed(1)}" cy="${y}" r="8" fill="${CYAN}" stroke="${CYAN_EDGE}" stroke-width="3" class="qfig-pulse"/>
    <text x="${vx.toFixed(1)}" y="${y - 16}" text-anchor="middle" font-family="${FONT}" font-size="15" fill="${CYAN_EDGE}">${fmt(f.value, f.places + (f.extra || 0), fr)}</text></g>
  </svg>`;
}

// Bar chart: one orange bar per number, its value on top; a hidden number
// (null) is a dashed cyan bar with « ? ».
//   { kind: 'bars', values: [4, 6, null...], max }
function bars(f, fr) {
  const W = 230, H = 80, base = 64, top = 18, n = f.values.length;
  const gap = 8, bw = Math.min(40, (W - 24 - gap * (n - 1)) / n);
  const total = n * bw + (n - 1) * gap, x0 = (W - total) / 2;
  const hOf = v => Math.max(6, ((v ?? f.max * 0.6) / f.max) * (base - top));
  let out = `<line x1="${x0 - 8}" y1="${base}" x2="${x0 + total + 8}" y2="${base}" stroke="${INK}" stroke-width="3"/>`;
  f.values.forEach((v, i) => {
    const x = x0 + i * (bw + gap), h = hOf(v), y = base - h;
    if (v === null) {
      out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="rgba(30,200,255,.18)" stroke="${CYAN}" stroke-width="3" stroke-dasharray="6 4" class="qfig-pulse"/>`
        + `<text x="${(x + bw / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="17" fill="${CYAN_EDGE}">?</text>`;
    } else {
      out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="#F5931E" stroke="${INK}" stroke-width="2"/>`
        + `<text x="${(x + bw / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="17" fill="${INK}">${v}</text>`;
    }
  });
  return `<svg class="qfig-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${fr ? 'Diagramme en barres' : 'Bar chart'}" shape-rendering="crispEdges">${out}</svg>`;
}

// Marbles of a bag: one pixel marble per marble, grouped by colour.
//   { kind: 'marbles', groups: [[colourIndex, count], ...] }
const MARBLE = [['#e5262b', '#ff8a80'], ['#1d7fe0', '#8ec5ff'], ['#2f9e44', '#9be3a8'], ['#ffd84d', '#fff6c2']];
function marbles(f, fr) {
  const list = [];
  f.groups.forEach(([c, n]) => { for (let i = 0; i < n; i++) list.push(c); });
  const per = Math.min(10, Math.max(1, list.length)), rows = Math.ceil(list.length / per) || 1;
  const d = 22, gap = 6, W = per * d + (per - 1) * gap + 8, H = rows * d + (rows - 1) * gap + 8;
  let out = '';
  list.forEach((c, i) => {
    const x = 4 + (i % per) * (d + gap), y = 4 + Math.floor(i / per) * (d + gap);
    const [fill, light] = MARBLE[c] || MARBLE[0];
    // dark pixel outline first (yellow marbles on the yellow box stay visible)
    out += `<rect x="${x + 3}" y="${y - 1}" width="${d - 6}" height="${d + 2}" fill="${INK}"/><rect x="${x - 1}" y="${y + 3}" width="${d + 2}" height="${d - 6}" fill="${INK}"/><rect x="${x + 1}" y="${y + 1}" width="${d - 2}" height="${d - 2}" fill="${INK}"/>`
      + `<rect x="${x + 4}" y="${y}" width="${d - 8}" height="${d}" fill="${fill}"/><rect x="${x}" y="${y + 4}" width="${d}" height="${d - 8}" fill="${fill}"/>`
      + `<rect x="${x + 2}" y="${y + 2}" width="${d - 4}" height="${d - 4}" fill="${fill}"/>`
      + `<rect x="${x + 5}" y="${y + 5}" width="5" height="5" fill="${light}"/>`;
  });
  if (!list.length) return '';
  return `<svg class="qfig-svg qfig-marbles" viewBox="0 0 ${W} ${H}" role="img" aria-label="${fr ? 'Billes du sac' : 'Marbles in the bag'}" shape-rendering="crispEdges">${out}</svg>`;
}

// ── Geometry figures (types 9, 10, 11) ─────────────────────────────────────
// Each shape is scaled to fit, its measures written beside the sides; the
// unknown one is « ? » in cyan.
const FILL = '#FFF3CF';
const label = (x, y, txt, opts = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${opts.anchor || 'middle'}" font-family="${FONT}" font-size="${opts.size || 15}" fill="${txt === '?' || opts.cyan ? CYAN_EDGE : INK}">${txt}</text>`;
const svgWrap = (W, H, body, aria) => `<svg class="qfig-svg qfig-geo" viewBox="0 0 ${W} ${H}" role="img" aria-label="${aria}">${body}</svg>`;
const m = (v, unit, fr) => (v === null || v === undefined ? '?' : `${fr ? String(v).replace('.', ',') : v} ${unit || ''}`.trim());

function rectFig(f, fr) {
  const W = 240, H = 104;
  const ratio = Math.max(0.45, Math.min(2.6, (f.w || 1) / (f.h || 1)));
  let rw = 130, rh = rw / ratio;
  if (rh > 64) { rh = 64; rw = rh * ratio; }
  const x = (W - rw) / 2 - 10, y = 22;
  return svgWrap(W, H, `<rect x="${x.toFixed(1)}" y="${y}" width="${rw.toFixed(1)}" height="${rh.toFixed(1)}" fill="${FILL}" stroke="${INK}" stroke-width="3"/>`
    + label(x + rw / 2, y - 6, m(f.w, f.unit, fr)) + label(x + rw + 8, y + rh / 2 + 5, m(f.h, f.unit, fr), { anchor: 'start' }), fr ? 'Rectangle' : 'Rectangle');
}
function triFig(f, fr) {
  const W = 240, H = 104, bw = 150, bh = 62, x0 = (W - bw) / 2, yb = 88, ax = x0 + bw * 0.62, ay = yb - bh;
  return svgWrap(W, H, `<polygon points="${x0},${yb} ${x0 + bw},${yb} ${ax},${ay}" fill="${FILL}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
    + `<line x1="${ax}" y1="${ay}" x2="${ax}" y2="${yb}" stroke="${CYAN_EDGE}" stroke-width="2" stroke-dasharray="5 4"/>`
    + `<rect x="${ax}" y="${yb - 9}" width="9" height="9" fill="none" stroke="${CYAN_EDGE}" stroke-width="2"/>`
    + label(x0 + bw / 2 - 20, yb + 15, m(f.base, f.unit, fr)) + label(ax - 7, ay + bh / 2 + 10, m(f.height, f.unit, fr), { anchor: 'end' }), fr ? 'Triangle' : 'Triangle');
}
function boxFig(f, fr) {
  const W = 240, H = 108, l = 104, h = 56, d = 30, x = 54, y = 34;
  const body = `<polygon points="${x},${y} ${x + d},${y - d * 0.6} ${x + l + d},${y - d * 0.6} ${x + l},${y}" fill="#FFE7A8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
    + `<polygon points="${x + l},${y} ${x + l + d},${y - d * 0.6} ${x + l + d},${y + h - d * 0.6} ${x + l},${y + h}" fill="#F5C26B" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
    + `<rect x="${x}" y="${y}" width="${l}" height="${h}" fill="${FILL}" stroke="${INK}" stroke-width="3"/>`
    + label(x + l / 2, y + h + 16, m(f.l, f.unit, fr)) + label(x - 6, y + h / 2 + 5, m(f.h, f.unit, fr), { anchor: 'end' })
    + label(x + l + d + 6, y - d * 0.6 + 26, m(f.w, f.unit, fr), { anchor: 'start' });
  return svgWrap(W, H, body, fr ? 'Pavé droit' : 'Box');
}
function circleFig(f, fr) {
  const W = 240, H = 104, cx = 110, cy = 52, r = 42;
  const diam = f.show === 'd';
  return svgWrap(W, H, `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FILL}" stroke="${INK}" stroke-width="3"/>`
    + `<circle cx="${cx}" cy="${cy}" r="3" fill="${INK}"/>`
    + `<line x1="${diam ? cx - r : cx}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="${CYAN_EDGE}" stroke-width="3"/>`
    + label(diam ? cx : cx + r / 2, cy - 7, m(f.value, f.unit, fr), { cyan: true }), fr ? 'Cercle' : 'Circle');
}
function cylFig(f, fr) {
  const W = 240, H = 112, cx = 110, rx = 40, ry = 12, top = 30, h = 66;
  return svgWrap(W, H, `<path d="M${cx - rx},${top} L${cx - rx},${top + h} A${rx},${ry} 0 0 0 ${cx + rx},${top + h} L${cx + rx},${top}" fill="${FILL}" stroke="${INK}" stroke-width="3"/>`
    + `<ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="#FFE7A8" stroke="${INK}" stroke-width="3"/>`
    + `<line x1="${cx}" y1="${top}" x2="${cx + rx}" y2="${top}" stroke="${CYAN_EDGE}" stroke-width="3"/>`
    + label(cx + rx / 2, top - 16, m(f.r, f.unit, fr), { cyan: true }) + label(cx + rx + 8, top + h / 2 + 5, m(f.h, f.unit, fr), { anchor: 'start' }), fr ? 'Cylindre' : 'Cylinder');
}
// An angle: two rays from a vertex, the arc and its measure.
function angleFig(f, fr) {
  if (f.straight) {
    // a straight line cut by a ray: the known angle on the right, « ? » on the left
    const W = 240, H = 100, vx = 120, vy = 84, L = 100, a = (f.deg * Math.PI) / 180;
    const x2 = vx + 78 * Math.cos(a), y2 = vy - 78 * Math.sin(a), R = 26;
    const ax = vx + R * Math.cos(a), ay = vy - R * Math.sin(a);
    const R2 = 20, bx = vx + R2 * Math.cos(a), by = vy - R2 * Math.sin(a);
    return svgWrap(W, H, `<line x1="${vx - L}" y1="${vy}" x2="${vx + L}" y2="${vy}" stroke="${INK}" stroke-width="3"/>`
      + `<line x1="${vx}" y1="${vy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${INK}" stroke-width="3"/>`
      + `<path d="M${vx + R},${vy} A${R},${R} 0 0 0 ${ax.toFixed(1)},${ay.toFixed(1)}" fill="none" stroke="${INK}" stroke-width="2"/>`
      + `<path d="M${bx.toFixed(1)},${by.toFixed(1)} A${R2},${R2} 0 0 0 ${vx - R2},${vy}" fill="none" stroke="${CYAN_EDGE}" stroke-width="3"/>`
      + `<circle cx="${vx}" cy="${vy}" r="4" fill="${INK}"/>`
      + label(vx + 40 * Math.cos(a / 2) + 6, vy - 30 * Math.sin(a / 2) + 2, `${f.deg}°`)
      + label(vx - 36 * Math.cos((Math.PI - a) / 2) - 4, vy - 26 * Math.sin((Math.PI - a) / 2) - 2, '?'), fr ? 'Angles sur une droite' : 'Angles on a line');
  }
  const W = 240, H = 104, vx = 70, vy = 92, L = 82, a = (f.deg * Math.PI) / 180;
  const x2 = vx + L * Math.cos(a), y2 = vy - L * Math.sin(a);
  const R = 28, ax = vx + R * Math.cos(a), ay = vy - R * Math.sin(a);
  const arc = f.deg === 90 ? `<rect x="${vx}" y="${vy - 16}" width="16" height="16" fill="none" stroke="${CYAN_EDGE}" stroke-width="2"/>`
    : `<path d="M${vx + R},${vy} A${R},${R} 0 ${f.deg > 180 ? 1 : 0} 0 ${ax.toFixed(1)},${ay.toFixed(1)}" fill="none" stroke="${CYAN_EDGE}" stroke-width="3"/>`;
  const mid = a / 2;
  return svgWrap(W, H, `<line x1="${vx}" y1="${vy}" x2="${vx + L + 30}" y2="${vy}" stroke="${INK}" stroke-width="3"/>`
    + `<line x1="${vx}" y1="${vy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${INK}" stroke-width="3"/>` + arc
    + `<circle cx="${vx}" cy="${vy}" r="4" fill="${INK}"/>`
    + (f.show ? label(vx + (R + 20) * Math.cos(mid), vy - (R + 14) * Math.sin(mid) + 5, f.show === '?' ? '?' : `${f.deg}°`, { cyan: f.show === '?' }) : ''),
  fr ? 'Angle' : 'Angle');
}
// A triangle drawn from its 3 angles (A bottom left, B bottom right, C top),
// each written inside its corner; the unknown is « ? ».
function triAnglesFig(f, fr) {
  const W = 240, H = 108, [A, B] = f.real;
  const ra = (A * Math.PI) / 180, rb = (B * Math.PI) / 180;
  // apex from the base [0,1]: tan(A) = h / x, tan(B) = h / (1 − x)
  const x = Math.tan(rb) / (Math.tan(ra) + Math.tan(rb)), h = x * Math.tan(ra);
  // width kept at 170 (a tall triangle is flattened a little so its labels never overlap)
  const s = 170, sy = Math.min(76, h * s) / Math.max(h, 0.01);
  const x0 = (W - s) / 2, yb = 94, px = x0 + x * s, py = yb - h * sy;
  const show = v => (v === null ? '?' : `${v}°`);
  return svgWrap(W, H, `<polygon points="${x0},${yb} ${x0 + s},${yb} ${px.toFixed(1)},${py.toFixed(1)}" fill="${FILL}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
    + label(x0 + 36, yb - 7, show(f.angles[0]), { size: 14 }) + label(x0 + s - 36, yb - 7, show(f.angles[1]), { size: 14 })
    + label(px, py + 26, show(f.angles[2]), { size: 14 }), fr ? 'Triangle' : 'Triangle');
}
// A right triangle: legs a (left, vertical) and b (bottom), hypotenuse c.
function rightTriFig(f, fr) {
  const W = 240, H = 108;
  const ratio = Math.max(0.45, Math.min(2.2, f.real[1] / f.real[0]));
  let bw = 130, ah = bw / ratio;
  if (ah > 74) { ah = 74; bw = ah * ratio; }
  const x0 = (W - bw) / 2 - 10, yb = 92;
  return svgWrap(W, H, `<polygon points="${x0},${yb} ${x0 + bw},${yb} ${x0},${yb - ah}" fill="${FILL}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
    + `<rect x="${x0}" y="${yb - 12}" width="12" height="12" fill="none" stroke="${INK}" stroke-width="2"/>`
    + label(x0 - 8, yb - ah / 2 + 5, m(f.a, f.unit, fr), { anchor: 'end' }) + label(x0 + bw / 2, yb + 15, m(f.b, f.unit, fr))
    + label(x0 + bw / 2 + 12, yb - ah / 2 - 6, m(f.c, f.unit, fr), { anchor: 'start' }), fr ? 'Triangle rectangle' : 'Right triangle');
}

// ── Planes, pie chart, speed curves (types 7, 17) ──────────────────────────
// The game's own plane sprites side by side, drawn at the scale of their real
// length (or wingspan), with a cyan measure arrow and the value; or cards
// with a line of data under each plane.
//   { kind: 'planes', items: [{ id, value, label }], unit: 'm' }
//   { kind: 'planeCards', items: [{ id, lines: ['600 km', 'en 1 h'] }] }
// Where each hangar picture really is (left, top, right, bottom as fractions
// of the image, then its size): the art has a wide transparent margin, so the
// plane is cut out of it and drawn at its real scale.
const PLANE_BOX = {
  t6: [0.235, 0.081, 0.765, 0.93, 1376, 768], pc21: [0.283, 0.06, 0.717, 0.979, 1408, 768], c130: [0.092, 0.039, 0.908, 0.984, 1408, 768],
  a10: [0.146, 0.016, 0.854, 0.992, 1408, 768], f16: [0.275, 0.038, 0.725, 0.893, 1408, 768], f18: [0.285, 0.044, 0.715, 0.953, 1376, 768],
  f22: [0.304, 0.031, 0.696, 0.969, 1408, 768], f35: [0.348, 0.107, 0.652, 0.909, 1408, 768], b2: [0.005, 0.245, 0.995, 0.729, 1024, 1024],
  sr71: [0.2, 0.021, 0.8, 0.96, 1024, 1024], f117: [0.322, 0.03, 0.678, 0.956, 1408, 768],
};
// The plane cut out, its height h (px), centred on cx with its top at top.
function planeArt(id, cx, top, h, maxW = Infinity) {
  const b = PLANE_BOX[id] || [0, 0, 1, 1, 1000, 1000];
  const bx = b[0] * b[4], by = b[1] * b[5], bw = (b[2] - b[0]) * b[4], bh = (b[3] - b[1]) * b[5];
  // very wide planes (C-130, B-2): the wing tips are cut, the length stays true
  const w = Math.min(h * (bw / bh), maxW);
  return { w, svg: `<svg x="${(cx - w / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" viewBox="${bx.toFixed(0)} ${by.toFixed(0)} ${bw.toFixed(0)} ${bh.toFixed(0)}" preserveAspectRatio="xMidYMid slice"><image href="/assets/hangar/${id}.webp" width="${b[4]}" height="${b[5]}"/></svg>` };
}
function planesFig(f, fr) {
  const n = f.items.length, W = 240, H = 100, maxH = 74, base = 80, slot = W / n;
  const vmax = Math.max(...f.items.map(i => i.value || 1));
  let out = '';
  f.items.forEach((it, i) => {
    const h = Math.max(22, (it.value / vmax) * maxH), cx = slot * i + slot / 2 + 8, top = base - h;
    const art = planeArt(it.id, cx, top, h, slot - 22), ax = cx - art.w / 2 - 7;
    out += art.svg
      + `<line x1="${ax.toFixed(1)}" y1="${top.toFixed(1)}" x2="${ax.toFixed(1)}" y2="${base}" stroke="${CYAN}" stroke-width="3"/>`
      + `<line x1="${(ax - 5).toFixed(1)}" y1="${top.toFixed(1)}" x2="${(ax + 5).toFixed(1)}" y2="${top.toFixed(1)}" stroke="${CYAN}" stroke-width="3"/>`
      + `<line x1="${(ax - 5).toFixed(1)}" y1="${base}" x2="${(ax + 5).toFixed(1)}" y2="${base}" stroke="${CYAN}" stroke-width="3"/>`
      + label(cx, 97, it.label || '', { size: 15 });
  });
  return svgWrap(W, H, out, fr ? 'Avions' : 'Planes');
}
function planeCardsFig(f, fr) {
  const n = f.items.length, W = 240, H = 100, slot = W / n;
  let out = '';
  f.items.forEach((it, i) => {
    const x = slot * i + 4, w = slot - 8;
    out += `<rect x="${x.toFixed(1)}" y="2" width="${w.toFixed(1)}" height="${H - 4}" rx="8" fill="#FFFBEF" stroke="${INK}" stroke-width="2"/>`
      + planeArt(it.id, x + w / 2, 7, 42, w - 10).svg
      + it.lines.map((ln, k) => label(x + w / 2, 66 + k * 17, ln, { size: n >= 3 ? 13 : 15 })).join('');
  });
  return svgWrap(W, H, out, fr ? 'Avions' : 'Planes');
}
//   { kind: 'pie', parts: [{ label, pct }] }
const PIE_COLORS = ['#F5931E', '#1EC8FF', '#e5262b', '#2f9e44', '#6b4fd8'];
function pieFig(f, fr) {
  const W = 240, H = 108, cx = 60, cy = 54, r = 48;
  let a0 = -Math.PI / 2, out = '';
  f.parts.forEach((p, i) => {
    const a1 = a0 + (p.pct / 100) * Math.PI * 2, large = a1 - a0 > Math.PI ? 1 : 0;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    out += `<path d="M${cx},${cy} L${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 ${large} 1 ${x1.toFixed(1)},${y1.toFixed(1)} Z" fill="${PIE_COLORS[i % 5]}" stroke="${INK}" stroke-width="2"/>`;
    const am = (a0 + a1) / 2;
    if (p.pct >= 15) out += label(cx + r * 0.62 * Math.cos(am), cy + r * 0.62 * Math.sin(am) + 5, `${p.pct}%`, { size: 12 });
    out += `<rect x="124" y="${10 + i * 19}" width="12" height="12" fill="${PIE_COLORS[i % 5]}" stroke="${INK}" stroke-width="1.5"/>` + label(142, 21 + i * 19, p.label, { anchor: 'start', size: 13 });
    a0 = a1;
  });
  return svgWrap(W, H, out, fr ? 'Diagramme circulaire' : 'Pie chart');
}
//   { kind: 'curves', lines: [{ label, from, to }], max } speed over time
function curvesFig(f, fr) {
  const W = 240, H = 108, x0 = 30, x1 = 200, y0 = 92, y1 = 8;
  const Y = v => y0 - (v / f.max) * (y0 - y1);
  let out = `<line x1="${x0}" y1="${y0}" x2="${x1 + 10}" y2="${y0}" stroke="${INK}" stroke-width="2.5"/><line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1 - 4}" stroke="${INK}" stroke-width="2.5"/>`
    + label(x1 + 14, y0 + 4, 't', { anchor: 'start', size: 12 }) + label(x0 - 6, y1 + 4, 'v', { anchor: 'end', size: 12 });
  f.lines.forEach((ln, i) => {
    const col = PIE_COLORS[i % 5];
    out += `<line x1="${x0}" y1="${Y(ln.from).toFixed(1)}" x2="${x1}" y2="${Y(ln.to).toFixed(1)}" stroke="${col}" stroke-width="4"/>`
      + label(x1 + 8, Y(ln.to) + 5, ln.label, { anchor: 'start', size: 14 });
  });
  return svgWrap(W, H, out, fr ? 'Courbes de vitesse' : 'Speed curves');
}

// ── Cartesian plane (type 16) ──────────────────────────────────────────────
// x and y from −5 to 5, grid, numbered axes; a line y = ax + b or a parabola
// y = (x − r1)(x − r2), its points on whole numbers marked.
//   { kind: 'grid', a, b }   or   { kind: 'grid', r1, r2 }
export const GRID_N = 5;
export function gridBase(size = 200) {
  const c = size / 2, u = size / (2 * GRID_N + 1);
  let out = `<rect x="0" y="0" width="${size}" height="${size}" rx="10" fill="#FFFBEF" stroke="${INK}" stroke-width="2"/>`;
  for (let i = -GRID_N; i <= GRID_N; i++) {
    const p = c + i * u;
    out += `<line x1="${p.toFixed(1)}" y1="${(c - GRID_N * u).toFixed(1)}" x2="${p.toFixed(1)}" y2="${(c + GRID_N * u).toFixed(1)}" stroke="#EAD7A6" stroke-width="1"/>`
      + `<line x1="${(c - GRID_N * u).toFixed(1)}" y1="${p.toFixed(1)}" x2="${(c + GRID_N * u).toFixed(1)}" y2="${p.toFixed(1)}" stroke="#EAD7A6" stroke-width="1"/>`;
  }
  out += `<line x1="${(c - GRID_N * u - 4).toFixed(1)}" y1="${c}" x2="${(c + GRID_N * u + 4).toFixed(1)}" y2="${c}" stroke="${INK}" stroke-width="2.5"/>`
    + `<line x1="${c}" y1="${(c - GRID_N * u - 4).toFixed(1)}" x2="${c}" y2="${(c + GRID_N * u + 4).toFixed(1)}" stroke="${INK}" stroke-width="2.5"/>`;
  for (const i of [-4, -2, 2, 4]) {
    out += label(c + i * u, c + 14, i < 0 ? `−${-i}` : String(i), { size: 10 }) + label(c - 8, c - i * u + 4, i < 0 ? `−${-i}` : String(i), { size: 10, anchor: 'end' });
  }
  out += label(c + GRID_N * u + 2, c - 6, 'x', { size: 11, anchor: 'end' }) + label(c + 8, c - GRID_N * u + 8, 'y', { size: 11, anchor: 'start' });
  return { out, c, u };
}
export function lineThrough(a, b, c, u, color = '#E67612') {
  // clip y = ax + b to the square [−N, N]
  const pts = [];
  for (const x of [-GRID_N, GRID_N]) { const y = a * x + b; if (Math.abs(y) <= GRID_N) pts.push([x, y]); }
  if (a !== 0) for (const y of [-GRID_N, GRID_N]) { const x = (y - b) / a; if (Math.abs(x) <= GRID_N) pts.push([x, y]); }
  if (pts.length < 2) return '';
  pts.sort((p, q) => p[0] - q[0]);
  const [p, q] = [pts[0], pts[pts.length - 1]];
  return `<line x1="${(c + p[0] * u).toFixed(1)}" y1="${(c - p[1] * u).toFixed(1)}" x2="${(c + q[0] * u).toFixed(1)}" y2="${(c - q[1] * u).toFixed(1)}" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
}
function gridFig(f, fr) {
  const size = 200, { out, c, u } = gridBase(size);
  let body = out;
  if (f.r1 !== undefined) {
    let d = '';
    for (let x = -GRID_N; x <= GRID_N + 0.001; x += 0.1) {
      const y = (x - f.r1) * (x - f.r2);
      if (y > GRID_N + 0.5 || y < -GRID_N - 0.5) continue;
      d += `${d ? 'L' : 'M'}${(c + x * u).toFixed(1)},${(c - y * u).toFixed(1)}`;
    }
    body += `<path d="${d}" fill="none" stroke="#E67612" stroke-width="4" stroke-linecap="round"/>`;
    for (const r of [f.r1, f.r2]) body += `<circle cx="${(c + r * u).toFixed(1)}" cy="${c}" r="5" fill="${CYAN}" stroke="${CYAN_EDGE}" stroke-width="2"/>`;
  } else {
    body += lineThrough(f.a, f.b, c, u);
    for (let x = -GRID_N; x <= GRID_N; x++) {
      const y = f.a * x + f.b;
      if (Math.abs(y) <= GRID_N && Number.isInteger(y) && (x === 0 || x === 1 || x === -1 || x === 2)) body += `<circle cx="${(c + x * u).toFixed(1)}" cy="${(c - y * u).toFixed(1)}" r="4.5" fill="${CYAN}" stroke="${CYAN_EDGE}" stroke-width="2"/>`;
    }
  }
  return `<svg class="qfig-svg qfig-grid" viewBox="0 0 ${size} ${size}" role="img" aria-label="${fr ? 'Plan cartésien' : 'Coordinate plane'}">${body}</svg>`;
}

export function figureSvg(fig, fr = true) {
  if (PRIMARY_FIGS[fig?.kind]) return PRIMARY_FIGS[fig.kind](fig, fr);
  if (SECONDARY_FIGS[fig?.kind]) return SECONDARY_FIGS[fig.kind](fig, fr);
  if (fig?.kind === 'grid') return gridFig(fig, fr);
  if (fig?.kind === 'planes') return planesFig(fig, fr);
  if (fig?.kind === 'planeCards') return planeCardsFig(fig, fr);
  if (fig?.kind === 'pie') return pieFig(fig, fr);
  if (fig?.kind === 'curves') return curvesFig(fig, fr);
  if (fig?.kind === 'marbles') return marbles(fig, fr);
  if (fig?.kind === 'rect') return rectFig(fig, fr);
  if (fig?.kind === 'tri') return triFig(fig, fr);
  if (fig?.kind === 'box') return boxFig(fig, fr);
  if (fig?.kind === 'circle') return circleFig(fig, fr);
  if (fig?.kind === 'cyl') return cylFig(fig, fr);
  if (fig?.kind === 'angle') return angleFig(fig, fr);
  if (fig?.kind === 'triAngles') return triAnglesFig(fig, fr);
  if (fig?.kind === 'rightTri') return rightTriFig(fig, fr);
  if (!fig) return '';
  if (fig.kind === 'numberline') return numberLine(fig, fr);
  if (fig.kind === 'bars') return bars(fig, fr);
  return '';
}

// ── Primary school figures (plan Québec 2026-11-30) ─────────────────────────
// Groups to count, coloured fractions, solids and their nets, stacked cubes,
// plane figures, patterns and transformations, grids to find a place, clock,
// thermometer, ruler, pictogram and bar chart. Same pixel style: 3 px ink
// lines, warm fills, cyan for what the question asks.
const ORANGE = '#F5931E';
const TOP_FILL = '#FFE7A8';
const SIDE_FILL = '#F5C26B';
const COLS = ['#e5262b', '#1d7fe0', '#2f9e44', '#ffd84d'];
const tallWrap = (W, H, body, aria, cls = 'qfig-tall') => `<svg class="qfig-svg qfig-geo ${cls}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${aria}">${body}</svg>`;
const poly = (pts, fill, sw = 3) => `<polygon points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`;

// A tiny pixel plane (12 x 10) at x, y.
function miniPlane(x, y, color = ORANGE) {
  return `<g shape-rendering="crispEdges"><rect x="${x + 5}" y="${y}" width="2" height="10" fill="${INK}"/><rect x="${x}" y="${y + 3}" width="12" height="3" fill="${color}" stroke="${INK}" stroke-width="1"/>`
    + `<rect x="${x + 4}" y="${y}" width="4" height="10" fill="${color}" stroke="${INK}" stroke-width="1"/><rect x="${x + 2}" y="${y + 8}" width="8" height="2" fill="${color}" stroke="${INK}" stroke-width="1"/></g>`;
}

// Groups: g boxes of n planes; share: the planes all together and k empty boxes.
//   { kind: 'groups', g, n, share }
function groupsFig(f, fr) {
  const per = Math.min(5, f.n), rowsIn = Math.ceil(f.n / per);
  const bw = per * 15 + 9, bh = rowsIn * 13 + 9;
  if (f.share) {
    const total = f.g * f.n, perRow = Math.min(12, total), rows = Math.ceil(total / perRow);
    const W = Math.max(200, perRow * 15 + 16), boxW = 34, gap = 8, H = rows * 13 + 64;
    let out = '';
    for (let i = 0; i < total; i++) out += miniPlane(8 + (i % perRow) * 15 + (W - 16 - perRow * 15) / 2, 6 + Math.floor(i / perRow) * 13);
    const rowW = f.g * boxW + (f.g - 1) * gap, x0 = (W - rowW) / 2, y0 = rows * 13 + 18;
    for (let i = 0; i < f.g; i++) out += `<rect x="${x0 + i * (boxW + gap)}" y="${y0}" width="${boxW}" height="34" rx="6" fill="rgba(30,200,255,.12)" stroke="${CYAN}" stroke-width="3" stroke-dasharray="6 4"/>`
      + label(x0 + i * (boxW + gap) + boxW / 2, y0 + 23, '?', { size: 16 });
    return tallWrap(W, H, out, fr ? 'Partage en groupes' : 'Sharing into groups');
  }
  const perLine = Math.min(f.g, 4), lines = Math.ceil(f.g / perLine), gap = 10;
  const W = Math.max(160, perLine * bw + (perLine - 1) * gap + 8), H = lines * bh + (lines - 1) * gap + 8;
  let out = '';
  for (let k = 0; k < f.g; k++) {
    const bx = (W - (perLine * bw + (perLine - 1) * gap)) / 2 + (k % perLine) * (bw + gap), by = 4 + Math.floor(k / perLine) * (bh + gap);
    out += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" fill="${FILL}" stroke="${INK}" stroke-width="3"/>`;
    for (let i = 0; i < f.n; i++) out += miniPlane(bx + 5 + (i % per) * 15, by + 5 + Math.floor(i / per) * 13);
  }
  return tallWrap(W, H, out, fr ? 'Groupes' : 'Groups');
}

// A shape cut into d equal parts, n coloured: bar, pie or grid.
//   { kind: 'fracPic', shape: 'bar' | 'pie' | 'grid', d, n }
const GRID_OF = { 4: [2, 2], 6: [2, 3], 8: [2, 4], 9: [3, 3], 10: [2, 5], 12: [3, 4] };
function fracPicFig(f, fr) {
  const on = i => (i < f.n ? ORANGE : FILL);
  let body = '', W = 200, H = 96;
  if (f.shape === 'pie') {
    const cx = 100, cy = 48, r = 42;
    if (f.d === 1) body = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${on(0)}" stroke="${INK}" stroke-width="3"/>`;
    for (let i = 0; i < f.d && f.d > 1; i++) {
      const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / f.d, a1 = a0 + (2 * Math.PI) / f.d;
      body += `<path d="M${cx},${cy} L${(cx + r * Math.cos(a0)).toFixed(1)},${(cy + r * Math.sin(a0)).toFixed(1)} A${r},${r} 0 ${f.d === 2 ? 0 : 0} 1 ${(cx + r * Math.cos(a1)).toFixed(1)},${(cy + r * Math.sin(a1)).toFixed(1)} Z" fill="${on(i)}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
    }
  } else if (f.shape === 'grid' && GRID_OF[f.d]) {
    const [rows, cols] = GRID_OF[f.d], c = Math.min(26, 150 / cols, 84 / rows), x0 = (W - cols * c) / 2, y0 = (H - rows * c) / 2;
    for (let i = 0; i < f.d; i++) body += `<rect x="${(x0 + (i % cols) * c).toFixed(1)}" y="${(y0 + Math.floor(i / cols) * c).toFixed(1)}" width="${c.toFixed(1)}" height="${c.toFixed(1)}" fill="${on(i)}" stroke="${INK}" stroke-width="3"/>`;
  } else {
    const bw = 180, c = bw / f.d, x0 = 10;
    H = 56;
    for (let i = 0; i < f.d; i++) body += `<rect x="${(x0 + i * c).toFixed(1)}" y="8" width="${c.toFixed(1)}" height="40" fill="${on(i)}" stroke="${INK}" stroke-width="3"/>`;
  }
  return tallWrap(W, H, body, fr ? 'Figure partagée en parts égales' : 'Shape cut into equal parts');
}

// Solids, drawn in a light 3/4 view.
//   { kind: 'solid', s: 'cube' | 'prism' | 'triPrism' | 'pyramid' | 'triPyramid' | 'cylinder' | 'cone' | 'sphere' }
function solidFig(f, fr) {
  const W = 200, H = 110, cx = 100;
  let b = '';
  const box = (x, y, w, h, d) => poly([[x, y], [x + d, y - d * 0.6], [x + w + d, y - d * 0.6], [x + w, y]], TOP_FILL)
    + poly([[x + w, y], [x + w + d, y - d * 0.6], [x + w + d, y + h - d * 0.6], [x + w, y + h]], SIDE_FILL)
    + `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${FILL}" stroke="${INK}" stroke-width="3"/>`;
  if (f.s === 'cube') b = box(62, 36, 60, 60, 30);
  else if (f.s === 'prism') b = box(46, 44, 96, 52, 28);
  else if (f.s === 'triPrism') {
    const A = [50, 98], B = [110, 98], C = [80, 46], d = [40, -22];
    const add = p => [p[0] + d[0], p[1] + d[1]];
    b = poly([C, add(C), add(B), B], SIDE_FILL) + poly([A, B, C], FILL)
      + `<line x1="${add(C)[0]}" y1="${add(C)[1]}" x2="${add(B)[0]}" y2="${add(B)[1]}" stroke="${INK}" stroke-width="3"/>`;
  } else if (f.s === 'pyramid') {
    const p1 = [44, 92], p2 = [124, 92], p3 = [154, 72], p4 = [74, 72], T = [99, 14];
    b = poly([p1, p2, p3, p4], TOP_FILL) + poly([p1, p2, T], FILL) + poly([p2, p3, T], SIDE_FILL)
      + `<line x1="${p4[0]}" y1="${p4[1]}" x2="${T[0]}" y2="${T[1]}" stroke="${INK}" stroke-width="2" stroke-dasharray="5 4"/>`;
  } else if (f.s === 'triPyramid') {
    const A = [44, 94], B = [140, 94], C = [112, 70], T = [92, 14];
    b = poly([A, B, T], FILL) + poly([B, C, T], SIDE_FILL)
      + `<line x1="${A[0]}" y1="${A[1]}" x2="${C[0]}" y2="${C[1]}" stroke="${INK}" stroke-width="2" stroke-dasharray="5 4"/>`;
  } else if (f.s === 'cylinder') {
    const rx = 36, ry = 11, top = 22, h = 70;
    b = `<path d="M${cx - rx},${top} L${cx - rx},${top + h} A${rx},${ry} 0 0 0 ${cx + rx},${top + h} L${cx + rx},${top}" fill="${FILL}" stroke="${INK}" stroke-width="3"/>`
      + `<ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="${TOP_FILL}" stroke="${INK}" stroke-width="3"/>`;
  } else if (f.s === 'cone') {
    const rx = 40, ry = 12, base = 90, T = [cx, 12];
    b = `<path d="M${cx - rx},${base} L${T[0]},${T[1]} L${cx + rx},${base} A${rx},${ry} 0 0 1 ${cx - rx},${base} Z" fill="${FILL}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
      + `<path d="M${cx - rx},${base} A${rx},${ry} 0 0 1 ${cx + rx},${base}" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="5 4"/>`;
  } else {
    b = `<circle cx="${cx}" cy="56" r="44" fill="${FILL}" stroke="${INK}" stroke-width="3"/>`
      + `<path d="M${cx - 44},56 A44,13 0 0 0 ${cx + 44},56" fill="none" stroke="${INK}" stroke-width="2"/>`
      + `<path d="M${cx - 44},56 A44,13 0 0 1 ${cx + 44},56" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="5 4"/>`
      + `<circle cx="${cx - 16}" cy="38" r="7" fill="#ffffff" opacity=".8"/>`;
  }
  return tallWrap(W, H, b, fr ? 'Solide' : 'Solid');
}

// Small cubes stacked into a box a (wide) x b (deep) x c (high), isometric.
//   { kind: 'cubes', a, b, c }
function cubesFig(f, fr) {
  const s = Math.min(16, 66 / Math.max(f.c + (f.a + f.b) * 0.5, 1)), k = Math.cos(Math.PI / 6);
  const W = 200, H = 110, ox = W / 2 + (f.b - f.a) * s * k / 2, oy = H - 8 - (f.a + f.b) * s * 0.5;
  const P = (x, y, z) => [ox + (x - y) * s * k, oy + (x + y) * s * 0.5 - z * s];
  let b = '';
  const cells = [];
  for (let x = 0; x < f.a; x++) for (let y = 0; y < f.b; y++) for (let z = 0; z < f.c; z++) cells.push([x, y, z]);
  cells.sort((p, q) => (p[0] + p[1]) - (q[0] + q[1]) || p[2] - q[2]);
  // a cube at (x, y, z): top face, left face (front y side), right face (front x side)
  for (const [x, y, z] of cells) {
    b += poly([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], TOP_FILL, 2);
    b += poly([P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], FILL, 2);
    b += poly([P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)], SIDE_FILL, 2);
  }
  return tallWrap(W, H, b, fr ? 'Petits cubes empilés' : 'Stacked small cubes');
}

// Nets of solids.  { kind: 'net', s: 'cube' | 'pyramid' | 'triPrism' | 'cylinder' | 'triPyramid' }
function netFig(f, fr) {
  const W = 200, H = 110;
  let b = '';
  const sq = (x, y, c) => `<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="${FILL}" stroke="${INK}" stroke-width="3"/>`;
  if (f.s === 'cube') {
    const c = 30, x0 = 40, y0 = 8;
    b = sq(x0 + c, y0, c) + [0, 1, 2, 3].map(i => sq(x0 + i * c, y0 + c, c)).join('') + sq(x0 + c, y0 + 2 * c, c);
  } else if (f.s === 'pyramid') {
    const c = 34, x = 83, y = 38;
    b = sq(x, y, c) + poly([[x, y], [x + c, y], [x + c / 2, y - 32]], TOP_FILL) + poly([[x, y + c], [x + c, y + c], [x + c / 2, y + c + 32]], TOP_FILL)
      + poly([[x, y], [x, y + c], [x - 32, y + c / 2]], TOP_FILL) + poly([[x + c, y], [x + c, y + c], [x + c + 32, y + c / 2]], TOP_FILL);
  } else if (f.s === 'triPrism') {
    const w = 40, h = 44, x0 = 40, y = 34;
    b = [0, 1, 2].map(i => `<rect x="${x0 + i * w}" y="${y}" width="${w}" height="${h}" fill="${FILL}" stroke="${INK}" stroke-width="3"/>`).join('')
      + poly([[x0 + w, y], [x0 + 2 * w, y], [x0 + 1.5 * w, y - 30]], TOP_FILL) + poly([[x0 + w, y + h], [x0 + 2 * w, y + h], [x0 + 1.5 * w, y + h + 30]], TOP_FILL);
  } else if (f.s === 'triPyramid') {
    const A = [40, 102], B = [160, 102], C = [100, 6], m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    b = poly([A, B, C], TOP_FILL) + poly([m(A, B), m(B, C), m(C, A)], FILL);
  } else {
    b = `<rect x="56" y="30" width="88" height="50" fill="${FILL}" stroke="${INK}" stroke-width="3"/>`
      + `<circle cx="100" cy="16" r="14" fill="${TOP_FILL}" stroke="${INK}" stroke-width="3"/><circle cx="100" cy="94" r="14" fill="${TOP_FILL}" stroke="${INK}" stroke-width="3"/>`;
  }
  return tallWrap(W, H, b, fr ? 'Développement d’un solide' : 'Net of a solid');
}

// Plane figures.  { kind: 'shape', s }
const SHAPE_PTS = {
  carre: [[64, 14], [136, 14], [136, 86], [64, 86]], rectangle: [[40, 24], [160, 24], [160, 82], [40, 82]],
  triangle: [[50, 88], [150, 88], [104, 12]], losange: [[100, 8], [148, 50], [100, 92], [52, 50]],
  trapeze: [[36, 86], [164, 86], [130, 20], [72, 20]], parallelogramme: [[30, 84], [138, 84], [170, 20], [62, 20]],
  triEqui: [[52, 92], [148, 92], [100, 9]], triIso: [[66, 94], [134, 94], [100, 8]], triRect: [[54, 92], [150, 92], [54, 14]], triScal: [[30, 92], [168, 92], [70, 24]],
};
const regular = (n, r = 42, cx = 100, cy = 52) => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
function tick(p, q, count = 1) {
  const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), nx = -dy / L * 6, ny = dx / L * 6;
  let out = '';
  for (let i = 0; i < count; i++) { const o = (i - (count - 1) / 2) * 5, ox = dx / L * o, oy = dy / L * o; out += `<line x1="${(mx - nx + ox).toFixed(1)}" y1="${(my - ny + oy).toFixed(1)}" x2="${(mx + nx + ox).toFixed(1)}" y2="${(my + ny + oy).toFixed(1)}" stroke="${CYAN_EDGE}" stroke-width="3"/>`; }
  return out;
}
function shapeFig(f, fr) {
  const W = 200, H = 100;
  let b = '';
  if (f.s === 'cercle') b = `<circle cx="100" cy="50" r="42" fill="${FILL}" stroke="${INK}" stroke-width="3"/>`;
  else {
    const pts = SHAPE_PTS[f.s] || regular({ pentagone: 5, hexagone: 6, octogone: 8, decagone: 10, dodecagone: 12 }[f.s] || 6);
    b = poly(pts, FILL);
    if (f.marks && f.s === 'triEqui') b += tick(pts[0], pts[1]) + tick(pts[1], pts[2]) + tick(pts[2], pts[0]);
    if (f.marks && f.s === 'triIso') b += tick(pts[1], pts[2]) + tick(pts[2], pts[0]);
    if (f.marks && f.s === 'triScal') b += tick(pts[0], pts[1]) + tick(pts[1], pts[2], 2) + tick(pts[2], pts[0], 3);
    if (f.s === 'triRect') b += `<rect x="54" y="80" width="12" height="12" fill="none" stroke="${CYAN_EDGE}" stroke-width="2"/>`;
  }
  return tallWrap(W, H, b, fr ? 'Figure plane' : 'Plane figure');
}
// Two lines: parallel, perpendicular or crossing.  { kind: 'lines', rel }
function linesFig(f, fr) {
  const W = 200, H = 90;
  const L = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  let b;
  if (f.rel === 'par') b = L(24, 66, 150, 18) + L(56, 84, 182, 36);
  else if (f.rel === 'perp') b = L(30, 70, 170, 34) + L(86, 6, 108, 92) + `<g transform="rotate(-14.4 97.5 55.6)"><rect x="97.5" y="43.6" width="12" height="12" fill="none" stroke="${CYAN_EDGE}" stroke-width="2"/></g>`;
  else b = L(24, 74, 176, 30) + L(40, 18, 160, 86);
  return tallWrap(W, H, b, fr ? 'Deux droites' : 'Two lines');
}

// Patterns: a row of coloured shapes, then « ? » and the options A, B, C.
//   { kind: 'pattern', seq: [[shape, colour]...], opts: [[shape, colour] x3] }
// Transformations: a pixel figure, a mirror line (reflect) and 3 options,
// or a figure and its image (which).
//   { kind: 'transform', mode: 'reflect' | 'translate' | 'which', cells, opts: [cells x3] | image }
function token(sh, c, x, y, r = 11) {
  const fill = COLS[c] || COLS[0];
  if (sh === 'circle') return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="3"/>`;
  if (sh === 'square') return `<rect x="${x - r + 1}" y="${y - r + 1}" width="${2 * r - 2}" height="${2 * r - 2}" fill="${fill}" stroke="${INK}" stroke-width="3"/>`;
  return poly([[x - r, y + r - 2], [x + r, y + r - 2], [x, y - r]], fill);
}
function patternFig(f, fr) {
  const n = f.seq.length + 1, step = 30, W = Math.max(210, n * step + 12), x0 = (W - n * step) / 2 + step / 2;
  let b = f.seq.map(([sh, c], i) => token(sh, c, x0 + i * step, 18)).join('');
  b += `<rect x="${x0 + (n - 1) * step - 13}" y="5" width="26" height="26" fill="rgba(30,200,255,.15)" stroke="${CYAN}" stroke-width="3" stroke-dasharray="5 3"/>` + label(x0 + (n - 1) * step, 24, '?', { size: 15 });
  const ox = W / 2 - 70;
  f.opts.forEach(([sh, c], i) => { b += token(sh, c, ox + i * 70, 64) + label(ox + i * 70, 96, 'ABC'[i], { size: 15, cyan: true }); });
  return tallWrap(W, 104, `<line x1="10" y1="40" x2="${W - 10}" y2="40" stroke="${INK}" stroke-width="1" stroke-dasharray="3 4" opacity=".5"/>` + b, fr ? 'Suite de formes' : 'Pattern of shapes');
}
function cellsSvg(cells, x, y, c, fill) {
  return cells.map(([cx, cy]) => `<rect x="${x + cx * c}" y="${y + cy * c}" width="${c}" height="${c}" fill="${fill}" stroke="${INK}" stroke-width="2"/>`).join('');
}
function transformFig(f, fr) {
  const c = 9;
  if (f.mode === 'which') {
    const W = 200, H = 78;
    return tallWrap(W, H, cellsSvg(f.cells, 34, 14, c, ORANGE) + `<path d="M84,40 L112,40" stroke="${CYAN_EDGE}" stroke-width="3" marker-end="url(#ah)"/>`
      + `<defs><marker id="ah" markerWidth="8" markerHeight="8" refX="5" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="${CYAN_EDGE}"/></marker></defs>`
      + cellsSvg(f.image, 128, 14, c, CYAN), fr ? 'Une figure et son image' : 'A figure and its image');
  }
  const W = 230, H = 104;
  let b = cellsSvg(f.cells, 60, 6, c, ORANGE);
  if (f.mode === 'reflect') b += `<line x1="104" y1="2" x2="104" y2="44" stroke="${CYAN_EDGE}" stroke-width="3" stroke-dasharray="5 3"/>`;
  b += `<line x1="10" y1="50" x2="${W - 10}" y2="50" stroke="${INK}" stroke-width="1" stroke-dasharray="3 4" opacity=".5"/>`;
  f.opts.forEach((cells, i) => { b += cellsSvg(cells, 26 + i * 70, 58, c, FILL) + label(26 + i * 70 + 14, 101, 'ABC'[i], { size: 14, cyan: true }); });
  return tallWrap(W, H, b, fr ? 'Transformation' : 'Transformation');
}

// Find a place: letter-number cells, first quadrant or four quadrants.
//   { kind: 'locate', mode: 'cells' | 'q1' | 'q4', x, y }
function locateFig(f, fr) {
  if (f.mode === 'cells') {
    const n = 4, c = 24, x0 = 30, y0 = 6, W = x0 + n * c + 10, H = y0 + n * c + 22;
    let b = '';
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) b += `<rect x="${x0 + i * c}" y="${y0 + j * c}" width="${c}" height="${c}" fill="${FILL}" stroke="${INK}" stroke-width="2"/>`;
    for (let i = 0; i < n; i++) b += label(x0 + i * c + c / 2, y0 + n * c + 16, 'ABCD'[i], { size: 14 }) + label(x0 - 10, y0 + (n - 1 - i) * c + c / 2 + 5, String(i + 1), { size: 14 });
    b += miniPlane(x0 + f.x * c + 6, y0 + (n - 1 - f.y) * c + 7, CYAN);
    return tallWrap(W, H, b, fr ? 'Grille' : 'Grid');
  }
  const lo = f.mode === 'q4' ? -4 : 0, hi = f.mode === 'q4' ? 4 : 6, u = f.mode === 'q4' ? 13 : 15, pad = 18;
  const size = (hi - lo) * u + 2 * pad, X = v => pad + (v - lo) * u, Y = v => size - pad - (v - lo) * u;
  let b = '';
  for (let v = lo; v <= hi; v++) b += `<line x1="${X(v)}" y1="${Y(lo)}" x2="${X(v)}" y2="${Y(hi)}" stroke="#d9c49a" stroke-width="1"/><line x1="${X(lo)}" y1="${Y(v)}" x2="${X(hi)}" y2="${Y(v)}" stroke="#d9c49a" stroke-width="1"/>`;
  b += `<line x1="${X(lo)}" y1="${Y(0)}" x2="${X(hi)}" y2="${Y(0)}" stroke="${INK}" stroke-width="2.5"/><line x1="${X(0)}" y1="${Y(lo)}" x2="${X(0)}" y2="${Y(hi)}" stroke="${INK}" stroke-width="2.5"/>`;
  for (let v = lo; v <= hi; v++) if (v !== 0 && (f.mode === 'q1' || v % 2 === 0)) b += label(X(v), Y(0) + 15, num2(v), { size: 13 }) + label(X(0) - 6, Y(v) + 5, num2(v), { size: 13, anchor: 'end' });
  b += `<circle cx="${X(f.x)}" cy="${Y(f.y)}" r="5.5" fill="${CYAN}" stroke="${CYAN_EDGE}" stroke-width="2.5"/>`;
  return `<svg class="qfig-svg qfig-loc" viewBox="0 0 ${size} ${size}" role="img" aria-label="${fr ? 'Plan cartésien' : 'Coordinate plane'}">${b}</svg>`;
}
const num2 = v => (v < 0 ? `−${-v}` : String(v));

// Clock with hands.  { kind: 'clock', h, m }
function clockFig(f, fr) {
  const S = 108, c = S / 2, r = 46;
  let b = `<circle cx="${c}" cy="${c}" r="${r}" fill="${FILL}" stroke="${INK}" stroke-width="4"/>`;
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30, big = i % 5 === 0, r1 = big ? r - 8 : r - 4;
    if (!big && !f.minutes) continue;
    b += `<line x1="${(c + r1 * Math.sin(a)).toFixed(1)}" y1="${(c - r1 * Math.cos(a)).toFixed(1)}" x2="${(c + (r - 1) * Math.sin(a)).toFixed(1)}" y2="${(c - (r - 1) * Math.cos(a)).toFixed(1)}" stroke="${INK}" stroke-width="${big ? 3 : 1}"/>`;
  }
  for (let h = 1; h <= 12; h++) { const a = (h * Math.PI) / 6; b += label(c + (r - 16) * Math.sin(a), c - (r - 16) * Math.cos(a) + 4, String(h), { size: 11 }); }
  const ha = ((f.h % 12) + f.m / 60) * Math.PI / 6, ma = f.m * Math.PI / 30;
  b += `<line x1="${c}" y1="${c}" x2="${(c + 24 * Math.sin(ha)).toFixed(1)}" y2="${(c - 24 * Math.cos(ha)).toFixed(1)}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`
    + `<line x1="${c}" y1="${c}" x2="${(c + 37 * Math.sin(ma)).toFixed(1)}" y2="${(c - 37 * Math.cos(ma)).toFixed(1)}" stroke="${CYAN_EDGE}" stroke-width="4" stroke-linecap="round"/>`
    + `<circle cx="${c}" cy="${c}" r="4" fill="${INK}"/>`;
  return tallWrap(S, S, b, fr ? 'Horloge' : 'Clock');
}

// Thermometer.  { kind: 'thermo', min, max, step, label, value }
function thermoFig(f, fr) {
  const W = 120, H = 116, x = 52, top = 8, bottom = 92, Y = v => bottom - ((v - f.min) / (f.max - f.min)) * (bottom - top);
  let b = `<rect x="${x - 7}" y="${top - 4}" width="14" height="${bottom - top + 8}" rx="7" fill="#ffffff" stroke="${INK}" stroke-width="3"/>`
    + `<circle cx="${x}" cy="${bottom + 11}" r="11" fill="#e5262b" stroke="${INK}" stroke-width="3"/>`
    + `<rect x="${x - 3}" y="${Y(f.value).toFixed(1)}" width="6" height="${(bottom + 4 - Y(f.value)).toFixed(1)}" fill="#e5262b"/>`;
  for (let v = f.min; v <= f.max; v += f.step) {
    const big = (v - f.min) % f.label === 0;
    b += `<line x1="${x + 8}" y1="${Y(v).toFixed(1)}" x2="${x + (big ? 18 : 13)}" y2="${Y(v).toFixed(1)}" stroke="${INK}" stroke-width="${big ? 2.5 : 1.5}"/>`;
    if (big) b += label(x + 22, Y(v) + 4, num2(v), { size: 11, anchor: 'start' });
  }
  b += label(x - 14, 16, '°C', { size: 11, anchor: 'end' });
  if (f.min < 0) b += `<line x1="${x - 12}" y1="${Y(0)}" x2="${x - 8}" y2="${Y(0)}" stroke="${CYAN_EDGE}" stroke-width="3"/>`;
  return tallWrap(W, H, b, fr ? 'Thermomètre' : 'Thermometer');
}

// Ruler and a pencil from `from` to `to` (cm).  { kind: 'ruler', len, from, to, mm }
function rulerFig(f, fr) {
  const W = 260, x0 = 16, u = (W - 2 * x0) / f.len, y = 44, H = 76;
  let b = `<rect x="${x0 - 8}" y="${y}" width="${W - 2 * x0 + 16}" height="28" fill="#FFE7A8" stroke="${INK}" stroke-width="3"/>`;
  for (let i = 0; i <= f.len * (f.mm ? 10 : 2); i++) {
    const v = i / (f.mm ? 10 : 2), X = x0 + v * u, whole = Math.abs(v - Math.round(v)) < 1e-9, half = !whole && Math.abs(v * 2 - Math.round(v * 2)) < 1e-9;
    b += `<line x1="${X.toFixed(1)}" y1="${y}" x2="${X.toFixed(1)}" y2="${y + (whole ? 11 : half ? 8 : 5)}" stroke="${INK}" stroke-width="${whole ? 2 : 1}"/>`;
    if (whole) b += label(X, y + 24, String(Math.round(v)), { size: 10 });
  }
  const a = x0 + f.from * u, z = x0 + f.to * u;
  b += `<rect x="${a.toFixed(1)}" y="18" width="${(z - a - 12).toFixed(1)}" height="14" fill="#ffd84d" stroke="${INK}" stroke-width="2.5"/>`
    + poly([[z - 12, 18], [z, 25], [z - 12, 32]], '#f7d9a8', 2.5)
    + `<rect x="${(a - 6).toFixed(1)}" y="18" width="7" height="14" fill="#ff8a80" stroke="${INK}" stroke-width="2.5"/>`
    + `<line x1="${a.toFixed(1)}" y1="34" x2="${a.toFixed(1)}" y2="${y}" stroke="${CYAN_EDGE}" stroke-width="2" stroke-dasharray="3 2"/>`
    + `<line x1="${z.toFixed(1)}" y1="34" x2="${z.toFixed(1)}" y2="${y}" stroke="${CYAN_EDGE}" stroke-width="2" stroke-dasharray="3 2"/>`;
  return tallWrap(W, H, b, fr ? 'Règle' : 'Ruler', 'qfig-wide');
}

// Pictogram: one row of planes per colour.  { kind: 'picto', rows: [[colourIndex, count]...], each }
function pictoFig(f, fr) {
  const rowH = 17, W = 220, H = f.rows.length * rowH + (f.each > 1 ? 20 : 6);
  let b = '';
  f.rows.forEach(([c, k], i) => {
    const y = 4 + i * rowH;
    b += `<rect x="6" y="${y + 1}" width="12" height="12" fill="${COLS[c]}" stroke="${INK}" stroke-width="2"/>`;
    for (let j = 0; j < k; j++) b += miniPlane(28 + j * 16, y + 2, COLS[c]);
  });
  if (f.each > 1) b += miniPlane(8, H - 14) + label(26, H - 5, fr ? `= ${f.each} avions` : `= ${f.each} planes`, { size: 11, anchor: 'start' });
  return tallWrap(W, H, b, fr ? 'Pictogramme' : 'Pictogram');
}

// Bar chart with a scale (no value written on the bars).
//   { kind: 'barChart', labels: [...], values: [...], step, max }
function barChartFig(f, fr) {
  const W = 250, H = 120, left = 34, base = 98, top = 10, n = f.values.length;
  const Y = v => base - (v / f.max) * (base - top), gap = 10, bw = Math.min(34, (W - left - 10 - gap * (n - 1)) / n);
  let b = '';
  for (let v = 0; v <= f.max; v += f.step) b += `<line x1="${left}" y1="${Y(v).toFixed(1)}" x2="${W - 6}" y2="${Y(v).toFixed(1)}" stroke="#d9c49a" stroke-width="1"/>` + label(left - 5, Y(v) + 4, String(v), { size: 10, anchor: 'end' });
  f.values.forEach((v, i) => {
    const x = left + 8 + i * (bw + gap);
    b += `<rect x="${x.toFixed(1)}" y="${Y(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(base - Y(v)).toFixed(1)}" fill="${COLS[i % 4]}" stroke="${INK}" stroke-width="2"/>`
      + label(x + bw / 2, base + 15, f.labels[i], { size: 10 });
  });
  b += `<line x1="${left}" y1="${base}" x2="${W - 6}" y2="${base}" stroke="${INK}" stroke-width="3"/><line x1="${left}" y1="${base}" x2="${left}" y2="${top - 4}" stroke="${INK}" stroke-width="3"/>`;
  return tallWrap(W, H, b, fr ? 'Diagramme à bandes' : 'Bar graph');
}

const PRIMARY_FIGS = { groups: groupsFig, fracPic: fracPicFig, solid: solidFig, cubes: cubesFig, net: netFig, shape: shapeFig, lines: linesFig,
  pattern: patternFig, transform: transformFig, locate: locateFig, clock: clockFig, thermo: thermoFig, ruler: rulerFig, picto: pictoFig, barChart: barChartFig };

// ── Secondary school figures (plan Québec, secondaire 1 to 5) ──────────────
// Small function graphs to compare (A, B, C), step and periodic functions,
// probability tree, Venn diagram, target, scatter plot, quadrilaterals with
// their measures, parallel lines and a transversal, right triangle for
// trigonometry, half-plane, unit circle, vector, conics, weighted graph.
const ARROW_DEF = id => `<defs><marker id="${id}" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="${CYAN_EDGE}"/></marker></defs>`;
const PLOT_FN = {
  lin: (f, x) => f.a * x + f.b,
  quad: (f, x) => f.a * (x - f.h) ** 2 + f.k,
  exp: (f, x) => f.c * f.b ** x - 2.5,
  inv: (f, x) => (Math.abs(x) < 0.25 ? NaN : f.k / x),
  sqrt: (f, x) => (x < -3 ? NaN : 1.6 * Math.sqrt(x + 3) - 3),
  abs: (f, x) => Math.abs(x) - 2,
  log: (f, x) => (x <= -3.9 ? NaN : 1.3 * Math.log(x + 4) - 1.5),
};
function plotPath(f, X, Y, lo = -4, hi = 4) {
  let d = '', pen = false;
  for (let x = lo; x <= hi + 1e-9; x += 0.05) {
    const y = PLOT_FN[f.f](f, x);
    if (!Number.isFinite(y) || y > hi + 0.5 || y < lo - 0.5) { pen = false; continue; }
    d += `${pen ? 'L' : 'M'}${X(x).toFixed(1)},${Y(y).toFixed(1)}`;
    pen = true;
  }
  return d;
}
// { kind: 'plots', items: [fn, fn, fn] } — three small graphs labelled A, B, C
function plotsFig(f, fr) {
  const S = 66, gap = 10, W = 3 * S + 2 * gap + 8, H = S + 22;
  let b = '';
  f.items.forEach((fn, i) => {
    const ox = 4 + i * (S + gap), u = S / 8, X = x => ox + (x + 4) * u, Y = y => 2 + (4 - y) * u;
    b += `<rect x="${ox}" y="2" width="${S}" height="${S}" fill="${FILL}" stroke="${INK}" stroke-width="2"/>`
      + `<line x1="${ox}" y1="${Y(0)}" x2="${ox + S}" y2="${Y(0)}" stroke="#b9a27a" stroke-width="1.5"/><line x1="${X(0)}" y1="2" x2="${X(0)}" y2="${S + 2}" stroke="#b9a27a" stroke-width="1.5"/>`
      + `<path d="${plotPath(fn, X, Y)}" fill="none" stroke="#E67612" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
      + label(ox + S / 2, S + 19, 'ABC'[i], { size: 14, cyan: true });
  });
  return tallWrap(W, H, b, fr ? 'Trois graphiques' : 'Three graphs');
}
// Step function (parking): { kind: 'stepPlot', p, n }
function stepPlotFig(f, fr) {
  const W = 230, H = 110, left = 30, base = 92, top = 8, u = (W - left - 10) / f.n, v = (base - top) / (f.n * f.p);
  let b = `<line x1="${left}" y1="${base}" x2="${W - 4}" y2="${base}" stroke="${INK}" stroke-width="2.5"/><line x1="${left}" y1="${base}" x2="${left}" y2="${top - 2}" stroke="${INK}" stroke-width="2.5"/>`;
  for (let i = 0; i < f.n; i++) {
    const y = base - (i + 1) * f.p * v, x0 = left + i * u, x1 = left + (i + 1) * u;
    b += `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="#E67612" stroke-width="3.5"/>`
      + `<circle cx="${x0}" cy="${y}" r="3.5" fill="${FILL}" stroke="#E67612" stroke-width="2"/><circle cx="${x1}" cy="${y}" r="3.5" fill="#E67612"/>`
      + label(x1, base + 13, String(i + 1), { size: 10 }) + label(left - 4, y + 4, String((i + 1) * f.p), { size: 10, anchor: 'end' });
  }
  b += label(W - 6, base - 5, 'h', { size: 11, anchor: 'end' }) + label(left + 4, top + 4, '$', { size: 11, anchor: 'start' });
  return tallWrap(W, H, b, fr ? 'Fonction en escalier' : 'Step function');
}
// Periodic function: { kind: 'periodic', p }
function periodicFig(f, fr) {
  const W = 240, H = 90, left = 14, base = 70, n = 12, u = (W - left - 8) / n;
  let b = `<line x1="${left}" y1="${base}" x2="${W - 4}" y2="${base}" stroke="${INK}" stroke-width="2"/><line x1="${left}" y1="${base}" x2="${left}" y2="6" stroke="${INK}" stroke-width="2"/>`;
  for (let i = 0; i <= n; i++) b += `<line x1="${left + i * u}" y1="${base}" x2="${left + i * u}" y2="${base + 4}" stroke="${INK}" stroke-width="1.5"/>` + (i % (f.p >= 4 ? 2 : 1) === 0 ? label(left + i * u, base + 15, String(i), { size: 10 }) : '');
  let d = '';
  for (let x = 0; x <= n + 1e-9; x += 0.05) { const ph = (x % f.p) / f.p; const y = ph < 0.5 ? ph * 2 : 2 - ph * 2; d += `${d ? 'L' : 'M'}${(left + x * u).toFixed(1)},${(base - 8 - y * 48).toFixed(1)}`; }
  return tallWrap(W, H, b + `<path d="${d}" fill="none" stroke="#E67612" stroke-width="3" stroke-linejoin="round"/>`, fr ? 'Fonction périodique' : 'Periodic function');
}
// Tree: { kind: 'tree', levels: [['P','F'], ['P','F'], ...] }
function treeFig(f, fr) {
  const leaves = f.levels.reduce((s, l) => s * l.length, 1), W = 60 + f.levels.length * 56, H = Math.max(60, leaves * 12 + 8);
  let b = '';
  const draw = (lvl, x, y, span) => {
    if (lvl >= f.levels.length) return;
    const kids = f.levels[lvl], step = span / kids.length;
    kids.forEach((k, i) => {
      const ny = y - span / 2 + step * (i + 0.5), nx = x + 56;
      b += `<line x1="${x + 4}" y1="${y.toFixed(1)}" x2="${nx - 10}" y2="${ny.toFixed(1)}" stroke="${INK}" stroke-width="1.5"/>` + label(nx - 2, ny + 4, k, { size: 11, anchor: 'start' });
      draw(lvl + 1, nx + 12, ny, step);
    });
  };
  b += `<circle cx="10" cy="${H / 2}" r="4" fill="${INK}"/>`;
  draw(0, 10, H / 2, H - 6);
  return tallWrap(W, H, b, fr ? 'Arbre des possibles' : 'Tree diagram');
}
// Venn: { kind: 'venn', a, ab, b, out, A, B }
function vennFig(f, fr) {
  const W = 230, H = 104;
  return tallWrap(W, H, `<rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="6" fill="#fffaf0" stroke="${INK}" stroke-width="2"/>`
    + `<circle cx="88" cy="56" r="38" fill="rgba(229,38,43,.25)" stroke="${INK}" stroke-width="2.5"/><circle cx="142" cy="56" r="38" fill="rgba(29,127,224,.25)" stroke="${INK}" stroke-width="2.5"/>`
    + label(72, 61, String(f.a), { size: 15 }) + label(115, 61, String(f.ab), { size: 15, cyan: true }) + label(158, 61, String(f.b), { size: 15 })
    + label(62, 16, f.A, { size: 11 }) + label(168, 16, f.B, { size: 11 }) + label(W - 16, H - 12, String(f.out), { size: 13, anchor: 'end' }), fr ? 'Diagramme de Venn' : 'Venn diagram');
}
// Target: { kind: 'target', r, R }
function targetFig(f, fr) {
  const c = 48, k = 44 / f.R;
  return tallWrap(96, 96, `<circle cx="${c}" cy="${c}" r="44" fill="${FILL}" stroke="${INK}" stroke-width="3"/><circle cx="${c}" cy="${c}" r="${f.r * k}" fill="#1d7fe0" stroke="${INK}" stroke-width="2.5"/>`
    + `<line x1="${c}" y1="${c}" x2="${c + 44}" y2="${c}" stroke="${INK}" stroke-width="1.5" stroke-dasharray="3 2"/>` + label(c + 30, c - 4, String(f.R), { size: 11 }), fr ? 'Cible' : 'Target');
}
// Scatter plot: { kind: 'scatter', pts: [[x, y]...] } on 0..10
function scatterFig(f, fr) {
  const W = 200, H = 110, left = 16, base = 98, u = (W - left - 8) / 10, v = (base - 6) / 10;
  let b = `<line x1="${left}" y1="${base}" x2="${W - 4}" y2="${base}" stroke="${INK}" stroke-width="2.5"/><line x1="${left}" y1="${base}" x2="${left}" y2="4" stroke="${INK}" stroke-width="2.5"/>`;
  for (const [x, y] of f.pts) b += `<circle cx="${(left + x * u).toFixed(1)}" cy="${(base - y * v).toFixed(1)}" r="4" fill="#E67612" stroke="${INK}" stroke-width="1.5"/>`;
  return tallWrap(W, H, b, fr ? 'Nuage de points' : 'Scatter plot');
}
// Quadrilaterals with measures: { kind: 'quadM', s: 'trap' | 'rhombus' | 'para', ... , u }
function quadMFig(f, fr) {
  const W = 240, H = 104;
  let b;
  if (f.s === 'trap') {
    b = poly([[40, 86], [200, 86], [160, 24], [90, 24]], FILL) + `<line x1="110" y1="24" x2="110" y2="86" stroke="${CYAN_EDGE}" stroke-width="2" stroke-dasharray="5 4"/>`
      + label(120, 101, `${f.B} ${f.u}`) + label(125, 17, `${f.b} ${f.u}`) + label(106, 60, `${f.h} ${f.u}`, { anchor: 'end', size: 13 });
  } else if (f.s === 'rhombus') {
    b = poly([[120, 8], [190, 52], [120, 96], [50, 52]], FILL) + `<line x1="50" y1="52" x2="190" y2="52" stroke="${CYAN_EDGE}" stroke-width="2" stroke-dasharray="5 4"/><line x1="120" y1="8" x2="120" y2="96" stroke="${CYAN_EDGE}" stroke-width="2" stroke-dasharray="5 4"/>`
      + label(158, 47, `${f.D} ${f.u}`, { size: 13 }) + label(125, 80, `${f.d} ${f.u}`, { anchor: 'start', size: 13 });
  } else {
    b = poly([[30, 86], [170, 86], [210, 24], [70, 24]], FILL) + `<line x1="70" y1="24" x2="70" y2="86" stroke="${CYAN_EDGE}" stroke-width="2" stroke-dasharray="5 4"/>`
      + label(100, 101, `${f.b} ${f.u}`) + label(66, 60, `${f.h} ${f.u}`, { anchor: 'end', size: 13 }) + label(196, 60, `${f.side} ${f.u}`, { anchor: 'start', size: 13 });
  }
  return tallWrap(W, H, b, fr ? 'Quadrilatère' : 'Quadrilateral');
}
// Two parallel lines cut by a transversal: { kind: 'parallels', g, a, deg, show }
function parallelsFig(f, fr) {
  const W = 240, H = 110, ys = [32, 80], deg = f.deg || 60, t = (deg * Math.PI) / 180;
  const cx = y => 120 + (56 - y) / Math.tan(t);
  let b = ys.map(y => `<line x1="10" y1="${y}" x2="${W - 10}" y2="${y}" stroke="#e5262b" stroke-width="3"/>`).join('');
  const x0 = cx(104), x1 = cx(6);
  b += `<line x1="${x0.toFixed(1)}" y1="104" x2="${x1.toFixed(1)}" y2="6" stroke="${INK}" stroke-width="3"/>`;
  const sector = k => [[0, deg], [deg, 180], [180, 180 + deg], [180 + deg, 360]][[1, 0, 2, 3][k]];
  const mark = (p, txt, cyan) => {
    const y = ys[p < 4 ? 0 : 1], x = cx(y), [s0, s1] = sector(p % 4), r = 13, rad = d => (d * Math.PI) / 180;
    const P = (d, rr) => [x + rr * Math.cos(rad(d)), y - rr * Math.sin(rad(d))];
    const [ax, ay] = P(s0, r), [bx, by] = P(s1, r), mid = (s0 + s1) / 2, [lx, ly] = P(mid, 26);
    return `<path d="M${ax.toFixed(1)},${ay.toFixed(1)} A${r},${r} 0 0 0 ${bx.toFixed(1)},${by.toFixed(1)}" fill="none" stroke="${cyan ? CYAN_EDGE : INK}" stroke-width="3"/>` + (txt ? label(lx, ly + 4, txt, { size: 12, cyan }) : '');
  };
  const valOf = p => ([1, 2].includes(p % 4) ? deg : 180 - deg);
  b += mark(f.g, f.show ? `${valOf(f.g)}°` : '', false) + mark(f.a, f.show ? '?' : '', true);
  return tallWrap(W, H, b, fr ? 'Droites parallèles et sécante' : 'Parallel lines and a transversal');
}
// Right triangle for trigonometry: { kind: 'trigTri', o, a, h } (angle A bottom left)
function trigTriFig(f, fr) {
  const W = 240, H = 104, ratio = f.o / f.a;
  let bw = 140, oh = bw * ratio; if (oh > 76) { oh = 76; bw = oh / ratio; }
  const x0 = (W - bw) / 2 - 10, yb = 92;
  return tallWrap(W, H, poly([[x0, yb], [x0 + bw, yb], [x0 + bw, yb - oh]], FILL) + `<rect x="${x0 + bw - 11}" y="${yb - 11}" width="11" height="11" fill="none" stroke="${INK}" stroke-width="2"/>`
    + `<path d="M${x0 + 22},${yb} A22,22 0 0 0 ${(x0 + 22 * Math.cos(Math.atan(ratio))).toFixed(1)},${(yb - 22 * Math.sin(Math.atan(ratio))).toFixed(1)}" fill="none" stroke="${CYAN_EDGE}" stroke-width="2.5"/>`
    + label(x0 + 30, yb - 6, 'A', { size: 13, cyan: true }) + label(x0 + bw / 2, yb + 13, String(f.a), { size: 13 }) + label(x0 + bw + 6, yb - oh / 2 + 4, String(f.o), { size: 13, anchor: 'start' })
    + label(x0 + bw / 2 - 8, yb - oh / 2 - 6, String(f.h), { size: 13, anchor: 'end' }), fr ? 'Triangle rectangle' : 'Right triangle');
}
// Half-plane on a grid −5..5: { kind: 'halfplane', a, b, above, strict }
function halfplaneFig(f, fr) {
  const N = 5, u = 12, pad = 8, size = 2 * N * u + 2 * pad, X = x => pad + (x + N) * u, Y = y => pad + (N - y) * u;
  let b = `<defs><clipPath id="hpc"><rect x="${X(-N)}" y="${Y(N)}" width="${2 * N * u}" height="${2 * N * u}"/></clipPath></defs>`;
  for (let v = -N; v <= N; v++) b += `<line x1="${X(v)}" y1="${Y(-N)}" x2="${X(v)}" y2="${Y(N)}" stroke="#d9c49a" stroke-width="1"/><line x1="${X(-N)}" y1="${Y(v)}" x2="${X(N)}" y2="${Y(v)}" stroke="#d9c49a" stroke-width="1"/>`;
  const yl = x => f.a * x + f.b, edge = f.above ? 40 : -40;
  b += `<polygon clip-path="url(#hpc)" points="${X(-N)},${Y(yl(-N))} ${X(N)},${Y(yl(N))} ${X(N)},${Y(edge)} ${X(-N)},${Y(edge)}" fill="rgba(30,200,255,.3)"/>`;
  b += `<line x1="${X(-N)}" y1="${Y(0)}" x2="${X(N)}" y2="${Y(0)}" stroke="${INK}" stroke-width="2"/><line x1="${X(0)}" y1="${Y(-N)}" x2="${X(0)}" y2="${Y(N)}" stroke="${INK}" stroke-width="2"/>`;
  b += `<line clip-path="url(#hpc)" x1="${X(-N)}" y1="${Y(yl(-N))}" x2="${X(N)}" y2="${Y(yl(N))}" stroke="#E67612" stroke-width="3" ${f.strict ? 'stroke-dasharray="6 4"' : ''}/>`;
  return `<svg class="qfig-svg qfig-loc" viewBox="0 0 ${size} ${size}" role="img" aria-label="${fr ? 'Demi-plan' : 'Half-plane'}">${b}</svg>`;
}
// Unit circle with a point: { kind: 'unitCircle', deg }
function unitCircleFig(f, fr) {
  const S = 104, c = S / 2, r = 40, t = (f.deg * Math.PI) / 180, px = c + r * Math.cos(t), py = c - r * Math.sin(t);
  return tallWrap(S, S, `<line x1="4" y1="${c}" x2="${S - 4}" y2="${c}" stroke="${INK}" stroke-width="2"/><line x1="${c}" y1="4" x2="${c}" y2="${S - 4}" stroke="${INK}" stroke-width="2"/>`
    + `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${INK}" stroke-width="2.5"/>`
    + `<line x1="${c}" y1="${c}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="${CYAN_EDGE}" stroke-width="2.5"/>`
    + `<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${px.toFixed(1)}" y2="${c}" stroke="#E67612" stroke-width="2" stroke-dasharray="3 2"/>`
    + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="${CYAN}" stroke="${CYAN_EDGE}" stroke-width="2"/>` + label(c + r + 3, c + 13, '1', { size: 10 }), fr ? 'Cercle trigonométrique' : 'Unit circle');
}
// Vector AB on a grid: { kind: 'vec', x1, y1, x2, y2 }
function vecFig(f, fr) {
  const N = 5, u = 12, pad = 8, size = 2 * N * u + 2 * pad, X = x => pad + (x + N) * u, Y = y => pad + (N - y) * u;
  let b = ARROW_DEF('vah');
  for (let v = -N; v <= N; v++) b += `<line x1="${X(v)}" y1="${Y(-N)}" x2="${X(v)}" y2="${Y(N)}" stroke="#d9c49a" stroke-width="1"/><line x1="${X(-N)}" y1="${Y(v)}" x2="${X(N)}" y2="${Y(v)}" stroke="#d9c49a" stroke-width="1"/>`;
  b += `<line x1="${X(-N)}" y1="${Y(0)}" x2="${X(N)}" y2="${Y(0)}" stroke="${INK}" stroke-width="2"/><line x1="${X(0)}" y1="${Y(-N)}" x2="${X(0)}" y2="${Y(N)}" stroke="${INK}" stroke-width="2"/>`
    + `<line x1="${X(f.x1)}" y1="${Y(f.y1)}" x2="${X(f.x2)}" y2="${Y(f.y2)}" stroke="${CYAN_EDGE}" stroke-width="3" marker-end="url(#vah)"/>`
    + `<circle cx="${X(f.x1)}" cy="${Y(f.y1)}" r="3.5" fill="${INK}"/>` + label(X(f.x1) - 6, Y(f.y1) + 13, 'A', { size: 11 }) + label(X(f.x2) + 7, Y(f.y2) - 4, 'B', { size: 11 });
  return `<svg class="qfig-svg qfig-loc" viewBox="0 0 ${size} ${size}" role="img" aria-label="${fr ? 'Vecteur' : 'Vector'}">${b}</svg>`;
}
// Conics: { kind: 'conic', c: 0 circle | 1 ellipse | 2 hyperbola | 3 parabola, a, b }
function conicFig(f, fr) {
  const S = 104, c = S / 2, u = 7;
  let b = `<line x1="4" y1="${c}" x2="${S - 4}" y2="${c}" stroke="${INK}" stroke-width="2"/><line x1="${c}" y1="4" x2="${c}" y2="${S - 4}" stroke="${INK}" stroke-width="2"/>`;
  const st = `fill="none" stroke="#E67612" stroke-width="3"`;
  if (f.c === 0) b += `<circle cx="${c}" cy="${c}" r="${f.a * u}" ${st}/>`;
  else if (f.c === 1) b += `<ellipse cx="${c}" cy="${c}" rx="${f.a * u}" ry="${f.b * u}" ${st}/>`;
  else if (f.c === 2) {
    let d1 = '', d2 = '';
    for (let y = -6; y <= 6.001; y += 0.2) { const x = f.a * Math.sqrt(1 + (y * y) / (f.b * f.b)); d1 += `${d1 ? 'L' : 'M'}${(c + x * u).toFixed(1)},${(c - y * u).toFixed(1)}`; d2 += `${d2 ? 'L' : 'M'}${(c - x * u).toFixed(1)},${(c - y * u).toFixed(1)}`; }
    b += `<path d="${d1}" ${st}/><path d="${d2}" ${st}/>`;
  } else {
    let d = ''; for (let x = -6; x <= 6.001; x += 0.2) { const y = (x * x) / 4; if (y > 7) continue; d += `${d ? 'L' : 'M'}${(c + x * u).toFixed(1)},${(c - y * u).toFixed(1)}`; }
    b += `<path d="${d}" ${st}/>`;
  }
  return tallWrap(S, S, `<defs><clipPath id="cc"><rect x="2" y="2" width="${S - 4}" height="${S - 4}"/></clipPath></defs><g clip-path="url(#cc)">${b}</g>`, fr ? 'Conique' : 'Conic');
}
// Weighted graph: { kind: 'network', g: { p: {A: [x, y]...}, e: [['A','B']...] }, w: [weights] | null }
function networkFig(f, fr) {
  const W = 222, H = 104;
  let b = '';
  f.g.e.forEach(([s, t], i) => {
    const [x1, y1] = f.g.p[s], [x2, y2] = f.g.p[t];
    b += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="2.5"/>`;
    if (f.w) b += `<rect x="${(x1 + x2) / 2 - 8}" y="${(y1 + y2) / 2 - 8}" width="16" height="15" rx="3" fill="#fffaf0"/>` + label((x1 + x2) / 2, (y1 + y2) / 2 + 4, String(f.w[i]), { size: 11, cyan: true });
  });
  for (const [k, [x, y]] of Object.entries(f.g.p)) b += `<circle cx="${x}" cy="${y}" r="10" fill="${FILL}" stroke="${INK}" stroke-width="2.5"/>` + label(x, y + 5, k, { size: 12 });
  return tallWrap(W, H, b, fr ? 'Graphe' : 'Graph');
}
const SECONDARY_FIGS = { plots: plotsFig, stepPlot: stepPlotFig, periodic: periodicFig, tree: treeFig, venn: vennFig, target: targetFig, scatter: scatterFig, quadM: quadMFig,
  parallels: parallelsFig, trigTri: trigTriFig, halfplane: halfplaneFig, unitCircle: unitCircleFig, vec: vecFig, conic: conicFig, network: networkFig };
