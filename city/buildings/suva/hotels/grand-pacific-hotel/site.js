/*
  The Grand Pacific Hotel on Victoria Parade, Suva: raised on its real OpenStreetMap outline with the
  heritage-hotel model (model.js), its portico on the side facing Victoria Parade and Albert Park.
  The building is the one OpenStreetMap names "Grand Pacific Hotel" (marked v: 'gph' in the map).
*/
import * as THREE from '../../../../shared/three.js';
import { batch } from '../../../../shared/batch.js';
import { points } from '../../../../map/projection.js';
import { seatAll } from '../../../../world/terrain/drape.js';
import * as MODEL from './model.js';

function nearestOn(P, q, closed = true) {
  let best = null;
  const n = closed ? P.length : P.length - 1;
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % P.length], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / L2)), x = a.x + dx * t, z = a.z + dz * t, d = Math.hypot(q.x - x, q.z - z);
    if (!best || d < best.d) best = { x, z, d, i };
  }
  return best;
}

export function buildGPH(scene, map) {
  const b = map.buildings.find(b => b.v === 'gph'); if (!b) return null;
  const P = points(b.p), c = { x: P.reduce((s, p) => s + p.x, 0) / P.length, z: P.reduce((s, p) => s + p.z, 0) / P.length };
  // the front: the wall nearest Victoria Parade, facing out to the road
  const vp = (map.roads || []).filter(r => r.n === 'Victoria Parade').map(r => nearestOn(points(r.p), c, false)).sort((a, b) => a.d - b.d)[0];
  let entrance = null;
  if (vp) {
    const w = nearestOn(P, vp), a = P[w.i], bb = P[(w.i + 1) % P.length];
    let nx = -(bb.z - a.z), nz = bb.x - a.x; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
    if (nx * (vp.x - w.x) + nz * (vp.z - w.z) < 0) { nx = -nx; nz = -nz; }
    entrance = {
      x: (a.x + bb.x) / 2 - c.x,
      z: (a.z + bb.z) / 2 - c.z,
      yaw: Math.atan2(nx, nz),
      frontage: L,
    };
  }
  const root = new THREE.Group();
  const hotel = MODEL.build({ outline: P.map(p => ({ x: p.x - c.x, z: p.z - c.z })), storeys: b.l || 2, name: b.n || 'Grand Pacific Hotel', entrance });
  hotel.position.set(c.x, 0, c.z); root.add(hotel);
  const out = batch(seatAll(root), 'grand-pacific-hotel');
  scene.add(out);
  return { group: out, storeys: b.l || 2, facesRoad: !!entrance };
}
