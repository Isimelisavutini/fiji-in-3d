/*
  Damodar City car park: the furniture between the bays, as in photos of the centre. Planter islands
  with yellow-painted kerbs, palms and flowering shrubs; black wheel stops in the bays; dark lamp
  posts carrying red banners; a hedge of shrubs along the road edge; and a white shade sail on masts
  near the road. None of these are mapped in OpenStreetMap: they go in the free space the bays leave,
  placed in a seeded way so the car park looks the same on every load.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { box, cyl, ball } from '../../../../../../../../../city/shared/parts.js';
import { inside, offsetOutline } from '../../../../../../../../../city/shared/outline.js';
import { mat } from '../../../../../../../../../city/graphics/materials.js';
import { TREES } from '../../../../../../../../../city/trees/index.js';
import { tube } from './edges.js';

const KERB = mat('#e3b62a'), SOIL = mat('#4f5a34'), POLE = mat('#3a3f45', 'metal'), HEAD = mat('#d9dbdc', 'satin');
const LAMP = mat('#fff4d6', 'emissive'), BANNER = mat('#c4262e', 'satin'), STOP = mat('#1d1f22');
const LEAVES = ['#3f6f2f', '#4f7f35', '#355f2a', '#5c8a3a'].map(c => mat(c)), FLOWERS = ['#d6457a', '#e8743b', '#f0c419'].map(c => mat(c));
const MAST = mat('#e6e6e2', 'metal');
let SAIL = null;
const sailMat = () => SAIL || (SAIL = new THREE.MeshStandardMaterial({ color: '#f4f4f0', roughness: 0.8, side: THREE.DoubleSide, name: 'sail' }));

/* lot: the car park outline; P: the building outline; bays: [{x,z,nx,nz}] bay centres and the way
   each bay points; clearance(x,z): distance to the nearest aisle edge; r: seeded random numbers. */
export function furnish(root, lot, P, bays, clearance, r) {
  const near = (x, z, d) => bays.some(q => Math.abs(q.x - x) < d && Math.abs(q.z - z) < d && Math.hypot(q.x - x, q.z - z) < d);
  const keepOff = offsetOutline(P, 5.5), farOff = offsetOutline(P, 16);
  const free = (x, z, bayGap, aisleGap) => inside(lot, x, z) && !inside(keepOff, x, z) && !near(x, z, bayGap) && clearance(x, z) > aisleGap;
  const palms = TREES.filter(t => t.meta.id === 'coconut-palm'), used = [];
  let planted = 0, lamps = 0, stops = 0, hedge = 0, sails = 0;

  // wheel stops at the head of every bay
  for (const q of bays) if (q.nx !== undefined) {
    const s = box(root, 1.7, 0.14, 0.22, STOP, q.x + q.nx * 1.9, 0.06, q.z + q.nz * 1.9);
    s.rotation.y = Math.atan2(q.nx, q.nz); stops++;
  }
  // planter islands round the edge of the car park, 2.5 m in, long ones along the edge
  const inner = offsetOutline(lot, -2.5);
  for (let i = 0; i < inner.length; i++) {
    const a = inner[i], b = inner[(i + 1) % inner.length], L = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z);
    for (let t = 5; t < L - 3; t += 10) {
      const x = a.x + (b.x - a.x) * t / L, z = a.z + (b.z - a.z) * t / L;
      if (!free(x, z, 3.2, 1.6) || used.some(q => Math.hypot(q.x - x, q.z - z) < 7)) continue;
      const long = free(x + (b.x - a.x) / L * 2.5, z + (b.z - a.z) / L * 2.5, 3, 1.4) && free(x - (b.x - a.x) / L * 2.5, z - (b.z - a.z) / L * 2.5, 3, 1.4);
      planter(root, x, z, yaw, long ? 7 : 2.6, r);
      const tr = palms[0].build({ seed: 300 + planted, scale: 0.6 + r() * 0.15 });
      tr.position.set(x, 0.35, z); tr.rotation.y = r() * Math.PI * 2; root.add(tr);
      used.push({ x, z }); planted++;
    }
  }
  // a hedge of shrubs along the car park's road edges (the edges well away from the building)
  for (let i = 0; i < lot.length; i++) {
    const a = lot[i], b = lot[(i + 1) % lot.length], L = Math.hypot(b.x - a.x, b.z - a.z);
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2; if (L < 8 || inside(farOff, mx, mz)) continue;
    const ox = (lot.reduce((s, p) => s + p.x, 0) / lot.length) - mx, oz = (lot.reduce((s, p) => s + p.z, 0) / lot.length) - mz, ol = Math.hypot(ox, oz) || 1;
    for (let t = 1; t < L - 1; t += 1.4) {
      const x = a.x + (b.x - a.x) * t / L + ox / ol * 1.0, z = a.z + (b.z - a.z) * t / L + oz / ol * 1.0;
      if (clearance(x, z) < 0.8 || near(x, z, 3)) continue;
      ball(root, 0.8 + r() * 0.35, LEAVES[Math.floor(r() * LEAVES.length)], x, 0.6, z, 1, 0.85, 1, 7);
      if (r() < 0.25) ball(root, 0.3, FLOWERS[Math.floor(r() * FLOWERS.length)], x, 1.25, z, 1, 0.6, 1, 6);
      hedge++;
    }
  }
  // the shade sail near the road: the free spot on the road side furthest from the building
  let best = null;
  const edge6 = offsetOutline(lot, -6);
  for (let i = 0; i < edge6.length; i++) {
    const a = edge6[i], b = edge6[(i + 1) % edge6.length], L = Math.hypot(b.x - a.x, b.z - a.z);
    for (let t = 0; t <= L; t += 3) {
      const x = a.x + (b.x - a.x) * t / Math.max(L, 1), z = a.z + (b.z - a.z) * t / Math.max(L, 1);
      if (!free(x, z, 3.8, 0.3)) continue;
      const d = Math.min(...P.map(v => Math.hypot(v.x - x, v.z - z)));
      if (!best || d > best.d) best = { x, z, d, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
    }
  }
  if (best) { sail(root, best.x, best.z, best.yaw + Math.PI / 2); sails++; used.push(best); }
  // more planter islands where a row of bays ends, on a 12 m grid
  {
    const xs = lot.map(p => p.x), zs = lot.map(p => p.z);
    for (let x = Math.min(...xs) + 6; x < Math.max(...xs); x += 12) for (let z = Math.min(...zs) + 6; z < Math.max(...zs); z += 12) {
      let spot = null;
      for (let k = 0; k < 10 && !spot; k++) { const px = x + (r() - 0.5) * 10, pz = z + (r() - 0.5) * 10; if (free(px, pz, 3.0, 1.4) && !used.some(q => Math.hypot(q.x - px, q.z - pz) < 9)) spot = { x: px, z: pz }; }
      if (!spot || r() < 0.3) continue;
      planter(root, spot.x, spot.z, r() * Math.PI, 2.6, r);
      const tr = palms[0].build({ seed: 400 + planted, scale: 0.6 + r() * 0.15 });
      tr.position.set(spot.x, 0.35, spot.z); root.add(tr); used.push(spot); planted++;
    }
  }
  // lamp posts with red banners on a 26 m grid, in the gaps between bay rows
  const xs = lot.map(p => p.x), zs = lot.map(p => p.z);
  for (let x = Math.min(...xs) + 8; x < Math.max(...xs); x += 24) for (let z = Math.min(...zs) + 8; z < Math.max(...zs); z += 24) {
    let spot = null;
    for (let k = 0; k < 14 && !spot; k++) { const px = x + (r() - 0.5) * 14, pz = z + (r() - 0.5) * 14; if (free(px, pz, 2.4, 0.5) && !used.some(q => Math.hypot(q.x - px, q.z - pz) < 7)) spot = { x: px, z: pz }; }
    if (!spot) continue;
    used.push(spot); lamp(root, spot.x, spot.z, r() * Math.PI * 2); lamps++;
  }
  return { planted, lamps, stops, hedge, sails };
}

