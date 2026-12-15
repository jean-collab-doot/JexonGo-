// One 256 x 256 chunk of the 2.5D map (game/map25d.js): its ground, its
// slices and its shore foam, built only when the chunk comes near the screen
// (the map is never drawn whole). Run in a worker (map25d-worker.js), or on
// the page if workers are not available. Returns everything stacked in one
// picture: { width, height, pixels, land, ground, slices[k] = { sy, x, y, w,
// h }, foam }.
//   land   = { sy, w, h }: the ground (+ details + shadows), clear on the water
//   ground = { sy, w, h }: the same with the water, only if the chunk has water
//   foam   = { sy, x, y, w, h }: FOAM_FRAMES pictures of the foam, one under
//            the other (frame f at sy + f * h), at half size (half pixels).
// src = { w, h, sol (RGBA, ground + details), shadow (RGBA), water (1 = water),
//         heights (0-15), rivage (shore, 0 off the water) }; flat maps (space)
//         have no heights / water / rivage.
export const SLICES = 15;
export const CHUNK = 256;
export const FOAM_FRAMES = 8;

// Foam of the shore band (rivage: 255 at the shore, darker out at sea):
// white where sin(phase + 1.3 d) > 0.55 with d = (255 - r) / 40, so the
// foam lines roll toward the beach; opacity 0.35 + 0.5 r / 255.
function buildFoam(w, h, rivage, x0, y0, cw, ch) {
  const fw = Math.ceil(cw / 2), fh = Math.ceil(ch / 2);
  const r2 = new Uint8Array(fw * fh);
  let bx0 = fw, by0 = fh, bx1 = -1, by1 = -1;
  for (let y = 0; y < fh; y++) {
    for (let x = 0; x < fw; x++) {
      // The strongest shore value of the 2 x 2 pixels.
      let r = 0;
      for (let j = 0; j < 2; j++) {
        const yy = y * 2 + j;
        if (yy >= ch) break;
        for (let i = 0; i < 2; i++) {
          const xx = x * 2 + i;
          if (xx >= cw) break;
          const v = rivage[(y0 + yy) * w + x0 + xx];
          if (v > r) r = v;
        }
      }
      if (!r) continue;
      r2[y * fw + x] = r;
      if (x < bx0) bx0 = x;
      if (y < by0) by0 = y;
      if (x > bx1) bx1 = x;
      if (y > by1) by1 = y;
    }
  }
  if (bx1 < 0) return null;
  return { r2, fw, x: bx0, y: by0, w: bx1 - bx0 + 1, h: by1 - by0 + 1 };
}

export function buildChunkData(src, cx, cy) {
  const { w, h, sol: solData, shadow, water } = src;
  const x0 = cx * CHUNK, y0 = cy * CHUNK;
  const cw = Math.min(CHUNK, w - x0), ch = Math.min(CHUNK, h - y0);
  // The ground of the chunk: the colours with the shadows over them.
  const groundPx = new Uint8ClampedArray(cw * ch * 4);
  let wet = false;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const i = (y0 + y) * w + x0 + x, o = (y * cw + x) * 4;
      const a = shadow ? shadow[i * 4 + 3] / 255 : 0;
      groundPx[o] = solData[i * 4] * (1 - a) + (shadow ? shadow[i * 4] * a : 0);
      groundPx[o + 1] = solData[i * 4 + 1] * (1 - a) + (shadow ? shadow[i * 4 + 1] * a : 0);
      groundPx[o + 2] = solData[i * 4 + 2] * (1 - a) + (shadow ? shadow[i * 4 + 2] * a : 0);
      groundPx[o + 3] = 255;
      if (water && water[i]) wet = true;
    }
  }
  if (!src.heights) {
    return { width: cw, height: ch, pixels: groundPx, land: { sy: 0, w: cw, h: ch }, ground: null, slices: [], foam: null };
  }
  const heights = src.heights;
  const foam = src.rivage ? buildFoam(w, h, src.rivage, x0, y0, cw, ch) : null;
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
  // Everything stacked in ONE picture (one canvas per chunk): the land, the
  // ground with its water (if any), slice k at rows top[k]..top[k] + its
  // height, then the foam frames.
  const top = [];
  let atlasW = cw, atlasH = wet ? ch * 2 : ch;
  for (let k = 1; k <= SLICES && any; k++) {
    const bx = box[k];
    if (bx[2] < 0) continue;
    top[k] = atlasH;
    atlasH += bx[3] - bx[1] + 1;
    atlasW = Math.max(atlasW, bx[2] - bx[0] + 1);
  }
  const foamTop = atlasH;
  if (foam) { atlasH += foam.h * FOAM_FRAMES; atlasW = Math.max(atlasW, foam.w); }
  const out = new Uint8ClampedArray(atlasW * atlasH * 4);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const g = (y * cw + x) * 4, o = (y * atlasW + x) * 4;
      const clear = wet && water[(y0 + y) * w + x0 + x];
      out[o] = groundPx[g]; out[o + 1] = groundPx[g + 1]; out[o + 2] = groundPx[g + 2];
      out[o + 3] = clear ? 0 : 255;
      if (wet) {
        const o2 = ((y + ch) * atlasW + x) * 4;
        out[o2] = groundPx[g]; out[o2 + 1] = groundPx[g + 1]; out[o2 + 2] = groundPx[g + 2]; out[o2 + 3] = 255;
      }
    }
  }
  const sum = (T, xa, ya, xb, yb) => T[yb * (aw + 1) + xb] - T[ya * (aw + 1) + xb] - T[yb * (aw + 1) + xa] + T[ya * (aw + 1) + xa];
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const i = (y0 + y) * w + x0 + x;
      const hk = any ? heights[i] : 0;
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
  if (foam) {
    for (let f = 0; f < FOAM_FRAMES; f++) {
      const phase = Math.PI * 2 * f / FOAM_FRAMES;
      for (let y = 0; y < foam.h; y++) {
        for (let x = 0; x < foam.w; x++) {
          const r = foam.r2[(foam.y + y) * foam.fw + foam.x + x];
          if (!r || Math.sin(phase + 1.3 * (255 - r) / 40) <= 0.55) continue;
          const o = ((foamTop + f * foam.h + y) * atlasW + x) * 4;
          out[o] = 255; out[o + 1] = 255; out[o + 2] = 255;
          out[o + 3] = Math.round(255 * (0.35 + 0.5 * r / 255));
        }
      }
    }
  }
  const slices = new Array(SLICES + 1).fill(null);
  for (let k = 1; k <= SLICES; k++) {
    if (top[k] === undefined) continue;
    const bx = box[k];
    slices[k] = { sy: top[k], x: bx[0], y: bx[1], w: bx[2] - bx[0] + 1, h: bx[3] - bx[1] + 1 };
  }
  const foamInfo = foam ? { sy: foamTop, x: foam.x, y: foam.y, w: foam.w, h: foam.h } : null;
  return {
    width: atlasW, height: atlasH, pixels: out, slices, foam: foamInfo,
    land: { sy: 0, w: cw, h: ch }, ground: wet ? { sy: ch, w: cw, h: ch } : null,
  };
}
