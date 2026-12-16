/*
  The two avenue sides of the park: Victoria Parade (the Grand Pacific Hotel side) and Constitution
  Avenue (the Government Buildings side). Each gets one straight row of upright coconut palms, evenly
  spaced, standing in the grass verge halfway between the park footpath and the road edge. The rest
  of the planting (mapped trees and random street trees) is kept off these verges, so only the
  palm rows stand there (map/planting.js reads bands).
*/
import { points } from '../../../../../../../../../../city/map/projection.js';

const SIDES = ['Victoria Parade', 'Constitution Avenue'], SPACING = 10, INSET = 5;

function nearestOn(P, x, z) {
  let best = null;
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2)), q = { x: a.x + dx * t, z: a.z + dz * t };
    const d = Math.hypot(q.x - x, q.z - z); if (!best || d < best.d) best = { ...q, d };
  }
  return best;
}

export function avenueEdges(map) {
  const path = (map.roads || []).find(r => r.n === 'Albert Park Footpath');
  if (!path) return { palms: [], bands: [] };
  const ring = points(path.p), pathW = path.w || 2.5, palms = [], bands = [];
  const roads = SIDES.map(n => (map.roads || []).filter(r => r.n === n).map(r => ({ w: r.w || 8, P: points(r.p) })));
  for (let i = 0; i + 1 < ring.length; i++) {
    const a = ring[i], b = ring[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 100) continue;
    const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
    // which avenue runs along this side (the closest one within 40 m)
    let road = null;
    for (const list of roads) for (const r of list) { const q = nearestOn(r.P, mid.x, mid.z); if (q.d < 40 && (!road || q.d < road.q.d)) road = { ...r, q }; }
    if (!road) continue;
    const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    let nx = -uz, nz = ux; if (nx * (road.q.x - mid.x) + nz * (road.q.z - mid.z) < 0) { nx = -nx; nz = -nz; }   // n points at the road
    const centre = nx * (road.q.x - mid.x) + nz * (road.q.z - mid.z);   // footpath to road centre line
    const off = (pathW / 2 + (centre - road.w / 2)) / 2;                // halfway across the verge
    const n = Math.floor((L - 2 * INSET) / SPACING), start = (L - n * SPACING) / 2;
    for (let k = 0; k <= n; k++) { const s = start + k * SPACING; palms.push({ x: a.x + ux * s + nx * off, z: a.z + uz * s + nz * off }); }
    // the verge band: from 10 m inside the park to the road centre line, a little past each end
    const at = (s, t) => ({ x: a.x + ux * s + nx * t, z: a.z + uz * s + nz * t });
    bands.push([at(-8, -10), at(L + 8, -10), at(L + 8, centre), at(-8, centre)]);
  }
  return { palms, bands };
}
