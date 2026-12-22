/*
  The old two-storey corner building on Scott Street beside the Suva Market, from the user's photos
  (Dec 2026): white rendered walls with dark brown trim, a parapet of white balusters between capped
  posts, a deep verandah roof over the footpath, and at the market corner a pavilion with an open upper
  verandah under a curved gable. The market side has a round-arched arcade with a verandah above.
  The outline is OpenStreetMap's (© OpenStreetMap contributors, ODbL). Shop boards are plain colours:
  the adverts on the real building are left out. Heights and the unseen back walls are estimates.

  Model frame: map axes (x east, z south) from ORIGIN, floor at y = 0.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';

export const meta = { id: 'scott-street-corner-building', name: 'Scott Street corner building', storeys: 2, size: [68, 66] };
export const ORIGIN = { x: -1070, z: -353 };
const v = (x, z) => ({ x: x - ORIGIN.x, z: z - ORIGIN.z });
const cut = (a, b, d) => { const L = Math.hypot(b.x - a.x, b.z - a.z); return { x: a.x + (b.x - a.x) * d / L, z: a.z + (b.z - a.z) * d / L }; };
const N = v(-1042.6, -350.2), S = v(-1064.1, -321.7), C = v(-1079.2, -332.9), K = v(-1074.7, -338.8), W1 = v(-1107.7, -363.3), W2 = v(-1103, -369.5), W3 = v(-1090.7, -385.9);
const NA = cut(N, W3, 5.6), NB = cut(N, S, 5.6), SA = cut(S, N, 2.4), SB = cut(S, C, 2.4);
/* the walls in order round the building: [from, to, how] */
export const WALLS = [[NB, NA, 'pavilion'], [NA, W3, 'arcade'], [W3, W2, 'plain'], [W2, W1, 'plain'], [W1, K, 'plain'], [K, C, 'plain'], [C, SB, 'plain'], [SB, SA, 'corner'], [SA, NB, 'street']];
export const OUTLINE = WALLS.map(w => w[0]);
const FLOOR2 = 4.3, TOP = 8.3, RAIL = 9.75, OUT = 2.8;

