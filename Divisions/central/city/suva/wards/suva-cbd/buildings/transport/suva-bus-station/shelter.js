/*
  Bus terminal shelter: one of the long covered platforms of the Suva Bus Station on Rodwell Road
  (the Vatuwaqa, Raiwaqa and Nasese shelter; Tamavua, Nasinu and Nausori; Lami and Naitasiri; and the
  Natovi ferry buses). Built on the shelter's real outline from OpenStreetMap when one is given:
  a raised concrete platform with a yellow safety edge, steel columns round the edge, a roof with a
  deep fascia carrying the terminal's name, benches down the middle, strip lights, bins and the CCTV
  cameras added in the 2025-26 upgrade.
  Colours and column spacing are a fair guess; the outline, size and names are from the map.
*/
import { box, cyl, group } from '../../../../../../../../../city/shared/parts.js';
import { C } from '../../../../../../../../../city/graphics/materials.js';
import { mat } from '../../../../../../../../../city/graphics/materials.js';
import { signBoard } from '../../../../../../../../../city/shared/sign.js';
import { rectOutline, offsetOutline, inside, slab } from '../../../../../../../../../city/shared/outline.js';

export const meta = { id: 'bus-terminal-shelter', name: 'Bus terminal shelter', storeys: 1, size: [60, 9] };

const STEEL = '#5d7f8f', FASCIA = '#f2f1ea', ROOF = '#aeb6ba', SEAT = '#2f6f8f';

export function build({ w = 60, d = 9, outline = null, name = 'Suva Bus Station' } = {}) {
  const g = group(meta.name);
  const P = outline && outline.length >= 3 ? outline : rectOutline(w, d);
  const H = 3.9;                                                     // clear height under the fascia
  slab(g, P, 0, 0.3, C.concrete);                                    // platform, kerb height
  slab(g, offsetOutline(P, -0.05), 0.3, 0.02, C.yellowLine);         // yellow safety edge…
  slab(g, offsetOutline(P, -0.45), 0.31, 0.02, '#bdb8ac');           // …round the worn platform top
  // columns round the edge, about every 6.5 m, set 0.6 m in
  const ring = offsetOutline(P, -0.6), cols = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.max(1, Math.round(L / 6.5));
    for (let k = 0; k < n; k++) cols.push({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n });
  }
  cols.forEach((c, i) => {
    cyl(g, 0.13, 0.13, H, mat(STEEL, 'satin'), c.x, 0.3, c.z, 8);
    if (i % 3 === 1) box(g, 0.16, 0.14, 0.3, '#222326', c.x, H - 0.2, c.z);       // CCTV camera
  });
  // roof: deep painted fascia, corrugated iron above, overhanging the platform edge
  const eave = offsetOutline(P, 0.9);
  slab(g, eave, H + 0.3, 0.7, FASCIA);
  slab(g, offsetOutline(P, 0.75), H + 1.0, 0.18, mat(ROOF, 'metal'));
  // the long axis, for benches, lights and name boards
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  const alongX = x1 - x0 >= z1 - z0, len = alongX ? x1 - x0 : z1 - z0, mid = alongX ? (z0 + z1) / 2 : (x0 + x1) / 2;
  const at = (u, v) => alongX ? { x: u, z: v } : { x: v, z: u };
  const lo = alongX ? x0 : z0;
  for (let u = lo + 2.5; u < lo + len - 2; u += 3.6) {
    // benches back to back down the middle, where the platform is under them
    for (const s of [-1, 1]) {
      const p = at(u, mid + s * 0.45); if (!inside(P, p.x, p.z)) continue;
      box(g, alongX ? 2.4 : 0.45, 0.06, alongX ? 0.45 : 2.4, SEAT, p.x, 0.75, p.z);
      for (const e of [-1, 1]) { const q = at(u + e * 1.0, mid + s * 0.45); box(g, 0.08, 0.44, 0.08, STEEL, q.x, 0.31, q.z); }
      const bk = at(u, mid + s * 0.7); box(g, alongX ? 2.4 : 0.06, 0.45, alongX ? 0.06 : 2.4, SEAT, bk.x, 0.85, bk.z);
    }
    const l = at(u, mid); if (inside(P, l.x, l.z)) box(g, alongX ? 1.4 : 0.12, 0.05, alongX ? 0.12 : 1.4, mat(C.lamp, 'emissive'), l.x, H + 0.25, l.z);
  }
  for (const f of [0.18, 0.82]) { const b = at(lo + len * f, mid + 1.4); if (inside(P, b.x, b.z)) cyl(g, 0.28, 0.25, 0.9, '#2e5e3a', b.x, 0.3, b.z, 10); }   // bins
  // the terminal's name on the fascia, both long sides
  const label = name.replace(/\s*,\s*/g, ', ').replace(/\s+/g, ' ');
  const bw = Math.min(len * 0.6, Math.max(8, label.length * 0.38));
  if (alongX) {
    signBoard(g, label, bw, 0.55, (x0 + x1) / 2, H + 0.38, z1 + 0.95, 0);
    signBoard(g, label, bw, 0.55, (x0 + x1) / 2, H + 0.38, z0 - 0.95, Math.PI);
  } else {
    signBoard(g, label, bw, 0.55, x1 + 0.95, H + 0.38, (z0 + z1) / 2, Math.PI / 2);
    signBoard(g, label, bw, 0.55, x0 - 0.95, H + 0.38, (z0 + z1) / 2, -Math.PI / 2);
  }
  return g;
}
