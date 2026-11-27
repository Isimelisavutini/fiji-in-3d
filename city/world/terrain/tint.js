/*
  Town ground painted onto the terrain: each loaded place hands over its land outline and its large,
  quiet land uses (homes, shops, industry, campuses) with their colours. They are drawn into a small
  canvas laid over each 30 m terrain square and blended into the vertex colours, so the built-up
  ground follows the hills without any extra triangles. Small, sharp-edged areas (parks, pitches,
  car parks, ponds) are laid as their own shapes instead (world/ground.js).
*/
import * as THREE from '../../shared/three.js';

export const tints = [];          // { box: [x0, z0, x1, z1], layers: [{ rings: [flat x,z arrays], colour }] }

export function addTint(box, layers) { tints.push({ box, layers }); }

const overlaps = (a, b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
const c = new THREE.Color();

/* a paint(i, j, colour) function for a grid of size x size samples starting at (x0, z0), or null */
export function painter(size, x0, z0, cell) {
  const box = [x0, z0, x0 + (size - 1) * cell, z0 + (size - 1) * cell];
  const mine = tints.filter(t => overlaps(t.box, box)); if (!mine.length) return null;
  const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(size, size) : Object.assign(document.createElement('canvas'), { width: size, height: size });
  const g = cv.getContext('2d', { willReadFrequently: true });
  for (const t of mine) for (const L of t.layers) {
    g.fillStyle = L.colour; g.beginPath();
    for (const r of L.rings) {
      for (let i = 0; i < r.length; i += 2) { const u = (r[i] - x0) / cell + 0.5, v = (r[i + 1] - z0) / cell + 0.5; i ? g.lineTo(u, v) : g.moveTo(u, v); }
      g.closePath();
    }
    g.fill('evenodd');
  }
  const px = g.getImageData(0, 0, size, size).data;
  return (i, j, out) => {
    const k = (j * size + i) * 4, a = px[k + 3] / 255; if (!a) return;
    c.setRGB(px[k] / 255, px[k + 1] / 255, px[k + 2] / 255, THREE.SRGBColorSpace);
    out.lerp(c, a);
  };
}
