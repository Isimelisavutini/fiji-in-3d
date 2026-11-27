/*
  Heritage hotel: a white colonial hotel raised on its real outline from OpenStreetMap, used for the
  Grand Pacific Hotel on Victoria Parade, Suva (site.js), facing Albert Park across the road and the
  harbour behind.

  From OpenStreetMap: the outline and 2 levels.
  Guessed from photos: tall floors, white walls with tall shuttered windows, deep verandahs on both
  floors with white columns and rails, low grey hipped roofs over each wing, and a columned portico
  with a balcony over the front door. No logo: the sign carries the name only.
*/
import * as THREE from '../../../../shared/three.js';
import { box, hip, group } from '../../../../shared/parts.js';
import { mat } from '../../../../shared/materials.js';
import { signBoard } from '../../../../shared/sign.js';
import { rectOutline, offsetOutline, slab } from '../../../../shared/outline.js';
import { coverRects } from '../holiday-inn-suva/model.js';

export const meta = { id: 'heritage-hotel', name: 'Heritage hotel', storeys: 2, size: [100, 150] };

const WALL = '#fbfaf6', TRIM = '#e4e1d8', ROOF = mat('#6f777d', 'satin'), SHUTTER = '#2f4f4a', FLOOR = 4.4, VER = 3.2;

function ring(g, P, out, inn, y, h, color) {
  const v = Q => Q.map(p => new THREE.Vector2(p.x, -p.z));
  const s = new THREE.Shape(v(offsetOutline(P, out))); s.holes.push(new THREE.Path(v(offsetOutline(P, inn))));
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0);
  const m = new THREE.Mesh(geo, typeof color === 'string' ? mat(color) : color); m.castShadow = m.receiveShadow = true; g.add(m); return m;
}

export function build({ outline = null, storeys = 2, w = 80, d = 30, name = 'Hotel', entrance = null } = {}) {
  const g = group(meta.name);
  const P = outline && outline.length >= 3 ? outline : rectOutline(w, d);
  const n = Math.max(1, Math.min(storeys, 3));

  // walls: a raised plinth, then each floor's wall with a band of tall dark-green shuttered windows
  slab(g, offsetOutline(P, VER), 0, 0.6, TRIM);                                   // the verandah floor
  for (let f = 0; f < n; f++) {
    const y = 0.6 + f * FLOOR;
    slab(g, P, y, 0.5, WALL);
    slab(g, offsetOutline(P, 0.04), y + 0.5, 2.9, mat(SHUTTER));
    slab(g, P, y + 3.4, FLOOR - 3.4, WALL);
  }
  const eaves = 0.6 + n * FLOOR;

  // deep verandahs on every floor: a floor deck, a rail and white columns every 3.6 m
  for (let f = 1; f < n; f++) {
    const y = 0.6 + f * FLOOR;
    ring(g, P, VER, 0, y - 0.3, 0.3, WALL);
    ring(g, P, VER, VER - 0.15, y, 1.0, WALL);
  }
  const B = offsetOutline(P, VER - 0.25);
  for (let i = 0; i < B.length; i++) {
    const a = B[i], b = B[(i + 1) % B.length], L = Math.hypot(b.x - a.x, b.z - a.z), k = Math.max(1, Math.round(L / 3.6));
    for (let s = 0; s < k; s++) { const t = s / k; box(g, 0.45, eaves - 0.6, 0.45, WALL, a.x + (b.x - a.x) * t, 0.6, a.z + (b.z - a.z) * t); }
  }

  // roof: a deck over the outline and verandahs, then a low grey hipped roof over each wing
  slab(g, offsetOutline(P, VER + 0.6), eaves, 0.35, WALL);
  for (const r of coverRects(P)) {
    const m = hip(g, r.w + 2 * VER, r.d + 2 * VER, Math.min(r.w, r.d) * 0.22 + 1.5, ROOF, eaves + 0.35, 0.6, r.x, r.z);
    m.rotation.y = r.yaw;
  }

  // front portico: columns, a balcony on top and the name over the door
  if (entrance) {
    const e = new THREE.Group(); e.position.set(entrance.x, 0, entrance.z); e.rotation.y = entrance.yaw; g.add(e);
    box(e, 12, 0.6, 7, TRIM, 0, 0, 3.5);                                         // steps
    for (const sx of [-5, -1.7, 1.7, 5]) box(e, 0.7, FLOOR, 0.7, WALL, sx, 0.6, 6.5);
    box(e, 12, 0.5, 7.4, WALL, 0, 0.6 + FLOOR, 3.5);                             // balcony floor
    box(e, 12, 1.0, 0.15, WALL, 0, 1.1 + FLOOR, 7.1);                            // balcony rail
    box(e, 3.2, 3.2, 0.12, mat('#3b2a1e'), 0, 0.6, 0.3);                         // the front door
    signBoard(e, name.toUpperCase(), 10, 0.9, 0, 0.6 + FLOOR - 1.1, 7.2, 0, '#ffffff', '#1d3c5a');
  }
  return g;
}
