// Slices of one 256 x 256 chunk of the 2.5D map (game/map25d.js): run in a
// worker (map25d-worker.js), or on the page if workers are not available.
// Returns the slices stacked in one picture: { width, height, pixels,
// slices[k] = { sy, x, y, w, h } } (null when the chunk is flat).
export const SLICES = 15;
export const CHUNK = 256;

export function buildChunkData(w, h, solData, heights, cx, cy) {
  const x0 = cx * CHUNK, y0 = cy * CHUNK;
  const cw = Math.min(CHUNK, w - x0), ch = Math.min(CHUNK, h - y0);
  // Mean colour of the objects (height > 0) over 7 x 7 pixels, from summed
  // tables over the chunk and a 3-pixel border (wrapping around the map).
  const B = 3, aw = cw + B * 2, ah = ch + B * 2;
  const SR = new Float32Array((aw + 1) * (ah + 1));
  const SG = new Float32Array(SR.length), SB = new Float32Array(SR.length), SN = new Float32Array(SR.length);
  let any = false;
  for (let y = 0; y < ah; y++) {
    const my = ((y0 + y - B) % h + h) % h;
    let r = 0, g = 0, b = 0, n = 0;
    for (let x = 0; x < aw; x++) {
      const mx = ((x0 + x - B) % w + w) % w;
      const i = my * w + mx;
      if (heights[i]) { r += solData[i * 4]; g += solData[i * 4 + 1]; b += solData[i * 4 + 2]; n++; any = true; }
      const o = (y + 1) * (aw + 1) + x + 1, up = y * (aw + 1) + x + 1;
      SR[o] = SR[up] + r; SG[o] = SG[up] + g; SB[o] = SB[up] + b; SN[o] = SN[up] + n;
    }
  }
  if (!any) return null;
  // Bounding box of each slice (the pixels at least that high), so the
  // pictures stay small: boxes of each exact height, then merged downward.
  const box = Array.from({ length: SLICES + 2 }, () => [cw, ch, -1, -1]);
  for (let y = 0; y < ch; y++) {
    const row = (y0 + y) * w + x0;
    for (let x = 0; x < cw; x++) {
      const hk = heights[row + x];
      if (!hk) continue;
      const bx = box[hk];
      if (x < bx[0]) bx[0] = x;
      if (y < bx[1]) bx[1] = y;
      if (x > bx[2]) bx[2] = x;
      if (y > bx[3]) bx[3] = y;
    }
  }
  for (let k = SLICES - 1; k >= 1; k--) {
    const a = box[k], b = box[k + 1];
    if (b[2] < 0) continue;
    a[0] = Math.min(a[0], b[0]); a[1] = Math.min(a[1], b[1]);
    a[2] = Math.max(a[2], b[2]); a[3] = Math.max(a[3], b[3]);
  }
  // All the slices stacked in ONE picture (one canvas per chunk): slice k
  // at rows top[k]..top[k] + its height.
  const top = [];
  let atlasW = 1, atlasH = 0;
  for (let k = 1; k <= SLICES; k++) {
    const bx = box[k];
    if (bx[2] < 0) continue;
    top[k] = atlasH;
    atlasH += bx[3] - bx[1] + 1;
    atlasW = Math.max(atlasW, bx[2] - bx[0] + 1);
  }
  if (!atlasH) return null;
  const out = new Uint8ClampedArray(atlasW * atlasH * 4);
  const sum = (T, xa, ya, xb, yb) => T[yb * (aw + 1) + xb] - T[ya * (aw + 1) + xb] - T[yb * (aw + 1) + xa] + T[ya * (aw + 1) + xa];
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const i = (y0 + y) * w + x0 + x;
      const hk = heights[i];
      if (!hk) continue;
      let wr = 0, wg = 0, wb = 0;
      if (hk > 1) {
        // Window x-3..x+3 in the bordered tables (x + B - 3 = x).
        const n = sum(SN, x, y, x + 7, y + 7) || 1;
        wr = sum(SR, x, y, x + 7, y + 7) / n; wg = sum(SG, x, y, x + 7, y + 7) / n; wb = sum(SB, x, y, x + 7, y + 7) / n;
      }
      for (let k = 1; k <= hk; k++) {
        const bx = box[k];
        const o = ((top[k] + y - bx[1]) * atlasW + (x - bx[0])) * 4;
        if (k === hk) {
          out[o] = solData[i * 4]; out[o + 1] = solData[i * 4 + 1]; out[o + 2] = solData[i * 4 + 2];
        } else {
          const f = 0.6 + 0.3 * k / hk;
          out[o] = wr * f; out[o + 1] = wg * f; out[o + 2] = wb * f;
        }
        out[o + 3] = 255;
      }
    }
  }
  const slices = new Array(SLICES + 1).fill(null);
  for (let k = 1; k <= SLICES; k++) {
    if (top[k] === undefined) continue;
    const bx = box[k];
    slices[k] = { sy: top[k], x: bx[0], y: bx[1], w: bx[2] - bx[0] + 1, h: bx[3] - bx[1] + 1 };
  }
  return { width: atlasW, height: atlasH, pixels: out, slices };
}