/* a planter island: yellow kerb, soil, shrubs and a few flowers */
function planter(g, x, z, yaw, len, r) {
  const k = box(g, 2.6, 0.35, len, KERB, x, 0, z); k.rotation.y = yaw;
  const s = box(g, 2.2, 0.38, len - 0.4, SOIL, x, 0, z); s.rotation.y = yaw;
  const dx = Math.sin(yaw), dz = Math.cos(yaw);
  for (let t = -len / 2 + 0.8; t <= len / 2 - 0.8; t += 0.9) for (const side of [-0.5, 0.5]) {
    if (Math.abs(t) < 0.7 && Math.abs(side) < 1) continue;          // room for the palm
    const px = x + dx * t + dz * side, pz = z + dz * t - dx * side;
    ball(g, 0.45 + r() * 0.2, LEAVES[Math.floor(r() * LEAVES.length)], px, 0.6, pz, 1, 0.8, 1, 6);
    if (r() < 0.35) ball(g, 0.2, FLOWERS[Math.floor(r() * FLOWERS.length)], px, 0.95, pz, 1, 0.6, 1, 5);
  }
}

/* a 9 m lamp post with two heads and two red banners */
function lamp(g, x, z, yaw) {
  box(g, 0.5, 0.5, 0.5, KERB, x, 0, z);
  cyl(g, 0.11, 0.08, 9, POLE, x, 0.5, z, 8);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const arm = box(g, 2.4, 0.08, 0.08, POLE, x, 9.3, z); arm.rotation.y = yaw;
  for (const k of [-1, 1]) {
    const hx = x + c * k * 1.15, hz = z - s * k * 1.15;
    const h = box(g, 0.7, 0.16, 0.34, HEAD, hx, 9.15, hz); h.rotation.y = yaw;
    const l = box(g, 0.56, 0.03, 0.24, LAMP, hx, 9.13, hz); l.rotation.y = yaw;
    const bx = x + c * k * 0.42, bz = z - s * k * 0.42;                 // banners hung from short arms
    const ban = box(g, 0.6, 2.0, 0.03, BANNER, bx, 4.6, bz); ban.rotation.y = yaw;
    const bar = box(g, 0.7, 0.04, 0.04, POLE, bx, 6.6, bz); bar.rotation.y = yaw;
  }
}

/* a white tensile shade sail: four masts, two high and two low, with the sail twisted between them */
function sail(g, x, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v, y) => ({ x: x + c * u + s * v, y, z: z - s * u + c * v });
  const C = [at(-5, -3.5, 6.5), at(5, -3.5, 4.2), at(5, 3.5, 6.5), at(-5, 3.5, 4.2)];
  for (const p of C) { cyl(g, 0.12, 0.1, p.y + 0.4, MAST, p.x, 0, p.z, 8); tube(g, { ...p, y: p.y + 0.3 }, { x: p.x + (p.x - x) * 0.08, y: 0, z: p.z + (p.z - z) * 0.08 }, 0.03, MAST); }
  // a 6 x 6 grid on the four corners, sagging a little in the middle
  const N = 6, pos = [], idx = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const u = i / N, v = j / N, lerp = (k) => (1 - u) * (1 - v) * C[0][k] + u * (1 - v) * C[1][k] + u * v * C[2][k] + (1 - u) * v * C[3][k];
    pos.push(lerp('x'), lerp('y') - Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.5, lerp('z'));
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, sailMat()); m.castShadow = true; m.receiveShadow = true; g.add(m);
}
