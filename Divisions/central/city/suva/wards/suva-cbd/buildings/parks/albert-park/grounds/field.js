/*
  The field: wide mowing stripes across the whole ground (as in the aerial photos), and a rugby
  pitch in front of the pavilion: touchlines, try and dead-ball lines, 22 m, 10 m and halfway lines,
  and white H posts on each try line. Pitch size is the World Rugby standard (guess for Albert Park).
*/
import { box, cyl } from '../../../../../../../../../../city/shared/parts.js';
import { mat, C } from '../../../../../../../../../../city/graphics/materials.js';
import { flat, rect, clip, shrink } from './shapes.js';

const STRIPE = mat('#509140'), LINE = mat('#f4f2ec'), PAD = mat('#2f5f9e');

export function buildField(root, lay) {
  const pr = lay.pitch, u = { x: pr.ux, z: pr.uz }, v = { x: -u.z, z: u.x };
  // mowing stripes, 8 m wide, square to the pitch, clipped to the inside of the footpath ring
  const K = shrink(lay.ring.slice(0, -1), 2.5);
  for (let k = -24; k <= 24; k += 2) {
    const P = clip(rect(pr, u, 8, 400, k * 8, 0), K);
    if (P.length >= 3) flat(root, P, 0.06, STRIPE);
  }
  const at = (s, t) => ({ x: pr.x + u.x * s + v.x * t, z: pr.z + u.z * s + v.z * t });
  const yaw = Math.atan2(u.x, u.z);
  const line = (s0, t0, s1, t1) => {
    const a = at(s0, t0), b = at(s1, t1), L = Math.hypot(b.x - a.x, b.z - a.z);
    const m = box(root, 0.12, 0.02, L, LINE, (a.x + b.x) / 2, 0.08, (a.z + b.z) / 2); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
  };
  const hl = pr.w / 2, hw = pr.d / 2, IG = 10;
  line(-hl - IG, -hw, hl + IG, -hw); line(-hl - IG, hw, hl + IG, hw);
  for (const s of [-hl - IG, -hl, -hl + 22, 0, hl - 22, hl, hl + IG]) line(s, -hw, s, hw);
  for (const s of [-10, 10]) for (let t = -hw; t < hw; t += 4) line(s, t, s, t + 2);
  for (const t of [-hw + 5, hw - 5, -hw + 15, hw - 15]) for (let s = -hl; s < hl; s += 10) line(s, t, s + 1.2, t);   // 5 m and 15 m dashes
  for (const e of [-1, 1]) {
    for (const t of [-2.8, 2.8]) { const p = at(e * hl, t); cyl(root, 0.1, 0.08, 12, C.white, p.x, 0, p.z, 8); cyl(root, 0.32, 0.32, 1.8, PAD, p.x, 0, p.z, 10); }
    const a = at(e * hl, 0), bar = box(root, 5.6, 0.14, 0.14, C.white, a.x, 3, a.z); bar.rotation.y = yaw + Math.PI / 2;
  }
}
