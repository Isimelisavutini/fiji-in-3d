/*
  The Suva General Post Office at the corner of Scott Street and Edward Street, from the user's street
  photos and satellite view (Dec 2026): two upper floors behind tall banks of louvres between red and grey panels, under a
  wide flat roof; a clock tower on the cut-off corner with a big screen below the clock; shops under a
  canopy that runs right round.
  The size and shape come from the user's satellite view: the front runs along the bend of Scott Street, some
  36 m to the cut-off corner, then 32 m along Edward Street, with a light well and a lower wing behind. That
  covers OpenStreetMap's two outlines here and the passage between them. Heights are judged from people in the
  photos; the back is an estimate. Names are in plain lettering, and the screen carries a greeting where the
  photos show adverts.

  Model frame (1 unit = 1 m): the origin is the Chands Clothing end of the front on Scott Street, +x
  along it towards Edward Street, +z out to the street. The floor is y = 0.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { wall, bx, fill, painted, write, sign } from '../../../../../../../../../city/shared/facade.js';

const V = (x, z) => ({ x, z });
/* the corners: Scott Street front, the cut corner, Edward Street, the back lane, the Chands Clothing side */
export const OUTLINE = [V(0, 0), V(36.29, 0), V(43.39, -2.46), V(55.23, -32.67), V(31.72, -41.26), V(17.25, -43.72)];
const [A, B, C, E, R, S] = OUTLINE;
const MAIN = [A, B, C, E, V(42.2, -37.4), V(32.9, -14), V(5.52, -14)];   // the high part along both streets, 14 m deep
const ANNEX = [V(5.52, -14), V(28.1, -14), V(37.8, -39.05), R, S];       // the lower wing, across the light well
export const meta = { id: 'suva-general-post-office', name: 'Suva General Post Office', storeys: 3, size: [56, 45] };
const G = 3.95, TOP = 13, LOW = 8.6;                                 // canopy top, underside of the roof, the lower wing's roof

/* the panels along each front: R red, G grey, L louvres, with widths in metres */
const SCOTT = [['R', 1.9], ['L', 2.1], ['G', 1.3], ['L', 2.1], ['G', 1.3], ['L', 2.1], ['R', 1.3], ['L', 2.1], ['G', 1.3], ['L', 2.1], ['G', 1.3], ['L', 2.1], ['R', 1.3], ['L', 1.2], ['G', 2.6]];
const EDWARD = [['G', 4.2], ['L', 1.6], ['G', 1.5], ['L', 2.3], ['R', 1.6], ['L', 2.2], ['G', 1.4], ['L', 2.2], ['R', 1.6], ['L', 2.2], ['G', 1.5], ['L', 2.2], ['R', 1.6]];
const PASSAGE = [['G', 14], ['L', 2.2], ['G', 1.3], ['L', 2.2], ['R', 1.3], ['L', 2.2], ['G', 1.3], ['L', 2.1], ['R', 1.4]];

/* the first corners of P with edge i pushed out by d[i] metres (0 for the rest) */
function push(P, d) {
  const n = P.length, line = i => { const a = P[i], b = P[(i + 1) % n], L = Math.hypot(b.x - a.x, b.z - a.z), k = d[i] || 0; return { x: a.x - (b.z - a.z) / L * k, z: a.z + (b.x - a.x) / L * k, dx: (b.x - a.x) / L, dz: (b.z - a.z) / L }; };
  return P.map((_, i) => { const p = line((i - 1 + n) % n), q = line(i), t = ((q.x - p.x) * q.dz - (q.z - p.z) * q.dx) / (p.dx * q.dz - p.dz * q.dx); return V(p.x + p.dx * t, p.z + p.dz * t); });
}

