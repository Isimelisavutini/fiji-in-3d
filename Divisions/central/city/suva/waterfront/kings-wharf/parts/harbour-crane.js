/*
  A mobile harbour crane: a wheeled base on outriggers, a blue tower with its cab and machinery house,
  and a long lattice boom with the hook hanging from its tip. The boom reaches towards +z.
*/
import * as THREE from '../../../../../../../city/shared/three.js';
import { block, bar } from './kit.js';

export function buildCrane(M, { boom = 42, lift = 1.15, tower = 17 } = {}) {
  const g = new THREE.Group();
  block(g, -3, 3, 0.9, 2.5, -6.5, 6.5, M.craneBlue);
  for (const z of [-5, -3, -1, 1, 3, 5]) for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.6, 12), M.black); w.rotation.z = Math.PI / 2; w.position.set(s * 3, 0.65, z); g.add(w); }
  for (const z of [-5.8, 5.8]) { block(g, -5.4, 5.4, 1.2, 1.7, z - 0.3, z + 0.3, M.white); for (const s of [1, -1]) block(g, s * 5.2 - 0.6, s * 5.2 + 0.6, 0, 1.2, z - 0.6, z + 0.6, M.steel); }
  block(g, -2, 2, 2.5, 4.4, -6.8, 2.2, M.craneBlue); block(g, -1.9, 1.9, 4.4, 6.6, -6.6, -2.4, M.white);
  block(g, -1.2, 1.2, 4.4, tower, -1.2, 1.2, M.craneBlue); block(g, -1.5, 1.5, tower * 0.62, tower * 0.62 + 2.2, 1.2, 3.2, M.white); block(g, -1.3, 1.3, tower * 0.62 + 0.7, tower * 0.62 + 1.9, 3.2, 3.25, M.glass);
  // the boom: four chords closing in to the tip, braced
  const N = 15, dir = [0, Math.sin(lift), Math.cos(lift)], nor = [0, Math.cos(lift), -Math.sin(lift)], foot = [0, 6, 1.4];
  const at = (t, sx, sn) => { const w = 0.95 * (t < 0.12 ? 0.4 + t * 5 : 1.06 - t * 0.7), d = t * boom; return [sx * w, foot[1] + dir[1] * d + nor[1] * sn * w, foot[2] + dir[2] * d + nor[2] * sn * w]; };
  for (const [sx, sn] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let i = 0; i < N; i++) bar(g, at(i / N, sx, sn), at((i + 1) / N, sx, sn), 0.16, M.white);
  for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, k = i % 2 ? 1 : -1; for (const s of [1, -1]) { bar(g, at(a, s, k), at(b, s, -k), 0.08, M.white); bar(g, at(a, k, s), at(b, -k, s), 0.08, M.white); } }
  const tip = at(1, 0, 0); for (const s of [1, -1]) { bar(g, [s, tower, -0.6], [s * 0.3, tip[1], tip[2]], 0.05, M.black); bar(g, [s * 0.8, 6, -5], [s, tower, -0.6], 0.07, M.black); }
  bar(g, tip, [0, tip[1] * 0.45, tip[2]], 0.05, M.black); block(g, -0.45, 0.45, tip[1] * 0.45 - 1.6, tip[1] * 0.45, tip[2] - 0.35, tip[2] + 0.35, M.orange);
  return g;
}
