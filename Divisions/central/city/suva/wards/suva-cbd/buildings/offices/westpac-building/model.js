/*
  The Westpac building at the corner of Scott Street and Central Street, Suva, from the user's street
  photos (Dec 2026): a grey two-storey Art Deco bank with
    - tall window bays in dark frames, a carved panel between the lower and upper windows of each
    - a cut-off corner with cream double doors, a tall window over them and a leaning flagpole
    - a carved frieze under a blue-grey coping, broken by small rosettes, and a dark base
    - the entrance at the far end of Scott Street: a red canopy, cash machines, small windows above
  and beside it on Central Street the low white shop with a red canopy.
  The Central Street side is OpenStreetMap's (one outline holds both buildings); the Scott Street side is 28.5 m,
  what the user's satellite view leaves for the bank beside Chands Clothing and the post office. Heights, the back and the white shop's front
  are estimates. The name is in plain lettering, without the bank's logo.

  Model frame (1 unit = 1 m): the origin is the west end of the bank's Central Street front, +x along that
  front towards Scott Street, +z out to Central Street. The floor is y = 0.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { wall, bx, fill, painted, write, sign } from '../../../../../../../../../city/shared/facade.js';

export const W = 31.2, D = 28.5, CUT = 3.2, H = 10.1;               // Central Street side, Scott Street side, cut corner, height
const SHOP = { w: 15.6, out: 5, h: 6.2, deep: 34.8 };                            // the white shop
const ENTRY = { x0: 20.3, x1: 24.6, deep: 3, h: 4 };                 // the entrance recess, along Scott Street from the cut corner
export const meta = { id: 'westpac-building', name: 'Westpac building', storeys: 2, size: [W + SHOP.w, SHOP.deep + SHOP.out] };

const V = (x, z) => ({ x, z });
/* the bank's corners, anticlockwise on the map from the west end of Central Street */
export const OUTLINE = [V(0, 0), V(W - CUT, 0), V(W, -CUT), V(W, -D), V(0, -D)];
export const SHOP_OUTLINE = [V(-SHOP.w, SHOP.out), V(0, SHOP.out), V(0, -SHOP.deep), V(-SHOP.w, -SHOP.deep)];

const BASE = 1.3, SILL = 1.55, HEAD = 7.7;                           // the dark base, and the window bays' bottom and top

