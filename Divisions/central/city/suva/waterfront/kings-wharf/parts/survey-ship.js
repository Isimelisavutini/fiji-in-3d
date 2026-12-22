/*
  The big white ship alongside King's Wharf in the satellite view: a long hull with its bridge forward,
  a mast, and three large dish aerials along the deck. No name or flag. Bow to +z, water line at y = 0.
*/
import * as THREE from '../../../../../../../city/shared/three.js';
import { block, bar } from './kit.js';

export const LONG = 150, BEAM = 20;
export function buildShip(M) {
  const g = new THREE.Group(), N = 22, half = t => BEAM / 2 * (t < 0.08 ? 0.82 + t * 2.25 : t < 0.7 ? 1 : Math.max(0.03, 1 - ((t - 0.7) / 0.3) ** 2.1)), deck = t => 8 + (t > 0.72 ? ((t - 0.72) / 0.28) ** 2 * 3.4 : 0), z = t => (t - 0.5) * LONG;
  const rows = [[t => half(t) * (t > 0.7 ? 0.72 : 0.96), () => 0], [t => half(t) * (t > 0.7 ? 0.8 : 0.99), () => 1.1], [half, deck], [() => 0, deck]];
  for (const s of [1, -1]) for (let j = 0; j < 3; j++) {
    const pos = [], idx = [];
    for (let i = 0; i <= N; i++) { const t = i / N; for (const [w, y] of [rows[j], rows[j + 1]]) pos.push(s * w(t), y(t), z(t) + (t > 0.7 ? (t - 0.7) * y(t) * 2 : 0)); }
    for (let i = 0; i < N; i++) { const a = i * 2, q = [a, a + 1, a + 2, a + 1, a + 3, a + 2]; idx.push(...(s > 0 ? q : q.reverse())); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, [M.red, M.white, M.iron][j]); o.castShadow = o.receiveShadow = true; g.add(o);
  }
  block(g, -8.2, 8.2, 0, 8, z(0) - 0.1, z(0) + 0.2, M.white);
  for (const [w, y0, y1, a, b] of [[17, 8, 11, 0.5, 0.76], [15, 11, 13.8, 0.53, 0.74], [14, 13.8, 16.6, 0.58, 0.72], [16, 16.6, 19.2, 0.63, 0.71], [15, 8, 11, 0.06, 0.16], [8, 8, 10.4, 0.2, 0.46]]) {
    block(g, -w / 2, w / 2, y0, y1, z(a), z(b), M.white); block(g, -w / 2 - 0.05, w / 2 + 0.05, y0 + 1.3, y0 + 2, z(a) + 1, z(b) - 1, M.glass); if (y0 > 15) block(g, -w / 2 + 0.4, w / 2 - 0.4, y0 + 1.1, y1 - 0.4, z(b), z(b) + 0.06, M.glass);
  }
  block(g, -2.4, 2.4, 13.8, 20, z(0.545), z(0.575), M.craneBlue);          // funnel
  bar(g, [0, 19, z(0.66)], [0, 33, z(0.66)], 0.5, M.white); for (const y of [23, 27, 30]) bar(g, [-3, y, z(0.66)], [3, y, z(0.66)], 0.25, M.white);
  for (const [t, y] of [[0.42, 10.4], [0.3, 10.4], [0.11, 11]]) {          // the dishes, facing up
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 3, 14), M.white); base.position.set(0, y + 1.5, z(t)); base.castShadow = true; g.add(base);
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(Array.from({ length: 9 }, (_, i) => new THREE.Vector2(0.1 + i * 0.76, i * i * 0.026)), 28), Object.assign(M.white.clone(), { side: THREE.DoubleSide })); bowl.position.set(0, y + 3.2, z(t)); bowl.rotation.x = 0.35; bowl.castShadow = true; g.add(bowl);
    bar(g, [0, y + 3.3, z(t)], [0, y + 6.2, z(t) + 1], 0.2, M.steel);
  }
  return g;
}
