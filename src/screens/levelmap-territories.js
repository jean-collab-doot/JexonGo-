// Backdrop for the level map: a canvas (radar grid, "+" marks and optional
// territory artwork, painted with a fisheye lens by levelmap-fisheye.js) plus
// the dotted route between level nodes. Everything is laid out in percentages
// of the map panel, so node positions are percentages.

// Positions of levels 1..10 (percent of the panel), laid out as a winding route.
export const NODE_POSITIONS = [
  [54, 88.5], [44, 73.5], [52, 57.5], [25.5, 53.5], [31.5, 35],
  [19, 20.5], [50.5, 18], [75.5, 27], [72, 48.5], [80, 65],
];

// Real-world spots on the Pacific artwork, in pixels of the 1103x1426 image:
// 1 south of New Zealand, 2 north of New Zealand, 3 Sydney, 4 Brisbane,
// 5 Port Moresby (Papua New Guinea), 6 Manila (Philippines), 7 Shanghai
// (China coast), 8 Tokyo (Japan), 9 Hawaii (Big Island), 10 Santiago (Chile).
const PACIFIC_PX = [
  [415, 1018], [453, 883], [327, 910], [352, 862], [303, 703],
  [172, 526], [168, 436], [288, 380], [642, 510], [1025, 835],
];
const PACIFIC_NODES = PACIFIC_PX.map(([x, y]) => [x / 1103 * 100, y / 1426 * 100]);

// Real-world spots on the Sahara artwork, in pixels of the 1774x887 image:
// 11 Western Sahara, 12 Casablanca, 13 Marrakesh, 14 Algiers, 15 Tamanrasset,
// 16 Tripoli, 17 Cairo, 18 Hurghada, 19 Alexandria, 20 Egyptian desert.
const SAHARA_PX = [
  [140, 470], [400, 155], [480, 240], [665, 90], [700, 580],
  [935, 185], [1550, 390], [1650, 520], [1495, 220], [1420, 480],
];
const DESERT_NODES = SAHARA_PX.map(([x, y]) => [x / 1774 * 100, y / 887 * 100]);

// Real-world spots on the USA artwork, in pixels of the 1536x1024 image:
// 21 New York, 22 Washington D.C., 23 North Carolina, 24 South Carolina,
// 25 Miami, 26 Dallas, 27 San Diego, 28 Los Angeles, 29 San Francisco,
// 30 Seattle.
const USA_PX = [
  [1370, 415], [1320, 480], [1345, 545], [1300, 615], [1300, 940],
  [550, 730], [170, 600], [110, 545], [85, 410], [140, 95],
];
// (Real city spots, kept for reference; the map uses USA_PHONE_PX below.)

// Small phones held upright (user asked, 2026-12-24): the map is only about
// 390 x 260 px there, so the USA levels (packed on the coasts, 32 px) and the
// Antarctica levels are moved further inside the land, spread apart and drawn
// bigger. Same order of levels; computers and tablets keep the layout above.
export const compactMap = () => typeof window !== 'undefined'
  && !!window.matchMedia?.('(max-width: 600px) and (orientation: portrait)').matches;
// USA, same 1536x1024 pixels: 21 New York, 22 Washington, 23 North Carolina,
// 24 South Carolina, 25 Florida, 26 Texas, 27 San Diego, 28 Nevada,
// 29 California, 30 Seattle.
const USA_PHONE_PX = [
  [1290, 285], [1160, 430], [1290, 575], [1095, 690], [1265, 820],
  [690, 650], [330, 600], [490, 410], [250, 330], [310, 165],
];
const USA_PHONE_NODES = USA_PHONE_PX.map(([x, y]) => [x / 1536 * 100, y / 1024 * 100]);
// Antarctica, 1536x1024 pixels, levels 31-40 spread over the whole land.
const ARCTIC_PHONE_PX = [
  [700, 880], [500, 690], [830, 655], [1130, 720], [1215, 480],
  [930, 420], [610, 450], [720, 200], [1000, 170], [1235, 260],
];
const ARCTIC_PHONE_NODES = ARCTIC_PHONE_PX.map(([x, y]) => [x / 1536 * 100, y / 1024 * 100]);

// Two levels per planet, in pixels of the 1536x1024 image: 41-42 on the small
// cratered moon, 43-44 on the gas giant, 45-46 on the mid cratered moon,
// 47-48 on the swirled planet, 49-50 (boss) on the ringed planet.
const SPACE_PX = [
  [250, 756], [341, 795], [213, 203], [388, 278], [764, 199],
  [886, 251], [1234, 212], [1367, 269], [914, 693], [1000, 880],
];
const SPACE_NODES = SPACE_PX.map(([x, y]) => [x / 1536 * 100, y / 1024 * 100]);

export const nodePositions = biome => {
  if (biome === 'ocean') return PACIFIC_NODES;
  if (biome === 'desert') return DESERT_NODES;
  // Inside the country on every screen (user asked: no level on the very edge).
  if (biome === 'city') return USA_PHONE_NODES;
  if (biome === 'arctic' && compactMap()) return ARCTIC_PHONE_NODES;
  if (biome === 'space') return SPACE_NODES;
  return NODE_POSITIONS;
};

