/*
  The road side of the pavilion on Ratu Cakobau Road (user's street photos and satellite view): a
  row of tall upright palms in the verge in front of the building, low garden beds of shrubs
  against it, and the paved car park east of the pavilion.
*/
import * as coconutPalm from '../../../../../../../../../../city/trees/coconut-palm/coconut-palm.js';
import { box } from '../../../../../../../../../../city/shared/parts.js';
import { mat } from '../../../../../../../../../../city/graphics/materials.js';
import { points } from '../../../../../../../../../../city/map/projection.js';
import { inside } from '../../../../../../../../../../city/shared/outline.js';
import { flat } from './shapes.js';

const SHRUB = mat('#4d7a3a'), SHRUB2 = mat('#6f9a3e'), EDGE = mat('#cfcac0'), PAVE = mat('#7d7f82'), BAY = mat('#e9e6dc');

/* points along a polyline every step metres between two x limits */
function along(P, step, xa, xb) {
  const out = [];
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z);
    for (let s = 0; s < L; s += step) { const p = { x: a.x + (b.x - a.x) * s / L, z: a.z + (b.z - a.z) * s / L, ux: (b.x - a.x) / L, uz: (b.z - a.z) / L }; if (p.x >= xa && p.x <= xb) out.push(p); }
  }
  return out;
}

export function buildRearGarden(root, map, lay) {
  const road = (map.roads || []).find(r => r.n === 'Ratu Cakobau Road' && r.p.some((v, i) => i % 2 === 0 && v > -1150 && v < -1000));
  if (!road) return 0;
  const RP = points(road.p), pv = lay.pavilion.outlineW;
  let xa = Infinity, xb = -Infinity; for (const p of pv) { xa = Math.min(xa, p.x); xb = Math.max(xb, p.x); }
  // the line halfway between the pavilion's back and the road edge, sampled every 7 m
  const back = along(RP, 7, xa - 4, xb + 4);
  let n = 0;
  for (const q of back) {
    let nx = -q.uz, nz = q.ux; if (nx * (lay.centre.x - q.x) + nz * (lay.centre.z - q.z) < 0) { nx = -nx; nz = -nz; }   // toward the park
    const off = road.w / 2 + 3.2, x = q.x + nx * off, z = q.z + nz * off;
    if (inside(pv, x, z)) continue;
    const t = coconutPalm.build({ seed: 101 + n, scale: 1.2, upright: true }); t.position.set(x, 0, z); t.rotation.y = n * 2.1; root.add(t); n++;
    // a garden bed between palms: kerbed, with clumps of shrubs
    const bx = x + q.ux * 3.5 + nx * 0.5, bz = z + q.uz * 3.5 + nz * 0.5, yaw = Math.atan2(q.ux, q.uz);
    if (inside(pv, bx, bz)) continue;
    const kerb = box(root, 2.4, 0.18, 5.2, EDGE, bx, 0, bz); kerb.rotation.y = yaw;
    for (let k = -2; k <= 2; k++) { const m = box(root, 1.6, 0.6 + (k & 1) * 0.3, 0.9, k & 1 ? SHRUB2 : SHRUB, bx + q.ux * k, 0.18, bz + q.uz * k); m.rotation.y = yaw; }
  }
  // the car park east of the pavilion, between the building and the road
  const e = along(RP, 1, xb + 6, xb + 50), a = e[0], b = e[e.length - 1];
  if (a && b) {
    let nx = -a.uz, nz = a.ux; if (nx * (lay.centre.x - a.x) + nz * (lay.centre.z - a.z) < 0) { nx = -nx; nz = -nz; }
    const o0 = road.w / 2 + 1.5, o1 = o0 + 14;
    flat(root, [{ x: a.x + nx * o0, z: a.z + nz * o0 }, { x: b.x + nx * o0, z: b.z + nz * o0 }, { x: b.x + nx * o1, z: b.z + nz * o1 }, { x: a.x + nx * o1, z: a.z + nz * o1 }], 0.07, PAVE);
    const L = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(nx, nz);
    for (let s = 2; s < L - 1; s += 2.6) {           // painted bays along the back edge
      const px = a.x + a.ux * s + nx * (o1 - 2.6), pz = a.z + a.uz * s + nz * (o1 - 2.6);
      const m = box(root, 0.1, 0.02, 5, BAY, px, 0.08, pz); m.rotation.y = yaw;
    }
  }
  return n;
}
