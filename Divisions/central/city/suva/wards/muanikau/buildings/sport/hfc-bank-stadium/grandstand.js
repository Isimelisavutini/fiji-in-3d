/*
  Stadium grandstand: the main stand of HFC Bank Stadium (the old ANZ National Stadium) in Laucala Bay,
  rebuilt in 2012-13. Its front (+z) faces the pitch.

  From the Fiji Sports Council: about 4,000 bucket seats, 14 corporate boxes, two commentary booths,
  four change rooms under the stand and five entry points. The footprint (about 100 x 20 m) is the
  real one from OpenStreetMap.
  Guessed: the number of seat rows, the seat colours, the roof shape and the column spacing.
*/
import { box, cyl, group } from '../../../../../../../../../city/shared/parts.js';
import { C, mat } from '../../../../../../../../../city/graphics/materials.js';
import { signBoard } from '../../../../../../../../../city/shared/sign.js';

export const meta = { id: 'stadium-grandstand', name: 'Stadium grandstand', storeys: 3, size: [100, 20] };

const SEAT = '#1d5a9e', SEAT2 = '#e9edf0', STEEL = '#dfe3e6', ROOF = '#e9ecee', GLASS = C.glassDark;

export function build({ w = 100, d = 20, name = 'HFC Bank Stadium' } = {}) {
  const g = group(meta.name);
  const front = d / 2, back = -d / 2;
  const ROWS = 18, rowD = (d - 4) / ROWS, rise = 0.42, base = 1.4;      // the rake: 18 rows of about 0.9 m
  // the concourse level under the seats: change rooms, offices and the five entries (dark openings)
  box(g, w, base, d, C.concrete, 0, 0, 0);
  for (let k = 0; k < 5; k++) box(g, 3.2, 2.6, 0.2, '#2b2f33', -w / 2 + w * (k + 0.5) / 5, 0, back - 0.05);
  // the back wall rising behind the seats
  box(g, w, base + ROWS * rise + 3.4, 2, C.render, 0, 0, back + 1);
  // the raked seating, front row at the pitch: a concrete step and a seat strip on each
  for (let i = 0; i < ROWS; i++) {
    const z = front - rowD * (i + 0.5), y = base + i * rise;
    box(g, w - 1, rise, rowD, C.concrete, 0, y - rise + 0.01, z);
    // seats in blocks, with an aisle every 12 m; a white band through the middle tier (guess)
    for (let x = -w / 2 + 1; x < w / 2 - 6; x += 12) box(g, 10.6, 0.42, 0.45, i === 8 || i === 9 ? SEAT2 : SEAT, x + 5.8, y, z - 0.12);
  }
  // front wall and rail, players' tunnel in the middle
  box(g, w, 1.1, 0.25, C.render, 0, 0, front - 0.1);
  box(g, 4, 2.4, 3, '#2b2f33', 0, 0, front - 1.4);
  // corporate boxes and the commentary booths: a glazed band along the top of the stand
  const top = base + ROWS * rise;
  box(g, w - 2, 2.6, 2.2, GLASS, 0, top, back + 3.1);
  for (let k = 1; k < 14; k++) box(g, 0.2, 2.6, 2.3, C.render, -w / 2 + 1 + (w - 2) * k / 14, top, back + 3.1);
  // the roof: a cantilever from posts at the back, out over the front rows
  const roofY = top + 6.2;
  for (let x = -w / 2 + 2; x <= w / 2 - 2; x += 12.5) {
    cyl(g, 0.35, 0.35, roofY, mat(STEEL, 'satin'), x, 0, back + 0.4, 10);
    box(g, 0.4, 0.8, d + 1, mat(STEEL, 'satin'), x, roofY - 0.8, 0.5);         // roof beam
  }
  box(g, w + 2, 0.35, d + 1.5, mat(ROOF, 'metal'), 0, roofY, 0.6);
  box(g, w + 2, 1.4, 0.3, C.white, 0, roofY - 1.05, front + 1.3);               // fascia facing the pitch
  signBoard(g, name.toUpperCase(), Math.min(36, w * 0.4), 1.2, 0, roofY - 1.0, front + 1.5, 0, '#ffffff', '#0b3d7a');
  // floodlit roof edge
  for (let x = -w / 2 + 6; x < w / 2 - 4; x += 10) box(g, 1.2, 0.3, 0.5, mat(C.lamp, 'emissive'), x, roofY - 0.4, front + 0.9);
  return g;
}
