/*
  Damodar City: the flat roof. A light grey membrane inside the parapet, with what a big shopping
  centre roof carries: rows of air-conditioning condensers, duct runs, skylights over the mall and
  access hatches. Their places are a seeded scatter over the roof (not mapped).
*/
import { box, cyl } from '../../../../../../../../../city/shared/parts.js';
import { offsetOutline, inside, slab } from '../../../../../../../../../city/shared/outline.js';
import { P, H } from './palette.js';

export function roof(g, outline, cinema, r) {
  slab(g, offsetOutline(outline, -0.5), H, 0.22, P.roof);
  const inner = offsetOutline(outline, -3.5), y = H + 0.22;
  const xs = outline.map(p => p.x), zs = outline.map(p => p.z);
  const clear = (x, z, m) => inside(inner, x, z) && [[m, 0], [-m, 0], [0, m], [0, -m]].every(([dx, dz]) => inside(inner, x + dx, z + dz))
    && !(cinema && inside(offsetOutline(cinema, 3), x, z));
  for (let x = Math.min(...xs); x < Math.max(...xs); x += 9) for (let z = Math.min(...zs); z < Math.max(...zs); z += 9) {
    const px = x + (r() - 0.5) * 3, pz = z + (r() - 0.5) * 3, k = r();
    if (!clear(px, pz, 3)) continue;
    const yaw = r() < 0.5 ? 0 : Math.PI / 2, c = Math.cos(yaw), s = Math.sin(yaw);
    if (k < 0.35) {                                         // a row of condenser units
      for (let i = -1; i <= 1; i++) {
        box(g, 1.1, 1.0, 1.1, P.plant, px + c * i * 1.5, y, pz - s * i * 1.5);
        cyl(g, 0.4, 0.4, 0.05, P.cladDark, px + c * i * 1.5, y + 1.0, pz - s * i * 1.5, 12);
      }
    } else if (k < 0.55) {                                  // a duct run on low stands
      const d = box(g, 7, 0.7, 0.7, P.duct, px, y + 0.35, pz); d.rotation.y = yaw;
      const u = box(g, 1.6, 1.4, 1.6, P.plant, px + c * 3.8, y, pz - s * 3.8); u.rotation.y = yaw;
    } else if (k < 0.75) {                                  // a skylight over the mall
      const b = box(g, 6, 0.25, 2.4, P.cladDark, px, y, pz); b.rotation.y = yaw;
      const gl = box(g, 5.6, 0.35, 2.0, P.skylight, px, y + 0.2, pz); gl.rotation.y = yaw;
    } else if (k < 0.82) box(g, 1.0, 0.6, 1.0, P.cladDark, px, y, pz);   // access hatch
  }
}
