/*
  The west side of Scott Street, Suva, from Central Street to Edward Street: the Westpac building, the
  Chands Clothing building and the Suva General Post Office, from the user's street photos and satellite view
  (Dec 2026). The satellite view gives the row's proportions: the post office takes the ground of OpenStreetMap's
  two northern outlines and the footpath mapped between them, and Chands Clothing part of the bank's.

  markScottStreetRow(map) runs before the roads are laid: it takes that footpath out and tags the three outlines so the generic buildings and business signs
  leave them alone; buildScottStreetRow stands each model on its lot. The fan palm and the litter bin on
  the footpath are placed by eye. The planted strip and green railing between the two carriageways in the
  photos are not here: the map's carriageways touch, so there is no ground for them.
*/
import * as THREE from '../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../city/graphics/batch.js';
import { fill } from '../../../../../../../../city/shared/facade.js';
import { inside, offsetOutline } from '../../../../../../../../city/shared/outline.js';
import { points } from '../../../../../../../../city/map/projection.js';
import { terrain } from '../../../../../../../../city/world/terrain/heights.js';
import { groundRange } from '../../../../../../../../city/world/terrain/drape.js';
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../../../city/graphics/time-of-day.js';
import { TREES } from '../../../../../../../../city/trees/index.js';
import * as WESTPAC from '../../buildings/offices/westpac-building/model.js';
import * as CHANDS from '../../buildings/shopping/chands-clothing-building/model.js';
import * as POST from '../../buildings/offices/suva-general-post-office/model.js';

/* a model frame on the map: its origin is corner a of the mapped outline, +x runs from a to b */
function frame(a, b) {
  const L = Math.hypot(b.x - a.x, b.z - a.z), u = { x: (b.x - a.x) / L, z: (b.z - a.z) / L };
  return { o: a, yaw: -Math.atan2(u.z, u.x), toMap: ({ x, z }) => ({ x: a.x + x * u.x - z * u.z, z: a.z + x * u.z + z * u.x }) };
}
/* the outlines on the map, by a point inside each, and the building that stands there now */
const MAPPED = { westpac: [{ x: -1185, z: -128 }, WESTPAC.meta.id], post: [{ x: -1155, z: -172 }, POST.meta.id], south: [{ x: -1165, z: -142 }, POST.meta.id] };
/* `in` is a point inside each building; `front` is how many of the model's corners lie on the street */
const LOTS = {
  westpac: { M: WESTPAC, in: { x: -1185, z: -128 }, front: 4, prints: [WESTPAC.OUTLINE, WESTPAC.SHOP_OUTLINE], f: frame({ x: -1209.2, z: -122.2 }, { x: -1183.1, z: -105 }) },
  chands:  { M: CHANDS,  in: { x: -1167, z: -138 }, front: 2, prints: [CHANDS.OUTLINE], f: frame({ x: -1166.58, z: -129.35 }, { x: -1154.6, z: -142 }) },
  post:    { M: POST,    in: { x: -1155, z: -172 }, front: 4, prints: [POST.OUTLINE], f: frame({ x: -1154.6, z: -142 }, { x: -1145, z: -177 }) },
};
/* the outlines this row builds on, in map metres */
export const FOOTPRINTS = Object.fromEntries(Object.entries(LOTS).map(([k, l]) => [k, l.prints.map(P => P.map(l.f.toMap))]));

export function markScottStreetRow(map) {
  const ix = {};
  for (const [k, [p]] of Object.entries(MAPPED)) {
    const i = map.buildings.findIndex(b => inside(points(b.p), p.x, p.z)); if (i < 0) return null;
    ix[k] = i;
  }
  for (const [k, [, id]] of Object.entries(MAPPED)) map.buildings[ix[k]].v = id;
  map.roads = map.roads.filter(r => !(r.t === 'footway' && points(r.p).some((a, i, P) => P[i + 1] && inside(FOOTPRINTS.post[0], (a.x + P[i + 1].x) / 2, (a.z + P[i + 1].z) / 2))));
  // no street trees on the footpath in front, where the canopies are
  const walk = [[-16, 9], [35.5, 9], [35.5, -34.8], [-16, -34.8]].map(([x, z]) => LOTS.westpac.f.toMap({ x, z }));
  (map.keepOut ||= []).push(walk, ...['chands', 'post'].map(k => offsetOutline(FOOTPRINTS[k][0], 3)));
  return ix;
}

export function buildScottStreetRow(scene, map) {
  if (!map.buildings.some(b => b.v === WESTPAC.meta.id)) return null;
  const root = new THREE.Group(), std = (color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
  const M = { stone: std('#7d7a75'), orange: std('#c9501f', 0.7), dark: std('#2a2c2e'), trunk: std('#8b8378') }, glow = [], out = {};
  for (const [k, l] of Object.entries(LOTS)) {                       // each floor is level with the highest point of its footpath, on a base down to the lowest ground
    const model = l.M.build(), y = groundRange(FOOTPRINTS[k][0].slice(0, l.front))[1] + 0.1, low = Math.min(...FOOTPRINTS[k].map(P => groundRange(P)[0]));
    const height = new THREE.Box3().setFromObject(model).max.y;
    model.position.set(l.f.o.x, y, l.f.o.z); model.rotation.y = l.f.yaw; root.add(model); glow.push(...model.userData.glow);
    for (const P of FOOTPRINTS[k]) fill(root, offsetOutline(P, -0.06), Math.min(low, y) - 0.6, y, M.stone);
    out[k] = { ...l.in, y, height };
  }
  // the fan palm and the litter bin outside the bank's corner
  const spot = p => { const q = LOTS.westpac.f.toMap(p), g = new THREE.Group(); g.position.set(q.x, terrain.ground(q.x, q.z), q.z); root.add(g); return g; };
  const palmAt = { x: WESTPAC.W + 2.1, z: -7.8 }; spot(palmAt).add(TREES.find(t => t.meta.id === 'fan-palm').build({ seed: 12 }));
  { const g = spot({ x: WESTPAC.W + 1.7, z: -9.6 }), o = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.24, 0.75, 10), M.orange), t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 10), M.dark); o.position.y = 0.65; t.position.y = 1.06; g.add(o, t); }

  const group = batch(root, 'scott-street-row'); scene.add(group);
  const apply = minutes => { const night = timeOfDayProfile(minutes).night || 0; for (const m of glow) m.emissiveIntensity = night * 0.75; POST.setClock(group, minutes); };
  apply(getTimeOfDay()); onTimeOfDayChange(apply);
  return { group, ...out, palm: LOTS.westpac.f.toMap(palmAt) };
}
