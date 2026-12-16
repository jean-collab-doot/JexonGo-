// 2.5D MAPS: one per level (game/background.js), in free flight and in the
// straight mode. They repeat in every direction.
// The files (assets/Maps/2_5d/<map>/, made from the art folders
// plans_2_5D of each biome):
//   sol.webp       the ground
//   details.webp   small details drawn right over the ground
//   ombres.webp    shadows, already computed
//   hauteurs.webp  height of each pixel, grey value / 17 = number of slices (0-15)
//   eau.webp       white = water
//   rivage.webp    shore band of the water (255 at the shore): the foam
//   (space maps: only sol and ombres, no volume and no water)
// and assets/Maps/2_5d/vagues/vagues_00-15.png, 256 x 256 waves shared by
// every map.
// The map is never prepared whole: it is cut in 256 x 256 chunks, and only
// the chunks around the screen are built (by a worker, which alone keeps the
// map's source pixels). The chunks that go far off the screen are freed;
// coming back builds them again. A tiny copy of the whole map (1/8) shows
// under a chunk for the moment it is not ready yet.
// Drawing order: the ground of the chunks with water, animated waves, the
// land of every chunk (clear on the water, so the waves only show there),
// the shore foam, then slices 1 to 15. Slice k holds the pixels whose height is at least k: the roof
// colour where height == k, else a wall colour (the object's mean colour over
// 7 x 7 pixels, darker low down). Slice k is drawn k pixels higher and spread
// a little from the screen centre (0.004 x k), so towers, trees and rocks
// have volume and lean as the map moves.
// The whole map is drawn MAP_ZOOM times bigger, as if the plane flew close
// to the ground. Its speed on screen does not change.

import { buildChunkData, SLICES, CHUNK, FOAM_FRAMES } from './map25d-build.js';

const ROOT = '/assets/Maps/2_5d/';
export const MAP_ZOOM = 1.5;   // map pixels -> screen pixels (1 = the picture's own size)
const LEAN = 0.004;            // spread from the screen centre, per slice
const WAVE_FRAMES = 16;
const WAVE_MS = 90;            // one wave picture
const WAVE_DRIFT = 0.006;      // px per ms the waves slide
const FOAM_MS = 1400;          // one roll of the shore foam

// Maps of each biome: levels first..first + 9. Each city level has its own
// city; arctic level 33 has none (the one of level 32).
const FIRST = { ocean: 1, desert: 11, city: 21, arctic: 31, space: 41 };
const PREFIX = { ocean: 'ocean', desert: 'desert', arctic: 'arctic', space: 'space' };
const CITY = ['new-york', 'washington', 'charlotte', 'charleston', 'miami', 'dallas', 'san-diego', 'los-angeles', 'san-francisco', 'seattle'];
const MISSING = { 33: 32 };

/** The map of a level, e.g. 'ocean-lv03'. */
export function map25dIdFor(biome, levelNum) {
  const b = FIRST[biome] ? biome : 'ocean';
  const first = FIRST[b];
  let n = Number.isInteger(levelNum) ? levelNum : first;
  if (n < first || n > first + 9) n = first + ((Math.max(1, n) - 1) % 10);
  n = MISSING[n] || n;
  const name = b === 'city' ? CITY[n - first] : PREFIX[b];
  return `${name}-lv${String(n).padStart(2, '0')}`;
}

let M = null;
let _loading = null, _loadingId = null, _token = 0;
let _waves = null;

function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`map25d: ${src}`));
    img.src = src;
  });
}

// The wave pictures, once for every map (as canvases: drawn as tiles,
// cheaper than a pattern fill).
function loadWaves() {
  if (!_waves) {
    _waves = Promise.all(Array.from({ length: WAVE_FRAMES }, (_, i) =>
      loadImg(`${ROOT}vagues/vagues_${String(i).padStart(2, '0')}.png`)))
      .then(imgs => imgs.map(img => {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
        return c;
      }))
      .catch(err => { _waves = null; throw err; });
  }
  return _waves;
}

function pixels(img) {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  return g.getImageData(0, 0, c.width, c.height).data;
}

export const map25dReady = () => !!M;

// Frees the map in use (its worker and its chunk pictures).
function dropMap() {
  if (!M) return;
  M.worker?.terminate();
  for (const c of M.chunks.values()) c.atlas?.close?.();
  M = null;
}

/** Downloads and prepares the map of the level (kept while the same map is
 * played again), and builds the chunks of the first view (cw x ch).
 * Resolves even if it fails: the game then keeps the biome picture. */
