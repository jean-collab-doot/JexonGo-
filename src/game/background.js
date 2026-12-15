// ── PARALLAX BACKGROUND ──────────────────────────────────────────────────────
import { getImage, biomeBgKey } from './sprites.js';
import { isTouchMobile } from '../utils/device.js';
import { map25dReady, drawMap25d } from './map25d.js';

function _bgSpeed() {
  if (isTouchMobile()) return 0.1;
  return 0.14;
}

let _layers      = [];
let _lastCanvasW = 0;
let _lastCanvasH = 0;
let _activeBiome   = 'ocean';
let _sy = 0;   // straight mode: how far the 2.5D map has scrolled down

function buildScaledLayer(layer, img, width) {
  const height = Math.max(1, Math.ceil(img.naturalHeight * (width / img.naturalWidth)));
  const chunkHeight = 1536;
  const sourceScale = img.naturalHeight / height;
  layer.surface = [];
  for (let y = 0; y < height; y += chunkHeight) {
    const h = Math.min(chunkHeight, height - y);
    const surface = document.createElement('canvas');
    surface.width = width;
    surface.height = h;
    const surfaceCtx = surface.getContext('2d', { alpha: false });
    surfaceCtx.imageSmoothingEnabled = false;
    surfaceCtx.drawImage(img, 0, y * sourceScale, img.naturalWidth, h * sourceScale, 0, 0, width, h);
    layer.surface.push({ canvas: surface, y });
  }
  layer.dh = height;
}

export function initBackground(biome, levelNum) {
  _activeBiome = biome || 'ocean';
  _layers = [{
    key: biomeBgKey(_activeBiome, levelNum),
    speed: _bgSpeed(),
    y: 0,
    positioned: false,
    dh: 0,
    surface: null,
  }];
  _lastCanvasW = 0;
  _lastCanvasH = 0;
  _sy = 0;
}

// ── Free flight (game/free-flight.js) ───────────────────────────────────────
// The level's 2.5D map (game/map25d.js) once loaded. Else: the map is repeated in every direction, every other copy mirrored, so its
// edges always meet themselves: no visible cut. Drawn at a whole-number
// scale without smoothing (crisp pixels), from one cached copy.
let _free = false;
let _fx = 0, _fy = 0;
let _freeTile = null;
export function setBackgroundFree(on) { _free = !!on; _fx = 0; _fy = 0; }
export function shiftBackground(dx, dy) { _fx += dx; _fy += dy; }

function freeTile(img) {
  if (_freeTile && _freeTile.img === img) return _freeTile;
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext('2d', { alpha: false });
  g.imageSmoothingEnabled = false;
  g.drawImage(img, 0, 0);
  _freeTile = { img, canvas: c };
  return _freeTile;
}

function drawFreeBackground(ctx, canvas) {
  // The level's 2.5D map (game/map25d.js); the biome picture until it is ready.
  if (map25dReady()) { drawMap25d(ctx, canvas.width, canvas.height, _fx, _fy, performance.now(), isTouchMobile()); return; }
  const l = _layers[0];
  const img = l && getImage(l.key);
  if (!img || img.naturalWidth <= 0) return;
  const tile = freeTile(img).canvas;
  const s = Math.max(1, Math.round(canvas.width / img.naturalWidth));
  const W = tile.width * s, H = tile.height * s;
  const ox = Math.round(_fx), oy = Math.round(_fy);
  const i0 = Math.floor(-ox / W), j0 = Math.floor(-oy / H);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  for (let j = j0; j * H + oy < canvas.height; j++) {
    for (let i = i0; i * W + ox < canvas.width; i++) {
      const x = i * W + ox, y = j * H + oy;
      const fx = Math.abs(i) % 2 === 1, fy = Math.abs(j) % 2 === 1;
      if (!fx && !fy) { ctx.drawImage(tile, x, y, W, H); continue; }
      ctx.save();
      ctx.translate(fx ? x + W : x, fy ? y + H : y);
      ctx.scale(fx ? -1 : 1, fy ? -1 : 1);
      ctx.drawImage(tile, 0, 0, W, H);
      ctx.restore();
    }
  }
  ctx.restore();
}

export function updateBackground(step = 1) {
  if (_free) return;
  _sy += _bgSpeed() * step;
  for (const l of _layers) {
    l.y += l.speed * step;
  }
}

export function drawBackground(ctx, canvas) {
  if (_free) { drawFreeBackground(ctx, canvas); return; }
  // Straight mode: the level's 2.5D map scrolling down at the same speed as
  // the old picture; that picture until the map is ready.
  if (map25dReady()) { drawMap25d(ctx, canvas.width, canvas.height, 0, Math.round(_sy), performance.now(), isTouchMobile()); return; }
  const cw = canvas.width;
  const ch = canvas.height;

  if (_lastCanvasW !== cw || _lastCanvasH !== ch) {
    for (const l of _layers) {
      l.dh = 0;
      l.surface = null;
      l.positioned = false;
    }
    _lastCanvasW = cw;
    _lastCanvasH = ch;
  }

  for (const l of _layers) {
    const img = getImage(l.key);
    if (!img) continue;

    if (!l.dh || !l.surface) {
      if (img.naturalWidth <= 0 || img.naturalHeight <= 0) continue;
      // Scale the 8192px map once instead of resizing it every frame.
      buildScaledLayer(l, img, cw);
    }

    const { dh } = l;
    if (!l.positioned) {
      // Begin at the map's bottom edge, then scroll toward its top.
      l.y = ch;
      l.positioned = true;
    }
    const offset = l.y % dh;
    let startY   = offset - dh;
    while (startY < ch) {
      for (const chunk of l.surface) {
        const y = startY + chunk.y;
        if (y < ch && y + chunk.canvas.height > 0) ctx.drawImage(chunk.canvas, 0, y);
      }
      startY += dh;
    }
  }
}
