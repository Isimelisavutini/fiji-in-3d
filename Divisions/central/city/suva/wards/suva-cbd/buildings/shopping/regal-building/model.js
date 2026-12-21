/*
  The Regal Building on Victoria Parade, Suva: the old Regal cinema, between McDonald's and the
  Fiji Airways building.

  Drawn from the user's pencil sketch of its front (Dec 2026), in parts/building.js: the big arch
  with REGAL round its band, the inner arch and arched window, the two pylons with slot windows,
  the stepped wings and parapet, the deep canopy, stone-block piers, glass doors and shop windows,
  and the old hall behind. ../../../blocks/victoria-parade-central-street/site.js puts it on its
  OpenStreetMap lot.

  Model frame: x = 0 is the Victoria Parade face (+x towards the road), +z towards Fiji Airways.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { buildRegal } from './parts/building.js';

export const meta = { id: 'regal-building', name: 'Regal Building', storeys: 2, size: [39, 17] };

export function build() {
  const g = new THREE.Group(); g.name = meta.name;
  g.userData.parts = buildRegal(g);
  return g;
}
