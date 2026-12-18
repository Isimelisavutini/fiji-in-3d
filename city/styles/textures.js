/*
  Surface textures drawn into canvases when the page loads (no image files). Used when a city's look
  turns on road textures (global.js, roads.textures). Textures are greyscale detail multiplied by the
  material's colour, so the colours in the look still decide the tone.
  worldUV() gives a merged, draped geometry UVs from its x/z position, so textures keep their real size.
*/
import * as THREE from '../shared/three.js';
import { quality } from '../graphics/index.js';

const canDraw = typeof document !== 'undefined';
const cache = new Map();

function canvas(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = quality().anisotropy; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* steady pseudo-random numbers, so the city looks the same on every load */
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

/* weathered asphalt: stone grain, darker patched repairs and oil stains; one tile is 8 m */
export function asphaltTexture() {
  if (!canDraw) return null;
  if (!cache.has('asphalt')) cache.set('asphalt', canvas(512, (x, n) => {
    const r = rng(7);
    x.fillStyle = '#d2d2d2'; x.fillRect(0, 0, n, n);
    for (let i = 0; i < 26000; i++) { const v = 150 + Math.floor(r() * 105); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r() * 2); }
    x.filter = 'blur(6px)';                              // soft-edged repair patches
    for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(90,90,90,0.09)'; x.fillRect(r() * n, r() * n, 40 + r() * 110, 30 + r() * 70); }
    x.filter = 'none';
    for (let i = 0; i < 10; i++) { x.fillStyle = 'rgba(40,40,40,0.12)'; x.beginPath(); x.ellipse(r() * n, r() * n, 6 + r() * 18, 4 + r() * 10, r() * 3, 0, 7); x.fill(); }
  }));
  return cache.get('asphalt');
}

/* concrete footpath: fine grain and slab joints every 1.5 m; one tile is 6 m */
export function pavingTexture() {
  if (!canDraw) return null;
  if (!cache.has('paving')) cache.set('paving', canvas(512, (x, n) => {
    const r = rng(11);
    x.fillStyle = '#e6e6e6'; x.fillRect(0, 0, n, n);
    for (let i = 0; i < 14000; i++) { const v = 200 + Math.floor(r() * 50); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(r() * n, r() * n, 2, 2); }
    for (let i = 0; i < 12; i++) { x.fillStyle = 'rgba(120,120,110,0.08)'; x.fillRect(Math.floor(r() * 4) * n / 4, Math.floor(r() * 4) * n / 4, n / 4, n / 4); }
    x.strokeStyle = 'rgba(90,90,90,0.55)'; x.lineWidth = 3;
    for (let p = 0; p <= n; p += n / 4) { x.beginPath(); x.moveTo(p, 0); x.lineTo(p, n); x.stroke(); x.beginPath(); x.moveTo(0, p); x.lineTo(n, p); x.stroke(); }
  }));
  return cache.get('paving');
}

/* UVs from world x/z: one texture tile every `metres` */
export function worldUV(geo, metres) {
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / metres; uv[i * 2 + 1] = p.getZ(i) / metres; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
