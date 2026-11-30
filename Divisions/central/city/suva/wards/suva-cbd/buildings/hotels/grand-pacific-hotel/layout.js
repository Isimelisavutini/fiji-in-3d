import { points } from '../../../../../../../../../city/map/projection.js';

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

export function hotelLayout(map) {
  const building = map.buildings.find(b => b.v === 'gph');
  if (!building) return null;
  const outline = points(building.p);
  const centre = {
    x: outline.reduce((s, p) => s + p.x, 0) / outline.length,
    z: outline.reduce((s, p) => s + p.z, 0) / outline.length,
  };
  // The portico is centred on the wall nearest Victoria Parade.
  const vp = (map.roads || []).filter(r => r.n === 'Victoria Parade').map(r => nearestOn(points(r.p), centre, false)).sort((a, b) => a.d - b.d)[0];
  let front = null, entrance = null;
  if (vp) {
    const w = nearestOn(outline, vp), a = outline[w.i], b = outline[(w.i + 1) % outline.length];
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    let nx = -(b.z - a.z) / length, nz = (b.x - a.x) / length;
    if (nx * (vp.x - w.x) + nz * (vp.z - w.z) < 0) { nx = -nx; nz = -nz; }
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    front = { x, z, nx, nz, roadDepth: (vp.x - x) * nx + (vp.z - z) * nz };
    entrance = { x: x - centre.x, z: z - centre.z, yaw: Math.atan2(nx, nz), frontage: length };
  }
  return { building, outline, centre, front, entrance };
}

export function frontPoint(front, along, depth) {
  return {
    x: front.x + front.nz * along + front.nx * depth,
    z: front.z - front.nx * along + front.nz * depth,
  };
}

export function frontCoordinates(front, x, z) {
  const dx = x - front.x, dz = z - front.z;
  return {
    along: dx * front.nz - dz * front.nx,
    depth: dx * front.nx + dz * front.nz,
  };
}
