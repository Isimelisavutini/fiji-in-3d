/*
  The Fiji Airways / FinanceHub building on the corner of Victoria Parade and Central Street, Suva:
  a ground floor of shops and five office floors.

  Drawn from the user's two pencil sketches of the real building (Dec 2026), in parts/building.js:
  ribbon windows between deep bands on Victoria Parade, the egg-crate grid and stair tower on Central
  Street, diamond-glass shopfronts under the wrap-around canopy, and the corner LED billboard with
  moving text (parts/billboard.js). ../../../blocks/victoria-parade-central-street/site.js puts it
  on its OpenStreetMap lot at the Central Street corner, next to the Regal Building.

  Model frame: x = 0 is the Victoria Parade face (+x towards the road), +z towards Central Street.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { buildFijiAirwaysBuilding } from './parts/building.js';

export const meta = { id: 'fiji-airways-building', name: 'Fiji Airways / FinanceHub building', storeys: 5, size: [42, 25] };

export function build() {
  const g = new THREE.Group(); g.name = meta.name;
  g.userData.parts = buildFijiAirwaysBuilding(g);
  return g;
}
