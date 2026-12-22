/*
  Stands the old Scott Street corner building and the fish market stalls behind it on their
  OpenStreetMap outlines in the Suva map (© OpenStreetMap contributors, ODbL).
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/graphics/batch.js';
import { inside, slab, offsetOutline } from '../../../../../../../../../city/shared/outline.js';
import { points } from '../../../../../../../../../city/map/projection.js';
import { groundRange } from '../../../../../../../../../city/world/terrain/drape.js';
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../../../../city/graphics/time-of-day.js';
import * as CORNER from './model.js';
import * as FISH from '../suva-fish-market/model.js';

const LOTS = { corner: { id: CORNER.meta.id, x: -1066, z: -350 }, fish: { id: FISH.meta.id, x: -1093.3, z: -337.4 } };

export function markScottStreetCorner(map) {
  const ix = {};
  for (const [k, l] of Object.entries(LOTS)) { const i = map.buildings.findIndex(b => inside(points(b.p), l.x, l.z)); if (i < 0) return null; map.buildings[i].v = l.id; ix[k] = i; }
  return ix;
}
export function buildScottStreetCorner(scene, map) {
  const b = map.buildings.find(q => q.v === LOTS.corner.id), f = map.buildings.find(q => q.v === LOTS.fish.id); if (!b || !f) return null;
  const root = new THREE.Group(), corner = CORNER.build(), fish = FISH.build();
  corner.position.set(CORNER.ORIGIN.x, groundRange(points(b.p))[1] + 0.08, CORNER.ORIGIN.z); root.add(corner);
  const [w, e] = [points(f.p)[0], points(f.p)[3]];                         // the creek side, west end then east end
  fish.position.set(w.x, groundRange(points(f.p))[1] + 0.08, w.z); fish.rotation.y = -Math.atan2(e.z - w.z, e.x - w.x); root.add(fish);
  // footings down to the lowest ground, under the walls, the covered footpaths and the stalls
  const edge = offsetOutline(CORNER.OUTLINE, 3.1), n = edge.length, stone = '#8f8b83';
  slab(corner, CORNER.OUTLINE, -2.5, 2.5, stone);
  CORNER.WALLS.forEach(([a, c, how], i) => { if (how !== 'plain') slab(corner, [a, c, edge[(i + 1) % n], edge[i]], -2.5, 2.5, stone); });
  slab(root, points(f.p), fish.position.y - 2.5, 2.5, stone);
  const out = batch(root, 'scott-street-corner'); scene.add(out);
  const lit = corner.userData.lit, apply = minutes => { lit.emissiveIntensity = 0.12 + (timeOfDayProfile(minutes).night || 0) * 1.4; }; apply(getTimeOfDay()); onTimeOfDayChange(apply);
  const s = new THREE.Box3().setFromObject(corner);
  return { group: out, x: LOTS.corner.x, z: LOTS.corner.z, fish: { x: LOTS.fish.x, z: LOTS.fish.z }, height: s.max.y - corner.position.y, bounds: s };
}
