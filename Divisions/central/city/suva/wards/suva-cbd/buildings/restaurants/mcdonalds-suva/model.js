/*
  McDonald's Suva: the single-storey colonial weatherboard building with the green corrugated
  hipped roof and wrap-around bullnose verandah on Victoria Parade, by Sukuna Park.

  The building is the user's pasted three.js scene "Suva City 3D — McDonald's, Regal (Value City) &
  Fiji Airways" (Dec 2026), section 4, ported as it is in
  ../../../blocks/victoria-parade-central-street/scene.js. That folder's site.js puts it on its real
  OpenStreetMap lot with the Regal Building and the Fiji Airways building next door.

  Model frame: the scene's own (+x towards Victoria Parade, -z towards the park corner).
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { buildMcDonaldsSuva } from '../../../blocks/victoria-parade-central-street/scene.js';

export const meta = { id: 'mcdonalds-suva', name: "McDonald's Suva", storeys: 1, size: [25, 22] };

export function build() {
  const g = new THREE.Group(); g.name = meta.name;
  const parts = buildMcDonaldsSuva(g);
  for (const p of parts.palms) { const t = p.build(); t.position.set(p.x, 0, p.z); g.add(t); }
  g.userData.parts = parts;
  return g;
}
