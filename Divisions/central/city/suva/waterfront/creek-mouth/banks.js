/*
  The banks of the creek mouth, from the sea bed up to the ground behind them:
    wall      a stone sea wall with a concrete top and a narrow ledge behind it
    abutment  the bridge's end walls, up to the underside of the deck
    rocks     a grass slope with boulders at the water
    culvert   the wall under Scott Street where the creek comes through
    quay      the wharf's concrete face with its apron behind
*/
import * as THREE from '../../../../../../city/shared/three.js';
import { terrain } from '../../../../../../city/world/terrain/heights.js';
import { rng } from '../../../../../../city/shared/rng.js';
import { BANKS } from './shore.js';

// banks stop at the water line: the sea is drawn first, so anything lower would show through it
const SEA = -0.6, BED = SEA - 0.02, QUAY = 1.7, APRON = 8;

/* points every ~2.5 m along a line, each with its normal towards the water (the ring runs with the water on its left) */
export function along(P, step = 2.5) {
  const out = [];
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(L / step));
    for (let k = i ? 1 : 0; k <= n; k++) out.push({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n, nx: (b.z - a.z) / L, nz: -(b.x - a.x) / L });
  }
  for (let i = 1; i + 1 < out.length; i++) {                      // turn the corners smoothly
    const x = out[i].nx + out[i + 1].nx, z = out[i].nz + out[i + 1].nz, L = Math.hypot(x, z) || 1; out[i].tx = x / L; out[i].tz = z / L;
  }
  return out.map(q => ({ x: q.x, z: q.z, nx: q.tx ?? q.nx, nz: q.tz ?? q.nz }));
}

/* a strip through each station's row of [metres towards the water, height] */
function strip(st, row, material) {
  const R = st.map(row), n = R[0].length, pos = [], idx = [], w = (n - 1) * 2;
  st.forEach((q, i) => { for (let j = 0; j + 1 < n; j++) for (const k of [j, j + 1]) { const [o, y] = R[i][k]; pos.push(q.x + q.nx * o, y, q.z + q.nz * o); } });
  for (let i = 0; i + 1 < st.length; i++) for (let j = 0; j < w; j += 2) { const a = i * w + j; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m;
}

export function buildBanks(root) {
  const std = (color, roughness = 0.95) => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide });
  const M = { stone: std('#75716a'), cap: std('#a19d94'), steel: std('#8b9fab'), grass: std('#66853f', 1), rock: std('#6d6a64'), wet: std('#4d4a45'), quay: std('#9a978e'), apron: std('#a6a39a'), dark: std('#15191b') };
  const r = rng(61), g0 = q => terrain.ground(q.x, q.z);
  let rocks = 0, length = 0;
  for (const { kind, P } of BANKS) {
    const st = along(P); length += st.length * 2.5;
    if (kind === 'wall') {
      root.add(strip(st, q => [[0.05, BED], [0.05, g0(q) + 0.1]], M.stone), strip(st, q => [[0.18, g0(q) - 0.1], [0.18, g0(q) + 0.22], [-0.4, g0(q) + 0.22], [-0.4, g0(q) + 0.13], [-1.8, g0(q) + 0.1]], M.cap));
    } else if (kind === 'abutment') {
      root.add(strip(st, q => [[0, BED], [0, g0(q) - 0.05]], M.steel));
    } else if (kind === 'culvert') {
      root.add(strip(st, q => [[0.05, BED], [0.05, g0(q) + 0.15], [-0.4, g0(q) + 0.15]], M.quay));
      const a = P[0], b = P[1], L = Math.hypot(b.x - a.x, b.z - a.z), hole = new THREE.Mesh(new THREE.BoxGeometry(L * 0.72, 2.6, 0.3), M.dark), q = st[st.length >> 1];
      hole.position.set((a.x + b.x) / 2 + q.nx * 0.05, SEA + 1.3, (a.z + b.z) / 2 + q.nz * 0.05); hole.rotation.y = Math.atan2(q.nx, q.nz); root.add(hole);
    } else if (kind === 'rocks') {
      root.add(strip(st, q => [[-2, g0(q) + 0.06], [-1.6, g0(q) + 0.13], [0, g0(q) + 0.13], [0.6, g0(q) - 0.35], [1.7, 0.5]], M.grass), strip(st, () => [[1.7, 0.5], [3, BED]], M.wet));
      for (const q of st) for (let k = 0; k < 3; k++) {
        const o = 1.5 + r() * 1.7, t = (r() - 0.5) * 2.5, s = 0.3 + r() * 0.5, b = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), r() < 0.7 ? M.rock : M.wet);
        b.position.set(q.x + q.nx * o + q.nz * t, Math.max(SEA + s * 0.6, 0.55 - (o - 1.5) * 0.75), q.z + q.nz * o - q.nx * t); b.rotation.set(r() * 3, r() * 3, 0); b.scale.y = 0.7; b.castShadow = true; root.add(b); rocks++;
      }
    } else {
      const top = q => Math.max(g0(q) + 0.05, QUAY), back = q => terrain.ground(q.x - q.nx * APRON, q.z - q.nz * APRON) + 0.05;
      root.add(strip(st, q => [[0, BED], [0, top(q)]], M.quay), strip(st, q => [[0, top(q)], [-0.35, top(q)], [-0.35, top(q) + 0.001], [-APRON, back(q)]], M.apron), strip(st, q => [[0.06, top(q) - 0.05], [0.06, top(q) + 0.22], [-0.3, top(q) + 0.22], [-0.3, top(q)]], M.cap));
      for (let i = 2; i < st.length; i += 2) {                       // tyres hung along the face, a bollard now and then
        const q = st[i], tyre = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.16, 6, 14), M.dark); tyre.position.set(q.x + q.nx * 0.18, 0.55, q.z + q.nz * 0.18); tyre.rotation.y = Math.atan2(q.nx, q.nz); root.add(tyre);
        if (i % 6 === 2) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.5, 10), M.dark); b.position.set(q.x - q.nx * 0.7, top(q) + 0.25, q.z - q.nz * 0.7); root.add(b); }
      }
    }
  }
  return { rocks, length };
}
