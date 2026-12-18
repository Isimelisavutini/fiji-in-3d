/*
  Hospital block: a concrete hospital building raised on its real outline from OpenStreetMap, used
  for the Colonial War Memorial Hospital (CWM) on Waimanu Road, Suva: the main block and the
  maternity unit.

  From OpenStreetMap: the outlines and names. Guessed from news photos: the number of floors
  (4 for the main block, 3 for the maternity unit), the cream walls with long window bands, the
  flat roofs with plant rooms, and the red cross on the longest wall.
*/
import { box, group } from '../../../../../../../../../city/shared/parts.js';
import { C, mat } from '../../../../../../../../../city/graphics/materials.js';
import { signBoard } from '../../../../../../../../../city/shared/sign.js';
import { rectOutline, offsetOutline, slab } from '../../../../../../../../../city/shared/outline.js';

export const meta = { id: 'hospital-block', name: 'Hospital block', storeys: 4, size: [110, 80] };

const WALL = '#efe8d8', BAND = '#d9d1bf', FLOOR = 3.6;

export function build({ outline = null, storeys = 4, w = 40, d = 20, name = 'Hospital' } = {}) {
  const g = group(meta.name);
  const P = outline && outline.length >= 3 ? outline : rectOutline(w, d);
  for (let f = 0; f < storeys; f++) {
    const y = f * FLOOR;
    slab(g, P, y, 1.1, f === 0 ? C.concrete : WALL);                         // wall below the windows
    slab(g, offsetOutline(P, 0.02), y + 1.1, 1.7, mat(C.glassBlue, 'glass')); // the window band
    slab(g, P, y + 2.8, 0.8, BAND);                                          // floor edge
  }
  const top = storeys * FLOOR;
  slab(g, P, top, 0.9, WALL);                                                // parapet
  slab(g, offsetOutline(P, -0.4), top + 0.6, 0.2, mat('#b9bec2', 'metal'));  // roof
  // plant rooms on the roof, near the middle of the outline
  const cx = P.reduce((s, p) => s + p.x, 0) / P.length, cz = P.reduce((s, p) => s + p.z, 0) / P.length;
  box(g, 8, 2.6, 6, C.concrete, cx, top + 0.8, cz);
  box(g, 3, 1.4, 3, '#9aa3a8', cx + 6, top + 0.8, cz);
  // a red cross on the longest wall, near the top
  let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j].x * P[i].z - P[i].x * P[j].z;
  const sg = s > 0 ? 1 : -1;
  let best = null;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b.x - a.x, b.z - a.z);
    if (!best || L > best.L) best = { a, b, L };
  }
  const { a, b, L } = best, ox = sg * (b.z - a.z) / L, oz = -sg * (b.x - a.x) / L;
  const mx = (a.x + b.x) / 2 + ox * 0.15, mz = (a.z + b.z) / 2 + oz * 0.15, yaw = Math.atan2(ox, oz);
  const red = mat('#c62828');
  const v = box(g, 0.9, 3, 0.12, red, mx, top - 3.4, mz); v.rotation.y = yaw;
  const hz = box(g, 3, 0.9, 0.12, red, mx, top - 2.35, mz); hz.rotation.y = yaw;
  signBoard(g, name.toUpperCase(), Math.min(L * 0.5, 20), 1.3, mx, 2.9, mz, yaw, '#ffffff', '#b3261e');   // name over the ground floor
  return g;
}
