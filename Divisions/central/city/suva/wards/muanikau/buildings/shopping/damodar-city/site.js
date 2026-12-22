/*
  Damodar City on Grantham Road, Laucala Beach: the shopping and cinema centre (opened 2013) and its
  car park.

  From OpenStreetMap: the building's outline (built by divisions/central/city/suva/buildings/shopping/damodar-city/model.js), the
  Damodar Car Park, its one-way aisles, the cinema and the named shops (Sports World, Gloria Jean's,
  Jack's of Fiji, Courts CyberCity).
  Laid out here: the cinema block (the part of the outline within 24 m of the mapped cinema, raised),
  which walls face the car park (shopfronts and canopies), parking bays along each aisle (kept off
  the walkway in front of the shops), parked cars in about three in five, and the car park's trees,
  lamp posts and trolley shelters (carpark.js). Bay size is the usual 2.5 x 5 m; the bay count is a best fit, not counted.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/graphics/batch.js';
import { rng, pick } from '../../../../../../../../../city/shared/rng.js';
import { inside, offsetOutline } from '../../../../../../../../../city/shared/outline.js';
import { box } from '../../../../../../../../../city/shared/parts.js';
import { C } from '../../../../../../../../../city/graphics/materials.js';
import { points } from '../../../../../../../../../city/map/projection.js';
import { BUILDINGS } from '../../../../../../../../../city/buildings/index.js';
import { seatAll } from '../../../../../../../../../city/world/terrain/drape.js';
import { VEHICLES } from '../../../../../../../../../city/vehicles/index.js';
import { furnish } from './carpark.js';
import { CANOPY_D } from './palette.js';

const MODEL = BUILDINGS['double-storey'].find(m => m.meta.id === 'damodar-city');
const CARS = VEHICLES.filter(v => ['hatchback', 'taxi-sedan', 'suv-4x4', 'double-cab-ute', 'minivan'].includes(v.meta.id));
const BAY_W = 2.5, BAY_D = 5;

/* the part of polygon P inside the square box round (cx, cz) */
function clipBox(P, cx, cz, h) {
  let p = P;
  const sides = [[q => q.x >= cx - h, 'x', cx - h], [q => q.x <= cx + h, 'x', cx + h], [q => q.z >= cz - h, 'z', cz - h], [q => q.z <= cz + h, 'z', cz + h]];
  for (const [ins, k, val] of sides) {
    const out = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[(i - 1 + p.length) % p.length], b = p[i];
      const cut = () => { const t = (val - a[k]) / (b[k] - a[k]); return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }; };
      if (ins(b)) { if (!ins(a)) out.push(cut()); out.push(b); } else if (ins(a)) out.push(cut());
    }
    p = out; if (!p.length) break;
  }
  return p;
}

