/*
  TLTB Building: the iTaukei Land Trust Board headquarters, 431 Victoria Parade, Suva, on the corner
  of Victoria Parade and Thurston Street, just north of Government Buildings.

  The building is the user's own pasted three.js scene (Dec 2026), ported as it is: same shapes,
  same canvas textures, same colours (parts/building.js, parts/textures.js). The only changes:
    - Wing A carried on north to its fence by the Mobil station (extendWingANorth)
    - it is scaled up by SCALE as a whole, so it fills its lot between the two footpaths
      (the user asked for it bigger; the scene's own street layout is tighter than Suva's)
    - no gold emblem on the canopy sign (no logos in the game)
  The scene's roads, kerbs, street lamps, people, cars, sky and lights are not brought over: the game
  has its own. Its front fence, hedge, flagpole, gate and cordylines are rebuilt at their true size on
  the lot (grounds.js).

  Model frame: origin at the south-west corner of the building (the corner window box on Thurston
  Street), +x east, +z south, the Victoria Parade front faces -x. site.js puts it on the lot from the
  OpenStreetMap outline.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { buildTltbBuilding, extendWingANorth, WALK_Y } from './parts/building.js';

export const meta = { id: 'tltb-building', name: 'TLTB Building', storeys: 6, size: [50, 54] };

export const SCALE = 1.4;
/* the scene's south-west building corner: its Victoria Parade front (x) and Thurston Street side (z) */
export const SCENE_CORNER = { x: -3.6, z: 11.43 };
/* scene coordinates to the model frame */
export const fromScene = (x, z, s = SCALE) => ({ x: (x - SCENE_CORNER.x) * s, z: (z - SCENE_CORNER.z) * s });

/* northExtra: metres (model frame) to carry Wing A on north beyond the scene's north end */
export function build({ scale = SCALE, northExtra = 0 } = {}) {
  const g = new THREE.Group(); g.name = meta.name;
  const inner = new THREE.Group(); inner.name = 'TLTB_Building_Suva';
  buildTltbBuilding(inner);
  extendWingANorth(inner, northExtra / scale);
  inner.scale.setScalar(scale);
  inner.position.set(-SCENE_CORNER.x * scale, -WALK_Y * scale, -SCENE_CORNER.z * scale);
  g.add(inner);
  return g;
}
