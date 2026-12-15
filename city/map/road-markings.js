/*
  Painted lines across the road where traffic must stop or give way (Fiji keeps LEFT, so a line covers
  the left half of a two-way road, from the centre line to the kerb, or the whole width of a one-way road).
  - stop line: solid white, 0.45 m deep, at stop signs and in front of traffic lights
  - give-way line: broken white (0.6 m paint, 0.6 m gap), 0.3 m deep, at give-way signs
  Where: OpenStreetMap stop and give-way signs (map.stops / map.giveWays, each with the direction of
  travel towards its junction), and every approach to a mapped traffic light or signalised crossing
  (crossings.js calls `bar`). Nothing is drawn for signs OpenStreetMap does not have.
*/
import * as THREE from '../shared/three.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { ribbon, dashes } from './road-geometry.js';
import { drape } from '../world/terrain/drape.js';

const Y = 0.085;

/* nearest drivable stretch to (x, z): its unit direction, width and one-way flag */
export function nearestStretch(roads, x, z, within = 8) {
  let best = null;
  for (const { ri, pi } of roads.grid.near(x, z, 30)) {
    const road = roads.network[ri];
    for (const j of [pi - 1, pi]) {
      const a = road.P[j], b = road.P[j + 1]; if (!a || !b) continue;
      const vx = b.x - a.x, vz = b.z - a.z, L2 = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / L2));
      const d = Math.hypot(x - a.x - vx * t, z - a.z - vz * t), L = Math.sqrt(L2);
      if (!best || d < best.d) best = { d, road, dx: vx / L, dz: vz / L, x: a.x + vx * t, z: a.z + vz * t };
    }
  }
  return best && best.d <= within && best.road.type !== 'service' ? best : null;
}

/* the line's two ends across the road, for traffic at (x, z) travelling along (tx, tz) */
export function barEnds(x, z, tx, tz, w, oneway) {
  const lx = tz, lz = -tx;                       // the driver's left
  const near = oneway ? -w / 2 + 0.3 : 0.15, far = w / 2 - 0.3;
  return [{ x: x + lx * near, z: z + lz * near }, { x: x + lx * far, z: z + lz * far }];
}

export function createMarkings() {
  const geos = [];
  return {
    /* a stop ('stop') or give-way ('give_way') line for traffic at (x, z) travelling along (tx, tz) */
    bar(x, z, tx, tz, w, { oneway = false, kind = 'stop' } = {}) {
      const P = barEnds(x, z, tx, tz, w, oneway);
      if (kind === 'give_way') geos.push(...dashes(P, 0.6, 0.6, 0.15, Y));
      else geos.push(ribbon(P, 0.225, Y));
    },
    get count() { return geos.length; },
    mesh(color = '#f6f5ee') {
      if (!geos.length) return null;
      const m = new THREE.Mesh(drape(mergeGeometries(geos)), new THREE.MeshStandardMaterial({ color, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, side: THREE.DoubleSide }));
      m.name = 'stop-and-give-way-lines'; m.receiveShadow = true;
      return m;
    },
  };
}

/* lines at the mapped stop and give-way signs */
export function signLines(marks, map, roads) {
  let stops = 0, giveWays = 0;
  for (const [list, kind] of [[map.stops || [], 'stop'], [map.giveWays || [], 'give_way']]) for (const s of list) {
    const r = nearestStretch(roads, s.x, s.z); if (!r) continue;
    // travel direction from the map, snapped to the road's own direction
    const along = Math.sign(r.dx * s.dx + r.dz * s.dz) || 1;
    marks.bar(r.x, r.z, r.dx * along, r.dz * along, r.road.width, { oneway: r.road.oneway, kind });
    kind === 'stop' ? stops++ : giveWays++;
  }
  return { stops, giveWays };
}
