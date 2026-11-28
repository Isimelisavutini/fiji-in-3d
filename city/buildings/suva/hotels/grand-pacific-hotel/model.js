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
import { ball, box, cyl, hip, group } from '../../../../shared/parts.js';
import { mat } from '../../../../shared/materials.js';
import { signBoard } from '../../../../shared/sign.js';
import { rectOutline, offsetOutline, slab } from '../../../../shared/outline.js';
import { coverRects } from '../holiday-inn-suva/model.js';

export const meta = { id: 'heritage-hotel', name: 'Heritage hotel', storeys: 2, size: [100, 150] };

const WALL = '#f5f2e9', TRIM = '#e0dbcf', ROOF = mat('#6f777d', 'satin');
const SHUTTER = '#344b44', LOUVRE = '#465b50', GLASS = mat('#34464a', 'glass');
const FLOOR = 4.4, VER = 3.2;

function ring(g, P, out, inn, y, h, color) {
  const v = Q => Q.map(p => new THREE.Vector2(p.x, -p.z));
  const s = new THREE.Shape(v(offsetOutline(P, out))); s.holes.push(new THREE.Path(v(offsetOutline(P, inn))));
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0);
  const m = new THREE.Mesh(geo, typeof color === 'string' ? mat(color) : color); m.castShadow = m.receiveShadow = true; g.add(m); return m;
}

// Reuse one turned baluster profile; the site batches all repeats by material.
const baluster = new THREE.LatheGeometry([
  [0.072, 0], [0.050, 0.12], [0.074, 0.27], [0.038, 0.53], [0.070, 0.73]
].map(([x, y]) => new THREE.Vector2(x, y)), 4);

function addBalustrade(g, width, y, z) {
  box(g, width, 0.14, 0.25, WALL, 0, y, z);
  box(g, width, 0.13, 0.27, TRIM, 0, y + 0.87, z);
  const count = Math.round(width / 0.48);
  for (let i = 0; i < count; i++) {
    const post = new THREE.Mesh(baluster, mat(WALL));
    post.position.set(((i + 0.5) / count - 0.5) * width, y + 0.14, z);
    post.castShadow = post.receiveShadow = true;
    g.add(post);
  }
}

function addVerandahRails(g, outline, y) {
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    const dx = b.x - a.x, dz = b.z - a.z;
    const width = Math.hypot(dx, dz);
    if (width < 0.5) continue;
    const rail = new THREE.Group();
    rail.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
    rail.rotation.y = Math.atan2(-dz, dx);
    addBalustrade(rail, width, y, 0);
    g.add(rail);
  }
}

function addFacade(g, outline, storeys) {
  // Offset the outline once to determine which way each wall faces, for either winding.
  const outer = offsetOutline(outline, 0.25);
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    const a = outline[i], b = outline[j];
    const dx = b.x - a.x, dz = b.z - a.z;
    const length = Math.hypot(dx, dz);
    if (length < 3) continue;
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    let nx = -dz / length, nz = dx / length;
    if (nx * (outer[i].x - a.x) + nz * (outer[i].z - a.z) < 0) {
      nx = -nx;
      nz = -nz;
    }
    const wall = new THREE.Group();
    wall.position.set(x, 0, z);
    wall.rotation.y = Math.atan2(nx, nz);
    g.add(wall);
    const bays = Math.max(1, Math.floor(length / 3.6));
    for (let floor = 0; floor < storeys; floor++) {
      const sill = 1.36 + floor * FLOOR;
      for (let bay = 0; bay < bays; bay++) {
        const u = ((bay + 0.5) / bays - 0.5) * length;
        box(wall, 1.38, 2.24, 0.14, TRIM, u, sill - 0.06, 0.07);
        box(wall, 1.12, 1.98, 0.05, GLASS, u, sill + 0.07, 0.16);
        box(wall, 0.045, 1.98, 0.045, TRIM, u, sill + 0.07, 0.19);
        box(wall, 1.12, 0.045, 0.045, TRIM, u, sill + 1.06, 0.19);
        box(wall, 1.55, 0.11, 0.25, TRIM, u, sill - 0.1, 0.13);
        for (const side of [-1, 1]) {
          const shutter = u + side * 0.94;
          box(wall, 0.46, 2.05, 0.1, SHUTTER, shutter, sill, 0.065);
          // Street-level shutters have extra relief. Upper floors use a simpler profile.
          for (const height of floor === 0 ? [0.38, 0.93, 1.48] : []) {
            box(wall, 0.35, 0.055, 0.025, LOUVRE, shutter, sill + height, 0.125);
          }
        }
      }
    }
  }
}

function addEntryPlanter(g, x) {
  cyl(g, 0.28, 0.37, 0.53, '#925d45', x, 0.60, 5.3, 12);
  cyl(g, 0.36, 0.38, 0.08, '#ab7658', x, 1.09, 5.3, 12);
  for (let i = 0; i < 7; i++) {
    const angle = i * Math.PI * 2 / 7;
    const leaf = ball(g, 0.29, i % 2 ? '#486b39' : '#648448',
      x + Math.cos(angle) * 0.22, 1.38 + (i % 3) * 0.08, 5.3 + Math.sin(angle) * 0.22,
      1.5, 0.22, 0.52, 8);
    leaf.rotation.y = -angle;
    leaf.rotation.z = 0.38;
  }
}

