/*
  Government Buildings on Victoria Parade, Suva (Parliament and the courts): raised on its real OpenStreetMap
  outline with the civic stone block model (model.js), courtyard entrance and separate clock tower on the Gladstone Road side.
  OpenStreetMap has it as an unnamed government building; tools/build-suva-map.py marks it v: 'government-buildings'.
*/
import * as THREE from '../../../../shared/three.js';
import { batch } from '../../../../shared/batch.js';
import { inside } from '../../../../shared/outline.js';
import { points } from '../../../../map/projection.js';
import { seatAll } from '../../../../world/terrain/drape.js';
import * as MODEL from './model.js';

export function buildGovernmentBuildings(scene, map) {
  const b = map.buildings.find(b => b.v === 'government-buildings'); if (!b) return null;
  const P = points(b.p), c = { x: P.reduce((s, p) => s + p.x, 0) / P.length, z: P.reduce((s, p) => s + p.z, 0) / P.length };
  // The central projection opens north into the grounds. The clock tower stands in the east wing.
  const entrance = { x: -1105.5 - c.x, z: 621.75 - c.z, yaw: Math.PI };
  const clockTower = { x: -1030.0 - c.x, z: 652.5 - c.z, yaw: Math.PI / 2 };
  const root = new THREE.Group();
  const block = MODEL.build({ outline: P.map(p => ({ x: p.x - c.x, z: p.z - c.z })), storeys: b.l || 2, name: b.n || 'Government Buildings', entrance, clockTower });
  block.position.set(c.x, 0, c.z); root.add(block);
  const out = batch(seatAll(root), 'government-buildings');
  scene.add(out);
  return { group: out, storeys: b.l || 2, facesGrounds: !inside(P, -1105.5, 619.75) && inside(P, -1105.5, 623.75), clockInEastWing: inside(P, -1030.0, 652.5) };
}
