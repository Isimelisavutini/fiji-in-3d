/*
  The outside stairs, one at each end of the field side: white concrete flights with a solid wall
  underneath, a half landing, and galvanised steel rails on both sides (photos 1-3). Both climb
  toward the west, the west one landing beside the sign block.
*/
import { box } from '../../../../../../../../../../city/shared/parts.js';
import { P } from './palette.js';
import { DIMS } from './dims.js';
import { beam } from './beam.js';

const STEP = 0.32, W = 1.8;

/* a flight from (xa, ya) to (xb, yb) along x at depth z, with rails */
function flight(g, xa, ya, xb, yb, z) {
  const n = Math.max(2, Math.round((yb - ya) / 0.18)), dir = Math.sign(xb - xa), run = Math.abs(xb - xa) / n, h = (yb - ya) / n;
  for (let i = 0; i < n; i++) {
    const x = xa + dir * run * (i + 0.5), y = ya + h * (i + 1);
    box(g, run + 0.01, y, W, P.concrete, x, 0, z);            // solid under each step, so the flank reads as a wall
    box(g, run + 0.02, 0.04, W + 0.04, P.cream, x, y - 0.02, z);
  }
  for (const s of [-1, 1]) {
    const rz = z + s * (W / 2 - 0.05);
    beam(g, { x: xa, y: ya + 1.0, z: rz }, { x: xb, y: yb + 1.0, z: rz }, 0.06, P.rail);
    beam(g, { x: xa, y: ya + 0.5, z: rz }, { x: xb, y: yb + 0.5, z: rz }, 0.04, P.rail);
    for (let k = 0; k <= 6; k++) {
      const t = k / 6, x = xa + (xb - xa) * t, y = ya + (yb - ya) * t;
      box(g, 0.05, 1.0, 0.05, P.rail, x, y, rz);
    }
  }
}

export function buildStairs(g, { L }) {
  const y = DIMS.deckY, half = y / 2, z = 1.3;
  for (const xEnd of [-L / 2 + 1.5, L / 2 - DIMS.signBay - 13.5]) {
    const xa = xEnd, xm = xa + 5.2, xl = xm + 2.0, xb = xl + 5.2;
    flight(g, xa, 0, xm, half, z);
    box(g, xl - xm, half, W, P.concrete, (xm + xl) / 2, 0, z);   // half landing
    flight(g, xl, half, xb, y, z);
    box(g, 2.2, y, W + 0.4, P.concrete, xb + 1.1, 0, z - 0.2);  // top landing onto the deck
    // gate rails at the foot (the photos show a mesh gate under each stair)
    box(g, 3.2, 1.9, 0.05, P.grille, xa + 2.4, 0, z + W / 2 + 0.15);
  }
}
