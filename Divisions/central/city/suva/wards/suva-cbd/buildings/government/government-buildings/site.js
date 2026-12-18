/*
  Government Buildings on Victoria Parade, Suva (Parliament and the courts): raised on its real OpenStreetMap
  outline with the civic stone block model (model.js), its lawns (grounds.js), grounds entrance and the clock tower on Southern Cross Road.
  OpenStreetMap has it as an unnamed government building; tools/build-suva-map.py marks it v: 'government-buildings'.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/graphics/batch.js';
import { inside } from '../../../../../../../../../city/shared/outline.js';
import { points } from '../../../../../../../../../city/map/projection.js';
import { seatAll } from '../../../../../../../../../city/world/terrain/drape.js';
import * as MODEL from './model.js';
import { buildGovernmentLawns } from './grounds.js';

export function buildGovernmentBuildings(scene, map) {
  const b = map.buildings.find(b => b.v === 'government-buildings'); if (!b) return null;
  const P = points(b.p), c = { x: P.reduce((s, p) => s + p.x, 0) / P.length, z: P.reduce((s, p) => s + p.z, 0) / P.length };
  // The garden portico faces west; the clock tower sits in the Southern Cross Road wing.
  const entrance = { x: -1162.24 - c.x, z: 619 - c.z, yaw: -Math.PI / 2 };
  const clockTower = { x: -1103.5 - c.x, z: 665.5 - c.z, yaw: 0 };
  const root = new THREE.Group();
  const block = MODEL.build({ outline: P.map(p => ({ x: p.x - c.x, z: p.z - c.z })), storeys: b.l || 2, name: b.n || 'Government Buildings', entrance, clockTower });
  block.position.set(c.x, 0, c.z); root.add(block);
  const lawns = new THREE.Group(); buildGovernmentLawns(lawns); root.add(lawns);   // lawns, walk and statue plinth (grounds.js)
  const out = batch(seatAll(root), 'government-buildings');
  scene.add(out);
  return { group: out, storeys: b.l || 2, facesGrounds: !inside(P, -1164.24, 619) && inside(P, -1160.24, 619), clockInSouthWing: inside(P, -1103.5, 665.5) };
}