export function build() {
  const root = new THREE.Group(); root.name = meta.name;
  const std = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const M = {
    wall: std('#77777a'), base: std('#2b323b'), frame: std('#2e3844', 0.7), coping: std('#4b5a69'), line: std('#55565a'), carved: std('#c9c9c6'), shade: std('#96979a'),
    glass: std('#8b9691', 0.25, { metalness: 0.15, emissive: '#ffdca6', emissiveIntensity: 0 }), dark: std('#1c2126', 0.5), bar: std('#39434d', 0.6), door: std('#c5bdae', 0.7), roof: std('#8d8f90'),
    red: std('#b5262b', 0.6), white: std('#e8e6e0', 0.8), steel: std('#c4c7c8', 0.4, { metalness: 0.4 }), screen: std('#d8443c', 0.5, { emissive: '#ff3b30', emissiveIntensity: 0.5 }), step: std('#6d6b68'),
  };

  // ---- the body behind the fronts: the ground floor leaves the entrance recess open ----
  const e0 = -CUT - ENTRY.x0, e1 = -CUT - ENTRY.x1, back = 0.35, X = W - back;
  fill(root, [V(back, -back), V(W - CUT - 0.15, -back), V(X, -CUT - 0.15), V(X, e0), V(X - ENTRY.deep, e0), V(X - ENTRY.deep, e1), V(X, e1), V(X, -D), V(back, -D)], 0, ENTRY.h, M.wall);
  fill(root, [V(back, -back), V(W - CUT - 0.15, -back), V(X, -CUT - 0.15), V(X, -D), V(back, -D)], ENTRY.h, H - 0.6, M.roof);

  /* a carved panel: a stem with three pairs of curled fronds */
  const carving = (g, x, y, w, h) => {
    bx(g, x - w / 2, x + w / 2, y, y + h, -0.2, -0.1, M.shade); bx(g, x - 0.05, x + 0.05, y + 0.06, y + h - 0.06, -0.1, -0.02, M.carved);
    for (const s of [-1, 1]) {
      bx(g, x + s * w * 0.46 - 0.035, x + s * w * 0.46 + 0.035, y, y + h, -0.1, -0.03, M.carved);
      for (let k = 0; k < 3; k++) { const o = new THREE.Mesh(new THREE.TorusGeometry(w * (0.17 - k * 0.02), 0.045, 4, 9, Math.PI * 1.25), M.carved); o.position.set(x + s * w * 0.2, y + h * (0.24 + k * 0.27), -0.08); o.rotation.z = s > 0 ? -0.9 : 0.9 - Math.PI / 4; g.add(o); }
    }
  };
  /* one bay of n tall windows between x0 and x1 */
  const bay = (g, x0, x1, n) => {
    const post = 0.26, w = (x1 - x0 - post * (n + 1)) / n;
    bx(g, x0, x1, SILL, HEAD, -0.36, -0.3, M.glass);
    bx(g, x0, x1, HEAD - 0.16, HEAD, -0.3, -0.06, M.frame); bx(g, x0, x1, BASE, SILL, -0.3, -0.04, M.frame);
    for (let i = 0; i <= n; i++) { const x = x0 + i * (w + post); bx(g, x, x + post, SILL, HEAD, -0.3, -0.05, M.frame); }
    for (let i = 0; i < n; i++) {
      const x = x0 + post + i * (w + post);
      bx(g, x, x + w, 4.5, 6.1, -0.3, -0.2, M.frame); carving(g, x + w / 2, 4.62, w * 0.94, 1.36);
      for (const y of [2.15, 2.75, 3.35, 3.95, 6.55, 7.05]) bx(g, x, x + w, y - 0.025, y + 0.025, -0.3, -0.24, M.bar);
    }
  };
  /* a grille of three slots over a narrow bay */
  const slots = (g, x, w) => { for (const y of [7.92, 8.1, 8.28]) bx(g, x - w / 2, x + w / 2, y, y + 0.07, -0.02, 0.012, M.dark); };
  /* the frieze from x0 to x1: a row of little triangles, points up and down in turn */
  const frieze = (g, x0, x1) => {
    bx(g, x0, x1, 8.98, 9.32, -0.02, 0.02, M.shade);
    const n = Math.max(1, Math.round((x1 - x0) / 0.36)), p = (x1 - x0) / n;
    for (let i = 0; i < n; i++) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 3), M.carved); o.rotation.set(Math.PI / 2, 0, 0); if (i % 2) o.rotation.y = Math.PI; o.position.set(x0 + (i + 0.5) * p, 9.15, 0.04); g.add(o); }
  };
  const rosette = (g, x) => { for (const a of [0, Math.PI / 4]) { const o = bx(g, x - 0.13, x + 0.13, 9.02, 9.28, 0, 0.05, M.carved); o.rotation.z = a; } };
  /* a front: wall everywhere but the bays [x0, x1, windows]; `open` leaves the entrance's ground floor out */
  const front = (a, b, bays, open) => {
    const g = wall(root, a, b); let x = 0;
    for (const [x0, x1, n] of bays) { bx(g, x, x0, BASE, HEAD, -0.4, 0, M.wall); bay(g, x0, x1, n); x = x1; }
    if (open) {
      bx(g, x, open[0], BASE, HEAD, -0.4, 0, M.wall); bx(g, open[1], g.L, BASE, HEAD, -0.4, 0, M.wall); bx(g, open[0], open[1], ENTRY.h, HEAD, -0.4, 0, M.wall);
      bx(g, 0, open[0], 0, BASE, -0.4, 0.06, M.base); bx(g, open[1], g.L, 0, BASE, -0.4, 0.06, M.base);
    } else { bx(g, x, g.L, BASE, HEAD, -0.4, 0, M.wall); bx(g, 0, g.L, 0, BASE, -0.4, 0.06, M.base); }
    bx(g, 0, g.L, HEAD, 9.6, -0.4, 0, M.wall); bx(g, 0, g.L, 8.62, 8.72, 0, 0.09, M.line); bx(g, -0.03, g.L + 0.03, 9.6, H, -0.45, 0.1, M.coping);
    return g;
  };

  // ---- Central Street: a pair, two bays of three, a pair ----
  const [A, B, C, E, F] = OUTLINE, south = front(A, B, [[2, 4, 2], [7, 11.2, 3], [15, 19.2, 3], [23.2, 25.2, 2]]);
  slots(south, 3, 1.7); slots(south, 24.2, 1.7); frieze(south, 1.2, 4.8); rosette(south, 5.6); frieze(south, 6.4, 20); rosette(south, 20.9); frieze(south, 21.8, 26.4);

  // ---- Scott Street: a pair, three bays of three, the entrance ----
  const east = front(C, E, [[1.2, 3, 2], [4.6, 8.4, 3], [10, 13.8, 3], [15.4, 19.2, 3]], [ENTRY.x0, ENTRY.x1]);
  slots(east, 2.1, 1.6); frieze(east, 0.7, 3.2); rosette(east, 3.9); frieze(east, 4.6, 19.2); rosette(east, 19.8); frieze(east, 20.4, 25);
  for (const [x, w] of [[20.8, 0.6], [22.1, 0.65], [22.95, 0.65], [24.3, 0.6]]) { bx(east, x - w / 2, x + w / 2, 5.1, 7.3, -0.05, 0.015, M.dark); bx(east, x - w / 2 + 0.09, x + w / 2 - 0.09, 5.2, 7.2, 0, 0.03, M.glass); bx(east, x - w / 2, x + w / 2, 6.5, 6.56, 0, 0.05, M.frame); slots(east, x, 0.7); }
  // the entrance: red canopy, glass doors at the back of the recess, two cash machines and a notice board
  bx(east, 19.9, g1(east), 4.05, 4.75, 0, 3, M.red); bx(east, 20.1, g1(east) - 0.2, 3.98, 4.05, 0, 2.8, M.dark);
  const inz = -back - ENTRY.deep;
  bx(east, ENTRY.x0, ENTRY.x1, 0, 0.06, inz, 0, M.step); bx(east, ENTRY.x0, ENTRY.x1, 0.06, ENTRY.h, inz, inz + 0.05, M.dark);
  for (const x of [22.9, 23.9]) { bx(east, x - 0.48, x + 0.48, 0.1, 2.5, inz + 0.05, inz + 0.1, M.glass); bx(east, x - 0.5, x + 0.5, 2.5, 2.6, inz + 0.05, inz + 0.14, M.steel); }
  bx(east, 22.85, 23.95, 2.9, 3.4, inz + 0.05, inz + 0.16, M.red);
  for (const x of [20.85, 21.75]) { bx(east, x - 0.36, x + 0.36, 0.06, 1.95, inz + 0.05, inz + 0.6, M.steel); bx(east, x - 0.3, x + 0.3, 1.62, 1.86, inz + 0.6, inz + 0.63, M.screen); bx(east, x - 0.24, x + 0.24, 1.05, 1.42, inz + 0.6, inz + 0.63, M.dark); }
  const name = painted(1024, 192, '#b5262b', (g, w, h) => { g.clearRect(0, 0, w, h); write(g, 'WESTPAC', w / 2, h / 2 + 8, 170, w - 30, '#d62b30'); }, { transparent: true, alphaTest: 0.4, emissive: '#c4181f', emissiveIntensity: 0.45 });
  if (typeof document !== 'undefined') sign(east, 4.4, 0.86, 11.9, 8.17, 0.03, name, 'WESTPAC');

  // ---- the cut corner: doors, the tall window over them, a small name board, the flagpole ----
  const corner = wall(root, B, C), m = corner.L / 2;
  for (const [x0, x1] of [[0, m - 1.15], [m + 1.15, corner.L]]) { bx(corner, x0, x1, BASE, HEAD, -0.4, 0, M.wall); bx(corner, x0, x1, 0, BASE, -0.4, 0.06, M.base); }
  bx(corner, 0, corner.L, HEAD, 9.6, -0.4, 0, M.wall); bx(corner, 0, corner.L, 8.62, 8.72, 0, 0.09, M.line); bx(corner, -0.04, corner.L + 0.04, 9.6, H, -0.45, 0.1, M.coping);
  bx(corner, m - 1.15, m + 1.15, 0, HEAD, -0.5, -0.3, M.frame); frieze(corner, m - 1.1, m + 1.1); slots(corner, m, 2.4);
  for (const s of [-1, 1]) {
    bx(corner, m + s * 0.5 - 0.47, m + s * 0.5 + 0.47, 0.35, 3, -0.3, -0.2, M.door);
    for (const y of [0.55, 1.35, 2.15]) for (const k of [-0.2, 0.2]) bx(corner, m + s * 0.5 + k - 0.15, m + s * 0.5 + k + 0.15, y, y + 0.62, -0.2, -0.17, M.white);
    bx(corner, m + s * 0.5 - 0.4, m + s * 0.5 + 0.4, 6.1, HEAD - 0.2, -0.3, -0.24, M.glass); bx(corner, m + s * 0.5 - 0.4, m + s * 0.5 + 0.4, 6.8, 6.86, -0.24, -0.2, M.bar); carving(corner, m + s * 0.5, 4.62, 0.86, 1.36);
    bx(corner, m + s * 1.08 - 0.09, m + s * 1.08 + 0.09, 0.35, HEAD, -0.3, -0.05, M.frame);
  }
  bx(corner, m - 0.95, m + 0.95, 3.15, 4.4, -0.3, -0.25, M.glass);
  bx(corner, m - 1.4, m + 1.4, 0, 0.17, -0.3, 0.55, M.step); bx(corner, m - 1.2, m + 1.2, 0.17, 0.34, -0.3, 0.25, M.step);
  bx(corner, m - 0.6, m + 0.6, 4.75, 5.75, 0.25, 0.55, M.white); bx(corner, m - 0.05, m + 0.05, 5.2, 5.3, -0.2, 0.25, M.dark);
  if (typeof document !== 'undefined') sign(corner, 1.1, 0.9, m, 5.25, 0.56, painted(256, 210, '#e8e6e0', (g, w, h) => { g.fillStyle = '#f2f1ed'; g.fillRect(0, 0, w, h); write(g, 'WESTPAC', w / 2, h / 2, 62, w - 24, '#c4262b'); }), 'WESTPAC corner');
  { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 6.6, 8), M.white); p.geometry.translate(0, 3.3, 0); p.position.set(m, 7.8, 0.22); p.rotation.set(0.05, 0, 0.05); p.castShadow = true; corner.add(p); bx(corner, m - 0.12, m + 0.12, 7.8, 8.05, 0, 0.32, M.line); }

  // ---- the sides away from the streets: plain, with the frieze turning the corner ----
  const north = wall(root, E, F), west = wall(root, F, A);
  for (const g of [north, west]) { bx(g, 0, g.L, 0, 9.6, -0.35, 0, M.wall); bx(g, 0, g.L, 9.6, H, -0.45, 0.1, M.coping); }
  frieze(north, 0.8, 7);
  for (let x = 4; x < W - 3; x += 5.2) { bx(north, x, x + 1.9, 5.4, 7.2, -0.02, 0.03, M.glass); bx(north, x - 0.08, x + 1.98, 5.28, 5.4, 0, 0.12, M.frame); }
  bx(root, 8, 13, H - 0.6, H + 1.3, -22, -17, M.wall); bx(root, 17, 18.8, H - 0.6, H + 0.6, -14, -12.2, M.steel);

  // ---- the low white shop on Central Street ----
  const [P, Q, R, T] = SHOP_OUTLINE, h = SHOP.h, inner = 0.5;
  fill(root, [V(P.x, P.z - inner), V(Q.x, Q.z - inner), R, T], 0, h - 0.5, M.white);
  const shop = wall(root, P, Q); bx(shop, 0, shop.L, 3.5, h, -inner, 0, M.white); bx(shop, 0, shop.L, h - 0.12, h + 0.08, -inner - 0.05, 0.1, M.shade);
  for (let i = 0; i <= 5; i++) { const x = i * (shop.L - 0.3) / 5; bx(shop, x, x + 0.3, 0, 3.5, -inner, 0, M.white); if (i < 5) { bx(shop, x + 0.3, x + (shop.L - 0.3) / 5, 0.4, 3, -inner, -inner + 0.06, M.glass); bx(shop, x + 0.3, x + (shop.L - 0.3) / 5, 0, 0.4, -inner, -0.1, M.dark); } }
  bx(shop, -0.1, shop.L + 0.1, 3.3, 3.75, 0, 2.4, M.red); bx(shop, 3.2, 6.4, 4.2, 5.6, 0, 0.08, M.dark);
  for (const [a, b] of [[Q, R], [T, P]]) { const g = wall(root, a, b); bx(g, 0, g.L, h - 0.5, h, -0.25, 0, M.white); }

  root.userData.glow = [M.glass];
  return root;
}
const g1 = g => g.L - 0.3;                                           // where the canopy stops, short of the end wall
