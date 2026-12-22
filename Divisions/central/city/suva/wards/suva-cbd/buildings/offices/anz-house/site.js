/*
  Stands ANZ House on its OpenStreetMap outline in the Suva map (© OpenStreetMap contributors, ODbL),
  with parked cars on the deck behind and the red fire hydrant on the footpath. markAnzHouse(map) tags the
  outline so the generic buildings and business signs leave it alone.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/graphics/batch.js';
import { fill } from '../../../../../../../../../city/shared/facade.js';
import { inside, offsetOutline } from '../../../../../../../../../city/shared/outline.js';
import { points } from '../../../../../../../../../city/map/projection.js';
import { terrain } from '../../../../../../../../../city/world/terrain/heights.js';
import { groundRange } from '../../../../../../../../../city/world/terrain/drape.js';
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../../../../city/graphics/time-of-day.js';
import { VEHICLES } from '../../../../../../../../../city/vehicles/index.js';
import * as ANZ from './model.js';

/* the mapped front, from its Pratt Street end to its J.R White end */
const A = { x: -1150.3, z: -78.4 }, B = { x: -1169.4, z: -62.7 }, IN = { x: -1152, z: -61 };
const L = Math.hypot(B.x - A.x, B.z - A.z), u = { x: (B.x - A.x) / L, z: (B.z - A.z) / L }, yaw = -Math.atan2(u.z, u.x);
export const toMap = ({ x, z }) => ({ x: A.x + x * u.x - z * u.z, z: A.z + x * u.z + z * u.x });
export const FOOTPRINTS = { bank: ANZ.OUTLINE.map(toMap), deck: ANZ.DECK_OUTLINE.map(toMap) };

export function markAnzHouse(map) {
  const i = map.buildings.findIndex(b => inside(points(b.p), IN.x, IN.z)); if (i < 0) return null;
  map.buildings[i].v = ANZ.meta.id;
  (map.keepOut ||= []).push([[-4, 5.5], [29.5, 5.5], [29.5, -47], [-4, -47]].map(([x, z]) => toMap({ x, z })));   // no street trees through the canopy
  return i;
}

export function buildAnzHouse(scene, map) {
  if (!map.buildings.some(b => b.v === ANZ.meta.id)) return null;
  const root = new THREE.Group(), model = ANZ.build(), stone = new THREE.MeshStandardMaterial({ color: '#7d7a75', roughness: 0.95 });
  // the floor is level with the highest ground along the front, on a base that goes down to the lowest ground
  const y = groundRange(FOOTPRINTS.bank.slice(0, 2))[1] + 0.1, low = Math.min(...Object.values(FOOTPRINTS).map(P => groundRange(P)[0]));
  const height = new THREE.Box3().setFromObject(model).max.y;
  model.position.set(A.x, y, A.z); model.rotation.y = yaw; root.add(model);
  for (const P of Object.values(FOOTPRINTS)) fill(root, offsetOutline(P, -0.06), Math.min(low, y) - 0.6, y, stone);
  { const paving = new THREE.MeshStandardMaterial({ color: '#b9b5ad', roughness: 0.95 }), P = [[-2.4, 3], [28, 3], [28, 0], [-2.4, 0]].map(([x, z]) => toMap({ x, z }));   // paved from the wall to the footpath, under the canopy
    fill(root, P, Math.min(low, y) - 0.6, y - 0.02, paving); }

  // cars nose-in along the deck's Joske Street edge
  const D = ANZ.DECK, kinds = ['hatchback', 'suv-white', 'taxi-sedan', 'hatchback', 'double-cab-ute', 'suv-4x4'];
  [0, 1, 3, 4, 5, 7].forEach((bay, i) => {
    const car = VEHICLES.find(v => v.meta.id === kinds[i]).build({ seed: 40 + i }); car.position.set(D.x0 + 2.35 + bay * 2.6, D.y, D.z0 + 3); car.rotation.y = i % 2 ? Math.PI : 0; model.add(car);
  });
  // the hydrant by the kerb, in front of the cash machines
  { const q = toMap({ x: 17.5, z: 3.9 }), g = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: '#a8322b', roughness: 0.6 }), dark = new THREE.MeshStandardMaterial({ color: '#4a3a35', roughness: 0.7 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.8, 8), red), cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.25, 8), dark); post.position.y = 0.4; cap.position.y = 0.9; g.add(post, cap);
    g.position.set(q.x, terrain.ground(q.x, q.z), q.z); root.add(g); }

  const group = batch(root, 'anz-house'); scene.add(group);
  const apply = minutes => { const night = timeOfDayProfile(minutes).night || 0; for (const [m, k] of model.userData.glow) m.emissiveIntensity = night * k; };
  apply(getTimeOfDay()); onTimeOfDayChange(apply);
  return { group, ...toMap({ x: 11, z: -12 }), y, height };
}
