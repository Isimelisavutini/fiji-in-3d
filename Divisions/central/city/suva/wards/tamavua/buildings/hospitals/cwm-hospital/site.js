/*
  The Colonial War Memorial Hospital (CWM) on Waimanu Road, Suva: its two named blocks, the main
  hospital and the maternity unit, raised on their real OpenStreetMap outlines with the
  hospital-block model (divisions/central/city/suva/buildings/hospitals/cwm-hospital/model.js). The other buildings in the
  hospital grounds are ordinary footprints and are built with the rest of the city.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/graphics/batch.js';
import { points } from '../../../../../../../../../city/map/projection.js';
import { seatAll } from '../../../../../../../../../city/world/terrain/drape.js';
import { BUILDINGS } from '../../../../../../../../../city/buildings/index.js';

const MODEL = BUILDINGS['multi-storey'].find(m => m.meta.id === 'hospital-block');

export function buildCWM(scene, map) {
  const blocks = map.buildings.filter(b => b.v === 'cwm'); if (!blocks.length) return null;
  const root = new THREE.Group();
  for (const b of blocks) {
    const P = points(b.p), c = { x: P.reduce((s, p) => s + p.x, 0) / P.length, z: P.reduce((s, p) => s + p.z, 0) / P.length };
    const g = MODEL.build({ outline: P.map(p => ({ x: p.x - c.x, z: p.z - c.z })), storeys: b.l || 3, name: b.n });
    g.position.set(c.x, 0, c.z); root.add(g);
  }
  const out = batch(seatAll(root), 'cwm-hospital');
  scene.add(out);
  return { group: out, blocks: blocks.map(b => ({ name: b.n, storeys: b.l })) };
}
