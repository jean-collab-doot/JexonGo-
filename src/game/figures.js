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

export function figureSvg(fig, fr = true) {
  if (!fig) return '';
  if (fig.kind === 'numberline') return numberLine(fig, fr);
  return '';
}
