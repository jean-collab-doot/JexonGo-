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
