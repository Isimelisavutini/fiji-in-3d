/*
  Albert Park Tennis Courts (Suva Lawn Tennis Club): two green courts side by side on a red-brown
  surround, just north of the clubhouse and square to it, as the user's satellite view shows (each
  court 23.77 x 10.97 m inside a 34 x 17 m run-off), with white lines, nets on posts and a 3 m dark
  green wire fence round each.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';
import { box, cyl } from '../../../../../../../../../../city/shared/parts.js';
import { mat } from '../../../../../../../../../../city/graphics/materials.js';
import { inside } from '../../../../../../../../../../city/shared/outline.js';
import { flat, rect } from './shapes.js';

const SURROUND = mat('#9a4c3c'), COURT = mat('#4f8c5c'), LINE = mat('#f4f2ec'), POST = mat('#25412f', 'satin');
const NET = new THREE.MeshStandardMaterial({ color: '#1d2326', transparent: true, opacity: 0.75, roughness: 0.9 });
const WIRE = new THREE.MeshStandardMaterial({ color: '#2d4a37', transparent: true, opacity: 0.35, roughness: 0.9, side: THREE.DoubleSide, depthWrite: false });
const CW = 34, CD = 17;

export function buildTennis(root, lay) {
  if (!lay.tennis) return 0;
  // the court frame: long axis along the clubhouse's long side
  let u = { x: 0, z: 1 };
  if (lay.club) {
    let best = 0;
    for (let i = 0; i < lay.club.length; i++) {
      const a = lay.club[i], b = lay.club[(i + 1) % lay.club.length], L = Math.hypot(b.x - a.x, b.z - a.z);
      if (L > best) { best = L; u = { x: (b.x - a.x) / L, z: (b.z - a.z) / L }; }
    }
  }
  const v = { x: -u.z, z: u.x }, T = lay.tennis;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of T) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  const taken = lay.club ? [lay.club] : [];
  const clear = R => R.every(p => inside(T, p.x, p.z)) && !taken.some(Q => R.some(p => inside(Q, p.x, p.z)) || Q.some(p => inside(R, p.x, p.z)));
  // aim for the ground just north of the clubhouse (the side facing the field), and take the two
  // closest spots that fit
  let target = { x: (x0 + x1) / 2, z: (z0 + z1) / 2 };
  if (lay.club) {
    let cx = 0, cz = 0; for (const p of lay.club) { cx += p.x; cz += p.z; } cx /= lay.club.length; cz /= lay.club.length;
    const north = u.z < 0 ? u : { x: -u.x, z: -u.z };
    target = { x: cx + north.x * 30, z: cz + north.z * 30 };
  }
  const cands = [];
  for (let s = -60; s <= 60; s += 1) for (let t = -60; t <= 60; t += 1) {
    const c = { x: (x0 + x1) / 2 + u.x * s + v.x * t, z: (z0 + z1) / 2 + u.z * s + v.z * t };
    cands.push({ c, d: Math.hypot(c.x - target.x, c.z - target.z) });
  }
  cands.sort((a, b) => a.d - b.d);
  const courts = [];
  for (const { c } of cands) {
    if (courts.length === 2) break;
    const Rl = rect(c, v, CD, CW);                       // width CD along v, length CW along u
    if (!clear(Rl)) continue;
    taken.push(Rl); courts.push(c);
  }
  const yaw = Math.atan2(u.x, u.z);
  for (const c of courts) {
    flat(root, rect(c, v, CD, CW), 0.09, SURROUND);
    flat(root, rect(c, v, 10.97, 23.77), 0.1, COURT);
    const at = (s, t) => ({ x: c.x + u.x * s + v.x * t, z: c.z + u.z * s + v.z * t });
    const line = (s0, t0, s1, t1) => {
      const a = at(s0, t0), b = at(s1, t1), L = Math.hypot(b.x - a.x, b.z - a.z);
      const m = box(root, 0.06, 0.02, L, LINE, (a.x + b.x) / 2, 0.11, (a.z + b.z) / 2); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    };
    const L2 = 23.77 / 2, W2 = 10.97 / 2, S2 = 8.23 / 2;
    for (const t of [-W2, W2, -S2, S2]) line(-L2, t, L2, t);
    for (const s of [-L2, L2, -6.4, 6.4]) line(s, s === -L2 || s === L2 ? -W2 : -S2, s, s === -L2 || s === L2 ? W2 : S2);
    line(-6.4, 0, 6.4, 0);
    // the net across the middle, on two posts
    for (const t of [-W2 - 0.9, W2 + 0.9]) { const p = at(0, t); cyl(root, 0.05, 0.05, 1.07, POST, p.x, 0, p.z, 6); }
    const n = at(0, 0), net = box(root, 10.97 + 1.8, 0.9, 0.03, NET, n.x, 0.05, n.z); net.rotation.y = yaw + Math.PI / 2;
    // wire fence round the run-off
    const F = rect(c, v, CD, CW);
    for (let i = 0; i < 4; i++) {
      const a = F[i], b = F[(i + 1) % 4], L = Math.hypot(b.x - a.x, b.z - a.z), mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, ry = Math.atan2(b.x - a.x, b.z - a.z);
      const w = box(root, 0.02, 3, L, WIRE, mid.x, 0, mid.z); w.rotation.y = ry; w.castShadow = false;
      const top = box(root, 0.05, 0.05, L, POST, mid.x, 3, mid.z); top.rotation.y = ry;
      for (let k = 0; k <= Math.round(L / 3); k++) { const t = k / Math.round(L / 3); cyl(root, 0.04, 0.04, 3, POST, a.x + (b.x - a.x) * t, 0, a.z + (b.z - a.z) * t, 6); }
    }
  }
  return courts.length;
}
