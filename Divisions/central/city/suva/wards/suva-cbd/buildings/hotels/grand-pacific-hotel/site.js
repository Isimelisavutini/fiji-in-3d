/*
  Grand Pacific Hotel on Victoria Parade. The heritage building and modern wings share the
  mapped hotel footprint. The mapped pool and grass anchor the grounds on the harbour side.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/graphics/batch.js';
import { seatAll } from '../../../../../../../../../city/world/terrain/drape.js';
import { slab } from '../../../../../../../../../city/shared/outline.js';
import { terrain } from '../../../../../../../../../city/world/terrain/heights.js';
import { frontPoint, hotelLayout } from './layout.js';
import { buildHotelGrounds } from './grounds.js';
import * as MODEL from './model.js';

const ENTRANCE_GRADE_D = 8.0;
const ENTRY_BASE_BELOW_GRADE = 0.12;
const FOUNDATION = '#d8d3c8';

export function buildGPH(scene, map) {
  const layout = hotelLayout(map);
  if (!layout) return null;
  const { building, outline, centre, entrance } = layout;
  const storeys = building.l || 2;
  const root = new THREE.Group();
  const hotel = MODEL.build({
    outline: outline.map(p => ({ x: p.x - centre.x, z: p.z - centre.z })),
    storeys,
    name: building.n || 'Grand Pacific Hotel',
    entrance,
  });
  hotel.position.set(centre.x, 0, centre.z);
  root.add(hotel);
  buildHotelGrounds(root, map, layout);
  seatAll(root);
  if (layout.front) {
    // Seat the steps at the approach. Extend the footing toward the lower harbour side.
    const approach = frontPoint(layout.front, 0, ENTRANCE_GRADE_D);
    const base = terrain.ground(approach.x, approach.z) - ENTRY_BASE_BELOW_GRADE;
    const lift = base - hotel.position.y;
    if (lift > 0.02) {
      slab(root, outline, hotel.position.y, lift, FOUNDATION);
      hotel.position.y = base;
    }
  }
  const out = batch(root, 'grand-pacific-hotel');
  scene.add(out);
  return { group: out, storeys, facesRoad: !!entrance };
}
