/*
  Damodar City: the walls. Car park walls are two-storey shop galleries, as in photos of the centre:
  shops on both floors behind framed glass, a walkway with an upstairs balcony over it, a glass
  balustrade on the balcony, white square columns with red accents carrying a roof overhang with a
  dark grey edge. The back walls get a base course, reveal lines, small high windows, pilasters and,
  on long walls, service roller doors.
  The shop widths (about 9 m) and column spacing are read off photos, not measured.
*/
import { edges, strip, spaced } from './edges.js';
import { P, H, SHOP_H, CANOPY_Y, CANOPY_D, EAVE_Y } from './palette.js';

const END = 0.8;                       // keep clear of the corners

/* one floor of shopfronts on wall e between a and b, from y0 up h metres */
function shops(g, e, a, b, y0, h) {
  strip(g, e, a, b, 0.04, y0, h, 0.08, P.glass);
  strip(g, e, a, b, 0.1, y0 + h * 0.78, 0.1, 0.12, P.frame);
  strip(g, e, a, b, 0.1, y0 + h - 0.12, 0.12, 0.14, P.frame);
  strip(g, e, a, b, 0.1, y0, 0.16, 0.14, P.frame);
  for (const t of spaced(a, b, 2.2)) strip(g, e, t - 0.05, t + 0.05, 0.1, y0, h, 0.14, P.frame);
  const mid = (a + b) / 2;
  strip(g, e, mid - 1.0, mid + 1.0, 0.12, y0, h * 0.75, 0.06, P.glassDoor);
}

/* the gallery front of wall e; gaps: [t0, t1] stretches left open */
export function shopfront(g, e, gaps = []) {
  const t0 = END, t1 = e.L - END; if (t1 - t0 < 3) return;
  const open = t => !gaps.some(([a, b]) => t > a - 0.5 && t < b + 0.5);
  const D = CANOPY_D;
  // walkway paving, a step up from the car park, with a yellow-painted kerb
  strip(g, e, 0.2, e.L - 0.2, D / 2 + 0.1, 0, 0.16, D + 0.2, P.paving);
  strip(g, e, 0.2, e.L - 0.2, D + 0.25, 0, 0.18, 0.3, P.kerbYellow);
  // shops on both floors, rendered piers between them
  const piers = spaced(t0, t1, 9);
  for (let k = 0; k < piers.length - 1; k++) {
    const a = piers[k] + 0.35, b = piers[k + 1] - 0.35;
    if (!open((a + b) / 2)) continue;
    shops(g, e, a, b, 0.16, SHOP_H - 0.16);
    shops(g, e, a, b, CANOPY_Y + 0.35, 3.2);
  }
  for (const t of piers) if (open(t)) strip(g, e, t - 0.35, t + 0.35, 0.12, 0, EAVE_Y, 0.26, P.wallShade);
  strip(g, e, t0, t1, 0.05, CANOPY_Y + 3.55, EAVE_Y - CANOPY_Y - 3.55, 0.1, P.clad);
  // runs of wall without gaps, for the balcony, rail and roof edge
  let run = null; const runs = [];
  for (let t = 0.3; t <= e.L - 0.3 + 1e-6; t += 0.5) { if (open(t)) { if (!run) run = [t, t]; run[1] = t; } else if (run) { runs.push(run); run = null; } }
  if (run) runs.push(run);
  for (const [a, b] of runs) {
    if (b - a < 2) continue;
    // the balcony floor and its white fascia with a red line
    strip(g, e, a, b, D / 2, CANOPY_Y - 0.35, 0.35, D, P.canopy);
    strip(g, e, a, b, D - 0.04, CANOPY_Y - 0.55, 0.7, 0.1, P.column);
    strip(g, e, a, b, D + 0.02, CANOPY_Y - 0.12, 0.08, 0.04, P.red);
    // glass balustrade with posts and a steel handrail
    strip(g, e, a, b, D - 0.15, CANOPY_Y + 0.15, 0.95, 0.05, P.rail);
    strip(g, e, a, b, D - 0.15, CANOPY_Y + 1.1, 0.07, 0.1, P.steel);
    for (const t of spaced(a + 0.3, b - 0.3, 1.6)) strip(g, e, t - 0.03, t + 0.03, D - 0.15, CANOPY_Y, 1.1, 0.06, P.steel);
    // downlights under the balcony
    for (const t of spaced(a + 1.5, b - 1.5, 4.5)) strip(g, e, t - 0.25, t + 0.25, D * 0.45, CANOPY_Y - 0.38, 0.04, 0.5, P.light);
    // the roof overhang over the gallery, its dark grey edge
    strip(g, e, a, b, (D + 0.4) / 2, EAVE_Y, 0.3, D + 0.4, P.canopy);
    strip(g, e, a, b, D + 0.4, EAVE_Y - 0.1, 0.8, 0.12, P.fascia);
    // white square columns, red on their outer face below the balcony and on the balcony
    for (const t of spaced(a + 0.5, b - 0.5, 9)) {
      strip(g, e, t - 0.3, t + 0.3, D - 0.35, 0.16, EAVE_Y - 0.16, 0.6, P.column);
      strip(g, e, t - 0.1, t + 0.1, D - 0.04, 0.5, CANOPY_Y - 1.1, 0.04, P.red);
      strip(g, e, t - 0.1, t + 0.1, D - 0.04, CANOPY_Y + 0.4, EAVE_Y - CANOPY_Y - 0.9, 0.04, P.red);
    }
  }
  // wall above the overhang up to the parapet, dark grey like the roof edge
  strip(g, e, 0.2, e.L - 0.2, 0.05, EAVE_Y + 0.3, H - EAVE_Y - 0.3, 0.1, P.fascia);
}

/* a back or end wall (no shops facing it) */
export function backWall(g, e, r) {
  const t0 = END, t1 = e.L - END; if (t1 - t0 < 2) return;
  strip(g, e, 0, e.L, 0.06, 0, 0.8, 0.12, P.plinth);
  for (const y of [3.9, 7.4]) strip(g, e, 0.2, e.L - 0.2, 0.04, y, 0.1, 0.1, P.clad);
  const pil = spaced(t0, t1, 8);
  for (const t of pil) strip(g, e, t - 0.3, t + 0.3, 0.14, 0, H, 0.28, P.wallShade);
  for (let k = 0; k < pil.length - 1; k++) {                       // a small high window in each bay
    const m = (pil[k] + pil[k + 1]) / 2;
    strip(g, e, m - 1.3, m + 1.3, 0.05, 5.9, 1.3, 0.1, P.glassDark);
    strip(g, e, m - 1.4, m + 1.4, 0.08, 5.8, 0.1, 0.12, P.frame);
    strip(g, e, m - 1.4, m + 1.4, 0.08, 7.2, 0.1, 0.12, P.frame);
  }
  if (e.L > 30) {                                                  // service doors on long walls
    for (let k = 0; k < pil.length - 1; k += 3) {
      const m = (pil[k] + pil[k + 1]) / 2 + (r() - 0.5) * 2;
      if (r() < 0.6) {
        strip(g, e, m - 1.9, m + 1.9, 0.06, 0, 4.0, 0.1, P.roller);
        strip(g, e, m - 2.1, m + 2.1, 0.12, 4.0, 0.45, 0.24, P.cladDark);
      } else strip(g, e, m - 0.5, m + 0.5, 0.06, 0, 2.2, 0.1, P.frame);
    }
  }
}

export { edges };
