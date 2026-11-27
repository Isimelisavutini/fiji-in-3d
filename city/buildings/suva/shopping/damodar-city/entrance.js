/*
  Damodar City: the main mall entrance, a tall clad portal standing proud of the car park front with a
  glass curtain wall, sliding doors and the centre's name on top. Placed in the middle of the longest
  car park wall (a guess; OpenStreetMap does not map the entrances).
*/
import { strip, spaced } from './edges.js';
import { signBoard } from '../../../../shared/sign.js';
import { P, H } from './palette.js';

export const ENTRANCE_W = 13;

/* builds the portal on wall e centred t metres along; returns the [t0, t1] stretch it takes */
export function entrance(g, e, t, name) {
  const w = Math.min(ENTRANCE_W, e.L - 6), a = t - w / 2, b = t + w / 2, top = H + 3.2, out = 1.6;
  // side frames and the head of the portal
  strip(g, e, a, a + 1.0, out / 2, 0, top, out, P.clad);
  strip(g, e, b - 1.0, b, out / 2, 0, top, out, P.clad);
  strip(g, e, a, b, out / 2, top - 2.2, 2.2, out, P.clad);
  strip(g, e, a - 0.05, b + 0.05, out / 2, top, 0.18, out + 0.1, P.cap);
  strip(g, e, a + 1.0, b - 1.0, out - 0.05, top - 2.4, 0.2, 0.1, P.band);
  // the glass wall behind the frame: mullions every 1.5 m, transoms every 2.2 m
  const g0 = a + 1.0, g1 = b - 1.0, gh = top - 2.4;
  strip(g, e, g0, g1, 0.25, 0.16, gh - 0.16, 0.06, P.glass);
  for (const x of spaced(g0, g1, 1.5)) strip(g, e, x - 0.05, x + 0.05, 0.3, 0.16, gh - 0.16, 0.14, P.frame);
  for (let y = 2.8; y < gh - 0.5; y += 2.2) strip(g, e, g0, g1, 0.3, y, 0.1, 0.14, P.frame);
  strip(g, e, t - 1.6, t + 1.6, 0.32, 0.16, 2.6, 0.05, P.glassDoor);   // sliding doors
  strip(g, e, t - 0.03, t + 0.03, 0.36, 0.16, 2.6, 0.06, P.frame);
  // a short entry canopy and the paving under it
  strip(g, e, a - 0.5, b + 0.5, 3.0, 3.2, 0.3, 3.0, P.canopy);
  strip(g, e, a - 0.5, b + 0.5, 4.5, 3.05, 0.5, 0.1, P.canopyEdge);
  for (const x of spaced(a + 1.5, b - 1.5, 2.5)) strip(g, e, x - 0.25, x + 0.25, 3.0, 3.17, 0.04, 0.5, P.light);
  // the centre's name on the portal head
  const mx = e.a.x + e.d.x * t + e.o.x * (out + 0.06), mz = e.a.z + e.d.z * t + e.o.z * (out + 0.06);
  signBoard(g, name.toUpperCase(), w - 2.6, 1.5, mx, top - 2.05, mz, Math.atan2(e.o.x, e.o.z), '#7d1d2a', '#ffffff');
  return [a - 0.5, b + 0.5];
}
