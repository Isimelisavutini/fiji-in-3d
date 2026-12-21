/*
  Suvavou House: the ten-storey office tower on Victoria Parade, Suva, on the sea side of the road
  just opposite the TLTB Building, between the Holiday Inn lane (south) and the driveway north of it.

  The building is the user's own pasted three.js scene "Suvavou House — Suva, Fiji (Exact 3D Model)"
  (Dec 2026), ported as it is: same shapes, same canvas textures, same colours (parts/scene.js). The
  only changes here:
    - it is turned so the scene's street front (+z) faces Victoria Parade (east)
    - it is stretched to fill the real lot: SA along Victoria Parade, so the annex fence reaches the
      lane on the south and the podium the driveway on the north; SD front to back, so the tower
      reaches back to its OpenStreetMap outline; and lifted a little (SY), so the storeys keep their
      proportions and the tower stands about as tall as ten storeys
  The scene's palms are planted at their true size by site.js, not stretched.

  Model frame: origin at the middle of the scene's tower, +x east (towards Victoria Parade), +z south
  (towards the annex). site.js puts it on the map.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { buildSuvavouScene } from './parts/scene.js';

export const meta = { id: 'suvavou-house', name: 'Suvavou House', storeys: 10, size: [54, 43] };

export const SA = 1.2;    // along Victoria Parade (the scene's x)
export const SD = 1.6;    // front to back (the scene's z)
export const SY = 1.2;    // height

/* scene coordinates to the model frame: the scene's +z (street) is +x (east), its -x (annex) is +z (south) */
export const fromScene = (x, z) => ({ x: z * SD, z: -x * SA });

export function build() {
  const g = new THREE.Group(); g.name = meta.name;
  const inner = new THREE.Group(); inner.name = 'Suvavou_House_Suva';
  const parts = buildSuvavouScene(inner);
  inner.scale.set(SA, SY, SD);       // applied in the scene's own axes, before the turn
  inner.rotation.y = Math.PI / 2;    // scene +z -> +x (east), scene -x -> +z (south)
  g.add(inner);
  g.userData.parts = parts;
  return g;
}
