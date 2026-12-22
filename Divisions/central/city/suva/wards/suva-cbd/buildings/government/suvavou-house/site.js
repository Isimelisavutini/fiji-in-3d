/*
  Suvavou House on Victoria Parade, Suva: the user's pasted scene (model.js) on its real lot, with
  the scene's palms and the lobby glow after dark (night.js).
  Found in the Suva map as the ten-storey office building that holds the Overture place point
  "Suvavou House"; the narrow ten-storey strip on its Victoria Parade front and the one-storey
  building by the south lane are on the same lot. markSuvavou(map) tags them so the generic
  building layer leaves them to us, and gives the main one the lot's outline, so street trees are
  not planted inside it.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/graphics/batch.js';
import { inside } from '../../../../../../../../../city/shared/outline.js';
import { points, toXZ } from '../../../../../../../../../city/map/projection.js';
import { seatAll } from '../../../../../../../../../city/world/terrain/drape.js';
import * as MODEL from './model.js';
import { lightUp } from './night.js';

export const SUVAVOU_POINT = toXZ(-18.14464, 178.42298);     // Overture place "Suvavou House"

/* the lot, world metres: Victoria Parade centre x -1237 (10 m wide, so the kerb is at -1242), the back
   lane at x -1299, the driveway north of the building at z 499 and the lane south of it at z 547 (6 m) */
export const SITE = { east: -1243.5, west: -1298, north: 500.6, south: 543.6 };
/* where the scene's tower middle sits: its flagpole (scene z 15.6) 2 m inside the Victoria Parade kerb,
   its annex fence (scene x -21.5) by the south lane */
export const ORIGIN = { x: SITE.east - 15.6 * MODEL.SD, z: SITE.south - 21.5 * MODEL.SA };

function find(map, p, minPts) {
  let best = -1, bestN = 0;
  map.buildings.forEach((b, i) => {
    const n = b.p.length / 2;
    if (n >= minPts && n > bestN && inside(points(b.p), p.x, p.z)) { best = i; bestN = n; }
  });
  return best;
}

const onSite = (x, z) => x > SITE.west && x < SITE.east && z > SITE.north && z < SITE.south;

export function suvavouIndices(map) {
  const main = find(map, SUVAVOU_POINT, 4);
  if (main < 0) return null;
  const parts = [];
  map.buildings.forEach((b, i) => {
    if (i === main || b.v) return;
    const P = points(b.p), c = P.reduce((s, p) => ({ x: s.x + p.x / P.length, z: s.z + p.z / P.length }), { x: 0, z: 0 });
    if (onSite(c.x, c.z)) parts.push(i);
  });
  return { main, parts };
}

export function markSuvavou(map) {
  const ix = suvavouIndices(map); if (!ix) return null;
  const b = map.buildings[ix.main];
  if (b.v) return ix;
  b.v = 'suvavou-house'; b.osm = b.p;
  b.p = [SITE.west, SITE.north, SITE.east, SITE.north, SITE.east, SITE.south, SITE.west, SITE.south];
  for (const i of ix.parts) map.buildings[i].v = 'suvavou-part';
  return ix;
}

/* is (x, z) on a road (with a little margin)? */
function onRoad(map, x, z, margin = 0.8) {
  for (const r of map.roads) {
    const p = r.p, half = (r.w || 6) / 2 + margin;
    for (let k = 0; k + 3 < p.length; k += 2) {
      const ax = p[k], az = p[k + 1], dx = p[k + 2] - ax, dz = p[k + 3] - az, L = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
      if (Math.hypot(ax + dx * t - x, az + dz * t - z) < half) return true;
    }
  }
  return false;
}

export function buildSuvavou(scene, map) {
  if (!map.buildings.some(b => b.v === 'suvavou-house')) return null;
  const root = new THREE.Group();
  const site = new THREE.Group(); site.position.set(ORIGIN.x, 0, ORIGIN.z); root.add(site);
  const building = MODEL.build(); site.add(building);
  const parts = building.userData.parts;
  // the scene's palms at their true size, where they do not land on a road
  let palms = 0;
  parts.palms.forEach((p, i) => {
    const at = MODEL.fromScene(p.x, p.z);
    if (onRoad(map, ORIGIN.x + at.x, ORIGIN.z + at.z)) return;
    const t = p.build(); t.position.set(at.x, 0.25, at.z); t.rotation.y = i * 1.3; site.add(t); palms++;
  });
  // the paved lot, from the Victoria Parade footpath to the back lane: world coordinates at the
  // origin, so seatAll drapes it over the slope
  const w = SITE.east - SITE.west, d = SITE.south - SITE.north;
  const geo = new THREE.BoxGeometry(w, 0.1, d); geo.translate((SITE.east + SITE.west) / 2, 0.03, (SITE.north + SITE.south) / 2);
  const pad = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#b8b3a8', roughness: 0.82 }));
  pad.name = 'Suvavou House lot'; pad.receiveShadow = true; root.add(pad);
  // textured parts (signs, flags, grille) keep their own UVs
  site.traverse(o => { if (o.isMesh && (Array.isArray(o.material) || o.material.map)) o.userData.sign = true; });
  const box = new THREE.Box3().setFromObject(building);
  const out = batch(seatAll(root), 'suvavou-house');
  scene.add(out);
  lightUp(parts);
  const front = MODEL.fromScene(0, 13.3);
  return { group: out, x: ORIGIN.x + front.x, z: ORIGIN.z + front.z, origin: ORIGIN, site: SITE, palms,
    width: box.max.x - box.min.x, depth: box.max.z - box.min.z, height: box.max.y - box.min.y };
}