export function build() {
  const root = new THREE.Group(); root.name = meta.name;
  const std = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const M = { white: std('#dcd8cc'), brown: std('#4d352b', 0.8), roof: std('#6b5a50', 0.8), glass: std('#24323a', 0.25, { metalness: 0.2 }), dark: std('#191716', 1), post: std('#5a4238', 0.75), ac: std('#d9dbd8', 0.6), slab: std('#96928a', 0.95), iron: std('#8b8781', 0.7), lit: std('#f3e7c6', 0.6, { emissive: '#ffdf9e', emissiveIntensity: 0.12 }),
    b0: std('#8e2b27', 0.75), b1: std('#2d6d93', 0.75), b2: std('#c9b23d', 0.75), b3: std('#3e7a55', 0.75), stock: std('#8f5f42', 0.9), crate: std('#b3a184', 0.9) };
  const box = (g, x0, x1, y0, y1, z0, z1, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const solid = (P, y0, y1, m) => { const geo = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(p.x, -p.z))), { depth: y1 - y0, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, y0, 0); const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; root.add(o); return o; };
  solid(OUTLINE, 0, TOP + 0.1, M.white); solid(OUTLINE, TOP + 0.1, TOP + 0.25, M.iron);

  const upright = (g, front, z0, z1, m) => { const geo = new THREE.ExtrudeGeometry(front, { depth: z1 - z0, bevelEnabled: false, curveSegments: 10 }); geo.translate(0, 0, z0); const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const parapet = (g, L, n) => {
    box(g, -0.15, L + 0.15, TOP - 0.35, TOP + 0.12, 0, 0.4, M.brown); box(g, 0, L, TOP + 0.12, TOP + 0.3, -0.2, 0.2, M.white); box(g, 0, L, RAIL - 0.32, RAIL - 0.12, -0.18, 0.2, M.brown);
    for (let i = 0; i <= n; i++) { const x = L * i / n; box(g, x - 0.24, x + 0.24, TOP, RAIL, -0.24, 0.26, M.brown); box(g, x - 0.38, x + 0.38, RAIL, RAIL + 0.16, -0.38, 0.4, M.brown); }
    for (let x = 0.4; x < L - 0.2; x += 0.42) box(g, x - 0.085, x + 0.085, TOP + 0.3, RAIL - 0.32, -0.08, 0.08, M.white);
  };
  const window = (g, x, w = 1.7) => { box(g, x - w / 2 - 0.1, x + w / 2 + 0.1, 5.2, 7.3, 0, 0.05, M.brown); box(g, x - w / 2, x + w / 2, 5.3, 7.2, 0, 0.08, M.glass); for (const k of [-1, 1]) box(g, x + k * w / 6 - 0.03, x + k * w / 6 + 0.03, 5.3, 7.2, 0.05, 0.12, M.brown); box(g, x - w / 2, x + w / 2, 6.2, 6.27, 0.05, 0.12, M.brown); box(g, x - w / 2 - 0.2, x + w / 2 + 0.2, 5.02, 5.14, 0, 0.22, M.white); };
  const cooler = (g, x, y = 4.95) => { box(g, x - 0.42, x + 0.42, y, y + 0.68, 0.05, 0.42, M.ac); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14), M.glass); f.rotation.x = Math.PI / 2; f.position.set(x - 0.08, y + 0.34, 0.43); g.add(f); };
  const shop = (g, a, b, i, board = true) => {                             // one shopfront between piers
    box(g, a + 0.2, b - 0.2, 0.05, 3.1, 0, 0.06, M.dark); if (board) box(g, a + 0.15, b - 0.15, 3.15, 3.85, 0.02, 0.14, M['b' + (i * 3) % 4]);
    if (i % 3) for (let k = 0; k < 3; k++) box(g, a + 0.6 + k * 0.95, a + 1.3 + k * 0.95, 0.05, 0.8 + ((i + k) % 3) * 0.3, 0.1, 0.65, [M.stock, M.crate, M.ac][(i + k) % 3]); else box(g, a + 0.5, b - 0.5, 0.6, 2.6, 0.03, 0.08, M.lit);
  };
  const railing = (g, x0, x1, z) => { box(g, x0, x1, 5.28, 5.4, z - 0.07, z + 0.07, M.brown); box(g, x0, x1, 4.42, 4.5, z - 0.05, z + 0.05, M.brown); for (let x = x0 + 0.15; x < x1; x += 0.24) box(g, x - 0.035, x + 0.035, 4.5, 5.28, z - 0.03, z + 0.03, M.brown); };
  const arch = (a, b, y0, spring, y1) => { const s = new THREE.Shape(), r = (b - a) / 2, m = (a + b) / 2; s.moveTo(a, y0); s.lineTo(a, y1); s.lineTo(b, y1); s.lineTo(b, y0); s.lineTo(b - 0.01, spring); s.absellipse(m, spring, r - 0.01, Math.min(r, y1 - spring - 0.22), 0, Math.PI, false); s.lineTo(a, y0); return s; };

  for (const [a, b, how] of WALLS) {
    const L = Math.hypot(b.x - a.x, b.z - a.z), g = new THREE.Group(); g.position.set(a.x, 0, a.z);
    g.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); root.add(g);
    // +z must point out of the building: turn the frame round where it does not
    if (facesIn(a, b)) { g.position.set(b.x, 0, b.z); g.rotation.y += Math.PI; }
    const n = Math.max(1, Math.round(L / 4.5)), w = L / n;
    if (how !== 'pavilion') parapet(g, L, n);
    for (let i = 0; i <= n; i++) if (how !== 'pavilion') box(g, L * i / n - 0.2, L * i / n + 0.2, 0, TOP - 0.35, 0, 0.14, M.brown);
    if (how === 'plain') { box(g, 0, L, FLOOR2 - 0.1, FLOOR2 + 0.15, 0, 0.12, M.brown); for (let i = 0; i < n; i++) { window(g, (i + 0.5) * w, 1.5); if (i % 2) cooler(g, (i + 0.5) * w + 1.4, 3.2); if (L > 8) { box(g, (i + 0.5) * w - 0.6, (i + 0.5) * w + 0.6, 1.2, 2.5, 0, 0.07, M.glass); } } continue; }
    if (how === 'corner') { window(g, L / 2, 1.3); shop(g, 0.1, L - 0.1, 1, false); const fan = new THREE.Mesh(new THREE.CircleGeometry(1.1, 18, 0, Math.PI), M.white); fan.position.set(L / 2, 3.05, 0.09); g.add(fan); box(g, 0.3, L - 0.3, 2.7, 3.1, 0.05, 0.2, M.b1); }
    if (how === 'street') {
      for (let i = 0; i < n; i++) { shop(g, i * w, (i + 1) * w, i); window(g, (i + 0.5) * w); if (i % 3 !== 1) cooler(g, (i + 0.5) * w + 1.45, i % 2 ? 5 : 5.7); }
      const roof = box(g, -0.4, L + 0.2, 0, 0.12, 0, OUT + 0.35, M.roof); roof.position.y = 4.25; roof.rotation.x = 0.1; box(g, -0.4, L + 0.2, 3.85, 4.15, OUT + 0.2, OUT + 0.32, M.brown);
      for (let i = 0; i <= n; i++) box(g, Math.min(L - 0.1, Math.max(0.1, i * w)) - 0.06, Math.min(L - 0.1, Math.max(0.1, i * w)) + 0.06, 0, 4, OUT, OUT + 0.12, M.post);
      for (let i = 1; i < n; i += 2) box(g, i * w - 0.7, i * w + 0.7, 3.62, 3.7, OUT / 2 - 0.08, OUT / 2 + 0.08, M.lit);
    } else if (how === 'arcade' || how === 'pavilion') {
      const m = how === 'pavilion' ? 1 : n, bay = L / m;
      for (let i = 0; i < m; i++) {
        const x0 = i * bay, x1 = x0 + bay;
        if (how === 'arcade') { shop(g, x0, x1, i + 2, i % 2 === 0); window(g, (x0 + x1) / 2); upright(g, arch(x0 + 0.24, x1 - 0.24, 2.6, 2.75, FLOOR2 - 0.1), OUT - 0.15, OUT + 0.1, M.white); }
        else { shop(g, 0.5, L - 0.5, 4, false); window(g, L * 0.3, 1.8); window(g, L * 0.7, 1.8); box(g, 0.3, L - 0.3, 3.2, 4.2, OUT + 0.04, OUT + 0.14, M.b1); }
        railing(g, x0 + 0.2, x1 - 0.2, OUT);
      }
      for (let i = 0; i <= m; i++) { const x = i * bay, t = how === 'pavilion' ? 0.3 : 0.2; box(g, x - t, x + t, 0, TOP - 0.4, OUT - 0.2, OUT + 0.2, M.post); box(g, x - t - 0.12, x + t + 0.12, TOP - 0.9, TOP - 0.6, OUT - 0.32, OUT + 0.32, M.brown); }
      box(g, -0.2, L + 0.2, FLOOR2 - 0.12, FLOOR2 + 0.1, 0, OUT + 0.22, M.brown);
      if (how === 'arcade') { const roof = box(g, -0.2, L + 0.2, 0, 0.12, 0, OUT + 0.7, M.roof); roof.position.y = TOP - 0.28; roof.rotation.x = 0.12; box(g, -0.2, L + 0.2, TOP - 0.72, TOP - 0.42, OUT + 0.45, OUT + 0.58, M.brown); }
      else {                                                              // the curved gable between two capped piers
        box(g, -0.6, L + 0.6, TOP - 0.5, TOP + 0.1, -0.4, OUT + 0.55, M.brown);
        const hump = h => { const s = new THREE.Shape(); s.moveTo(0, TOP + 0.1); s.lineTo(L, TOP + 0.1); s.lineTo(L, TOP + 0.55); for (let k = 1; k <= 14; k++) { const t = k / 14; s.lineTo(L * (1 - t), TOP + 0.55 + h * Math.sin(Math.PI * t)); } return s; };
        upright(g, hump(1.55), OUT - 0.1, OUT + 0.1, M.brown); const inner = upright(g, hump(1.25), OUT + 0.08, OUT + 0.13, M.white); inner.scale.set(0.93, 0.985, 1); inner.position.set(L * 0.035, 0.09, 0);
        for (const x of [0, L]) { box(g, x - 0.4, x + 0.4, TOP, RAIL, OUT - 0.4, OUT + 0.4, M.brown); box(g, x - 0.55, x + 0.55, RAIL, RAIL + 0.2, OUT - 0.55, OUT + 0.55, M.brown); }
      }
    }
    box(g, -0.3, L + 0.3, 0, 0.1, 0, OUT + 0.3, M.slab);
  }
  /* does the +z side of a wall drawn from a to b face into the building */
  function facesIn(a, b) {
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, L = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L;      // +z of the unflipped frame
    let c = false; const x = mx + nx * 0.4, z = mz + nz * 0.4;
    for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) { const p = OUTLINE[i], q = OUTLINE[j]; if ((p.z > z) !== (q.z > z) && x < (q.x - p.x) * (z - p.z) / (q.z - p.z) + p.x) c = !c; }
    return c;
  }
  root.userData.lit = M.lit;
  return root;
}