export function loadMap25d(biome, levelNum, cw = 800, ch = 600, isTouch = false) {
  const id = map25dIdFor(biome, levelNum);
  if (M && M.id === id) return Promise.resolve(true);
  if (_loading && _loadingId === id) return _loading;
  dropMap();
  const token = ++_token;
  const flat = biome === 'space';
  const base = `${ROOT}${id}/`;
  _loadingId = id;
  _loading = Promise.all([
    loadImg(base + 'sol.webp'), loadImg(base + 'ombres.webp'),
    ...(flat ? [] : [
      loadImg(base + 'details.webp'), loadImg(base + 'hauteurs.webp'),
      loadImg(base + 'eau.webp'), loadImg(base + 'rivage.webp'), loadWaves(),
    ]),
  ]).then(([sol, shadows, details, heightsImg, maskImg, shoreImg, waves]) => {
    if (token !== _token) return false;   // another level was asked for meanwhile
    const w = sol.naturalWidth, h = sol.naturalHeight;
    // The source pixels, read once, then given to the worker (not kept here).
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(sol, 0, 0);
    if (details) g.drawImage(details, 0, 0);
    const src = { w, h, sol: g.getImageData(0, 0, w, h).data, shadow: pixels(shadows) };
    // The tiny copy of the whole map (1/8), with its shadows.
    g.drawImage(shadows, 0, 0);
    const small = document.createElement('canvas');
    small.width = Math.ceil(w / 8); small.height = Math.ceil(h / 8);
    const sg = small.getContext('2d', { alpha: false });
    sg.imageSmoothingEnabled = true;
    sg.drawImage(c, 0, 0, small.width, small.height);
    c.width = c.height = 1;   // frees the big canvas now
    if (!flat) {
      const hv = pixels(heightsImg), mv = pixels(maskImg), sv = pixels(shoreImg);
      src.heights = new Uint8Array(w * h);
      src.water = new Uint8Array(w * h);
      src.rivage = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) {
        src.heights[i] = Math.min(SLICES, Math.round(hv[i * 4] / 17));
        if (mv[i * 4] > 127) { src.water[i] = 1; src.rivage[i] = sv[i * 4]; }
      }
    }
    M = {
      id, w, h, flat, small, waves: waves || null, src: null,
      cols: Math.ceil(w / CHUNK), rows: Math.ceil(h / CHUNK),
      chunks: new Map(), pending: new Set(), worker: null, onChunk: null,
      // Chunks kept at least (more when the screen needs more, drawMap25d).
      minChunks: isTouch ? 16 : 30, maxChunks: isTouch ? 16 : 30,
    };
    if (!startWorker(src)) M.src = src;   // no worker: built here, a few per frame
    // The chunks of the first view, before the game starts (2.5 s at most).
    return prepareView(cw, ch, 0, 0);
  }).catch(err => {
    console.warn(err);
    return false;
  }).finally(() => {
    if (token === _token) { _loading = null; _loadingId = null; }
  });
  return _loading;
}

