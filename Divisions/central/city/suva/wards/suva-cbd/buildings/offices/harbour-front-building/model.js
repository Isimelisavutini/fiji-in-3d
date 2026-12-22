/*
  The Harbour Front building of 1930, at the corner of Rodwell Road and Usher Street, from the user's
  photos and sketch (Dec 2026): three storeys in cream render with pilasters between paired windows, a
  dark cornice and plain parapet, banded stonework where the front turns the corner, and on the corner a
  clock tower with two capped piers, a steep red roof, HARBOUR FRONT down the piers and a tall arched
  doorway. The adverts hung on the real building are left out.

  Model frame: map axes (x east, z south) from ORIGIN, floor at y = 0. The plan follows the OpenStreetMap
  block (© OpenStreetMap contributors, ODbL), drawn back to leave Rodwell Road's footpath. Heights and
  the back walls are estimates.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { wall, bx, run, fill, painted, write, sign } from '../../../../../../../../../city/shared/facade.js';
import { hip } from '../../../../../../../../../city/shared/parts.js';

export const meta = { id: 'harbour-front-building', name: 'Harbour Front building (1930)', storeys: 3, size: [60, 84] };
export const ORIGIN = { x: -975, z: -336 };
const v = (x, z) => ({ x: x - ORIGIN.x, z: z - ORIGIN.z });
const P0 = v(-1001.4, -376.8), P1 = v(-1001, -341.8), P2 = v(-993.9, -325.6), D = v(-957.8, -297.6), E = v(-946.8, -297.9), F = v(-946.6, -314), G = v(-962, -321.5), H = v(-981, -346), I = v(-984, -376.8);
export const OUTLINE = [P0, P1, P2, D, E, F, G, H, I];
const CAN = 3.8, CORN = 10.5, TOP = 12.1, F2 = 4.9, F3 = 7.9;

export function build() {
  const root = new THREE.Group(); root.name = meta.name;
  const std = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const M = { wall: std('#d5c9b0'), light: std('#e0d6c1'), groove: std('#8b8271'), cornice: std('#37302c', 0.8), glass: std('#2f3f3b', 0.3, { metalness: 0.2 }), frame: std('#6d7a70', 0.8), dark: std('#1d1b1a', 1), shop: std('#3b2f2a'), canopy: std('#5f7d8c', 0.7), roof: std('#8b3a33', 0.8), iron: std('#9a9184', 0.75), slab: std('#96928a', 0.95), rod: std('#4a4642', 0.6), ac: std('#d9dbd8', 0.6), bronze: std('#7c4a35', 0.6), lit: std('#f3e7c6', 0.6, { emissive: '#ffdf9e', emissiveIntensity: 0.12 }) };
  fill(root, OUTLINE, 0, TOP - 0.7, M.wall); fill(root, OUTLINE.map(p => ({ x: p.x * 0.985, z: p.z * 0.985 })), TOP - 0.7, TOP - 0.55, M.iron);
  const pane = (g, x, y, w = 0.95, h = 1.55) => { bx(g, x - w / 2 - 0.08, x + w / 2 + 0.08, y - 0.08, y + h + 0.08, 0, 0.05, M.frame); bx(g, x - w / 2, x + w / 2, y, y + h, 0, 0.08, M.glass); bx(g, x - 0.03, x + 0.03, y, y + h, 0.05, 0.11, M.frame); bx(g, x - w / 2, x + w / 2, y + h * 0.62, y + h * 0.62 + 0.05, 0.05, 0.11, M.frame); };
  const top = (g, x0 = 0, x1 = g.L) => { bx(g, x0 - 0.1, x1 + 0.1, CORN - 0.25, CORN, 0, 0.35, M.light); bx(g, x0 - 0.2, x1 + 0.2, CORN, CORN + 0.35, 0, 0.7, M.cornice); bx(g, x0, x1, TOP - 0.7, TOP, -0.3, 0, M.wall); bx(g, x0 - 0.05, x1 + 0.05, TOP, TOP + 0.14, -0.38, 0.1, M.light); };
  const bands = (g, x0, x1) => { for (let y = CAN + 0.6; y < CORN - 0.3; y += 0.46) bx(g, x0, x1, y, y + 0.06, 0, 0.025, M.groove); };
  const canopy = g => { bx(g, -0.1, g.L + 0.1, CAN - 0.2, CAN, 0, 2, M.canopy); bx(g, -0.1, g.L + 0.1, CAN - 0.34, CAN + 0.14, 2, 2.1, M.canopy); for (let x = 2; x < g.L; x += 5) { const r = bx(g, x - 0.03, x + 0.03, 0, 0.05, -1.1, 1.1, M.rod); r.position.set(x, CAN + 0.5, 1); r.rotation.x = 0.46; } bx(g, 0, g.L, 0, 0.1, 0, 1.1, M.slab); };
  /* one street wing: a banded bay at its far end, then bays of paired windows between pilasters */
  const wing = (a, b, bays, endAt) => {
    const g = wall(root, a, b), L = g.L, e = 4, x0 = endAt ? 0 : e, x1 = endAt ? L - e : L, w = (x1 - x0) / bays, s0 = endAt ? L - e : 0;
    top(g); canopy(g); bands(g, s0 + 0.1, s0 + e - 0.1); for (const y of [F2, F3]) pane(g, s0 + e / 2, y);
    bx(g, 0, L, CAN + 0.05, CAN + 0.45, 0, 0.12, M.light);
    for (let i = 0; i <= bays; i++) { const x = Math.min(L - 0.3, Math.max(0.3, x0 + i * w)); bx(g, x - 0.28, x + 0.28, CAN + 0.45, CORN - 0.25, 0, 0.2, M.light); }
    for (let i = 0; i < bays; i++) { const m = x0 + (i + 0.5) * w; for (const y of [F2, F3]) for (const k of [-0.62, 0.62]) pane(g, m + k, y); if (i % 3 === 1) bx(g, m + 1.35, m + 2.1, F2 - 0.1, F2 + 0.5, 0.05, 0.4, M.ac); }
    const n = Math.round(L / 4.4); for (let i = 0; i < n; i++) { const p = i * L / n, q = (i + 1) * L / n; bx(g, p, q, 0.1, CAN - 0.3, 0, 0.04, M.shop); bx(g, p + 0.3, q - 0.3, i % 4 === 2 ? 0.1 : 0.5, 2.8, 0.04, 0.08, i % 4 === 2 ? M.dark : i % 3 ? M.glass : M.lit); }
    return g;
  };
  const west = wing(P0, P1, 6, false); wing(P2, D, 9, true);
  sign(west, 2.6, 0.95, 1.7, TOP - 0.62, 0.02, painted(320, 116, '#a99f89', (g, w, h) => { g.fillStyle = '#d5c9b0'; g.fillRect(0, 0, w, h); write(g, '1930', w / 2, h / 2 + 4, 96, w * 0.9, '#6f6656', '700'); }), '1930');

  // ---- the corner: a banded bay each side of the tower ----
  const c = wall(root, P1, P2), L = c.L, m = L / 2, T = 4.6; top(c, 0, m - T); top(c, m + T, L);
  for (const [x0, x1] of [[0, m - T], [m + T, L]]) { bands(c, x0 + 0.1, x1 - 0.05); for (const y of [F2, F3]) pane(c, (x0 + x1) / 2, y); bx(c, x0, x1, 0.1, CAN - 0.3, 0, 0.05, M.shop); bx(c, x0 + 0.4, x1 - 0.4, 0.5, 2.8, 0.05, 0.09, M.glass); bx(c, x0, x1, CAN - 0.2, CAN, 0, 2.4, M.canopy); bx(c, x0, x1, CAN - 0.34, CAN + 0.14, 2.4, 2.5, M.canopy); }
  bx(c, 0, L, 0, 0.1, 0, 1.6, M.slab);
  bx(c, m - T, m + T, 0, 14.4, -7, 0.55, M.wall);                          // the tower, its stepped shoulders and two piers
  for (const s of [1, -1]) { for (const [k, y] of [[0.7, 13.5], [1.4, 12.8]]) bx(c, m + s * (T + k / 2) - k / 2, m + s * (T + k / 2) + k / 2, 11, y, -1.2, 0.3, M.wall); const x = m + s * 3.1; bx(c, x - 1.05, x + 1.05, 0, 16.2, -1, 1, M.light); bx(c, x - 1.2, x + 1.2, 16.2, 16.6, -1.15, 1.15, M.wall); bx(c, x - 0.4, x + 0.4, 15.1, 15.9, 1, 1.06, M.wall); }
  const roof = hip(c, 10.6, 9.4, 5.4, M.roof, 14.4, 0.5, m, -3.4); roof.castShadow = true; bx(c, m - 5.8, m + 5.8, 14.2, 14.42, -8.6, 0.95, M.cornice);
  for (const [word, s] of [['HARBOUR', -1], ['FRONT', 1]]) {               // the name, down the piers
    const h = word.length * 0.72; sign(c, 0.62, h, m + s * 3.1, 13.4 - h / 2, 1.02, painted(64, word.length * 74, '#8c7f68', (g, w, H) => { g.fillStyle = '#e0d6c1'; g.fillRect(0, 0, w, H); [...word].forEach((ch, i) => write(g, ch, w / 2, 37 + i * 74, 54, 60, '#4c4034', '700')); }), word);
  }
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.1, 28), M.light); ring.rotation.x = Math.PI / 2; ring.position.set(m, 12.6, 0.6); c.add(ring);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.86, 32), painted(256, 256, '#20201f', g => {
    g.fillStyle = '#1b1b1b'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.strokeStyle = '#f0ead8'; g.lineCap = 'round';
    for (let i = 0; i < 12; i++) { g.lineWidth = i % 3 ? 6 : 11; g.beginPath(); g.moveTo(0, -112); g.lineTo(0, -88); g.stroke(); g.rotate(Math.PI / 6); }
    for (const [a, l, w] of [[305, 58, 12], [60, 84, 8]]) { g.save(); g.rotate(a * Math.PI / 180); g.lineWidth = w; g.beginPath(); g.moveTo(0, 10); g.lineTo(0, -l); g.stroke(); g.restore(); }
  })); face.position.set(m, 12.6, 0.67); face.userData.sign = true; face.name = 'clock'; c.add(face);
  for (const [dx, dy] of [[-1.25, 1.1], [1.25, 1.1], [-1.25, -1.1], [1.25, -1.1]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12), M.bronze); b.rotation.x = Math.PI / 2; b.position.set(m + dx, 12.6 + dy, 0.6); c.add(b); }
  { const g = new THREE.Group(); g.position.z = 0.55; c.add(g); for (const k of [-0.62, 0.62]) pane(g, m + k, 8.5, 0.95, 1.5); }
  const arched = (w, y0, spring, z, d, mt) => { const s = new THREE.Shape(); s.moveTo(-w, y0); s.lineTo(w, y0); s.lineTo(w, spring); s.absarc(0, spring, w, 0, Math.PI, false); s.lineTo(-w, y0); const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 14 }), o = new THREE.Mesh(geo, mt); o.position.set(m, 0, z); o.castShadow = o.receiveShadow = true; c.add(o); return o; };
  for (const [w, y] of [[2.9, 6.3], [2.3, 7], [1.5, 7.7]]) bx(c, m - Math.min(w, 2), m + Math.min(w, 2), 0, y, 0.5, 0.85 + (3 - w) * 0.04, M.light);
  arched(1.55, 0.1, 5.3, 0.9, 0.12, M.wall); arched(1.2, 0.1, 5.3, 0.98, 0.08, M.dark); bx(c, m - 0.95, m + 0.95, 0.1, 2.9, 1.06, 1.1, M.shop); bx(c, m - 0.25, m + 0.25, 6.75, 7.35, 0.9, 1.08, M.bronze);
  for (const s of [1, -1]) for (const k of [2.7, 3.5]) bx(c, m + s * k - 0.24, m + s * k + 0.24, 1.2, 2.6, 1, 1.05, M.bronze);
  bx(c, m - T, m + T, CAN, CAN + 0.1, 1, 2.6, M.rod); for (let x = m - T; x <= m + T; x += 1.15) bx(c, x - 0.05, x + 0.05, CAN - 0.12, CAN, 0.6, 2.6, M.rod);
  // ---- the sides seen from Nina Street and over the roofs ----
  for (const [a, b] of [[D, E], [E, F], [F, G], [G, H], [H, I], [I, P0]]) { const g = wall(root, a, b); bx(g, 0, g.L, TOP - 0.7, TOP, -0.3, 0, M.wall); bx(g, 0, g.L, TOP, TOP + 0.14, -0.38, 0.1, M.light); if (a === I) continue; const n = Math.max(1, Math.round(g.L / 4.5)); for (let i = 0; i < n; i++) for (const y of a === E || a === D ? [1.2, F2, F3] : [F2 + 0.6, F3]) pane(g, (i + 0.5) * g.L / n, y, 1.1); if (a === D || a === E) top(g); }
  root.userData.lit = M.lit;
  return root;
}
