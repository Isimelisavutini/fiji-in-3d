/*
  Where things are, all from the OpenStreetMap data in the Suva map:
    - the pavilion: the building that the "Albert Park Grandstand" entry points to; its longest edge
      is the front, facing into the park
    - the park: the "Albert Park" area, and the "Albert Park Footpath" ring round it
    - the tennis courts: the "Albert Park Tennis Courts" area and the clubhouse building inside it
*/
import { points } from '../../../../../../../../../city/map/projection.js';
import { inside } from '../../../../../../../../../city/shared/outline.js';

const centroid = P => { let x = 0, z = 0; for (const p of P) { x += p.x; z += p.z; } return { x: x / P.length, z: z / P.length }; };

export function pavilionIndex(map) {
  const b = (map.businesses || []).find(e => e.n === 'Albert Park Grandstand');
  return b && map.buildings[b.b] ? b.b : -1;
}

export function parkLayout(map) {
  const park = (map.areas || []).find(a => a.n === 'Albert Park');
  const bi = pavilionIndex(map);
  if (!park || bi < 0) return null;
  const parkP = points(park.p), pc = centroid(parkP);
  const outlineW = points(map.buildings[bi].p);
  // the front: the longest edge of the footprint
  let best = null;
  for (let i = 0; i < outlineW.length; i++) {
    const a = outlineW[i], b = outlineW[(i + 1) % outlineW.length], L = Math.hypot(b.x - a.x, b.z - a.z);
    if (!best || L > best.L) best = { a, b, L };
  }
  const o = { x: (best.a.x + best.b.x) / 2, z: (best.a.z + best.b.z) / 2 };
  let n = { x: -(best.b.z - best.a.z) / best.L, z: (best.b.x - best.a.x) / best.L };
  if (n.x * (pc.x - o.x) + n.z * (pc.z - o.z) < 0) n = { x: -n.x, z: -n.z };
  const yaw = Math.atan2(n.x, n.z), ax = { x: Math.cos(yaw), z: -Math.sin(yaw) };   // the model's +x in the world
  const toLocal = p => ({ x: (p.x - o.x) * ax.x + (p.z - o.z) * ax.z, z: (p.x - o.x) * n.x + (p.z - o.z) * n.z });
  const outline = outlineW.map(toLocal);
  // depth of the main stand: the first step back in the outline (the rear wings go deeper)
  const depths = outline.map(p => -p.z).filter(d => d > 5);
  const D = Math.min(16, Math.max(12, Math.min(...depths)));
  const path = (map.roads || []).find(r => r.n === 'Albert Park Footpath');
  const tennisA = (map.areas || []).find(a => a.n === 'Albert Park Tennis Courts');
  const tennis = tennisA ? points(tennisA.p) : null;
  const club = tennis ? map.buildings.map(b => points(b.p)).find(P => inside(tennis, centroid(P).x, centroid(P).z) && P.length >= 4) : null;
  return {
    pavilion: { index: bi, origin: o, normal: n, axis: ax, yaw, L: best.L, D, outline, outlineW },
    park: parkP, centre: pc,
    ring: path ? points(path.p) : parkP,
    tennis, club,
    // the main rugby pitch, square to the pavilion: touchline 14 m out from the front
    pitch: { x: o.x + n.x * 48, z: o.z + n.z * 48, ux: ax.x, uz: ax.z, w: 100, d: 68 },
  };
}
