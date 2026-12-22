/*
  Floodlights along the top of the roof, near the front edge (photos 2, 4 and 7): small poles with
  lamp heads tilted down onto the field. The lamp material is shared, so night.js can turn it up.
*/
import { box, cyl } from '../../../../../../../../../../city/shared/parts.js';
import { mat } from '../../../../../../../../../../city/graphics/materials.js';
import { P } from './palette.js';
import { DIMS } from './dims.js';

export const LAMP = mat('#fff6d8', 'emissive');

export function buildFloodlights(g, { L }, roof) {
  const n = 8, z = roof.z1 - 1.6, y = roof.y1 + 0.55;
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + 3 + (L - 6) * i / (n - 1);
    cyl(g, 0.08, 0.08, 1.3, P.collar, x, y, z, 6);
    box(g, 1.2, 0.18, 0.5, P.collar, x, y + 1.25, z);
    const head = box(g, 1.4, 0.7, 0.4, LAMP, x, y + 1.0, z + 0.3); head.rotation.x = 0.6;
  }
}
