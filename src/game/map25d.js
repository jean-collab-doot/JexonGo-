// 2.5D CITY MAP (free flight). New York, level 21 art, used for now by every
// free-flight game (game/background.js). It repeats in every direction.
// The files (assets/Maps/JexonGo_Map_Ville/ny_2_5d):
//   sol.webp       the ground (2187 x 1653)
//   hauteurs.png   height of each pixel, grey value / 17 = number of slices (0-15)
//   ombres.png     shadows, already computed
//   eau_masque.png white = water
//   vagues_0-7     256 x 256 animated waves (8 frames)
// Drawing order: ground + shadows, animated waves, the land again on top
// (so the waves only show on the water), then slices 1 to 15. Slice k holds the pixels whose height is at
// least k: the roof colour where height == k, else a wall colour (the
// object's mean colour over 7 x 7 pixels, darker low down). Slice k is
// drawn k pixels higher and spread a little from the screen centre
// (0.004 x k), so towers and trees have volume and lean as the map moves.
// The slices are built in 256 x 256 chunks, only for the chunks seen, and
// the last ones used are kept (never 15 full-size pictures: too much memory
// on a phone). Slow devices build fewer chunks per frame.

import { buildChunkData, SLICES, CHUNK } from './map25d-build.js';

const BASE = '/assets/Maps/JexonGo_Map_Ville/ny_2_5d/';
const LEAN = 0.004;          // spread from the screen centre, per slice
const WAVE_MS = 120;         // one wave picture
const WAVE_DRIFT = 0.006;    // px per ms the waves slide

let M = null;
let _loading = null;

function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`map25d: ${src}`));
    img.src = src;
  });
}

function pixels(img) {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  return g.getImageData(0, 0, c.width, c.height).data;
}

export const map25dReady = () => !!M;

/** Downloads and prepares the map (once), and builds the chunks of the
 * first view (cw x ch). Resolves even if it fails: the game then keeps the
 * biome picture. */
export function loadMap25d(cw = 800, ch = 600, isTouch = false) {
  if (M) return Promise.resolve(true);
  if (_loading) return _loading;
  _loading = Promise.all([
    loadImg(BASE + 'sol.webp'), loadImg(BASE + 'ombres.png'), loadImg(BASE + 'hauteurs.png'),
    loadImg(BASE + 'eau_masque.png'),
    ...Array.from({ length: 8 }, (_, i) => loadImg(`${BASE}vagues_${i}.png`)),
  ]).then(([sol, shadows, heightsImg, maskImg, ...waves]) => {
    const w = sol.naturalWidth, h = sol.naturalHeight;
    const solData = pixels(sol);
    const hv = pixels(heightsImg);
    const heights = new Uint8Array(w * h);
    for (let i = 0; i < heights.length; i++) heights[i] = Math.min(SLICES, Math.round(hv[i * 4] / 17));
    // The ground with its shadows, drawn crisp every frame; and the same
    // without the water ("land", clear where the mask is white): ground,
    // then the waves over the whole screen, then the land on top = waves
    // only on the water, without a costly mask every frame. (The shadows
    // lie under the waves on the water: the same look.)
    const ground = document.createElement('canvas');
    ground.width = w; ground.height = h;
    const gg = ground.getContext('2d', { alpha: false, willReadFrequently: true });
    gg.drawImage(sol, 0, 0);
    gg.drawImage(shadows, 0, 0);
    const mv = pixels(maskImg);
    const ld = gg.getImageData(0, 0, w, h);
    for (let i = 0; i < w * h; i++) if (mv[i * 4] > 127) ld.data[i * 4 + 3] = 0;
    const land = document.createElement('canvas');
    land.width = w; land.height = h;
    land.getContext('2d').putImageData(ld, 0, 0);
    M = {
      w, h, ground, land, waves, solData, heights,
      cols: Math.ceil(w / CHUNK), rows: Math.ceil(h / CHUNK),
      chunks: new Map(), patterns: [],   // patterns: the wave pictures as canvases
      pending: new Set(), worker: null, onChunk: null,
      // Phones keep fewer chunks (the map has 9 x 7 = 63).
      maxChunks: isTouch ? 40 : 63,
    };
    startWorker();
    // The chunks of the first view, before the game starts (2.5 s at most).
    return prepareView(cw, ch, 0, 0);
  }).catch(err => { console.warn(err); _loading = null; return false; });
  return _loading;
}

