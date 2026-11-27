/*
  Damodar City: the walls. Car park walls get glazed shopfronts split into shops by rendered piers,
  glass doors, a deep walkway canopy on steel posts with downlights, and an upper floor of tinted
  ribbon glazing between pilasters over a cladding band. The back walls get a base course, reveal
  lines, small high windows, pilasters and, on long walls, service roller doors.
  The shop widths (about 9 m), door spacing and post spacing are guesses of the usual sizes.
*/
import { edges, strip, spaced } from './edges.js';
import { P, H, SHOP_H, CANOPY_Y, CANOPY_D } from './palette.js';

const END = 0.8;                       // keep clear of the corners

/* the glazed car park front of wall e; gaps: [t0, t1] stretches with no canopy (the entrance) */
export function shopfront(g, e, gaps = []) {
  const t0 = END, t1 = e.L - END; if (t1 - t0 < 3) return;
  const open = t => !gaps.some(([a, b]) => t > a - 0.5 && t < b + 0.5);
  // walkway paving in front, a step up from the car park
  strip(g, e, 0.2, e.L - 0.2, CANOPY_D / 2 + 0.1, 0, 0.16, CANOPY_D + 0.2, P.paving);
  strip(g, e, 0.2, e.L - 0.2, CANOPY_D + 0.25, 0, 0.18, 0.3, P.kerb);
  // ground floor: shops about 9 m wide, each with glass in a dark frame and a pair of glass doors
  const piers = spaced(t0, t1, 9);
  for (let k = 0; k < piers.length - 1; k++) {
    const a = piers[k] + 0.35, b = piers[k + 1] - 0.35, mid = (a + b) / 2;
    if (!open(mid)) continue;
    strip(g, e, a, b, 0.04, 0.16, SHOP_H - 0.16, 0.08, P.glass);
    strip(g, e, a, b, 0.1, 2.75, 0.1, 0.12, P.frame);                       // transom
    strip(g, e, a, b, 0.1, SHOP_H - 0.12, 0.12, 0.14, P.frame);              // head
    strip(g, e, a, b, 0.1, 0.16, 0.18, 0.14, P.frame);                       // sill
    for (const t of spaced(a, b, 2.2)) strip(g, e, t - 0.05, t + 0.05, 0.1, 0.16, SHOP_H - 0.16, 0.14, P.frame);
    strip(g, e, mid - 1.0, mid + 1.0, 0.12, 0.16, 2.55, 0.06, P.glassDoor);  // doors
    strip(g, e, mid - 0.03, mid + 0.03, 0.16, 0.16, 2.55, 0.08, P.frame);
  }
  for (const t of piers) if (open(t)) strip(g, e, t - 0.35, t + 0.35, 0.12, 0, SHOP_H + 0.3, 0.26, P.wallShade);
  // the canopy over the walkway, its fascia, posts and downlights, broken at the entrance
  let run = null; const runs = [];
  for (let t = 0.3; t <= e.L - 0.3 + 1e-6; t += 0.5) { if (open(t)) { if (!run) run = [t, t]; run[1] = t; } else if (run) { runs.push(run); run = null; } }
  if (run) runs.push(run);
  for (const [a, b] of runs) {
    if (b - a < 2) continue;
    strip(g, e, a, b, CANOPY_D / 2, CANOPY_Y, 0.28, CANOPY_D, P.canopy);
    strip(g, e, a, b, CANOPY_D - 0.05, CANOPY_Y - 0.12, 0.62, 0.12, P.canopyEdge);
    strip(g, e, a, b, CANOPY_D - 0.1, CANOPY_Y + 0.5, 0.06, 0.04, P.band);
    for (const t of spaced(a + 0.6, b - 0.6, 7.5)) strip(g, e, t - 0.11, t + 0.11, CANOPY_D - 0.45, 0.16, CANOPY_Y - 0.16, 0.22, P.steel);
    for (const t of spaced(a + 1.5, b - 1.5, 4.5)) strip(g, e, t - 0.25, t + 0.25, CANOPY_D * 0.45, CANOPY_Y - 0.03, 0.04, 0.5, P.light);
  }
  // upper floor: cladding band, ribbon glazing with mullions, pilasters every shop width
  strip(g, e, t0, t1, 0.05, CANOPY_Y + 0.3, 1.15, 0.12, P.clad);
  strip(g, e, t0, t1, 0.03, 5.3, 3.3, 0.08, P.glassDark);
  strip(g, e, t0, t1, 0.08, 5.2, 0.12, 0.14, P.frame);
  strip(g, e, t0, t1, 0.08, 8.5, 0.12, 0.14, P.frame);
  strip(g, e, t0, t1, 0.05, 8.62, H - 8.62, 0.1, P.clad);
  for (const t of spaced(t0, t1, 1.5)) strip(g, e, t - 0.04, t + 0.04, 0.08, 5.3, 3.2, 0.12, P.frame);
  for (const t of piers) strip(g, e, t - 0.4, t + 0.4, 0.18, CANOPY_Y + 0.3, H - CANOPY_Y - 0.3, 0.36, P.wall);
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
