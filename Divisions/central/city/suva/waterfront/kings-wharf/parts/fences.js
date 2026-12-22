/*
  The port's fences. wireFence: galvanised mesh on posts with V arms and barbed wire. sheetFence: the
  white corrugated fence by the bridge. Both follow a line of {x, z} map points over the ground.
*/
import * as THREE from '../../../../../../../city/shared/three.js';
import { terrain } from '../../../../../../../city/world/terrain/heights.js';

/* even points along a line of map points, corners kept */
export function even(P, step) {
  const out = [P[0]];
  for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / step)); for (let k = 1; k <= n; k++) out.push({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n }); }
  return out;
}
const height = p => terrain.ground(p.x, p.z);
function rail(root, a, b, y, h, t, m) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(b.x - a.x, b.z - a.z), h, t), m);
  o.position.set((a.x + b.x) / 2, (height(a) + height(b)) / 2 + y, (a.z + b.z) / 2); o.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); root.add(o); return o;
}
const turned = (root, p, q) => { const g = new THREE.Group(); g.position.set(p.x, height(p), p.z); g.rotation.y = -Math.atan2(q.z - p.z, q.x - p.x); root.add(g); return g; };

export function wireFence(root, P, M) {
  const line = even(P, 3); let length = 0;
  line.forEach((p, i) => {
    const g = turned(root, p, line[i + 1] || { x: 2 * p.x - line[i - 1].x, z: 2 * p.z - line[i - 1].z });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), M.steel); post.position.y = 1.25; g.add(post);
    for (const s of [1, -1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.6, 0.05), M.steel); arm.position.set(0, 2.7, s * 0.2); arm.rotation.x = s * 0.75; g.add(arm); }
    if (i) { const a = line[i - 1]; rail(root, a, p, 1.25, 2.3, 0.01, M.wire); for (const y of [0.1, 2.42, 2.7, 2.88]) rail(root, a, p, y, 0.02, 0.03, M.steel); length += Math.hypot(p.x - a.x, p.z - a.z); }
  });
  return length;
}
export function sheetFence(root, P, M) {
  const line = even(P, 0.42); let length = 0;
  for (let i = 1; i < line.length; i++) {                                  // ribs: every second strip stands proud
    const a = line[i - 1], b = line[i]; rail(root, a, b, 0.95, 1.9, i % 2 ? 0.05 : 0.11, M.white).castShadow = true; length += Math.hypot(b.x - a.x, b.z - a.z);
  }
  for (const [k, w] of [[0.3, 1.5], [0.72, 0.6]]) { const p = line[Math.floor(line.length * k)], q = line[Math.floor(line.length * k) + 1], g = turned(root, p, q); for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.8, 0.03), M.blue); b.position.set(0, 1.25, s * 0.08); g.add(b); const t = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.1, 0.03), M.white); t.position.set(0, 1.2, s * 0.1); g.add(t); } }
  return length;
}