function prepareView(cw, ch, ox, oy) {
  return new Promise(resolve => {
    const done = () => { M.onChunk = null; resolve(true); };
    const check = () => {
      const list = viewChunks(cw, ch, ox, oy, 0);
      const budget = { n: 99 };
      if (list.every(c => getChunk(c.cx, c.cy, budget))) done();
    };
    M.onChunk = check;
    setTimeout(done, 2500);
    check();
  });
}

// ── Chunks: built by the worker (or here if there is none) ─────────────────
function chunkFromData(data) {
  const chunk = { slices: [], atlas: null };
  if (!data) return chunk;
  if (data.bitmap) { chunk.atlas = data.bitmap; chunk.slices = data.slices; return chunk; }
  const c = document.createElement('canvas');
  c.width = data.width; c.height = data.height;
  c.getContext('2d').putImageData(new ImageData(data.pixels, data.width, data.height), 0, 0);
  chunk.atlas = c;
  chunk.slices = data.slices;
  return chunk;
}

function storeChunk(key, chunk) {
  M.chunks.set(key, chunk);
  M.pending.delete(key);
  while (M.chunks.size > M.maxChunks) {
    const old = M.chunks.keys().next().value;
    M.chunks.get(old)?.atlas?.close?.();   // ImageBitmap: free it now
    M.chunks.delete(old);
  }
}

function startWorker() {
  try {
    const wk = new Worker(new URL('./map25d-worker.js', import.meta.url), { type: 'module' });
    wk.onmessage = (e) => {
      if (!M) return;
      storeChunk(e.data.key, chunkFromData(e.data.data));
      M.onChunk?.();
    };
    wk.onerror = () => { M.worker = null; M.pending.clear(); };
    // The worker gets its own copy of the map's colours and heights.
    wk.postMessage({ type: 'init', w: M.w, h: M.h, sol: M.solData, heights: M.heights });
    M.worker = wk;
  } catch (_) { M.worker = null; }
}

// Chunk (cx, cy) of the map, or null while it is being built.
function getChunk(cx, cy, budget, drawn = true) {
  const key = cy * M.cols + cx;
  const c = M.chunks.get(key);
  if (c) { if (drawn) { M.chunks.delete(key); M.chunks.set(key, c); } return c; }   // most recent last
  if (M.pending.has(key)) return null;
  if (M.worker) {
    if (M.pending.size >= 8) return null;
    M.pending.add(key);
    M.worker.postMessage({ type: 'build', key, cx, cy });
    return null;
  }
  if (budget.n <= 0) return null;
  budget.n--;
  storeChunk(key, chunkFromData(buildChunkData(M.w, M.h, M.solData, M.heights, cx, cy)));
  return M.chunks.get(key);
}

// Draws a whole-map picture repeated to cover the screen.
function tiled(ctx, img, ox, oy, s, cw, ch) {
  const W = M.w * s, H = M.h * s;
  const x0 = ((ox % W) + W) % W - W, y0 = ((oy % H) + H) % H - H;
  for (let y = y0; y < ch; y += H) for (let x = x0; x < cw; x += W) ctx.drawImage(img, x, y, W, H);
}