// The Victoria Parade portico has three open masonry arches under the balcony.
function addPorticoArch(g, x, radius) {
  const halfBay = 1.88;
  const spring = 2.27;
  const top = 0.6 + FLOOR;
  const front = 6.78;
  const shape = new THREE.Shape();
  shape.moveTo(-halfBay, 0.6);
  shape.lineTo(-radius, 0.6);
  shape.lineTo(-radius, spring);
  shape.absarc(0, spring, radius, Math.PI, 0, true);
  shape.lineTo(radius, 0.6);
  shape.lineTo(halfBay, 0.6);
  shape.lineTo(halfBay, top);
  shape.lineTo(-halfBay, top);
  shape.closePath();
  const arch = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.56, bevelEnabled: false, curveSegments: 16 }),
    mat(WALL)
  );
  arch.position.set(x, 0, front - 0.56);
  arch.castShadow = arch.receiveShadow = true;
  g.add(arch);

  const trim = new THREE.Mesh(new THREE.RingGeometry(radius, radius + 0.16, 32, 1, 0, Math.PI), mat(TRIM));
  trim.position.set(x, spring, front + 0.025);
  trim.receiveShadow = true;
  g.add(trim);
  for (const side of [-1, 1]) {
    box(g, 0.16, spring - 0.6, 0.055, TRIM, x + side * (radius + 0.08), 0.6, front);
    box(g, 0.32, 0.11, 0.09, TRIM, x + side * (radius + 0.08), spring - 0.1, front);
  }
}

export function build({ outline = null, storeys = 2, w = 80, d = 30, name = 'Hotel', entrance = null } = {}) {
  const g = group(meta.name);
  const P = outline && outline.length >= 3 ? outline : rectOutline(w, d);
  const n = Math.max(1, Math.min(storeys, 3));

  // Pale plaster walls on a raised verandah, with individually framed windows.
  slab(g, offsetOutline(P, VER), 0, 0.6, TRIM);                                   // the verandah floor
  slab(g, P, 0.6, n * FLOOR, WALL);
  addFacade(g, P, n);
  const eaves = 0.6 + n * FLOOR;

  // deep verandahs on every floor: a floor deck, a rail and white columns every 3.6 m
  for (let f = 1; f < n; f++) {
    const y = 0.6 + f * FLOOR;
    ring(g, P, VER, 0, y - 0.3, 0.3, WALL);
    addVerandahRails(g, offsetOutline(P, VER - 0.14), y);
  }
  const B = offsetOutline(P, VER - 0.25);
  for (let i = 0; i < B.length; i++) {
    const a = B[i], b = B[(i + 1) % B.length], L = Math.hypot(b.x - a.x, b.z - a.z), k = Math.max(1, Math.round(L / 3.6));
    for (let s = 0; s < k; s++) { const t = s / k; box(g, 0.45, eaves - 0.6, 0.45, WALL, a.x + (b.x - a.x) * t, 0.6, a.z + (b.z - a.z) * t); }
  }

  // roof: a deck over the outline and verandahs, then a low grey hipped roof over each wing
  ring(g, P, VER + 0.51, VER - 0.12, eaves - 0.16, 0.16, TRIM);
  slab(g, offsetOutline(P, VER + 0.6), eaves, 0.35, WALL);
  for (const r of coverRects(P)) {
    const m = hip(g, r.w + 2 * VER, r.d + 2 * VER, Math.min(r.w, r.d) * 0.22 + 1.5, ROOF, eaves + 0.35, 0.6, r.x, r.z);
    m.rotation.y = r.yaw;
  }

  // front portico: columns, a balcony on top and the name over the door
  if (entrance) {
    const e = new THREE.Group(); e.position.set(entrance.x, 0, entrance.z); e.rotation.y = entrance.yaw; g.add(e);
    box(e, 12, 0.6, 7, TRIM, 0, 0, 3.5);
    for (let step = 0; step < 3; step++) {
      box(e, 5.6, (3 - step) * 0.15, 0.32, TRIM, 0, 0, 7.16 + step * 0.32);
    }
    addEntryPlanter(e, -4.3);
    addEntryPlanter(e, 4.3);
    for (const x of [-3.76, 0, 3.76]) addPorticoArch(e, x, x === 0 ? 1.43 : 1.32);
    for (const x of [-5.54, 5.54]) {
      box(e, 0.58, 0.33, 6.28, WALL, x, 4.67, 3.14);
      box(e, 0.58, 4.07, 0.58, WALL, x, 0.6, 3.1);
    }
    box(e, 12, 0.5, 7.4, WALL, 0, 0.6 + FLOOR, 3.5);                             // balcony floor
    addBalustrade(e, 11.9, 1.1 + FLOOR, 7.1);
    if (n > 1) {
      const balcony = 1.1 + FLOOR;
      for (const x of [-5.54, -1.88, 1.88, 5.54]) {
        box(e, 0.52, 0.19, 0.53, TRIM, x, balcony, 6.56);
        box(e, 0.37, eaves - balcony - 0.38, 0.38, WALL, x, balcony + 0.19, 6.56);
        box(e, 0.56, 0.19, 0.57, TRIM, x, eaves - 0.19, 6.56);
      }
      box(e, 12.1, 0.24, 3.95, WALL, 0, eaves, 5.28);
      box(e, 12.3, 0.18, 0.37, TRIM, 0, eaves + 0.24, 7.18);
      box(e, 8.7, 0.56, 0.28, WALL, 0, eaves + 0.42, 7.12);
      signBoard(e, name.toUpperCase(), 8.4, 0.42, 0, eaves + 0.70, 7.28, 0, '#f5f2e9', '#34464a');
    } else {
      signBoard(e, name.toUpperCase(), 8.1, 0.38, 0, 4.66, 6.97, 0, '#f4efe3', '#34464a');
    }
    box(e, 3.2, 3.2, 0.12, mat('#3b2a1e'), 0, 0.6, 0.3);                         // the front door

  }
  return g;
}
