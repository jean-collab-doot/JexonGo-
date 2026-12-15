// Worker of the 2.5D map (game/map25d.js): keeps the map's source pixels
// (only here, not on the page), builds each chunk when it is asked for (its
// ground, slices and foam) and turns it into a ready picture (ImageBitmap)
// when it can, so a new part of the map never makes the game jerk.
import { buildChunkData } from './map25d-build.js';

let map = null;
self.onmessage = async (e) => {
  const m = e.data;
  if (m.type === 'init') { map = m.src; return; }
  if (m.type !== 'build' || !map) return;
  const data = buildChunkData(map, m.cx, m.cy);
  const info = { slices: data.slices, foam: data.foam, land: data.land, ground: data.ground };
  if (typeof self.createImageBitmap === 'function') {
    try {
      const bitmap = await self.createImageBitmap(new ImageData(data.pixels, data.width, data.height));
      self.postMessage({ key: m.key, data: { bitmap, ...info } }, [bitmap]);
      return;
    } catch (_) { /* below: the pixels */ }
  }
  self.postMessage({ key: m.key, data }, [data.pixels.buffer]);
};
