/*
  Helpers for models built on a real footprint outline ({x, z} points in the model's own frame):
  a flat slab in the outline's shape, an outline grown or shrunk by a distance, and inside tests.
*/
import * as THREE from './three.js';
import { mat } from '../graphics/materials.js';

export const rectOutline = (w, d) => [{ x: -w / 2, z: -d / 2 }, { x: w / 2, z: -d / 2 }, { x: w / 2, z: d / 2 }, { x: -w / 2, z: d / 2 }];

const signedArea = P => { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j].x * P[i].z - P[i].x * P[j].z; return s / 2; };

/* outline moved outwards by d metres (inwards when d < 0), mitred corners clamped */
export function offsetOutline(P, d) {
  const s = signedArea(P) > 0 ? 1 : -1, n = P.length, out = [];
  const nrm = (a, b) => { const L = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: s * (b.z - a.z) / L, z: -s * (b.x - a.x) / L }; };
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
    const n1 = nrm(a, b), n2 = nrm(b, c);
    let mx = n1.x + n2.x, mz = n1.z + n2.z; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const k = Math.min(3, 1 / Math.max(0.2, mx * n1.x + mz * n1.z));
    out.push({ x: b.x + mx * d * k, z: b.z + mz * d * k });
  }
  return out;
}

export function inside(P, x, z) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i], b = P[j];
    if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) c = !c;
  }
  return c;
}

/* a slab in the outline's shape, from height y to y + h */
export function slab(g, P, y, h, color) {
  const shape = new THREE.Shape(P.map(p => new THREE.Vector2(p.x, -p.z)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0);
  const m = new THREE.Mesh(geo, typeof color === 'string' ? mat(color) : color);
  m.castShadow = m.receiveShadow = true; g.add(m);
  return m;
}
