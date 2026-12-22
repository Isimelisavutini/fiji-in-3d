/*
  A simple work boat of the kind tied up at the Suva wharf by the bridge: a flared hull with a raised
  bow, a wheelhouse aft, a mast and railings; `kind: 'open'` is a small open fibreglass boat.
  Its bow points to +z and it floats with the water line at y = 0. No real vessel is copied.
*/
import * as THREE from '../../../../../../city/shared/three.js';
import { box, cyl, group } from '../../../../../../city/shared/parts.js';
import { mat } from '../../../../../../city/graphics/materials.js';

export const meta = { id: 'work-boat', name: 'Work boat' };

export function build({ length: L = 18, hull = '#f1f2ee', trim = '#2a5f9e', house = '#f4f4f0', kind = 'cabin' } = {}) {
  const g = group(meta.name), B = L * (kind === 'open' ? 0.13 : 0.14), H = kind === 'open' ? 0.7 : 0.09 * L, N = 16;
  const half = t => B * (t < 0.55 ? 0.92 + 0.08 * Math.sin(t / 0.55 * Math.PI) : Math.max(0.02, 1 - ((t - 0.55) / 0.45) ** 2.4)), sheer = t => H * (1 + 0.55 * t * t * t);
  const z = t => (t - 0.5) * L, rake = (t, y) => (t > 0.8 ? (t - 0.8) * 5 * 0.06 * L * (y / H) : 0);
  const loft = (rows, c) => {                                   // rows: per station, a list of [half breadth, height], both sides
    for (const s of [1, -1]) {
      const pos = [], idx = [], n = rows(0).length;
      for (let i = 0; i <= N; i++) { const t = i / N; for (const [b, y] of rows(t)) pos.push(s * b, y, z(t) + rake(t, y)); }
      for (let i = 0; i < N; i++) for (let j = 0; j + 1 < n; j++) { const a = i * n + j, q = [a, a + 1, a + n, a + 1, a + n + 1, a + n]; idx.push(...(s > 0 ? q : q.reverse())); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, c); m.castShadow = m.receiveShadow = true; g.add(m);
    }
  };
  const two = c => { const m = mat(c, 'satin').clone(); m.side = THREE.DoubleSide; return m; };
  loft(t => [[half(t) * 0.82, 0], [half(t) * 0.88, 0.22]], two('#7c2f2a'));
  loft(t => [[half(t) * 0.88, 0.22], [half(t), sheer(t) * 0.8]], two(hull));
  loft(t => [[half(t), sheer(t) * 0.8], [half(t) * 1.02, sheer(t)], [half(t) * 0.94, sheer(t)]], two(trim));
  loft(t => [[half(t) * 0.94, sheer(t)], [half(t) * 0.92, sheer(t) * 0.72], [0, sheer(t) * 0.72]], two(kind === 'open' ? '#dfe5e6' : '#8d9a94'));
  box(g, B * 1.84, H * 0.95, 0.12, two(hull), 0, 0.05, z(0));
  const D = H * 0.72;
  if (kind === 'open') { for (const t of [0.25, 0.5, 0.7]) box(g, half(t) * 1.8, 0.06, 0.3, '#b9a688', 0, D + 0.12, z(t)); box(g, 0.35, 0.8, 0.35, '#23282b', 0, D, z(0) - 0.15); return g; }
  // the wheelhouse aft, its windows, an upper deck on the longer boats, mast and rails
  const w = B * 1.35, d = L * 0.34, h = 2.3, zc = z(0.3);
  box(g, w, h, d, house, 0, D, zc); box(g, w + 0.5, 0.12, d + 0.8, trim, 0, D + h, zc);
  for (const s of [1, -1]) box(g, 0.05, 0.7, d * 0.8, mat('#27414f', 'glass'), s * (w / 2 + 0.01), D + 1.15, zc);
  box(g, w * 0.86, 0.75, 0.05, mat('#27414f', 'glass'), 0, D + 1.15, zc + d / 2 + 0.01);
  let top = D + h + 0.12;
  if (L > 19) { box(g, w * 0.8, 2, d * 0.5, house, 0, top, zc + d * 0.15); box(g, w * 0.7, 0.7, 0.05, mat('#27414f', 'glass'), 0, top + 0.9, zc + d * 0.4 + 0.01); box(g, w * 0.9, 0.1, d * 0.6, trim, 0, top + 2, zc + d * 0.15); top += 2.1; }
  cyl(g, 0.07, 0.04, L * 0.24, '#d9dcda', 0, top, zc, 6); box(g, 1.4, 0.05, 0.05, '#d9dcda', 0, top + L * 0.15, zc);
  cyl(g, 0.09, 0.06, L * 0.28, '#c9a13a', 0, D, z(0.62), 6);                                    // the cargo derrick and its boom
  const boom = cyl(g, 0.05, 0.05, L * 0.25, '#c9a13a', 0, D + 0.6, z(0.62), 6); boom.rotation.x = 0.9; boom.position.set(0, D + 1.4 + L * 0.06, z(0.62) + L * 0.1);
  box(g, B, 0.5, L * 0.12, '#7b6a50', 0, D, z(0.68));                                           // hatch
  return g;
}
