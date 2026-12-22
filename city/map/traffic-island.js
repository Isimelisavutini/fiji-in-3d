/*
  The edge of a traffic island: the ground round point C, `pad` metres in from the kerbs of the map's roads
  that enclose it. Returns a ring of {x, z} points. Side lanes marked `service` are ignored.
*/
import { points } from './projection.js';
import { roadWidth, PATHS } from './road-width.js';

export function islandAt(map, C, pad, reach = 45) {
  const near = map.roads.filter(r => !PATHS.has(r.t) && r.t !== 'service').map(r => ({ P: points(r.p), pad: roadWidth(r) / 2 + pad }))
    .filter(r => r.P.some(p => Math.hypot(p.x - C.x, p.z - C.z) < reach));
  const hit = (x, z) => near.some(r => r.P.some((a, k) => {
    const b = r.P[k + 1]; if (!b) return false;
    const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(a.x + dx * t - x, a.z + dz * t - z) < r.pad;
  }));
  const out = [];
  for (let deg = 0; deg < 360; deg += 4) {
    const ux = Math.cos(deg * Math.PI / 180), uz = Math.sin(deg * Math.PI / 180); let d = 0.5;
    while (d < 40 && !hit(C.x + ux * d, C.z + uz * d)) d += 0.1;
    out.push({ x: C.x + ux * d, z: C.z + uz * d });
  }
  return out;
}
