/*
  Columns and the Y-shaped struts: dark steel columns rise from the ground, through the deck, to a
  steel collar; from there timber arms splay left, right and forward to carry the cantilevered roof.
*/
import { cyl } from '../../../../../../../../../../city/shared/parts.js';
import { P } from './palette.js';
import { DIMS, soffitY } from './dims.js';
import { beam } from './beam.js';

export function buildStruts(g, { L, D }) {
  const z = DIMS.colZ, top = 9.6, n = Math.round(L / DIMS.bay);
  for (let i = 0; i <= n; i++) {
    const x = -L / 2 + L * i / n;
    cyl(g, 0.34, 0.3, top, P.column, x, 0, z, 12);
    cyl(g, 0.42, 0.42, 0.5, P.collar, x, top - 0.1, z, 12);
    const a = { x, y: top + 0.3, z };
    for (const [dx, dz] of [[-2.6, 1.4], [2.6, 1.4], [0, 3.8]]) {
      const bz = z + dz, b = { x: x + dx, y: soffitY(bz, D) - 0.05, z: bz };
      beam(g, a, b, 0.32, P.strut, 0.42);
    }
    // a column at the back wall too, holding the rear of the roof
    cyl(g, 0.25, 0.25, DIMS.roofBackY, P.column, x, 0, -D + 0.3, 10);
  }
}