// Waves over the whole screen (the land covers them right after).
function drawWaves(ctx, ox, oy, s, cw, ch, now) {
  const frame = Math.floor(now / WAVE_MS) % M.waves.length;
  if (!M.patterns[frame]) {
    // Each wave picture once as a canvas (drawn as tiles, cheaper than a
    // pattern fill).
    const img = M.waves[frame];
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    M.patterns[frame] = c;
  }
  const tile = M.patterns[frame];
  const drift = now * WAVE_DRIFT;
  const T = tile.width * s, TH = tile.height * s;
  const tx = Math.round(ox + drift), ty = Math.round(oy + drift * 0.5);
  const x0 = ((tx % T) + T) % T - T, y0 = ((ty % TH) + TH) % TH - TH;
  for (let y = y0; y < ch; y += TH) for (let x = x0; x < cw; x += T) ctx.drawImage(tile, x, y, T, TH);
}

// Chunks on screen (a little more for the lean, plus `more`), by their
// place in the repeated map, the closest to the middle first.
function viewChunks(cw, ch, ox, oy, more) {
  const s = Math.max(1, Math.round(cw / 1600));
  const span = CHUNK * s;
  const pad = SLICES * s + Math.max(cw, ch) * LEAN * SLICES * 0.5 + more;
  const list = [];
  const W = M.w * s, H = M.h * s;
  // Each copy of the map that touches the screen, then its chunks that do.
  const tx0 = ((ox % W) + W) % W - W, ty0 = ((oy % H) + H) % H - H;
  for (let ty = ty0 - H; ty < ch + pad; ty += H) {
    if (ty + H < -pad) continue;
    for (let tx = tx0 - W; tx < cw + pad; tx += W) {
      if (tx + W < -pad) continue;
      for (let cy = 0; cy < M.rows; cy++) {
        const py = ty + cy * span;
        if (py > ch + pad || py + span < -pad) continue;
        for (let cx = 0; cx < M.cols; cx++) {
          const px = tx + cx * span;
          if (px > cw + pad || px + span < -pad) continue;
          list.push({ cx, cy, px, py });
        }
      }
    }
  }
  list.sort((a, b) => Math.abs(a.px + span / 2 - cw / 2) + Math.abs(a.py + span / 2 - ch / 2)
    - Math.abs(b.px + span / 2 - cw / 2) - Math.abs(b.py + span / 2 - ch / 2));
  return list;
}

/** Draws the map. ox, oy: where the map's corner is on the screen (it
 * repeats). lite: slow device (fewer new chunks per frame). */
export function drawMap25d(ctx, cw, ch, ox, oy, now, lite = false) {
  if (!M) return false;
  const s = Math.max(1, Math.round(cw / 1600));
  ox = Math.round(ox); oy = Math.round(oy);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  tiled(ctx, M.ground, ox, oy, s, cw, ch);
  drawWaves(ctx, ox, oy, s, cw, ch, now);
  tiled(ctx, M.land, ox, oy, s, cw, ch);
  const span = CHUNK * s;
  const budget = { n: lite ? 1 : 2 };
  // The chunks a little past the screen are asked for ahead of time.
  for (const c of viewChunks(cw, ch, ox, oy, span)) getChunk(c.cx, c.cy, budget, false);
  const list = viewChunks(cw, ch, ox, oy, 0);
  for (const c of list) c.chunk = getChunk(c.cx, c.cy, budget);
  const mx = cw / 2, my = ch / 2;
  for (let k = 1; k <= SLICES; k++) {
    const sk = 1 + LEAN * k;
    ctx.save();
    ctx.translate(mx * (1 - sk), my * (1 - sk) - k * s);
    ctx.scale(sk, sk);
    for (const c of list) {
      const sl = c.chunk?.slices[k];
      if (!sl) continue;
      ctx.drawImage(c.chunk.atlas, 0, sl.sy, sl.w, sl.h, c.px + sl.x * s, c.py + sl.y * s, sl.w * s, sl.h * s);
    }
    ctx.restore();
  }
  ctx.restore();
  return true;
}
