/*
  Ground floor: change rooms, the bar and offices under the deck. The whole OpenStreetMap outline
  is raised as cream rooms to deck height; along the field side the wall sits just under the deck
  edge, with louvred windows, glass doors, roller grilles and red fire hose cabinets, as in the photos.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';
import { box } from '../../../../../../../../../../city/shared/parts.js';
import { P } from './palette.js';
import { DIMS } from './dims.js';
import { clip } from '../grounds/shapes.js';

/* the rooms stop this far back; behind it (the centre wing on the map) is the open rear entrance */
export const REAR_LIMIT = 24.5;

/* raise a local outline [{x, z}] into a solid block from y0 to y1 */
export function prism(g, outline, y0, y1, material) {
  const s = new THREE.Shape(outline.map(p => new THREE.Vector2(p.x, -p.z)));
  const geo = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2); geo.translate(0, y0, 0);
  const m = new THREE.Mesh(geo, material); m.castShadow = m.receiveShadow = true; g.add(m);
  return m;
}

/* a louvred window: dark glass, white frame and grey horizontal slats */
export function louvred(g, w, h, x, y, z, slats = 8) {
  box(g, w + 0.2, h + 0.2, 0.12, P.frame, x, y - 0.1, z);
  box(g, w, h, 0.14, P.window, x, y, z + 0.02);
  for (let i = 0; i < slats; i++) box(g, w - 0.1, 0.05, 0.08, P.louvre, x, y + h * (i + 0.5) / slats, z + 0.1);
  box(g, 0.06, h, 0.1, P.frame, x, y, z + 0.1);
}

export function buildGroundFloor(g, { L, D, outline }) {
  const y = DIMS.deckY;
  // the rooms: the whole mapped outline, to deck height (the rear wings stay single storey)
  const rooms = clip(outline, [{ x: -1e3, z: -REAR_LIMIT }, { x: 1e3, z: -REAR_LIMIT }, { x: 1e3, z: 5 }, { x: -1e3, z: 5 }]);
  prism(g, rooms.length >= 3 ? rooms : outline, 0, y - 0.35, P.creamShade);
  // the rear wings behind the stand have their own low grey roof with a dark edge
  const wings = clip(rooms.length >= 3 ? rooms : outline, [{ x: -1e3, z: -1e3 }, { x: 1e3, z: -1e3 }, { x: 1e3, z: -D + 0.2 }, { x: -1e3, z: -D + 0.2 }]);
  if (wings.length >= 3) { prism(g, wings, y - 0.35, y - 0.05, P.roofTop); prism(g, wings, y - 0.6, y - 0.35, P.roofEdge); }
  // the deck slab and its edge band, over the front of the rooms
  box(g, L, 0.4, D + 0.6, P.band, 0, y - 0.4, -D / 2 + 0.3);
  // the field-side wall, bay by bay
  const z = 0.05, bays = Math.round(L / DIMS.bay);
  for (let i = 0; i < bays; i++) {
    const x = -L / 2 + L * (i + 0.5) / bays, kind = i % 4;
    if (kind === 1) {                                        // roller grille (store or bar shutter)
      box(g, 4.2, 2.6, 0.1, P.grille, x, 0, z + 0.05);
      for (let k = 0; k < 12; k++) box(g, 4.2, 0.04, 0.12, P.frame, x, 0.1 + k * 0.21, z + 0.1);
    } else if (kind === 3) {                                 // glass double doors
      box(g, 2.6, 2.5, 0.12, P.door, x - 1.6, 0, z + 0.04);
      louvred(g, 2.2, 1.4, x + 1.8, 1.0, z, 6);
    } else {                                                 // louvred windows
      louvred(g, 2.4, 1.5, x - 1.7, 1.0, z, 7);
      louvred(g, 2.4, 1.5, x + 1.7, 1.0, z, 7);
    }
    if (i % 3 === 0) box(g, 0.7, 0.9, 0.25, P.red, x + 3.9, 1.1, z + 0.1);  // fire hose cabinet
  }
  box(g, L, 0.25, 0.3, P.band, 0, y - 0.65, z + 0.15);       // a fascia band under the deck edge
}
