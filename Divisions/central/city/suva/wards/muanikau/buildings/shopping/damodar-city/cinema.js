/*
  Damodar City: the cinema block over the shopping wings, as in photos of the centre. Light grey walls
  with a red, yellow and orange wave mural round them (mural.js), clusters of gold fins rising past the
  parapet, red louvred vents, and over the entrance a slate-blue gable under a white steel A-frame
  truss, with a big screen in it and the cinema's name below on the gallery.
  The block's shape is the part of the outline round the mapped cinema point (site.js); its height
  (about 17 m) follows reports of a "5-storey" cinema. Fin, vent and truss sizes are read off photos.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { edges, strip, spaced, ring, tube } from './edges.js';
import { muralPanel } from './mural.js';
import { slab, offsetOutline } from '../../../../../../../../../city/shared/outline.js';
import { signBoard } from '../../../../../../../../../city/shared/sign.js';
import { P, H, CINEMA_H, CANOPY_D, EAVE_Y } from './palette.js';

const CANOPY_Y_SIGN = 4.45;                 // the name board on the balcony front

/* five tall gold fins side by side, centred t metres along wall e */
function fins(g, e, t) {
  for (let k = -2; k <= 2; k++) strip(g, e, t + k * 0.55 - 0.17, t + k * 0.55 + 0.17, 0.3, H + 0.4, CINEMA_H - H + 1.4, 0.55, P.gold);
}

/* a red louvred vent, w wide, centred t along wall e with its bottom at y */
function vent(g, e, t, y, w = 2.2, h = 2.6) {
  strip(g, e, t - w / 2, t + w / 2, 0.1, y, h, 0.08, P.vent);
  for (let v = y + 0.25; v < y + h - 0.1; v += 0.32) strip(g, e, t - w / 2 + 0.1, t + w / 2 - 0.1, 0.16, v, 0.06, 0.06, P.fascia);
}

/* the slate-blue gable: a house-shaped panel standing on wall e, w wide, centred t, peak at top */
function gable(g, e, t, w, y0, shoulder, top) {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, y0), new THREE.Vector2(w / 2, y0), new THREE.Vector2(w / 2, shoulder),
    new THREE.Vector2(0, top), new THREE.Vector2(-w / 2, shoulder)]);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false });
  const m = new THREE.Mesh(geo, P.slate); m.castShadow = m.receiveShadow = true;
  const c = { x: e.a.x + e.d.x * t + e.o.x * 0.12, z: e.a.z + e.d.z * t + e.o.z * 0.12 };
  m.position.set(c.x, 0, c.z); m.rotation.y = Math.atan2(e.o.x, e.o.z); g.add(m);
}

/* K: the block's outline; to: a point in the car park, so the front faces it */
export function cinema(g, K, to) {
  slab(g, K, 0, CINEMA_H, P.cinema);
  ring(g, K, 0.2, 0.3, CINEMA_H, 0.7, P.cinemaFin);
  ring(g, K, 0.28, 0.05, CINEMA_H + 0.7, 0.12, P.fascia);
  slab(g, offsetOutline(K, -0.3), CINEMA_H, 0.25, P.cinemaRoof);
  const E = edges(K);
  let best = null, round = 0;
  for (const e of E) {
    if (e.L > 3) muralPanel(g, e, H + 0.9, CINEMA_H - 1.2, round);
    round += e.L;
    const toward = e.o.x * (to.x - (e.a.x + e.b.x) / 2) + e.o.z * (to.z - (e.a.z + e.b.z) / 2);
    if (e.L > 8 && toward > 0 && (!best || e.L > best.L)) best = e;
  }
  for (const e of E) {                                   // gold fins near the ends of the long walls, vents between
    if (e.L < 14) continue;
    fins(g, e, 3); fins(g, e, e.L - 3);
    if (e !== best && e.L > 30) { vent(g, e, e.L * 0.38, H + 2.4); vent(g, e, e.L * 0.38 + 2.6, H + 2.4); }
  }
  if (!best) return;
  // the entrance front: gable, truss, screen, vents either side and the name on the gallery
  const e = best, mid = e.L / 2, yaw = Math.atan2(e.o.x, e.o.z);
  const w = Math.min(e.L * 0.5, 22), top = CINEMA_H + 1.5, shoulder = CINEMA_H - 3.5;
  gable(g, e, mid, w, 4.4, shoulder, top);
  if (e.L > w + 14) { vent(g, e, mid - w / 2 - 4.5, H + 2.2); vent(g, e, mid + w / 2 + 4.5, H + 2.2); }
  const pt = (t, y, off) => ({ x: e.a.x + e.d.x * t + e.o.x * off, y, z: e.a.z + e.d.z * t + e.o.z * off });
  const apex = pt(mid, top + 4.5, 2.6), r = 0.22;
  for (const s of [-1, 1]) {                             // two rafters and a strut each side, legs on the gallery roof
    const foot = pt(mid + s * w * 0.62, EAVE_Y + 0.6, CANOPY_D - 0.6);
    tube(g, foot, apex, r, P.truss);
    tube(g, pt(mid + s * w * 0.32, shoulder - 1, 0.7), apex, r * 0.7, P.truss);
    tube(g, foot, pt(mid + s * w * 0.32, shoulder - 1, 0.7), r * 0.6, P.truss);
  }
  tube(g, apex, pt(mid, top + 2, 0.4), r * 0.8, P.truss);
  // the big screen in the gable, in a gold frame
  const sw = Math.min(w * 0.42, 9), sh = sw * 0.55, sy = H + 0.6;
  strip(g, e, mid - sw / 2 - 0.25, mid + sw / 2 + 0.25, 0.62, sy - 0.25, sh + 0.5, 0.1, P.gold);
  strip(g, e, mid - sw / 2, mid + sw / 2, 0.7, sy, sh, 0.06, P.glassDoor);
  strip(g, e, mid - sw / 2 + 0.2, mid + sw / 2 - 0.2, 0.74, sy + 0.2, sh - 0.4, 0.02, P.screen);
  // the cinema's name in red on the gallery front below the gable
  const n = pt(mid, 0, CANOPY_D + 0.12);
  signBoard(g, 'DAMODAR CINEMAS', Math.min(w * 0.7, 12), 1.1, n.x, CANOPY_Y_SIGN, n.z, yaw, '#ffffff', '#c4262e');
}
