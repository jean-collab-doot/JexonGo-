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

export function figureSvg(fig, fr = true) {
  if (fig?.kind === 'marbles') return marbles(fig, fr);
  if (!fig) return '';
  if (fig.kind === 'numberline') return numberLine(fig, fr);
  if (fig.kind === 'bars') return bars(fig, fr);
  return '';
}
