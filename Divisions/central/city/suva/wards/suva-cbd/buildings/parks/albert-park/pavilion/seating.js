/*
  The upper deck: a glass balustrade at the front, eight raked rows of seats (weathered sand, grey
  and teal, as in the photos) with aisles, and the band of upper rooms along the back with tall
  louvred windows. The west end bay is the sign block, so the seats stop short of it.
*/
import { box } from '../../../../../../../../../../city/shared/parts.js';
import { P } from './palette.js';
import { DIMS } from './dims.js';
import { louvred } from './ground-floor.js';

export function buildSeating(g, { L, D }) {
  const { deckY: y, rows, rowD, rise, seatFront, backRooms } = DIMS;
  const x0 = -L / 2 + 0.5, x1 = L / 2 - DIMS.signBay, w = x1 - x0, cx = (x0 + x1) / 2;
  // front balustrade: glass panels, posts and a steel top rail
  box(g, w, 1.0, 0.06, P.glass, cx, y, -0.15);
  box(g, w, 0.07, 0.1, P.rail, cx, y + 1.05, -0.15);
  for (let x = x0; x <= x1; x += 2.4) box(g, 0.06, 1.1, 0.06, P.rail, x, y, -0.15);
  // the rake: a concrete step per row with seats on it, an aisle every bay
  const seatMats = [P.seatA, P.seatB, P.seatC, P.seatA];
  for (let r = 0; r < rows; r++) {
    const z = seatFront - rowD * (r + 0.5), sy = y + r * rise;
    box(g, w, rise, rowD, P.concrete, cx, sy - rise + 0.01, z);
    for (let x = x0 + 1; x < x1 - 1; x += DIMS.bay) {
      const blockW = DIMS.bay - 1.4;
      for (let s = 0; s < Math.floor(blockW / 0.55); s++) {
        const sx = x + 0.4 + s * 0.55; if (sx > x1 - 0.6) break;
        const m = seatMats[(r * 7 + s * 3 + Math.floor(x)) % 4];
        box(g, 0.46, 0.4, 0.42, m, sx, sy, z - 0.1);         // seat
        box(g, 0.46, 0.42, 0.06, m, sx, sy + 0.4, z - 0.32); // back
      }
    }
  }
  // the upper rooms along the back: cream wall, a row of tall louvred windows facing the seats
  const zb = -D + backRooms / 2, top = y + rows * rise, roomH = DIMS.roofBackY - y - 0.3;
  box(g, L, roomH, backRooms, P.cream, 0, y, zb);
  for (let x = x0 + 2; x < x1 - 1; x += 3.2) louvred(g, 2.2, 1.8, x, top + 0.4, -D + backRooms + 0.02, 8);
}