// Per-biome territory artwork (PNG drawn over the grid) and its width/height
// ratio, so the layout is known before the image has loaded.
const TERRITORY_ART = {
  ocean: {
    src: '/assets/Maps/Territory/Pacific.png',
    ratio: 1103 / 1426,
    // Nodes are packed tighter on this map, so size them from the board.
    // Nodes are pinned to real-world spots on the art, so on a portrait panel
    // (phones) they must stay glued to the art's own rectangle instead of the
    // "spread across the whole panel" fallback other biomes use.
    pinned: true,
  },
  desert: {
    src: '/assets/Maps/Territory/Sahara.png',
    ratio: 1774 / 887,
    pinned: true,
  },
  city: {
    src: '/assets/Maps/Territory/USA.png',
    ratio: 1536 / 1024,
    pinned: true,
  },
  // Pinned so the phone layout matches desktop exactly: the image is always
  // fitted whole and the nodes sit on it, instead of the "spread across the
  // whole panel" fallback used by biomes with no real-world node placement.
  arctic: { src: '/assets/Maps/Territory/Arctic.png', ratio: 1536 / 1024, pinned: true },
  space: {
    src: '/assets/Maps/Territory/Space.png',
    ratio: 1536 / 1024,
    // Same base formula as the USA map, scaled up on both phone and desktop
    // so the planets' two nodes each read clearly.
    pinned: true,
  },
};

// Major grid lines (percent of the board) and the "+" marks at their crossings.
export const MAJOR_X = [22, 51, 80];
export const MAJOR_Y = [12, 36.5, 59, 81.5];

export const territoryArt = biome => TERRITORY_ART[biome] || null;

// Every world's level icons have the same size (user asked, 2026-12-24),
// from the size of the map panel only: 58 px on a 390 px wide phone, 63 px on
// a laptop, at most 84 px on a tablet.
export function mapNodeSize(panelW, panelH) {
  return Math.round(Math.max(40, Math.min(panelW * 0.15, panelH * 0.10, 84)));
}

// With that one size, icons pinned to real cities can touch, or stick out of
// the map. Pushes touching icons apart and brings the ones too close to an
// edge back onto the map, each staying as near its own spot as it can.
// pts: percent of the board; returns percent of the board.
export function spreadNodes(pts, bw, bh, size) {
  if (!pts || !bw || !bh || !size) return pts;
  const boss = pts.length - 1;                      // the 10th level is the boss (bigger icon)
  const rad = i => size * (i === boss ? 1.22 : 1) / 2;
  const home = pts.map(([x, y]) => [x / 100 * bw, y / 100 * bh]);
  const p = home.map(a => a.slice());
  const GAP = Math.round(size * 0.08);
  for (let it = 0; it < 90; it++) {
    for (let i = 0; i < p.length; i++) {
      for (let j = i + 1; j < p.length; j++) {
        let dx = p[j][0] - p[i][0], dy = p[j][1] - p[i][1];
        let d = Math.hypot(dx, dy);
        const need = rad(i) + rad(j) + GAP;
        if (d >= need) continue;
        if (d < 0.01) { dx = j - i; dy = 1; d = Math.hypot(dx, dy); }   // same spot: split them
        const push = (need - d) / 2;
        p[i][0] -= dx / d * push; p[i][1] -= dy / d * push;
        p[j][0] += dx / d * push; p[j][1] += dy / d * push;
      }
    }
    for (let i = 0; i < p.length; i++) {
      // A light pull back toward its real spot, then kept on the map (room
      // above for the three stars).
      p[i][0] += (home[i][0] - p[i][0]) * 0.02;
      p[i][1] += (home[i][1] - p[i][1]) * 0.02;
      const r = rad(i);
      p[i][0] = Math.max(r + 2, Math.min(bw - r - 2, p[i][0]));
      p[i][1] = Math.max(r * 1.35, Math.min(bh - r - 2, p[i][1]));
    }
  }
  return p.map(([x, y]) => [x / bw * 100, y / bh * 100]);
}

// Where the artwork is drawn and where the level nodes live, in panel pixels.
// The artwork is never stretched or cropped: it is always fitted whole and
// centred. The nodes use that same rectangle so they stay on the map, except on
// a portrait panel (phones) with a wide artwork, where that rectangle would be
// too short to hold ten nodes - they then spread over the whole panel instead.
export function layoutBoard(W, H, ratio, pinned) {
  if (!ratio) ratio = 0.9;
  const ih = Math.min(H, W / ratio);
  const iw = ih * ratio;
  const art = { x: (W - iw) / 2, y: (H - ih) / 2, w: iw, h: ih };
  const tooShort = !pinned && W < H && ratio > 1 && ih < H * 0.7;
  return { art, board: tooShort ? { x: 0, y: 0, w: W, h: H } : art };
}

export function buildMapBackdrop(routePaths) {
  return `<canvas class="tmap-canvas" aria-hidden="true"></canvas>
  <div class="tmap-board">
    <svg class="tmap-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <g class="tmap-route">${routePaths}</g>
    </svg>
  </div>
  <div class="tmap-glass" aria-hidden="true"></div>`;
}

// Straight route segment between two consecutive level nodes.
export function routeSegment(positions, fromIdx, toIdx, reached) {
  const [x1, y1] = positions[fromIdx];
  const [x2, y2] = positions[toIdx];
  return `<path class="${reached ? 'reached' : 'ahead'}" d="M${x1} ${y1} L${x2} ${y2}"/>`;
}
