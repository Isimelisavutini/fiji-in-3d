/*
  TLTB Building on Victoria Parade, Suva: the model (model.js) on its real OpenStreetMap outline, with
  its street front (grounds.js) and canopy lights (night.js).
  Found in the Suva map as the L-shaped building at the corner of Victoria Parade and Thurston Street
  (the "iTaukei Land Trust Board" place point of Overture / AllThePlaces falls inside it); the small
  building in front of it on Victoria Parade is the drop-off canopy, the ones behind it the yard.
  The mapped outline sits well inside the lot (about 6 m short of the Victoria Parade footpath and
  14 m short of Thurston Street), so the user's scene is scaled (model.js SCALE) to fill the lot
  between the two footpaths: SITE below.
  markTltb(map) tags the footprints on the lot so the generic building layer leaves them to us, and
  gives the main one the lot's outline, so street trees are not planted inside the building.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/graphics/batch.js';
import { inside } from '../../../../../../../../../city/shared/outline.js';
import { points } from '../../../../../../../../../city/map/projection.js';
import { seatAll } from '../../../../../../../../../city/world/terrain/drape.js';
import * as MODEL from './model.js';
import { buildGrounds } from './grounds.js';
import { buildNightLight } from './night.js';

export const TLTB_POINT = { x: -1211, z: 505 };       // iTaukei Land Trust Board (Overture places)
/* the lot, world metres: Victoria Parade kerb at x -1232 (centre -1237, 10 m wide), Thurston Street kerb at
   z 541 (centre 544, 6 m wide); north edge = the mapped outline's north edge; east = the commercial block edge */
/* the strip between TLTB's north wall and its fence on the Mobil boundary (street photo: palm, papaya) */
const NORTH_GARDEN = 2.6;
export const SITE = { west: -1222, east: -1180, north: 476.7, south: 537, fenceSouth: 539.6, canopyWest: -1230.3 };

function find(map, p, minPts) {
  let best = -1, bestN = 0;
  map.buildings.forEach((b, i) => {
    const n = b.p.length / 2;
    if (n >= minPts && n > bestN && inside(points(b.p), p.x, p.z)) { best = i; bestN = n; }
  });
  return best;
}

const onSite = (x, z) => x > SITE.canopyWest - 1 && x < SITE.east && z > SITE.north - 0.5 && z < SITE.south;

export function tltbIndices(map) {
  const main = find(map, TLTB_POINT, 10);
  if (main < 0) return null;
  const parts = [];
  map.buildings.forEach((b, i) => {
    if (i === main || b.v) return;
    const P = points(b.p), c = P.reduce((s, p) => ({ x: s.x + p.x / P.length, z: s.z + p.z / P.length }), { x: 0, z: 0 });
    if (onSite(c.x, c.z)) parts.push(i);
  });
  return { main, parts };
}

export function markTltb(map) {
  const ix = tltbIndices(map); if (!ix) return null;
  const b = map.buildings[ix.main];
  if (b.v) return ix;
  b.v = 'tltb'; b.osm = b.p;
  b.p = [SITE.canopyWest, SITE.north, SITE.east, SITE.north, SITE.east, SITE.fenceSouth, SITE.canopyWest, SITE.fenceSouth];
  for (const i of ix.parts) map.buildings[i].v = 'tltb-part';
  return ix;
}

export function buildTltb(scene, map) {
  if (!map.buildings.some(b => b.v === 'tltb')) return null;
  const origin = { x: SITE.west, z: SITE.south };       // the building's south-west corner
  const lot = { x1: SITE.east - SITE.west, zN: SITE.north - SITE.south };
  const root = new THREE.Group();
  const site = new THREE.Group(); site.position.set(origin.x, 0, origin.z); root.add(site);
  // Wing A runs on north to a garden strip and fence on the boundary with the Mobil station
  const northEnd = MODEL.fromScene(0, -25.47).z, wanted = lot.zN + NORTH_GARDEN;
  const building = MODEL.build({ northExtra: Math.max(0, northEnd - wanted) });
  site.add(building);
  const palms = buildGrounds(site, lot);
  // the textured parts (curtain wall, ribbons, checkerboard, stucco, signs) keep their own UVs
  site.traverse(o => { if (o.isMesh && (Array.isArray(o.material) || o.material.map)) o.userData.sign = true; });
  const out = batch(seatAll(root), 'tltb-building');
  scene.add(out);
  const light = new THREE.Group(); light.position.set(origin.x, 0, origin.z); buildNightLight(light); seatAll(light); scene.add(light);
  const box = new THREE.Box3().setFromObject(building);
  return { group: out, light, palms, x: origin.x + 16, z: origin.z - 24, origin, lot, scale: MODEL.SCALE, height: box.max.y - box.min.y };
}
