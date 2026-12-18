/*
  Resort hotel: a low, two-storey waterfront hotel raised on its real outline from OpenStreetMap.
  Used for Holiday Inn Suva on Victoria Parade (divisions/central/city/suva/buildings/hotels/holiday-inn-suva/site.js), whose outline is a U of guest
  wings round a pool courtyard that opens onto the harbour.

  From OpenStreetMap: the outline, 2 levels, white cement-block walls, a white metal roof.
  Guessed: the room windows and doors, the open walkway balcony on the upper floor, the low hipped
  roofs over each wing and the covered drive-in entrance. No logo: the sign carries the name only.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { box, hip, group } from '../../../../../../../../../city/shared/parts.js';
import { C, mat } from '../../../../../../../../../city/graphics/materials.js';
import { signBoard } from '../../../../../../../../../city/shared/sign.js';
import { rectOutline, offsetOutline, slab, inside } from '../../../../../../../../../city/shared/outline.js';

export const meta = { id: 'resort-hotel', name: 'Resort hotel', storeys: 2, size: [80, 120] };

const WALL = '#f6f5f0', TRIM = '#d8d4c8', ROOF = mat('#d9dbd8', 'satin'), RAIL = '#e9e7df', DOOR = '#6b5038';
const FLOOR = 3.4;

/* a flat band round the outline: grown by out, less the outline grown by inn (inn < out) */
function ring(g, P, out, inn, y, h, color) {
  const v = Q => Q.map(p => new THREE.Vector2(p.x, -p.z));
  const s = new THREE.Shape(v(offsetOutline(P, out))); s.holes.push(new THREE.Path(v(offsetOutline(P, inn))));
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0);
  const m = new THREE.Mesh(geo, typeof color === 'string' ? mat(color) : color); m.castShadow = m.receiveShadow = true; g.add(m); return m;
}

/*
  Rectangles that together cover a nearly square-cornered outline, largest first, so each wing gets
  its own hipped roof. Overlaps are allowed (the roofs simply meet). Returns {x, z, w, d, yaw}.
*/
export function coverRects(P, minSide = 5) {
  // work in the frame of the longest edge, so the walls run along the axes
  let best = null;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b.x - a.x, b.z - a.z); if (!best || L > best.L) best = { L, ang: Math.atan2(b.z - a.z, b.x - a.x) }; }
  const c = Math.cos(best.ang), s = Math.sin(best.ang);
  const Q = P.map(p => ({ x: p.x * c + p.z * s, z: -p.x * s + p.z * c }));
  const snap = vals => { const out = []; for (const v of vals.slice().sort((a, b) => a - b)) if (!out.length || v - out[out.length - 1] > 1.2) out.push(v); return out; };
  const xs = snap(Q.map(p => p.x)), zs = snap(Q.map(p => p.z));
  const nx = xs.length - 1, nz = zs.length - 1; if (nx < 1 || nz < 1) return [];
  const cell = [], covered = [];
  for (let i = 0; i < nx; i++) { cell.push([]); covered.push([]); for (let j = 0; j < nz; j++) { cell[i].push(inside(Q, (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)); covered[i].push(!cell[i][j]); } }
  const out = [];
  for (let guard = 0; guard < 40; guard++) {
    let top = null;
    for (let i0 = 0; i0 < nx; i0++) for (let i1 = i0; i1 < nx; i1++) for (let j0 = 0; j0 < nz; j0++) for (let j1 = j0; j1 < nz; j1++) {
      let full = true, fresh = 0;
      for (let i = i0; i <= i1 && full; i++) for (let j = j0; j <= j1; j++) { if (!cell[i][j]) { full = false; break; } if (!covered[i][j]) fresh++; }
      if (!full || !fresh) continue;
      const w = xs[i1 + 1] - xs[i0], d = zs[j1 + 1] - zs[j0];
      if (Math.min(w, d) < minSide) continue;
      const score = w * d;
      if (!top || score > top.score) top = { score, i0, i1, j0, j1, w, d };
    }
    if (!top) break;
    for (let i = top.i0; i <= top.i1; i++) for (let j = top.j0; j <= top.j1; j++) covered[i][j] = true;
    const lx = (xs[top.i0] + xs[top.i1 + 1]) / 2, lz = (zs[top.j0] + zs[top.j1 + 1]) / 2;
    out.push({ x: lx * c - lz * s, z: lx * s + lz * c, w: top.w, d: top.d, yaw: -best.ang });
  }
  return out;
}

export function build({ outline = null, storeys = 2, w = 60, d = 40, name = 'Hotel', entrance = null } = {}) {
  const g = group(meta.name);
  const P = outline && outline.length >= 3 ? outline : rectOutline(w, d);
  const n = Math.max(1, Math.min(storeys, 4));

  // walls: a plinth, a band of room windows and doors on every floor, a trim at each floor line
  for (let f = 0; f < n; f++) {
    const y = f * FLOOR;
    slab(g, P, y, f === 0 ? 0.9 : 0.9, f === 0 ? TRIM : WALL);
    slab(g, offsetOutline(P, -0.05), y + 0.9, 1.9, mat(C.glassBlue, 'glass'));
    slab(g, P, y + 2.8, 0.6, WALL);
  }
  const eaves = n * FLOOR;

  // upper-floor walkway balconies all round, with a white rail and slim posts down to the ground
  for (let f = 1; f < n; f++) {
    const y = f * FLOOR;
    ring(g, P, 1.6, 0, y - 0.25, 0.25, WALL);
    ring(g, P, 1.6, 1.45, y, 1.0, RAIL);
  }
  if (n > 1) {
    const B = offsetOutline(P, 1.45);
    for (let i = 0; i < B.length; i++) {
      const a = B[i], b = B[(i + 1) % B.length], L = Math.hypot(b.x - a.x, b.z - a.z), k = Math.max(1, Math.round(L / 4.5));
      for (let s = 0; s < k; s++) { const t = s / k; box(g, 0.25, FLOOR - 0.25, 0.25, WALL, a.x + (b.x - a.x) * t, 0, a.z + (b.z - a.z) * t); }
    }
  }

  // roof: a flat deck over the whole outline, then a low hipped roof over each wing
  slab(g, offsetOutline(P, 0.9), eaves, 0.3, ROOF);
  for (const r of coverRects(P)) {
    const m = hip(g, r.w, r.d, Math.min(r.w, r.d) * 0.2, ROOF, eaves + 0.3, 0.9, r.x, r.z);
    m.rotation.y = r.yaw;
  }

  // covered drive-in entrance: a flat canopy on four columns, the hotel's name along its front
  if (entrance) {
    const e = new THREE.Group(); e.position.set(entrance.x, 0, entrance.z); e.rotation.y = entrance.yaw; g.add(e);
    box(e, 14, 0.7, 9, WALL, 0, 4.2, 4.5);
    box(e, 14.4, 0.15, 9.4, TRIM, 0, 4.9, 4.5);
    for (const sx of [-6, 6]) for (const sz of [2, 8.2]) box(e, 0.5, 4.2, 0.5, WALL, sx, 0, sz);
    box(e, 4, 2.6, 0.12, mat(C.glassBlue, 'glass'), 0, 0, 0.1);                               // lobby doors
    box(e, 4.4, 0.2, 0.2, DOOR, 0, 2.6, 0.15);
    signBoard(e, name.toUpperCase(), 11, 0.9, 0, 4.1, 9.05, 0, '#ffffff', '#2f6b4f');
  }
  return g;
}
