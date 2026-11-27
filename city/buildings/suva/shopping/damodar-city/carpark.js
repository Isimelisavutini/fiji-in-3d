/*
  Damodar City car park: the furniture between the bays. Shade trees in kerbed planters round the edge
  of the car park, tall lamp posts in the gaps between bay rows and a couple of trolley shelters.
  None of these are mapped in OpenStreetMap; they are placed in the free space the bays leave, in a
  seeded way, so the car park reads like a real one rather than a sea of cars.
*/
import { box, cyl } from '../../../../shared/parts.js';
import { inside, offsetOutline } from '../../../../shared/outline.js';
import { mat } from '../../../../shared/materials.js';
import { TREES } from '../../../../trees/index.js';

const KERB = mat('#d9d5cb'), SOIL = mat('#5a6b3a'), POLE = mat('#8a9196', 'metal'), HEAD = mat('#e8e8e2', 'satin');
const LAMP = mat('#fff4d6', 'emissive'), SHELTER = mat('#7d1d2a', 'satin');
const KINDS = ['flame-tree', 'frangipani', 'coconut-palm', 'african-tulip'];

/* lot: the car park outline; P: the building outline; bays: [{x,z}] bay centres; clearance(x,z):
   distance to the nearest aisle edge; r: seeded random numbers. Everything goes into root. */
export function furnish(root, lot, P, bays, clearance, r) {
  const near = (x, z, d) => bays.some(q => Math.abs(q.x - x) < d && Math.abs(q.z - z) < d && Math.hypot(q.x - x, q.z - z) < d);
  const keepOff = offsetOutline(P, 6);
  const free = (x, z, bayGap, aisleGap) => inside(lot, x, z) && !inside(keepOff, x, z) && !near(x, z, bayGap) && clearance(x, z) > aisleGap;
  const trees = TREES.filter(t => KINDS.includes(t.meta.id)), used = [];
  let planted = 0, lamps = 0, shelters = 0;
  // trees in planters, about every 11 m round the edge of the car park, 2 m in from it
  const inner = offsetOutline(lot, -2.2);
  for (let i = 0; i < inner.length; i++) {
    const a = inner[i], b = inner[(i + 1) % inner.length], L = Math.hypot(b.x - a.x, b.z - a.z);
    for (let t = 5; t < L - 3; t += 11) {
      const x = a.x + (b.x - a.x) * t / L, z = a.z + (b.z - a.z) * t / L;
      if (!free(x, z, 3.2, 1.6) || used.some(q => Math.hypot(q.x - x, q.z - z) < 8)) continue;
      box(root, 2.4, 0.4, 2.4, KERB, x, 0, z);
      box(root, 2.0, 0.42, 2.0, SOIL, x, 0, z);
      const kind = trees[(planted + Math.floor(r() * 2)) % trees.length];
      const tr = kind.build({ seed: 300 + planted, scale: kind.meta.id === 'coconut-palm' ? 0.8 : 0.55 });
      tr.position.set(x, 0.4, z); tr.rotation.y = r() * Math.PI * 2; root.add(tr);
      used.push({ x, z }); planted++;
    }
  }
  // lamp posts on a 26 m grid, in the gaps between bay rows; the first two spots get trolley shelters
  const xs = lot.map(p => p.x), zs = lot.map(p => p.z);
  for (let x = Math.min(...xs) + 8; x < Math.max(...xs); x += 26) for (let z = Math.min(...zs) + 8; z < Math.max(...zs); z += 26) {
    let spot = null;
    for (let k = 0; k < 12 && !spot; k++) { const px = x + (r() - 0.5) * 14, pz = z + (r() - 0.5) * 14; if (free(px, pz, 2.6, 0.6) && !used.some(q => Math.hypot(q.x - px, q.z - pz) < 7)) spot = { x: px, z: pz }; }
    if (!spot) continue;
    used.push(spot);
    if (shelters < 2 && free(spot.x, spot.z, 3.6, 1.2)) { shelter(root, spot.x, spot.z, r() * Math.PI); shelters++; continue; }
    lamp(root, spot.x, spot.z, r() * Math.PI * 2); lamps++;
  }
  return { planted, lamps, shelters };
}

/* a 9 m car park lamp post with two heads */
function lamp(g, x, z, yaw) {
  box(g, 0.5, 0.5, 0.5, KERB, x, 0, z);
  cyl(g, 0.11, 0.08, 9, POLE, x, 0.5, z, 8);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const arm = box(g, 2.4, 0.08, 0.08, POLE, x, 9.3, z); arm.rotation.y = yaw;
  for (const k of [-1, 1]) {
    const hx = x + c * k * 1.15, hz = z - s * k * 1.15;
    const h = box(g, 0.7, 0.16, 0.34, HEAD, hx, 9.15, hz); h.rotation.y = yaw;
    const l = box(g, 0.56, 0.03, 0.24, LAMP, hx, 9.13, hz); l.rotation.y = yaw;
  }
}

/* a trolley shelter: a maroon roof on four posts over a rail */
function shelter(g, x, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw), p = (u, v) => ({ x: x + c * u + s * v, z: z - s * u + c * v });
  for (const [u, v] of [[-2.2, -0.8], [2.2, -0.8], [-2.2, 0.8], [2.2, 0.8]]) { const q = p(u, v); cyl(g, 0.05, 0.05, 2.2, POLE, q.x, 0, q.z, 6); }
  const roof = box(g, 5, 0.12, 2.2, SHELTER, x, 2.2, z); roof.rotation.y = yaw;
  const rail = box(g, 4.4, 0.06, 0.06, POLE, x, 0.9, z); rail.rotation.y = yaw;
}
