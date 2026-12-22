/*
  Civic stone block: a long two-storey government building in pale stone, raised on its real outline
  from OpenStreetMap. Used for Government Buildings on Victoria Parade, Suva (site.js), home of the
  Parliament of Fiji and the courts, facing Albert Park across the road.

  From OpenStreetMap: the outline and 2 levels.
  Guessed from photos: tall floors, weathered grey stone walls on a darker base, regular tall dark windows
  between flat pilasters, a parapet with a cornice hiding low roofs, and a square clock tower in the south wing and a separate
  columned entrance facing the grounds. No coat of arms or flag: the sign carries the name only.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { box, cyl, group } from '../../../../../../../../../city/shared/parts.js';
import { mat } from '../../../../../../../../../city/graphics/materials.js';
import { signBoard } from '../../../../../../../../../city/shared/sign.js';
import { rectOutline, offsetOutline, slab } from '../../../../../../../../../city/shared/outline.js';

export const meta = { id: 'civic-stone-block', name: 'Civic stone block', storeys: 2, size: [170, 110] };

const STONE = '#b9b9af', BASE = '#8b8c83', TRIM = '#c5c5b9';
const GLASS = mat('#4b5a5f', 'glass'), ROOF = '#766e60', DOME = '#aaa18a';
const FLOOR = 5.0, PLINTH = 1.2;

function addFacade(g, outline, floors) {
  const outer = offsetOutline(outline, 0.30);
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    const dx = b.x - a.x, dz = b.z - a.z;
    const length = Math.hypot(dx, dz);
    if (length < 3) continue;
    let nx = -dz / length, nz = dx / length;
    if (nx * (outer[i].x - a.x) + nz * (outer[i].z - a.z) < 0) {
      nx = -nx;
      nz = -nz;
    }
    const wall = new THREE.Group();
    wall.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
    wall.rotation.y = Math.atan2(nx, nz);
    g.add(wall);
    // Shallow horizontal joints break up the large stone walls without a photo texture.
    for (let course = 1; course < floors * 10; course++) {
      box(wall, length - 0.18, 0.022, 0.018, '#a9aaa0', 0,
        PLINTH + course * FLOOR / 10, 0.012);
    }
    const bays = Math.max(1, Math.round(length / 4.2));
    const spacing = length / bays;
    for (let bay = 0; bay < bays; bay++) {
      const x = (bay + 0.5) * spacing - length / 2;
      box(wall, 0.54, floors * FLOOR, 0.34, TRIM, x - spacing / 2 + 0.28, PLINTH, 0.13);
      for (let floor = 0; floor < floors; floor++) {
        const y = PLINTH + floor * FLOOR + 0.92;
        box(wall, 1.80, 3.05, 0.10, BASE, x, y, 0.055);
        box(wall, 1.53, 2.82, 0.07, GLASS, x, y + 0.12, 0.12);
        box(wall, 0.08, 2.82, 0.06, TRIM, x, y + 0.12, 0.18);
        box(wall, 1.53, 0.08, 0.06, TRIM, x, y + 2.06, 0.18);
        box(wall, 1.98, 0.14, 0.33, TRIM, x, y - 0.1, 0.13);
        box(wall, 2.02, 0.18, 0.26, TRIM, x, y + 3.05, 0.11);
      }
    }
  }
}

// Street-side entrance directly below the clock, separate from the garden portico.
function addClockEntrance(g, top) {
  const front = 5.2; // just beyond the south wall, measured from the tower centre
  const canopy = PLINTH + 3.6;
  box(g, 15.2, top + 0.35, 2, STONE, 0, 0, front - 0.65);
  for (const x of [-6.8, 6.8]) {
    box(g, 1.35, top + 0.65, 2.45, TRIM, x, 0, front - 0.6);
  }
  for (const x of [-4.2, 0, 4.2]) {
    box(g, 1.4, 2.65, 0.08, GLASS, x, PLINTH + FLOOR + 0.95, front + 0.39);
    box(g, 1.58, 0.12, 0.28, TRIM, x, PLINTH + FLOOR + 0.83, front + 0.45);
  }
  box(g, 3.65, 2.95, 0.12, mat('#343735'), 0, PLINTH, front + 0.42);
  box(g, 6.1, 0.4, 1.15, TRIM, 0, PLINTH + FLOOR + 0.43, front + 0.85);

  const depth = 6.4, centre = front + depth / 2;
  box(g, 14.8, PLINTH, depth, BASE, 0, 0, centre);
  for (let tread = 0; tread < 5; tread++) {
    box(g, 7.6, PLINTH * (5 - tread) / 6, 0.29, TRIM,
      0, 0, front + depth + 0.145 + tread * 0.29);
  }
  for (const x of [-6.4, -3.25, 3.25, 6.4]) {
    for (const z of [front + 0.65, front + depth - 0.55]) {
      box(g, 0.82, 3.6, 0.82, STONE, x, PLINTH, z);
    }
  }
  box(g, 15.5, 0.42, depth + 0.64, STONE, 0, canopy, centre);
  box(g, 15.8, 0.16, depth + 0.83, TRIM, 0, canopy + 0.42, centre);
  box(g, 14.95, 0.08, depth + 0.18, ROOF, 0, canopy + 0.58, centre);
  box(g, 15.4, 0.38, 0.26, STONE, 0, canopy + 0.58, front + depth + 0.17);
  for (const x of [-7.56, 7.56]) {
    box(g, 0.26, 0.38, depth + 0.4, STONE, x, canopy + 0.58, centre);
  }
}

export function build({ outline = null, storeys = 2, w = 160, d = 40, name = 'Government Buildings', entrance = null, clockTower = entrance } = {}) {
  const g = group(meta.name);
  const P = outline && outline.length >= 3 ? outline : rectOutline(w, d);
  const n = Math.max(1, Math.min(storeys, 3));

  const top = PLINTH + n * FLOOR;
  slab(g, offsetOutline(P, 0.3), 0, PLINTH, BASE);
  slab(g, P, PLINTH, n * FLOOR, STONE);
  addFacade(g, P, n);
  for (let floor = 1; floor < n; floor++) {
    slab(g, offsetOutline(P, 0.16), PLINTH + floor * FLOOR - 0.16, 0.16, TRIM);
  }

  // cornice, parapet and the low roofs behind it
  slab(g, offsetOutline(P, 0.7), top, 0.5, TRIM);
  slab(g, P, top + 0.5, 1.3, STONE);
  slab(g, offsetOutline(P, -1.2), top + 0.5, 0.9, ROOF);

  // the grounds entrance: low portico with stairs under the canopy
  if (entrance) {
    const porchHeight = 3.35;
    const e = new THREE.Group(); e.position.set(entrance.x, 0, entrance.z); e.rotation.y = entrance.yaw; g.add(e);
    box(e, 18, PLINTH, 8, BASE, 0, 0, 4);                                      // steps
    for (let step = 0; step < 5; step++) {
      box(e, 11, PLINTH * (5 - step) / 6, 0.34, BASE, 0, 0, 8.17 + step * 0.34);
    }
    for (const x of [-7, -3.5, 3.5, 7]) {
      box(e, 1.30, 0.36, 1.30, TRIM, x, PLINTH, 7);
      box(e, 0.97, porchHeight - 0.70, 0.95, STONE, x, PLINTH + 0.36, 7);
      box(e, 1.28, 0.34, 1.25, TRIM, x, PLINTH + porchHeight - 0.34, 7);
    }
    box(e, 18, 1.4, 8.6, STONE, 0, PLINTH + porchHeight, 4);                   // porch roof and frieze
    box(e, 4, 3.05, 0.2, mat('#3b2a1e'), 0, PLINTH, 0.2);                        // the front doors
    signBoard(e, name.toUpperCase(), 12, 1.0, 0, PLINTH + porchHeight + 0.68, 8.35, 0, '#f4efe2', '#2b2b2b');

  }

  if (clockTower) {
    const e = new THREE.Group();
    e.position.set(clockTower.x, 0, clockTower.z);
    e.rotation.y = clockTower.yaw;
    g.add(e);
    addClockEntrance(e, top);
    // Clock tower is offset from the grounds-facing entrance.
    const T = 8, base = top + 1.8, shaft = 12;
    box(e, T, shaft + (base - PLINTH), T, STONE, 0, PLINTH, 0);
    box(e, T + 1, 0.6, T + 1, TRIM, 0, base + shaft, 0);
    const clockY = base + shaft - 3;
    box(e, 0.34, 2.3, 0.08, BASE, 0, clockY - 6.1, T / 2 + 0.05);
    for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const face = new THREE.Group();
      face.rotation.y = angle;
      face.position.set(0, clockY, 0);
      e.add(face);
      box(face, 5.3, 5.3, 0.32, BASE, 0, -2.65, T / 2);
      for (const [radius, color, z] of [[1.95, '#77756c', 0.21], [1.78, '#fbf8ef', 0.3]]) {
        const dial = cyl(face, radius, radius, 0.10, color, 0, 0, 0, 32);
        dial.rotation.x = Math.PI / 2;
        dial.position.set(0, 0, T / 2 + z);
      }
      for (let hour = 0; hour < 12; hour++) {
        const a = hour * Math.PI / 6;
        const tick = box(face, 0.09, 0.19, 0.04, '#2b2e30',
          Math.sin(a) * 1.46, Math.cos(a) * 1.46 - 0.095, T / 2 + 0.37);
        tick.rotation.z = -a;
      }
      for (const [length, angle] of [[0.94, -Math.PI / 3], [1.3, Math.PI / 3]]) {
        const pivot = new THREE.Group();
        pivot.position.z = T / 2 + 0.43;
        pivot.rotation.z = angle;
        box(pivot, 0.12, length, 0.06, '#2b2e30');
        face.add(pivot);
      }
    }
    const crown = base + shaft + 0.6;
    box(e, T - 1.3, 0.42, T - 1.3, TRIM, 0, crown, 0);
    box(e, T - 2, 2.5, T - 2, STONE, 0, crown + 0.42, 0);
    box(e, T - 1.3, 0.31, T - 1.3, TRIM, 0, crown + 2.92, 0);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(3, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      mat(DOME, 'satin')
    );
    dome.position.set(0, crown + 3.23, 0);
    dome.castShadow = dome.receiveShadow = true;
    e.add(dome);
    cyl(e, 0.30, 0.12, 0.72, TRIM, 0, crown + 6.19, 0, 12);
  }
  return g;
}
