/*
  Beachfront: dark volcanic boulder riprap seawall along the western ocean frontage with
  central stone beach-access stairs, dark-timber promenade posts, curtained thatched
  beachfront daybed cabanas (bales), and ocean-facing sun loungers with umbrellas.
*/
import { ball, box, group } from '../../../../../../../../city/shared/parts.js';
import { cabana, loungerRow } from '../shared/helpers.js';
import { M_BASALT, M_BOULDER, M_STONE, M_TRIM } from '../shared/materials.js';

export function buildBeachfront(root) {
  const wall = group('Oceanfront boulder seawall');
  wall.position.set(-121, 0, 0);
  root.add(wall);

  for (let z = -66; z <= 66; z += 4.2) {
    if (z >= -4 && z <= 8) continue; // central beach cove access stair break
    const jitter = Math.sin(z * 1.3) * 0.65;
    ball(wall, 1.75, M_BASALT, jitter, 0.35, z, 1.25, 0.55, 1.35, 7);
    ball(wall, 1.2, M_BOULDER, jitter - 1.1, 0.18, z + 1.5, 1.1, 0.48, 1.15, 6);
    box(wall, 0.14, 1.05, 0.14, M_TRIM, 2.2, 0.05, z);
  }

  for (let s = 0; s < 4; s++) {
    box(wall, 1.1, 0.24, 9.5, M_STONE, 1.8 - s * 0.9, 0.55 - s * 0.18, 2);
  }

  for (const [x, z, yaw] of [
    [-113, -24, 0.08], [-113, 14, 0.05], [-112, 34, -0.05],
  ]) {
    cabana(root, x, z, yaw, true);
  }

  loungerRow(root, -114, -10, Math.PI / 2, 5, true);
}
