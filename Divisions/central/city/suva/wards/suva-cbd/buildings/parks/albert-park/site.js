/*
  Albert Park, Suva: the pavilion on its OpenStreetMap footprint, the striped field with its rugby
  pitch, the white rail round the footpath, the palms along Victoria Parade and Constitution Avenue,
  the tennis courts in the south-east corner, and the floodlights at night.
  markAlbertPark(map) tags the pavilion's footprint so the generic building layer leaves it to us.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/graphics/batch.js';
import { seatAll } from '../../../../../../../../../city/world/terrain/drape.js';
import { parkLayout, pavilionIndex } from './layout.js';
import * as PAVILION from './model.js';
import { buildField } from './grounds/field.js';
import { buildFence } from './grounds/fence.js';
import { buildPalms } from './grounds/palms.js';
import { buildTennis } from './grounds/tennis.js';
import { buildNightLight } from './grounds/night.js';
import { buildRearGarden } from './grounds/rear-garden.js';
import { buildShadeTrees } from './grounds/shade-trees.js';

export function markAlbertPark(map) {
  const i = pavilionIndex(map);
  if (i >= 0 && !map.buildings[i].v) map.buildings[i].v = 'albert-park-pavilion';
  return i;
}

export function buildAlbertPark(scene, map) {
  const lay = parkLayout(map);
  if (!lay) return null;
  const root = new THREE.Group();
  const pv = lay.pavilion, stand = PAVILION.build({ L: pv.L, D: pv.D, outline: pv.outline });
  stand.position.set(pv.origin.x, 0, pv.origin.z); stand.rotation.y = pv.yaw;
  root.add(stand);
  buildField(root, lay);
  buildFence(root, lay);
  const palms = buildPalms(root, map);
  const courts = buildTennis(root, lay);
  const rearPalms = buildRearGarden(root, map, lay);
  const shadeTrees = buildShadeTrees(root, map, lay);
  seatAll(root);
  const out = batch(root, 'albert-park');
  scene.add(out);
  const light = new THREE.Group(); buildNightLight(light, lay); seatAll(light); scene.add(light);
  return { group: out, light, palms, rearPalms, shadeTrees, courts, pavilion: { x: pv.origin.x, z: pv.origin.z, yaw: pv.yaw, L: pv.L, D: pv.D } };
}