export function build() {
  const root = new THREE.Group(); root.name = meta.name;
  const std = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const M = {
    grey: std('#8f8b84'), joint: std('#75716b'), red: std('#d0262b', 0.6), deep: std('#8f1d20', 0.7), slat: std('#b9b7b1', 0.6), void: std('#26282a'), roof: std('#5a4f47', 0.8), top: std('#9a9892'), tower: std('#77736d'), canopy: std('#8a7f71'), line: std('#5d554b'),
    pier: std('#7a5f50'), glass: std('#4a565c', 0.2, { metalness: 0.2, emissive: '#ffe0ae', emissiveIntensity: 0 }), frame: std('#33383b', 0.6), ac: std('#d9d8d2', 0.6), hand: std('#1d1e20', 0.6), board: std('#d9d6cd', 0.8),
  };
  fill(root, push(MAIN, [-0.6, -0.6, -0.6, 0, 0, 0, -0.5]), 0, TOP, M.void); fill(root, ANNEX, 0, LOW, M.grey);

  /* the upper floors of one front: panels stand proud, slats fill the gaps between them */
  const upper = (g, list) => {
    let x = 0; const k = g.L / list.reduce((s, p) => s + p[1], 0);
    for (const [kind, w0] of list) {
      const a = x, b = x + w0 * k; x = b;
      if (kind === 'L') { for (let y = G + 0.75; y < TOP - 0.1; y += 0.29) { const o = bx(g, a, b, y, y + 0.05, -0.32, -0.02, M.slat); o.rotation.x = 0.5; } continue; }
      const m = kind === 'R' ? M.red : M.grey, j = kind === 'R' ? M.deep : M.joint; bx(g, a, b, G + 0.7, TOP, -0.6, 0.06, m);
      for (let y = G + 2.3; y < TOP - 0.5; y += 1.6) bx(g, a, b, y, y + 0.035, 0, 0.066, j);
      if (kind === 'G' && w0 < 3) { bx(g, a + 0.1, b - 0.1, G + 0.12, G + 0.62, -0.5, -0.1, M.glass); }
    }
    bx(g, 0, g.L, G, G + 0.12, -0.6, 0.02, M.joint);
    for (let q = 3; q < g.L - 2; q += 5.3) { bx(g, q, q + 0.85, G + 0.03, G + 0.6, 0.15, 0.5, M.ac); bx(g, q + 0.1, q + 0.55, G + 0.1, G + 0.53, 0.5, 0.515, M.frame); }
  };
  /* the shops: brown tiled piers, glass, a door in every other bay, a plain board over each */
  const shops = (g, n) => {
    const w = g.L / n;
    for (let i = 0; i <= n; i++) bx(g, Math.max(0, i * w - 0.3), Math.min(g.L, i * w + 0.3), 0, 3.6, -0.6, 0, M.pier);
    for (let i = 0; i < n; i++) {
      const a = i * w + 0.3, b = (i + 1) * w - 0.3, c = (a + b) / 2;
      bx(g, a, b, 0.4, 2.75, -0.6, -0.4, M.glass); bx(g, a, b, 0, 0.4, -0.6, -0.3, M.pier); bx(g, a, b, 2.75, 3.6, -0.6, -0.25, M.board); bx(g, a, b, 2.7, 2.78, -0.4, -0.2, M.frame);
      for (const x of [c - 0.6, c + 0.6]) bx(g, x - 0.04, x + 0.04, 0, 2.75, -0.4, -0.33, M.frame);
      if (i % 2) { bx(g, c - 0.56, c + 0.56, 0, 0.42, -0.4, -0.29, M.glass); bx(g, c + 0.4, c + 0.44, 0.9, 1.5, -0.33, -0.26, M.slat); }
    }
  };
  const scott = wall(root, A, B), corner = wall(root, B, C), edward = wall(root, C, E), passage = wall(root, MAIN[6], A);
  upper(scott, SCOTT); upper(edward, EDWARD); upper(passage, PASSAGE); shops(scott, 8); shops(edward, 7); bx(passage, 0, passage.L, 0, G, -0.5, 0, M.grey);
  for (const [a, b, h] of [[MAIN[3], MAIN[4], TOP], [MAIN[4], MAIN[5], TOP], [MAIN[5], MAIN[6], TOP], [ANNEX[1], ANNEX[2], LOW], [ANNEX[2], R, LOW], [R, S, LOW], [S, ANNEX[0], LOW]].map(([p, q, t]) => p === ANNEX[1] ? [q, p, t] : [p, q, t])) { const g = wall(root, a, b); bx(g, 0, g.L, 0, h, -0.3, 0, M.grey); for (const y of h === TOP ? [1.2, 5.3, 9.2] : [1.2, 5.3]) for (let x = 1.2; x < g.L - 2; x += 3) bx(g, x, x + 1.8, y, y + 1.5, 0, 0.05, M.glass); }

  // ---- canopy and roof: slabs wider than the walls on the street sides ----
  const CAN = [1.6, 1.1, 1.8];                                          // how far the canopy reaches over the footpath: Scott Street, corner, Edward Street
  fill(root, push(MAIN, CAN), 3.3, G, M.canopy);
  { const P = push(MAIN, CAN); for (let i = 0; i < 3; i++) { const g = wall(root, P[i], P[i + 1]); for (const y of [3.45, 3.67]) bx(g, 0, g.L, y, y + 0.06, 0, 0.03, M.line); bx(g, -0.02, g.L + 0.02, G - 0.06, G + 0.05, -0.2, 0.07, M.line); } }
  fill(root, push(MAIN, [1.1, 0.4, 1.1, 0, 0, 0, 0.6]), TOP, TOP + 0.5, M.roof); fill(root, push(MAIN, [0.7, 0, 0.7, 0, 0, 0, 0.3]), TOP + 0.5, TOP + 0.57, M.top); fill(root, ANNEX, LOW, LOW + 0.12, M.tower);
  // on the roofs: the raised middle of the front, plant, and the round tank the satellite view shows by the light well
  bx(root, 9, 21, TOP + 0.55, TOP + 1.3, -13, -7.5, M.top); for (const x of [25, 27.6]) bx(root, x, x + 1.5, TOP + 0.55, TOP + 1.7, -9.5, -8, M.ac);
  { const o = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 3.4, 20), M.grey); o.position.set(17, LOW + 1.7, -18.6); o.castShadow = true; root.add(o); } bx(root, 20, 26, LOW, LOW + 2.2, -36, -31, M.grey);

  // ---- the clock tower on the corner ----
  const L = corner.L, m = L / 2, t0 = m - 3, t1 = m + 3, HT = TOP + 1.5;
  bx(corner, 0, L, G, TOP, -0.6, 0, M.grey); shops(corner, 2); for (const g of [scott, edward]) for (let x = 2; x < g.L; x += 6) bx(g, x, x + 0.1, 3.95, 4.02, 0.4, 0.5, M.line);
  bx(corner, t0, t1, G, HT, -2.6, 0.45, M.tower, 'clock tower'); for (let y = G + 1.6; y < 11.8; y += 1.6) bx(corner, t0, t1, y, y + 0.035, 0.4, 0.456, M.joint);
  bx(corner, t0 - 0.35, t1 + 0.35, HT, HT + 0.5, -3, 0.95, M.roof);
  const clock = { x: m, y: 10.35, z: 0.5, r: 0.8 };
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, o = bx(corner, -0.045, 0.045, -0.11, 0.11, 0, 0.05, M.hand); o.position.set(clock.x + Math.sin(a) * clock.r, clock.y + Math.cos(a) * clock.r, clock.z); o.rotation.z = -a; }
  for (const [n, len, w] of [['hour hand', 0.45, 0.09], ['minute hand', 0.68, 0.06]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.03), M.hand); o.geometry.translate(0, len / 2 - 0.08, 0); o.position.set(clock.x, clock.y, clock.z + (n === 'hour hand' ? 0.03 : 0.07)); o.userData.sign = true; o.name = n; corner.add(o); }
  bx(corner, m - 3.3, m + 3.3, 4.7, 8.7, 0.45, 0.85, M.frame);
  const screen = painted(1024, 600, '#1f6f8f', (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#0f5c86'); s.addColorStop(0.62, '#39a9c4'); s.addColorStop(0.63, '#0d7f86'); s.addColorStop(1, '#0a4a5c'); g.fillStyle = s; g.fillRect(0, 0, w, h); write(g, 'BULA!', w / 2, 220, 230, w - 160, '#ffffff'); write(g, 'WELCOME TO SUVA', w / 2, 470, 96, w - 120, '#ffe27a'); }, { roughness: 0.4 });
  if (typeof document !== 'undefined') {
    screen.emissive = new THREE.Color('#ffffff'); screen.emissiveMap = screen.map; screen.emissiveIntensity = 0.35;
    sign(corner, 6.3, 3.7, m, 6.7, 0.86, screen, 'corner screen');
    sign(corner, 4.6, 2.1, m, 12.75, 0.49, painted(512, 242, '#77736d', (g, w, h) => { g.clearRect(0, 0, w, h); write(g, 'POST', w / 2, 66, 118, w - 40, '#7fc4e8'); write(g, 'FIJI', w / 2, 180, 118, w - 40, '#ff4a3d'); }, { transparent: true, alphaTest: 0.4 }), 'POST FIJI clock tower');
  }
  root.userData.glow = [M.glass];
  return root;
}

/* turn the clock's hands to a time, in minutes after midnight */
export function setClock(group, minutes) {
  group.traverse(o => { if (o.name === 'hour hand') turn(o, minutes / 720); if (o.name === 'minute hand') turn(o, (minutes % 60) / 60); });
}
function turn(o, part) { const q = o.userData.rest ||= o.quaternion.clone(); o.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -part * 2 * Math.PI)); }
