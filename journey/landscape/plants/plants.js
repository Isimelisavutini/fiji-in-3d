/* Plants: the planned planting along the road (coconut avenue, rain trees, headland palms) and forest on the hills. */
import * as THREE from '../vendor/three.module.min.js';
import { ROAD_END, zoneA, zoneB } from '../../route/route.js';
import { ground, xc, zc, SEA, MPS } from '../ground/ground.js';
import { clearOfSites } from '../sites/sites.js';
import { hash } from '../noise/noise.js';

export function buildPlants(scene, small) {
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  /* ---------- plants ---------- */
  function build(P, N, Cc) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); return g; }
  function tri(P, N, Cc, a, b, c, col) { const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize(); for (const v of [a, b, c]) { P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); Cc.push(col.r, col.g, col.b); } }
  function trunk(P, N, Cc, H, r0, r1, bend, colr) {
    const seg = 8, sides = 6;
    for (let s = 0; s < seg; s++) {
      const y0 = s / seg * H, y1 = (s + 1) / seg * H, a0r = r0 + (r1 - r0) * s / seg, a1r = r0 + (r1 - r0) * (s + 1) / seg;
      for (let k = 0; k < sides; k++) {
        const a0 = k / sides * Math.PI * 2, a1 = (k + 1) / sides * Math.PI * 2, p = (y, r, a) => new THREE.Vector3(Math.cos(a) * r + bend(y), y, Math.sin(a) * r);
        const c = colr.clone().multiplyScalar(0.82 + (s % 2) * 0.18);
        tri(P, N, Cc, p(y0, a0r, a0), p(y1, a1r, a0), p(y1, a1r, a1), c); tri(P, N, Cc, p(y0, a0r, a0), p(y1, a1r, a1), p(y0, a0r, a1), c);
      }
    }
  }
  /* a leafy clump: a jittered ball with soft (radial) normals, lit from above, so crowns read as foliage, not facets */
  const unit1 = new THREE.IcosahedronGeometry(1, 1).attributes.position.array, unit2 = new THREE.IcosahedronGeometry(1, 2).attributes.position.array;
  const jit = (x, y, z, k) => hash(Math.round(x * 997 + k * 31) + Math.round(z * 613), Math.round(y * 811) + k * 17);
  function clump(P, N, Cc, cx, cy, cz, r, sy, colr, k, rough = 0.26, fine = false) {
    const unit = fine && !small ? unit2 : unit1;   // phones get the lighter crowns
    const tint = colr.clone().multiplyScalar(0.9 + jit(cx, cy, cz, k) * 0.2);
    for (let i = 0; i < unit.length; i += 3) {
      const vx = unit[i], vy = unit[i + 1], vz = unit[i + 2], d = 1 + (jit(vx, vy, vz, k) - 0.5) * 2 * rough;
      P.push(cx + vx * r * d, cy + vy * r * d * sy, cz + vz * r * d);
      const n = new THREE.Vector3(vx, vy / sy, vz).normalize(); N.push(n.x, n.y, n.z);
      const c = tint.clone().multiplyScalar(0.7 + 0.55 * (vy * 0.5 + 0.5) + (jit(vz, vx, vy, k + 3) - 0.5) * 0.16);
      Cc.push(c.r, c.g, c.b);
    }
  }
  function limb(P, N, Cc, a, b, r0, r1, colr) { // a tapering branch between two points
    const ax = new THREE.Vector3().subVectors(b, a), L = ax.length(); ax.normalize();
    const s1 = new THREE.Vector3(0, 1, 0).cross(ax); if (s1.lengthSq() < 1e-4) s1.set(1, 0, 0); s1.normalize(); const s2 = ax.clone().cross(s1);
    const sides = 5, ring = (t, r) => { const o = []; for (let k = 0; k < sides; k++) { const q = k / sides * Math.PI * 2; o.push(a.clone().addScaledVector(ax, t * L).addScaledVector(s1, Math.cos(q) * r).addScaledVector(s2, Math.sin(q) * r)); } return o; };
    const A = ring(0, r0), B = ring(1, r1);
    for (let k = 0; k < sides; k++) { const k2 = (k + 1) % sides; tri(P, N, Cc, A[k], B[k], B[k2], colr); tri(P, N, Cc, A[k], B[k2], A[k2], colr); }
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  function rainTreeGeometry() { // samanea: short trunk, limbs spreading out, a wide flat umbrella of foliage
    const P = [], N = [], Cc = [], bark = new THREE.Color('#5a4636');
    trunk(P, N, Cc, 3.2, 0.55, 0.42, () => 0, bark);
    for (const [x, y, z] of [[2.8, 5.2, 1], [-2.6, 5.4, -1.2], [0.6, 5.6, -2.8], [-0.8, 5.3, 2.7], [0.2, 6.2, 0.2]]) limb(P, N, Cc, V(0, 3, 0), V(x, y, z), 0.32, 0.12, bark);
    const leaf = new THREE.Color('#4a7a36');
    clump(P, N, Cc, 0, 6.8, 0, 2.3, 0.5, leaf, 1, 0.34, true);
    for (let k = 0; k < 14; k++) { const q = k / 14 * Math.PI * 2 + 0.3, R = (k % 2 ? 4.3 : 2.9) + (k % 3) * 0.4; clump(P, N, Cc, Math.cos(q) * R, 5.6 + (k % 3) * 0.45, Math.sin(q) * R, 1.45 + (k % 3) * 0.3, 0.58, leaf, k + 2, 0.34, true); }
    return build(P, N, Cc);
  }
  function mangoGeometry() { // mango: dense dark dome close to the ground
    const P = [], N = [], Cc = [], bark = new THREE.Color('#4d3c30'), leaf = new THREE.Color('#33602b');
    trunk(P, N, Cc, 2.4, 0.42, 0.32, () => 0, bark);
    for (const [x, z] of [[1.4, 0.6], [-1.3, -0.5], [0.2, -1.5]]) limb(P, N, Cc, V(0, 2.2, 0), V(x, 3.8, z), 0.24, 0.1, bark);
    clump(P, N, Cc, 0, 5.4, 0, 2.6, 0.8, leaf, 21, 0.3, true);
    for (let k = 0; k < 7; k++) { const q = k / 7 * Math.PI * 2; clump(P, N, Cc, Math.cos(q) * 2.4, 3.9 + (k % 2) * 0.7, Math.sin(q) * 2.4, 1.9, 0.82, leaf, 22 + k, 0.3, true); }
    return build(P, N, Cc);
  }
  function breadfruitGeometry() { // breadfruit: taller, open crown, brighter big-leaved green
    const P = [], N = [], Cc = [], bark = new THREE.Color('#6b5a48'), leaf = new THREE.Color('#4f7f34');
    trunk(P, N, Cc, 5, 0.36, 0.26, y => 0.01 * y * y, bark);
    for (const [x, y, z] of [[1.6, 6.5, 0.5], [-1.4, 6.8, -0.8], [0.3, 7.6, 1.4]]) limb(P, N, Cc, V(0.2, 4.6, 0), V(x, y, z), 0.2, 0.08, bark);
    for (const [x, y, z, r] of [[0, 8.4, 0, 1.9], [1.8, 7, 0.6, 1.5], [-1.6, 7.3, -0.9, 1.6], [0.4, 6.4, 1.8, 1.4], [-0.5, 6.2, -1.9, 1.3], [0.9, 8.9, -0.8, 1.2]]) clump(P, N, Cc, x, y, z, r, 0.85, leaf, Math.round(x * 10 + y), 0.34, true);
    return build(P, N, Cc);
  }
  const FOREST_SHAPES = [
    [[0, 0, 0, 1], [0.6, -0.15, 0.25, 0.72], [-0.5, -0.1, -0.3, 0.7], [0.1, 0.3, -0.15, 0.55]],
    [[0, 0.1, 0, 0.85], [0.7, -0.2, -0.3, 0.6], [-0.6, -0.25, 0.35, 0.62], [0.2, -0.2, 0.75, 0.55], [-0.2, 0.45, 0.1, 0.5]],
    [[0, 0, 0, 1.05], [-0.7, -0.3, -0.1, 0.6], [0.5, 0.35, 0.3, 0.55]]
  ];
  function forestGeometry(v) { // canopy crowns seen from a distance; three shapes so the hills don't repeat
    const P = [], N = [], Cc = [];
    FOREST_SHAPES[v].forEach(([x, y, z, r], k) => clump(P, N, Cc, x, y, z, r, 0.66, new THREE.Color('#ffffff'), v * 10 + k, 0.3));
    return build(P, N, Cc);
  }
  function palmGeometry() { // coconut palm: ringed curving trunk, feathery fronds (a rachis with drooping leaflets), nuts
    const P = [], N = [], Cc = [], H = 12, bend = y => 0.016 * y * y;
    trunk(P, N, Cc, H, 0.34, 0.2, bend, new THREE.Color('#7d6a55'));
    const top = new THREE.Vector3(bend(H), H, 0), dark = new THREE.Color('#2f5a22'), mid = new THREE.Color('#4c7a2c'), tip = new THREE.Color('#8aa547'), dry = new THREE.Color('#9a8456');
    for (let f = 0; f < 14; f++) {
      const ang = f / 14 * Math.PI * 2 + (f % 2) * 0.22, len = 4.6 + (f % 3) * 0.8, lift = 1.1 - (f % 4) * 0.5, old = f % 7 === 3;
      const dir = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang)), side = new THREE.Vector3(-dir.z, 0, dir.x);
      const at = u => { const c = top.clone().addScaledVector(dir, u * len); c.y += lift * u * 1.8 - (old ? 4.2 : 2.9) * u * u; return c; };
      const seg = 9;
      for (let s = 0; s < seg; s++) {
        const u0 = s / seg, u1 = (s + 1) / seg, a = at(u0), b = at(u1), w = Math.sin(Math.min(1, u0 * 1.25) * Math.PI) * 1.15 + 0.15;
        const col = old ? dry : (s < seg / 2 ? dark.clone().lerp(mid, u0 * 2) : mid.clone().lerp(tip, (u0 - 0.5) * 2));
        tri(P, N, Cc, a, b, a.clone().add(new THREE.Vector3(0, 0.05, 0)), col);              // rachis
        for (const sd of [-1, 1]) {                                                          // a pair of leaflets, hanging down and forward
          const L = a.clone().addScaledVector(side, sd * w).addScaledVector(dir, 0.35).add(new THREE.Vector3(0, -0.55 * w, 0));
          const L2 = b.clone().addScaledVector(side, sd * w * 0.9).addScaledVector(dir, 0.25).add(new THREE.Vector3(0, -0.5 * w, 0));
          tri(P, N, Cc, a, L, L2, col); tri(P, N, Cc, a, L2, b, col.clone().multiplyScalar(0.88));
        }
      }
    }
    for (let k = 0; k < 6; k++) { const q = k / 6 * Math.PI * 2; clump(P, N, Cc, top.x + Math.cos(q) * 0.42, H - 0.55 - (k % 2) * 0.25, Math.sin(q) * 0.42, 0.24, 1, new THREE.Color(k % 3 ? '#6f7a2c' : '#7a5a2e'), 50 + k, 0.05); }
    return build(P, N, Cc);
  }
  const dummy = new THREE.Object3D();
  function scatter(geo, spots, mat, place) {
    const m = new THREE.InstancedMesh(geo, mat, spots.length);
    spots.forEach((s, i) => { place(s, dummy, i, m); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
    m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
  }
  const vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });

  // planned planting along the road
  const palms = [], rain = [];
  for (let u = -1.2; u < ROAD_END; u += 0.62 + rnd() * 0.35) {
    const a = zoneA(u), b = zoneB(u), z = zc(u);
    for (const sd of [-1, 1]) {
      const x = xc(u) + sd * (15 + rnd() * 4);
      if (a < 0.5) { if (rnd() < 0.85 && clearOfSites(x, z)) palms.push([x, ground(x, z), z]); }                  // coast: a coconut avenue
      else if (b < 0.5) { if (rnd() < 0.28) { const rx = xc(u) + sd * (13 + rnd() * 5); if (clearOfSites(rx, z, 7)) rain.push([rx, z]); } } // inland: shade trees
      else if (rnd() < 0.18 && clearOfSites(x, z)) palms.push([x, ground(x, z), z]);                              // headland: a few palms
    }
    if (a < 0.6) for (let k = 0; k < 1; k++) { const x = xc(u) - (24 + rnd() * 22), zz = z + (rnd() - 0.5) * 10, h = ground(x, zz); if (clearOfSites(x, zz) && h > SEA + 0.4) palms.push([x, h, zz]); } // beach palms
  }
  for (let k = 0; k < 220; k++) { // scattered shade trees in the cane country
    const u = 17 + rnd() * 12, d = (rnd() < 0.5 ? -1 : 1) * (22 + rnd() * 160), x = xc(u) + d, z = zc(u) + (rnd() - 0.5) * 20;
    if (Math.abs(d - 40) > 12 && clearOfSites(x, z, 7)) rain.push([x, z]);
  }
  scatter(palmGeometry(), palms, vc, (p, o) => { o.position.set(p[0], p[1] - 0.2, p[2]); o.rotation.set((rnd() - 0.5) * 0.14, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.14); const s = 0.62 + rnd() * 0.3; o.scale.set(s, s * (0.9 + rnd() * 0.3), s); });
  // shade trees: mostly rain trees, with mango and breadfruit among them
  const kinds = [[], [], []]; rain.forEach((p, i) => { const r = rnd(); kinds[r < 0.55 ? 0 : r < 0.8 ? 1 : 2].push(p); });
  const placeTree = (p, o) => { o.position.set(p[0], ground(p[0], p[1]) - 0.2, p[1]); o.rotation.set((rnd() - 0.5) * 0.06, rnd() * 6, (rnd() - 0.5) * 0.06); const s = 0.8 + rnd() * 0.6; o.scale.set(s * (0.9 + rnd() * 0.2), s * (0.85 + rnd() * 0.3), s * (0.9 + rnd() * 0.2)); };
  scatter(rainTreeGeometry(), kinds[0], vc, placeTree);
  scatter(mangoGeometry(), kinds[1], vc, placeTree);
  scatter(breadfruitGeometry(), kinds[2], vc, placeTree);

  // undergrowth: low bushes in the open country, never on the road, a site or in the river
  const bushes = [];
  for (let k = 0; k < (small ? 450 : 1100); k++) {
    const g = Math.floor(k / 4), gr = (i => { const r = hash(g * 7 + i, 91); return r; }), u = 1 + gr(1) * (ROAD_END - 2), sd = gr(2) < 0.5 ? -1 : 1;
    const d = sd * (16 + gr(3) * 150) + (rnd() - 0.5) * 7, x = xc(u) + d, z = zc(u) + (gr(4) - 0.5) * 24 + (rnd() - 0.5) * 7, h = ground(x, z);
    if (h < SEA + 1.2 || (zoneA(u) < 0.5 && d < 0) || (zoneA(u) > 0.5 && Math.abs(d - 40) < 15) || !clearOfSites(x, z, 3)) continue;
    bushes.push([x, h, z]);
  }

  // forest on the hills
  const forest = [];
  for (let k = 0; k < (small ? 5000 : 11000); k++) {
    const x = (rnd() * 2 - 1) * 2400, z = 100 - rnd() * 2600, h = ground(x, z), u = -z / MPS, D = Math.abs(x - xc(u));
    if (D < 60 || h < 6 || h > 330) continue;
    const e = 3, sl = Math.abs(ground(x + e, z) - ground(x - e, z)) + Math.abs(ground(x, z + e) - ground(x, z - e));
    if (sl > 4.2) continue;
    if (clearOfSites(x, z, 10)) forest.push([x, h, z]);
  }
  const greens = ['#2b4d2a', '#35602f', '#3f6d34', '#2a4a2c', '#4b7638'].map(c => new THREE.Color(c));
  const fmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const parts = [[], [], []]; forest.forEach(p => parts[Math.floor(rnd() * 3)].push(p));
  parts.forEach((list, v) => scatter(forestGeometry(v), list, fmat, (p, o, i, m) => {
    const s = 6 + rnd() * 7; o.position.set(p[0], p[1] + s * 0.12, p[2]); o.rotation.set((rnd() - 0.5) * 0.3, rnd() * 6, (rnd() - 0.5) * 0.3); o.scale.set(s, s * (0.8 + rnd() * 0.4), s);
    m.setColorAt(i, greens[Math.floor(rnd() * greens.length)].clone().multiplyScalar(0.85 + rnd() * 0.3));
  }));
  const bushGreens = ['#4f7f38', '#5e8a3e', '#6b8f44', '#467536'].map(c => new THREE.Color(c));
  scatter(forestGeometry(1), bushes, fmat, (p, o, i, m) => {
    const s = 0.9 + rnd() * 1.2; o.position.set(p[0], p[1] + s * 0.15, p[2]); o.rotation.set(0, rnd() * 6, 0); o.scale.set(s * (1 + rnd() * 0.5), s * 0.8, s);
    m.setColorAt(i, bushGreens[Math.floor(rnd() * bushGreens.length)].clone().multiplyScalar(0.85 + rnd() * 0.25));
  });
  return { palms, rain, forest, bushes };
}
