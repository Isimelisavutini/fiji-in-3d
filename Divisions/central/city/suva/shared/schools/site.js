/*
  Suva's schools on their real grounds. For each school in index.js, the grounds are the
  OpenStreetMap area with the same name (they are already tinted and planted as open land, and the
  school buildings inside are ordinary footprints). Here each school gets its gate and name board on
  the edge of its grounds nearest a road, facing the road.
  Guessed: where the gate is along that edge, and the colours (primary blue, secondary maroon).
*/
import * as THREE from '../../../../../../city/shared/three.js';
import { batch } from '../../../../../../city/graphics/batch.js';
import { points } from '../../../../../../city/map/projection.js';
import { nearestRoad } from '../../../../../../city/map/roads.js';
import { seatAll } from '../../../../../../city/world/terrain/drape.js';
import { SCHOOLS } from './index.js';
import { buildGate } from './gate.js';

const COLOURS = { primary: { trim: '#1f4e79' }, secondary: { trim: '#7a1f2b' }, 'primary and secondary': { trim: '#2f5d3a' } };

export function buildSchools(scene, map, roads) {
  const root = new THREE.Group(), placed = [];
  for (const s of SCHOOLS) {
    const a = map.areas.find(a => a.k === 'campus' && a.n === s.osm); if (!a) continue;
    const P = points(a.p); let best = null;
    for (let i = 0; i < P.length; i++) {          // the point on the outline closest to a road
      const p = P[i], q = P[(i + 1) % P.length];
      for (const t of [0.25, 0.5, 0.75]) {
        const x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t, r = nearestRoad(roads, x, z, 60);
        if (r && (!best || r.dist < best.r.dist)) best = { x, z, r };
      }
    }
    if (!best) continue;
    // keep the gate off the road: at least the road's half width plus a footpath back from its middle,
    // stepping in towards the grounds' centre when the outline runs along or across the road
    const cx = P.reduce((t, p) => t + p.x, 0) / P.length, cz = P.reduce((t, p) => t + p.z, 0) / P.length;
    const back = best.r.road.width / 2 + 4;
    if (best.r.dist < back) {
      let dx = best.x - best.r.x, dz = best.z - best.r.z, L = Math.hypot(dx, dz);
      if (L < 0.5) { dx = cx - best.r.x; dz = cz - best.r.z; L = Math.hypot(dx, dz) || 1; }
      best.x = best.r.x + dx / L * back; best.z = best.r.z + dz / L * back;
    }
    const gate = buildGate(s.name, COLOURS[s.level]);
    gate.position.set(best.x, 0, best.z);
    gate.rotation.y = Math.atan2(best.r.x - best.x, best.r.z - best.z);   // +z faces the road
    root.add(gate);
    placed.push({ id: s.id, name: s.name, level: s.level, x: best.x, z: best.z, road: best.r.road.name || null, dist: Math.hypot(best.x - best.r.x, best.z - best.r.z), clear: Math.hypot(best.x - best.r.x, best.z - best.r.z) - best.r.road.width / 2 });
  }
  if (!placed.length) return null;
  const out = batch(seatAll(root), 'suva-schools');
  scene.add(out);
  return { group: out, schools: placed };
}
