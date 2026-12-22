/*
  The Port of Suva south gate, in the wharf shed's frame: a covered drive-through under a dark blue
  gable carrying the port's name, joined to the shed; two small gabled gatehouses beside it; a flag; and
  the orange posts and striped barriers on the drive in. The emblem is left out.
*/
import * as THREE from '../../../../../../../city/shared/three.js';
import { signBoard } from '../../../../../../../city/shared/sign.js';
import { mat } from '../../../../../../../city/graphics/materials.js';
import { block, through, bar } from './kit.js';
import { WIDE } from './wharf-shed.js';

export const DRIVE = { x0: 14.6, x1: 22, front: -28, back: -38.5 };      // the opening, clear of the mapped lane through it

function gatehouse(g, M, x0, x1, z0, z1) {
  const m = (x0 + x1) / 2, h = 2.9, top = 4.7;
  through(g, z0, z1, [[x0, -1.5], [x1, -1.5], [x1, h], [m, top], [x0, h]], M.block);
  for (const s of [1, -1]) {
    const w = (x1 - x0) / 2 + 0.35, a = Math.atan2(top - h, (x1 - x0) / 2), L = w / Math.cos(a);
    for (const [d, t, c, z] of [[z0 - z1 + 0.7, 0.1, M.iron, (z0 + z1) / 2], [0.1, 0.3, M.blue, z0 + 0.36]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(L, t, d), c); r.position.set(m + s * w / 2, top - Math.tan(a) * w / 2 + 0.08, z); r.rotation.z = -s * a; r.castShadow = true; g.add(r); }
  }
  for (const x of [m - 1.4, m + 0.4]) block(g, x, x + 1, 1, 2.3, z0, z0 + 0.06, M.glass);
}

export function buildGate(M) {
  const g = new THREE.Group(), { x0, x1, front, back } = DRIVE, a = WIDE / 2 + 0.1, b = x1 + 0.8, m = (x0 + x1) / 2, eave = 4.7, peak = 7.2, l = x0 - 1.4;
  block(g, l, x0, -1.5, eave, back, front, M.block); block(g, x1, b, -1.5, eave, back, front, M.block);
  block(g, a, l, -1.5, 3.2, back, front, M.block); block(g, a, l, 3.2, 3.4, back - 0.2, front + 0.3, M.iron);
  through(g, front + 0.25, back, [[l, eave - 0.9], [b, eave - 0.9], [b, eave], [m, peak], [l, eave]], M.iron);
  through(g, front + 0.3, front + 0.2, [[l - 0.3, eave - 1], [b + 0.3, eave - 1], [b + 0.3, eave + 0.1], [m, peak + 0.25], [l - 0.3, eave + 0.1]], mat('#1f2c54'));
  for (const x of [l, x1]) block(g, x, x + (x === l ? 1.4 : 0.8), 0, eave - 0.9, front, front + 0.08, M.blue);
  signBoard(g, 'PORT OF SUVA', 6.4, 1.15, m, eave + 0.02, front + 0.38, 0, '#1f2c54'); signBoard(g, 'SOUTH GATE', 2.6, 0.42, m, eave - 0.6, front + 0.38, 0, '#1f2c54');
  gatehouse(g, M, x1 + 1.2, x1 + 6.2, -29.5, -35.5); gatehouse(g, M, x1 + 3.4, x1 + 8.6, -20.5, -25.8);
  bar(g, [m, peak, front - 1], [m, peak + 4, front - 1], 0.07, M.steel); block(g, m, m + 1.6, peak + 2.9, peak + 3.8, front - 1.02, front - 0.98, mat('#6cb5d9'));
  for (const s of [0, 1]) {                                               // the mesh gates, folded open
    const x = s ? x1 - 0.1 : x0 + 0.1; for (const y of [0.15, 1.3, 2.5]) bar(g, [x, y, front], [x, y, front + 3.4], 0.06, M.steel); bar(g, [x, 0, front + 3.4], [x, 2.6, front + 3.4], 0.08, M.steel); block(g, x - 0.01, x + 0.01, 0.15, 2.5, front, front + 3.4, M.wire);
  }
  // posts and barriers either side of the way in
  for (const [x, z] of [[13.4, -22], [13.6, -17], [13.8, -12], [23.6, -18], [24.6, -14]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.1, 8), M.orange); p.position.set(x, 0.55, z); p.castShadow = true; g.add(p); block(g, x - 0.18, x + 0.18, 0, 0.07, z - 0.18, z + 0.18, M.black); for (const y of [0.65, 0.9]) block(g, x - 0.095, x + 0.095, y, y + 0.1, z - 0.095, z + 0.095, M.white); }
  for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) block(g, 12.35, 12.45, 0.95, 1.05, -25 + i * 2 + k * 0.48, -25 + i * 2 + k * 0.48 + 0.48, k % 2 ? M.black : M.yellow);
  for (let i = 0; i <= 9; i++) block(g, 12.36, 12.44, 0, 1, -25.04 + i * 2, -24.96 + i * 2, M.black);
  return g;
}
