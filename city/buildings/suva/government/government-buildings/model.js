/*
  Civic stone block: a long two-storey government building in pale stone, raised on its real outline
  from OpenStreetMap. Used for Government Buildings on Victoria Parade, Suva (site.js), home of the
  Parliament of Fiji and the courts, facing Albert Park across the road.

  From OpenStreetMap: the outline and 2 levels.
  Guessed from photos: tall floors, pale cream stone walls on a grey base, regular tall dark windows
  between flat pilasters, a parapet with a cornice hiding low roofs, and a square clock tower over a
  columned entrance on the side facing the road. No coat of arms or flag: the sign carries the name only.
*/
import * as THREE from '../../../../shared/three.js';
import { box, cyl, group } from '../../../../shared/parts.js';
import { mat } from '../../../../shared/materials.js';
import { signBoard } from '../../../../shared/sign.js';
import { rectOutline, offsetOutline, slab } from '../../../../shared/outline.js';

export const meta = { id: 'civic-stone-block', name: 'Civic stone block', storeys: 2, size: [170, 110] };

const STONE = '#e9e1cc', BASE = '#a9a397', TRIM = '#f4efe2', GLASS = mat('#2c3a44', 'glass'), ROOF = '#8d8a84';
const FLOOR = 5.0, PLINTH = 1.2;

/* flat pilasters every `step` metres round the outline, standing just proud of the wall */
function pilasters(g, P, y, h, step) {
  const B = offsetOutline(P, 0.25);
  for (let i = 0; i < B.length; i++) {
    const a = B[i], b = B[(i + 1) % B.length], L = Math.hypot(b.x - a.x, b.z - a.z);
    if (L < 3) continue;                                  // skip the outline's small notches
    const k = Math.max(1, Math.round(L / step)), yaw = Math.atan2(b.x - a.x, b.z - a.z);
    for (let s = 0; s <= k; s++) {
      const t = s / k, m = box(g, 0.9, h, 0.5, TRIM, a.x + (b.x - a.x) * t, y, a.z + (b.z - a.z) * t);
      m.rotation.y = yaw;
    }
  }
}

export function build({ outline = null, storeys = 2, w = 160, d = 40, name = 'Government Buildings', entrance = null } = {}) {
  const g = group(meta.name);
  const P = outline && outline.length >= 3 ? outline : rectOutline(w, d);
  const n = Math.max(1, Math.min(storeys, 3));

  // grey stone base, then each floor: a stone band, tall dark windows, stone above
  slab(g, offsetOutline(P, 0.3), 0, PLINTH, BASE);
  for (let f = 0; f < n; f++) {
    const y = PLINTH + f * FLOOR;
    slab(g, P, y, 0.9, STONE);
    slab(g, offsetOutline(P, -0.05), y + 0.9, 3.0, GLASS);
    slab(g, P, y + 3.9, FLOOR - 3.9, STONE);
  }
  const top = PLINTH + n * FLOOR;
  pilasters(g, P, PLINTH, top - PLINTH, 4.2);

  // cornice, parapet and the low roofs behind it
  slab(g, offsetOutline(P, 0.7), top, 0.5, TRIM);
  slab(g, P, top + 0.5, 1.3, STONE);
  slab(g, offsetOutline(P, -1.2), top + 0.5, 0.9, ROOF);

  // the entrance facing the road: steps, a columned porch and the clock tower above it
  if (entrance) {
    const e = new THREE.Group(); e.position.set(entrance.x, 0, entrance.z); e.rotation.y = entrance.yaw; g.add(e);
    box(e, 18, PLINTH, 8, BASE, 0, 0, 4);                                      // steps
    for (const sx of [-7, -3.5, 0, 3.5, 7]) cyl(e, 0.55, 0.5, FLOOR * 1.6, TRIM, sx, PLINTH, 7, 14);
    box(e, 18, 1.4, 8.6, STONE, 0, PLINTH + FLOOR * 1.6, 4);                   // porch roof and frieze
    box(e, 4, 4.2, 0.2, mat('#3b2a1e'), 0, PLINTH, 0.2);                        // the front doors
    signBoard(e, name.toUpperCase(), 12, 1.0, 0, PLINTH + FLOOR * 1.6 + 0.2, 8.35, 0, '#f4efe2', '#2b2b2b');

    // clock tower: a square stone shaft set back over the entrance, clock faces, a small cupola
    const T = 8, base = top + 1.8, shaft = 12;
    box(e, T, shaft + (base - PLINTH), T, STONE, 0, PLINTH, -T / 2 + 1);
    box(e, T + 1, 0.6, T + 1, TRIM, 0, base + shaft, -T / 2 + 1);
    for (const r of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const face = new THREE.Group(); face.rotation.y = r; face.position.set(0, 0, -T / 2 + 1); e.add(face);
      const c = cyl(face, 2.0, 2.0, 0.15, mat('#fbf8ef', 'satin'), 0, 0, 0, 24);
      c.rotation.x = Math.PI / 2; c.position.set(0, base + shaft - 3, T / 2 + 0.08);
      box(face, 0.18, 1.5, 0.05, '#222', 0, base + shaft - 3, T / 2 + 0.2);    // hour and minute hands
      const hand = box(face, 0.14, 1.9, 0.05, '#222', 0, base + shaft - 3, T / 2 + 0.22); hand.rotation.z = 1.9;
    }
    box(e, T - 2, 3, T - 2, STONE, 0, base + shaft + 0.6, -T / 2 + 1);
    cyl(e, 3.2, 0.3, 4, mat('#6e7c7a', 'satin'), 0, base + shaft + 3.6, -T / 2 + 1, 4).rotation.y = Math.PI / 4;
  }
  return g;
}
