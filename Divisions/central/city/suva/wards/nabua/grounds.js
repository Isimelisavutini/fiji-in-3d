/*
  Nabua's yards: car parks with marked bays and parked cars, sports pitches, shipping containers and trees.
  Everything sits on the real ground heights.
*/
import * as THREE from '../../../../../../city/shared/three.js';
import { terrain } from '../../../../../../city/world/terrain/heights.js';
import { drape } from '../../../../../../city/world/terrain/drape.js';
import { inside } from '../../../../../../city/shared/outline.js';
import { mat } from '../../../../../../city/graphics/materials.js';
import { rng } from '../../../../../../city/shared/rng.js';
import { VEHICLES } from '../../../../../../city/vehicles/index.js';
import { TREES } from '../../../../../../city/trees/index.js';

const CARS = VEHICLES.filter(v => ['hatchback', 'suv-white', 'suv-4x4', 'taxi-sedan', 'double-cab-ute', 'minivan'].includes(v.meta.id));
const xz = p => Array.isArray(p) ? { x: p[0], z: p[1] } : p;

/* a coloured sheet laid over the ground */
export function sheet(root, P, up, color) {
  const pos = [], Q = P.map(xz);
  for (const f of THREE.ShapeUtils.triangulateShape(Q.map(p => new THREE.Vector2(p.x, p.z)), [])) {
    let [a, b, c] = f.map(i => Q[i]); if ((b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z) < 0) [b, c] = [c, b];
    for (const p of [a, b, c]) pos.push(p.x, up, p.z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(drape(g), mat(color)); m.receiveShadow = true; m.name = 'yard'; root.add(m); return m;
}
/* a painted line from a to b */
export function line(root, a, b, width = 0.12, color = '#f2f0e6', up = 0.09) {
  const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / L * width / 2, nz = (b.x - a.x) / L * width / 2;
  sheet(root, [{ x: a.x + nx, z: a.z + nz }, { x: b.x + nx, z: b.z + nz }, { x: b.x - nx, z: b.z - nz }, { x: a.x - nx, z: a.z - nz }], up, color);
}
export function put(root, o, x, z, yaw = 0, up = 0) { o.position.set(x, terrain.ground(x, z) + up, z); o.rotation.y = yaw; root.add(o); return o; }
export function tree(root, id, x, z, scale = 1, seed = 1) { const t = TREES.find(q => q.meta.id === id); return put(root, t.build({ seed, scale }), x, z, seed * 1.7); }

/* a row of bays from a to b; the cars stand on its left-hand side as you walk from a to b */
export function bayRow(root, a, b, { depth = 5, width = 2.6, fill = 0.7, seed = 1, clear = () => true } = {}) {
  a = xz(a); b = xz(b); const L = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, nx = uz, nz = -ux, n = Math.floor(L / width), r = rng(seed); let cars = 0;
  for (let i = 0; i <= n; i++) { const p = { x: a.x + ux * i * width, z: a.z + uz * i * width }; line(root, p, { x: p.x + nx * depth, z: p.z + nz * depth }); }
  for (let i = 0; i < n; i++) {
    const x = a.x + ux * (i + 0.5) * width + nx * depth / 2, z = a.z + uz * (i + 0.5) * width + nz * depth / 2;
    if (r() > fill || !clear(x, z)) continue;
    put(root, CARS[Math.floor(r() * CARS.length)].build({ seed: seed * 50 + i }), x, z, Math.atan2(nx, nz) + (r() < 0.4 ? Math.PI : 0), 0.05); cars++;
  }
  return cars;
}
/* a shipping container or a site box */
export function container(root, x, z, yaw, color, L = 6.1) {
  const g = new THREE.Group(), o = new THREE.Mesh(new THREE.BoxGeometry(2.44, 2.6, L), mat(color)); o.position.y = 1.35; o.castShadow = true; g.add(o);
  for (let k = -L / 2 + 0.4; k < L / 2; k += 0.6) { const rib = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.3, 0.1), mat(color)); rib.position.set(0, 1.35, k); g.add(rib); }
  return put(root, g, x, z, yaw);
}
/* a football or rugby pitch: lines and goalposts; c centre, L long, W wide, yaw of its long side from +x */
export function pitch(root, c, L, W, yaw, posts = 'football') {
  const cos = Math.cos(yaw), sin = Math.sin(yaw), at = (u, v) => ({ x: c[0] + u * cos - v * sin, z: c[1] + u * sin + v * cos });
  sheet(root, [at(-L / 2 - 2, -W / 2 - 2), at(L / 2 + 2, -W / 2 - 2), at(L / 2 + 2, W / 2 + 2), at(-L / 2 - 2, W / 2 + 2)], 0.05, '#689f4b');
  const box = (l, w, off = 0) => [[at(off - l / 2, -w / 2), at(off + l / 2, -w / 2)], [at(off + l / 2, -w / 2), at(off + l / 2, w / 2)], [at(off + l / 2, w / 2), at(off - l / 2, w / 2)], [at(off - l / 2, w / 2), at(off - l / 2, -w / 2)]];
  const lines = [...box(L, W), [at(0, -W / 2), at(0, W / 2)], ...box(L * 0.15, W * 0.55, -L * 0.425), ...box(L * 0.15, W * 0.55, L * 0.425)], R = Math.min(9.15, W * 0.16);
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, b = (i + 1) / 20 * Math.PI * 2; lines.push([at(Math.cos(a) * R, Math.sin(a) * R), at(Math.cos(b) * R, Math.sin(b) * R)]); }
  for (const [a, b] of lines) line(root, a, b, 0.14, '#f2f0e6', 0.1);
  for (const e of [-1, 1]) {
    const g = new THREE.Group(), tall = posts === 'rugby' ? 8 : 2.44, half = posts === 'rugby' ? 2.8 : 3.66, white = mat('#f4f4f0');
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, tall, 8), white); p.position.set(0, tall / 2, s * half); p.castShadow = true; g.add(p); }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, half * 2), white); bar.position.y = posts === 'rugby' ? 3 : 2.44; g.add(bar);
    const p = at(e * L / 2, 0); put(root, g, p.x, p.z, -yaw);
  }
  return [at(-L / 2 - 3, -W / 2 - 3), at(L / 2 + 3, -W / 2 - 3), at(L / 2 + 3, W / 2 + 3), at(-L / 2 - 3, W / 2 + 3)];
}
export { inside, xz };
