/*
  FBC Building on Thurston Street, Suva: the user's pasted scene (model.js) on the real lot, and its
  lights after dark (night.js).
  Found in the Suva map as the building that holds the OpenStreetMap point "Fiji Broadcasting Corp."
  (node 9262180154, inside building way 720324020). markFbc(map) tags it so the generic building
  layer leaves it to us. The scene's own lot pad is laid over the ground (draped), so it follows the
  slope instead of sinking into it.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/graphics/batch.js';
import { inside } from '../../../../../../../../../city/shared/outline.js';
import { points, toXZ } from '../../../../../../../../../city/map/projection.js';
import { seatAll } from '../../../../../../../../../city/world/terrain/drape.js';
import * as MODEL from './model.js';
import { lightUp } from './night.js';

export const FBC_POINT = toXZ(-18.1446193, 178.4241202);      // OSM "Fiji Broadcasting Corp."

function find(map, p, minPts) {
  let best = -1, bestN = 0;
  map.buildings.forEach((b, i) => {
    const n = b.p.length / 2;
    if (n >= minPts && n > bestN && inside(points(b.p), p.x, p.z)) { best = i; bestN = n; }
  });
  return best;
}

export function fbcIndex(map) { return find(map, FBC_POINT, 8); }

export function markFbc(map) {
  const i = fbcIndex(map); if (i < 0) return -1;
  if (!map.buildings[i].v) map.buildings[i].v = 'fbc';
  return i;
}

export function buildFbc(scene, map) {
  const i = map.buildings.findIndex(b => b.v === 'fbc'); if (i < 0) return null;
  const P = points(map.buildings[i].p);
  const origin = { x: Math.min(...P.map(p => p.x)), z: Math.min(...P.map(p => p.z)) };   // outline's north-west corner
  const root = new THREE.Group();
  const site = new THREE.Group(); site.position.set(origin.x, 0, origin.z); root.add(site);
  const building = MODEL.build(); site.add(building);
  const parts = building.userData.parts;
  // the lot pad: baked into world coordinates and left at the origin, so seatAll drapes it
  root.updateMatrixWorld(true);
  const pad = parts.lotPad, geo = pad.geometry.clone().applyMatrix4(pad.matrixWorld);
  pad.parent.remove(pad);
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#bdb9b0', roughness: 0.88 }));
  ground.name = 'FBC lot pad'; ground.receiveShadow = true; root.add(ground);
  // textured parts (signs, studios, hedge, fronds, flag) keep their own UVs; instanced hedge keeps its instances
  site.traverse(o => { if (o.isMesh && (o.isInstancedMesh || Array.isArray(o.material) || o.material.map)) o.userData.sign = true; });
  const box = new THREE.Box3().setFromObject(building);
  const out = batch(seatAll(root), 'fbc-building');
  scene.add(out);
  lightUp(parts);
  const front = MODEL.fromScene(-4, 6);
  return { group: out, x: origin.x + front.x, z: origin.z + front.z, origin, lot: MODEL.LOT, scale: [MODEL.SX, MODEL.SY, MODEL.SZ],
    width: box.max.x - box.min.x, depth: box.max.z - box.min.z, height: box.max.y - box.min.y, studios: parts.studioRefs.length };
}