function prepareView(cw, ch, ox, oy) {
  return new Promise(resolve => {
    const done = () => { if (M) M.onChunk = null; resolve(true); };
    const check = () => {
      if (!M) { done(); return; }
      const z = zoomFor(cw);
      const [x, y] = corner(cw, ch, ox, oy, z);
      const list = viewChunks(cw, ch, x, y, 0, z);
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
  const chunk = { slices: data.slices || [], foam: data.foam || null, land: data.land, ground: data.ground || null, atlas: null };
  if (data.bitmap) { chunk.atlas = data.bitmap; return chunk; }
  const c = document.createElement('canvas');
  c.width = data.width; c.height = data.height;
  c.getContext('2d').putImageData(new ImageData(data.pixels, data.width, data.height), 0, 0);
  chunk.atlas = c;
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

// The worker gets the source pixels (moved, not copied: the page keeps
// none). False when there is no worker (the page builds the chunks).
function startWorker(src) {
  if (typeof Worker === 'undefined') return false;
  let wk;
  try {
    wk = new Worker(new URL('./map25d-worker.js', import.meta.url), { type: 'module' });
  } catch (_) { return false; }
  wk.onmessage = (e) => {
    if (!M || M.worker !== wk) { e.data.data?.bitmap?.close?.(); return; }
    storeChunk(e.data.key, chunkFromData(e.data.data));
    M.onChunk?.();
  };
  // The worker broke (very old browser): the biome picture again.
  wk.onerror = () => { if (M && M.worker === wk) dropMap(); };
  const moved = [src.sol, src.shadow, src.heights, src.water, src.rivage].filter(Boolean).map(a => a.buffer);
  try { wk.postMessage({ type: 'init', src }, moved); }
  catch (_) { wk.terminate(); return false; }
  M.worker = wk;
  return true;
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
  if (budget.n <= 0 || !M.src) return null;
  budget.n--;
  storeChunk(key, chunkFromData(buildChunkData(M.src, cx, cy)));
  return M.chunks.get(key);
}

// Map pixels -> screen pixels (bigger on very large screens).
const zoomFor = (cw) => MAP_ZOOM * Math.max(1, Math.round(cw / 1600));

// Where the map's corner is on the screen: offset (0, 0) = the map's centre
// in the middle of the screen.
function corner(cw, ch, ox, oy, z) {
  return [Math.round(ox + (cw - M.w * z) / 2), Math.round(oy + (ch - M.h * z) / 2)];
}

// Draws a whole-map picture repeated to cover the screen.
function tiled(ctx, img, ox, oy, z, cw, ch) {
  const W = M.w * z, H = M.h * z;
  const x0 = ((ox % W) + W) % W - W, y0 = ((oy % H) + H) % H - H;
  for (let y = y0; y < ch; y += H) for (let x = x0; x < cw; x += W) ctx.drawImage(img, x, y, W, H);
}

// Waves over the whole screen (the land covers them right after).
function drawWaves(ctx, ox, oy, z, cw, ch, now) {
  const tile = M.waves[Math.floor(now / WAVE_MS) % M.waves.length];
  const drift = now * WAVE_DRIFT;
  const T = tile.width * z, TH = tile.height * z;
  const tx = Math.round(ox + drift), ty = Math.round(oy + drift * 0.5);
  const x0 = ((tx % T) + T) % T - T, y0 = ((ty % TH) + TH) % TH - TH;
  for (let y = y0; y < ch; y += TH) for (let x = x0; x < cw; x += T) ctx.drawImage(tile, x, y, T, TH);
}

// Chunks on screen (a little more for the lean, plus `more`), by their
// place in the repeated map, the closest to the middle first. ox, oy: the
// map's corner on the screen.
function viewChunks(cw, ch, ox, oy, more, z) {
  const span = CHUNK * z;
  const pad = SLICES * z + Math.max(cw, ch) * LEAN * SLICES * 0.5 + more;
  const list = [];
  const W = M.w * z, H = M.h * z;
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

/** Draws the map. ox, oy: how far the map has moved on the screen (0, 0 =
 * its centre in the middle of the screen; it repeats). lite: slow device
 * (fewer new chunks per frame without a worker). */
export function drawMap25d(ctx, cw, ch, ox, oy, now, lite = false) {
  if (!M) return false;
  const z = zoomFor(cw);
  [ox, oy] = corner(cw, ch, ox, oy, z);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  // Under a chunk not ready yet: the tiny copy of the map.
  tiled(ctx, M.small, ox, oy, z, cw, ch);
  const span = CHUNK * z;
  const budget = { n: lite ? 1 : 2 };
  // The chunks a little past the screen are asked for ahead of time; the
  // ones farther away are freed first (never one the screen needs).
  const ahead = viewChunks(cw, ch, ox, oy, span, z);
  M.maxChunks = Math.max(M.minChunks, Math.ceil(ahead.length * 1.3));
  for (const c of ahead) getChunk(c.cx, c.cy, budget, false);
  const list = viewChunks(cw, ch, ox, oy, 0, z);
  for (const c of list) c.chunk = getChunk(c.cx, c.cy, budget);
  const piece = (c, p) => ctx.drawImage(c.chunk.atlas, 0, p.sy, p.w, p.h, c.px, c.py, p.w * z, p.h * z);
  if (!M.flat) {
    for (const c of list) if (c.chunk?.ground) piece(c, c.chunk.ground);
    drawWaves(ctx, ox, oy, z, cw, ch, now);
  }
  for (const c of list) if (c.chunk?.land) piece(c, c.chunk.land);
  if (M.flat) { ctx.restore(); return true; }
  // The shore foam (half-size pictures, drawn twice as big).
  const frame = Math.floor((now % FOAM_MS) / FOAM_MS * FOAM_FRAMES);
  const z2 = z * 2;
  for (const c of list) {
    const f = c.chunk?.foam;
    if (!f) continue;
    ctx.drawImage(c.chunk.atlas, 0, f.sy + frame * f.h, f.w, f.h, c.px + f.x * z2, c.py + f.y * z2, f.w * z2, f.h * z2);
  }
  const mx = cw / 2, my = ch / 2;
  for (let k = 1; k <= SLICES; k++) {
    const sk = 1 + LEAN * k;
    ctx.save();
    ctx.translate(mx * (1 - sk), my * (1 - sk) - k * z);
    ctx.scale(sk, sk);
    for (const c of list) {
      const sl = c.chunk?.slices[k];
      if (!sl) continue;
      ctx.drawImage(c.chunk.atlas, 0, sl.sy, sl.w, sl.h, c.px + sl.x * z, c.py + sl.y * z, sl.w * z, sl.h * z);
    }
    ctx.restore();
  }
  ctx.restore();
  return true;
}
