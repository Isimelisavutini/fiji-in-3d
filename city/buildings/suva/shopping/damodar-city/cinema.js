/*
  Damodar City: the cinema block, standing over the shopping wings. Charcoal cladding with vertical
  fins and panel joints, a maroon parapet band, the cinema names on the wall facing the car park and
  lit film-poster cases at the foot of that wall. The block's shape is the part of the outline round
  the mapped cinema point (site.js); its height (about 17 m) follows reports of a "5-storey" cinema.
*/
import { edges, strip, spaced, ring } from './edges.js';
import { slab, offsetOutline } from '../../../../shared/outline.js';
import { signBoard } from '../../../../shared/sign.js';
import { mat } from '../../../../shared/materials.js';
import { P, H, CINEMA_H } from './palette.js';

const POSTERS = ['#c8553d', '#2a6f97', '#e0a526', '#5c3d7a', '#3f7d4e', '#b23a48'];

/* K: the block's outline; to: a point in the car park, so the sign faces it */
export function cinema(g, K, to) {
  slab(g, K, 0, CINEMA_H, P.cinema);
  ring(g, K, 0.25, 0.4, CINEMA_H, 1.0, P.band);
  ring(g, K, 0.3, 0.1, CINEMA_H + 1.0, 0.12, P.cap);
  slab(g, offsetOutline(K, -0.4), CINEMA_H, 0.25, P.cinemaRoof);
  const E = edges(K);
  let best = null;                                   // the longest wall facing the car park carries the names
  for (const e of E) {
    if (e.L < 3) continue;
    const toward = e.o.x * (to.x - (e.a.x + e.b.x) / 2) + e.o.z * (to.z - (e.a.z + e.b.z) / 2);
    for (const t of spaced(0.6, e.L - 0.6, 2.4)) strip(g, e, t - 0.15, t + 0.15, 0.12, H + 1.2, CINEMA_H - H - 1.2, 0.24, P.cinemaFin);
    for (let y = H + 4; y < CINEMA_H; y += 3) strip(g, e, 0.3, e.L - 0.3, 0.04, y, 0.06, 0.08, P.cladDark);
    if (e.L > 8 && toward > 0 && (!best || e.L > best.L)) best = e;
  }
  if (!best) return;
  const e = best, yaw = Math.atan2(e.o.x, e.o.z), mid = e.L / 2;
  const m = d => ({ x: e.a.x + e.d.x * mid + e.o.x * d, z: e.a.z + e.d.z * mid + e.o.z * d });
  strip(g, e, mid - Math.min(e.L * 0.42, 10), mid + Math.min(e.L * 0.42, 10), 0.2, CINEMA_H - 3.5, 3.2, 0.1, P.cladDark);   // sign panel
  const s1 = m(0.3), s2 = m(0.3);
  signBoard(g, 'DAMODAR CINEMAS', Math.min(e.L * 0.78, 18), 2.4, s1.x, CINEMA_H - 3.1, s1.z, yaw, '#22262c', '#f3c623');
  signBoard(g, 'V-MAX', Math.min(e.L * 0.3, 7), 1.3, s2.x, H + 1.9, s2.z, yaw, '#22262c', '#ffffff');
  // lit poster cases at the foot of the wall, under the canopy
  const n = Math.min(POSTERS.length, Math.floor((e.L - 4) / 2.4));
  for (let k = 0; k < n; k++) {
    const t = mid + (k - (n - 1) / 2) * 2.4;
    strip(g, e, t - 0.75, t + 0.75, 0.22, 0.6, 2.2, 0.12, P.frame);
    strip(g, e, t - 0.62, t + 0.62, 0.3, 0.72, 1.96, 0.04, mat(POSTERS[k], 'emissive'));
  }
}
