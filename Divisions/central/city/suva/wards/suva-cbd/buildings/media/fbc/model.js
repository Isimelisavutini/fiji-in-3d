/*
  FBC Building: the Fiji Broadcasting Corporation headquarters on Thurston Street, Suva, between
  Carnavon Street and Loftus Street (OpenStreetMap: "Fiji Broadcasting Corp."; the site was once
  known as Naiqaqi). Its radio studios look out on Carnavon Street.

  The building is the user's own pasted three.js scene (Dec 2026), ported as it is: same shapes,
  same canvas textures, same colours, same studios and presenters (parts/scene.js). The only change
  here: the whole scene lot is stretched to fill the real lot between the Carnavon Street, Thurston
  Street and Loftus Street footpaths (the scene's street layout is tighter than Suva's), and lifted a
  little (SY) so the two storeys keep their proportions.

  Model frame: origin at the north-west corner of the OpenStreetMap outline, +x east, +z south, so the
  Carnavon Street front faces -x and the Thurston Street wing points +z. site.js puts it in the map.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { buildFbcScene } from './parts/scene.js';

export const meta = { id: 'fbc-building', name: 'FBC Building', storeys: 2, size: [52, 45] };

/* the scene's lot pad (x -15.9..19.2, z -22.5..15.8) onto the real lot (model frame, metres) */
export const LOT = { west: -6.7, east: 45.7, south: 42.0 };
export const SCENE_LOT = { x0: -15.9, x1: 19.2, z1: 15.8, north: -20.5 };   // north = the building's north wall
export const SX = (LOT.east - LOT.west) / (SCENE_LOT.x1 - SCENE_LOT.x0);
export const SZ = LOT.south / (SCENE_LOT.z1 - SCENE_LOT.north);
export const SY = 1.3;
const RAMP_DIP = 0.18;

/* scene coordinates to the model frame */
export const fromScene = (x, z) => ({ x: LOT.west + (x - SCENE_LOT.x0) * SX, z: (z - SCENE_LOT.north) * SZ });

export function build() {
  const g = new THREE.Group(); g.name = meta.name;
  const inner = new THREE.Group(); inner.name = 'FBC_Headquarters_Suva';
  const parts = buildFbcScene(inner);
  inner.scale.set(SX, SY, SZ);
  const o = fromScene(0, 0); inner.position.set(o.x, RAMP_DIP * SY, o.z);   // the ramp's low end dips 0.18 m below the scene's ground
  g.add(inner);
  g.userData.parts = parts;
  return g;
}
