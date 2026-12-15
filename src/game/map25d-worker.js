// Worker of the 2.5D map (game/map25d.js): builds the slices of the chunks
// away from the game, and turns them into a ready picture (ImageBitmap)
// when it can, so a new part of the city never makes the game jerk.
import { buildChunkData } from './map25d-build.js';

let map = null;
self.onmessage = async (e) => {
  const m = e.data;
  if (m.type === 'init') { map = m; return; }
  if (m.type !== 'build' || !map) return;
  const data = buildChunkData(map.w, map.h, map.sol, map.heights, m.cx, m.cy);
  if (!data) { self.postMessage({ key: m.key, data: null }); return; }
  if (typeof self.createImageBitmap === 'function') {
    try {
      const bitmap = await self.createImageBitmap(new ImageData(data.pixels, data.width, data.height));
      self.postMessage({ key: m.key, data: { bitmap, slices: data.slices } }, [bitmap]);
      return;
    } catch (_) { /* below: the pixels */ }
  }
  self.postMessage({ key: m.key, data }, [data.pixels.buffer]);
};