export function buildDamodar(scene, map, roads) {
  const v = map.venues && map.venues.damodar; if (!v) return null;
  const root = new THREE.Group(), r = rng(2013);
  const P = points(v.p), lot = v.carpark ? points(v.carpark) : [];
  const c = { x: P.reduce((s, p) => s + p.x, 0) / P.length, z: P.reduce((s, p) => s + p.z, 0) / P.length };
  const local = q => ({ x: q.x - c.x, z: q.z - c.z });
  // which walls face the car park: a step out from the middle of the wall lands in it
  let sa = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) sa += P[j].x * P[i].z - P[i].x * P[j].z;
  const sg = sa > 0 ? 1 : -1;
  const faces = P.map((a, i) => {
    const b = P[(i + 1) % P.length], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, ox = sg * (b.z - a.z) / L, oz = -sg * (b.x - a.x) / L;
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    return lot.length > 2 && [4, 8, 14].some(d => inside(lot, mx + ox * d, mz + oz * d));
  });
  const taken = [], segs = [], walk = offsetOutline(P, CANOPY_D + 0.8);
  for (const rd of roads.network || roads) if (rd.type === 'service' && lot.length && rd.P.some(p => inside(lot, p.x, p.z))) for (let i = 1; i < rd.P.length; i++) segs.push([rd.P[i - 1], rd.P[i], (rd.width || 4.5) / 2]);
  const clearance = (x, z) => Math.min(...segs.map(([a, b, hw]) => {
    const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - a.x - dx * t, z - a.z - dz * t) - hw;
  }));
  // Where mapped aisles run close to the facade, leave the driveway open.
  // The samples cover the full gallery width, including its outer fascia and kerb.
  const gaps = P.map((a, i) => {
    if (!faces[i]) return [];
    const b = P[(i + 1) % P.length], length = Math.hypot(b.x - a.x, b.z - a.z);
    const dx = (b.x - a.x) / length, dz = (b.z - a.z) / length;
    const intervals = [];
    let start = null;
    for (let t = 0; t <= length + 0.001; t += 0.5) {
      const blocked = [0, 1, 2, 3, CANOPY_D + 0.46].some(depth =>
        clearance(a.x + dx * t + sg * dz * depth, a.z + dz * t - sg * dx * depth) < 1);
      if (blocked && start === null) start = t;
      if (!blocked && start !== null) { intervals.push([start, t]); start = null; }
    }
    if (start !== null) intervals.push([start, length]);
    return intervals;
  });
  const cin = v.cinema ? clipBox(P, v.cinema[0], v.cinema[1], 24) : null;
  const g = MODEL.build({ outline: P.map(local), cinema: cin && cin.length > 2 ? cin.map(local) : null, front: i => faces[i], galleryGaps: gaps, shops: (v.shops || []).map(s => ({ n: s.n, ...local(s) })), faceTo: lot.length ? local({ x: lot.reduce((s, p) => s + p.x, 0) / lot.length, z: lot.reduce((s, p) => s + p.z, 0) / lot.length }) : null, name: v.n });
  g.position.set(c.x, 0, c.z); root.add(g);
  // Parking bays use the whole stall rectangle, including the painted lines.
  const cars = new THREE.Group();
  let bays = 0, parked = 0;
  for (const rd of roads.network || roads) {
    if (rd.type !== 'service' || !lot.length) continue;
    const Q = rd.P; if (!Q || Q.length < 2 || !Q.some(p => inside(lot, p.x, p.z))) continue;
    for (let i = 1; i < Q.length; i++) {
      const a = Q[i - 1], b = Q[i], L = Math.hypot(b.x - a.x, b.z - a.z); if (L < BAY_W) continue;
      const hx = (b.x - a.x) / L, hz = (b.z - a.z) / L, nx = hz, nz = -hx;
      for (const s of [1, -1]) for (let t = BAY_W / 2; t <= L - BAY_W / 2; t += BAY_W) {
        const off = (rd.width || 4.5) / 2 + 0.6 + BAY_D / 2;
        const x = a.x + hx * t + nx * s * off, z = a.z + hz * t + nz * s * off;
        const corners = [-1, 1].flatMap(side => [-1, 1].map(end => ({
          x: x + hx * side * BAY_W / 2 + nx * end * BAY_D / 2,
          z: z + hz * side * BAY_W / 2 + nz * end * BAY_D / 2,
        })));
        if (!inside(lot, x, z) || inside(walk, x, z) || corners.some(q =>
          !inside(lot, q.x, q.z) || inside(walk, q.x, q.z) || clearance(q.x, q.z) < 0.15)) continue;
        if (taken.some(q => Math.hypot(q.x - x, q.z - z) < BAY_W * 0.95)) continue;
        const tip = { x: x + nx * s * (BAY_D / 2 + 0.3), z: z + nz * s * (BAY_D / 2 + 0.3) };
        if (clearance(x, z) < BAY_D / 2 + 0.3 || clearance(tip.x, tip.z) < 0.2) continue;   // keep off the other aisles
        taken.push({ x, z, nx: nx * s, nz: nz * s }); bays++;
        const yaw = Math.atan2(nx * s, nz * s);
        const ln = box(root, 0.12, 0.02, BAY_D, C.yellowLine, x + hx * BAY_W / 2, 0.065, z + hz * BAY_W / 2); ln.rotation.y = yaw;
        if (r() < 0.6) {
          const car = pick(r, CARS).build({ seed: bays }); car.position.set(x, 0.06, z); car.rotation.y = yaw + (r() < 0.5 ? Math.PI : 0); cars.add(car); parked++;
        }
      }
    }
  }
  root.add(cars);
  const furniture = lot.length > 2 ? furnish(root, lot, P, taken, segs.length ? clearance : () => 99, r) : null;
  const out = batch(seatAll(root), 'damodar-city');
  scene.add(out);
  return { group: out, center: c, drivewayGaps: gaps.flat().length, bays, parked, fronts: faces.filter(Boolean).length, cinema: !!(cin && cin.length > 2), furniture, name: v.n };
}
