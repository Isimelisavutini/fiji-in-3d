/*
  The Chands Clothing building on Scott Street, Suva, next to Westpac, from the user's street photos (Dec
  2026): two leaning wings of silver panels, tall at the outside and dropping to the middle, over a long
  flat canopy; a name board with a green cap between them; dark shop windows between orange-red posts.
  The outline is OpenStreetMap's, with the front and the passage side drawn back for the footpaths. Heights,
  the shop's inside and the back are estimates. Names are in plain lettering, without the shop's logos.

  Model frame (1 unit = 1 m): the origin is the Westpac end of the mapped front on Scott Street, +x along it
  towards the post office, +z out to the street. The floor is y = 0.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { wall, bx, fill, painted, write, sign } from '../../../../../../../../../city/shared/facade.js';

const V = (x, z) => ({ x, z }), Z = -1.8, X = 16.5;                  // the front line and the passage side, drawn back
export const OUTLINE = [V(0, Z), V(X, Z), V(X, -48), V(0.5, -48), V(0.5, -37.9), V(2.6, -37.9), V(2.6, -20.2), V(0, -20.2)];
export const meta = { id: 'chands-clothing-building', name: 'Chands Clothing building', storeys: 2, size: [18, 48] };
const CAN = [3.55, 4.35];                                            // the canopy's underside and top

export function build() {
  const root = new THREE.Group(); root.name = meta.name;
  const std = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const M = {
    panel: std('#8b929c', 0.38, { metalness: 0.45, side: THREE.DoubleSide }), joint: std('#434a54', 0.7, { side: THREE.DoubleSide }), glass: std('#38434e', 0.2, { metalness: 0.3, side: THREE.DoubleSide }), wall: std('#b9b5a8'), white: std('#e9e9e6', 0.7),
    navy: std('#27324d', 0.6), green: std('#1f5b4a', 0.6), under: std('#6d737b'), post: std('#c04a26', 0.7), dark: std('#22262b', 0.6), roof: std('#8f9290'), shop: std('#4b5054', 0.25, { metalness: 0.1, emissive: '#ffe2b0', emissiveIntensity: 0 }),
  };
  const back = OUTLINE.map((p, i) => i < 2 ? V(p.x, Z - 1) : p);
  fill(root, back, 0, 7, M.wall);
  fill(root, [V(0.4, -4), V(X - 0.4, -4), V(X - 0.4, -46), V(3, -46), V(3, -19.8), V(0.4, -19.8)], 7, 7.25, M.roof);

  // ---- the shopfront under the canopy ----
  const g = wall(root, V(0, Z), V(X, Z));
  bx(g, 0, X, 0, 0.35, -1, -0.3, M.dark); bx(g, 0, X, 3, CAN[0], -1, -0.3, M.dark);
  for (const [x0, x1] of [[0.4, 3.6], [3.9, 6.6], [7, 9.6], [10, 12.7], [13, 16.1]]) bx(g, x0, x1, 0.35, 3, -1, -0.8, M.shop);
  for (const x of [0.2, 3.75, 12.85, 16.3]) bx(g, x - 0.2, x + 0.2, 0, CAN[0], -1, -0.15, M.wall);
  for (const x of [6.8, 9.8]) bx(g, x - 0.2, x + 0.2, 0, CAN[0], -1, -0.1, M.post);

  // ---- the canopy, with the name along its white edge ----
  bx(g, -0.7, X + 0.7, CAN[0] + 0.1, CAN[1] - 0.15, -1, 2, M.under); bx(g, -0.75, X + 0.75, CAN[0], CAN[1], 2, 2.12, M.white);
  bx(g, -0.8, X + 0.8, CAN[1], CAN[1] + 0.07, -1, 2.18, M.navy); bx(g, -0.8, X + 0.8, CAN[0] - 0.07, CAN[0], 1.9, 2.18, M.navy);
  for (const x of [-0.75, X + 0.7]) bx(g, x, x + 0.05, CAN[0], CAN[1], -0.4, 2.1, M.white);
  bx(g, X + 0.2, X + 0.34, 0, CAN[0], 1.4, 1.54, M.under);
  if (typeof document !== 'undefined') sign(g, 17.6, 0.74, X / 2, (CAN[0] + CAN[1]) / 2, 2.13, painted(2048, 86, '#efefec', (c, w, h) => { c.fillStyle = '#f1f1ee'; c.fillRect(0, 0, w, h); write(c, 'CHANDS CLOTHING WHOLESALERS & DISTRIBUTORS LTD', w / 2, h / 2 + 4, 66, w * 0.86, '#1d2126'); }), 'Chands Clothing canopy');

  // ---- the two leaning wings: corners [x, y, out], bottom outside, top outside, top inside, bottom inside ----
  const wing = P => {
    const v = P.map(p => new THREE.Vector3(...p)), at = (s, t, out = 0) => { const a = v[0].clone().lerp(v[3], s), b = v[1].clone().lerp(v[2], s); return a.lerp(b, t).add(new THREE.Vector3(0, 0, out)); };
    const quad = (a, b, c, d, m) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap(p => p.toArray()), 3)); geo.computeVertexNormals(); const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); };
    const deep = p => new THREE.Vector3(p.x, p.y, -2.4), flip = v[3].x < v[0].x, q = (a, b, c, d, m) => flip ? quad(d, c, b, a, m) : quad(a, b, c, d, m);
    q(v[0], v[3], v[2], v[1], M.joint);
    q(deep(v[0]), v[0], v[1], deep(v[1]), M.panel); q(v[3], deep(v[3]), deep(v[2]), v[2], M.panel); q(v[1], v[2], deep(v[2]), deep(v[1]), M.navy); q(deep(v[3]), deep(v[0]), deep(v[1]), deep(v[2]), M.joint);
    const rows = [0, 0.09, 0.32, 0.66, 1], cols = 5, e = 0.006;
    for (let r = 0; r < 4; r++) for (let c = 0; c < cols; c++) q(at(c / cols + e, rows[r] + e, 0.03), at((c + 1) / cols - e, rows[r] + e, 0.03), at((c + 1) / cols - e, rows[r + 1] - e, 0.03), at(c / cols + e, rows[r + 1] - e, 0.03), r === 1 && c < 3 ? M.glass : M.panel);
    for (let i = 0; i < 10; i++) { const a = at(i / 10, 1, 0.05), b = at((i + 1) / 10, 1, 0.05), o = new THREE.Mesh(new THREE.BoxGeometry(a.distanceTo(b) + 0.02, 0.1, 0.12), M.navy); o.position.copy(a).lerp(b, 0.5); o.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); g.add(o); }
  };
  wing([[1.7, CAN[1], 0.1], [0.2, 9, 1.2], [6.7, 7.6, -0.4], [6.1, CAN[1], -0.2]]);
  wing([[X - 1.7, CAN[1], 0.1], [X - 0.2, 9, 1.2], [X - 6.7, 7.6, -0.4], [X - 6.1, CAN[1], -0.2]]);

  // ---- between them: the pale wall and the name board with its green cap ----
  bx(g, 6, X - 6, CAN[1], 7.3, -2, -1, M.wall);
  { const s = new THREE.Shape(); s.moveTo(-2.7, 0); s.lineTo(2.7, 0); s.lineTo(2.25, 1.15); s.lineTo(1.75, 1.15); s.lineTo(1.75, 1.55); s.lineTo(-1.75, 1.55); s.lineTo(-1.75, 1.15); s.lineTo(-2.25, 1.15); const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: false }), M.white); o.position.set(X / 2, CAN[1] + 0.07, 0.25); o.castShadow = true; g.add(o); }
  bx(g, X / 2 - 2, X / 2 + 2, CAN[1] + 1.62, CAN[1] + 1.92, 0.1, 1.1, M.green); bx(g, X / 2 - 2.05, X / 2 + 2.05, CAN[1] + 1.92, CAN[1] + 1.98, 0.05, 1.15, M.navy);
  if (typeof document !== 'undefined') sign(g, 3.3, 1.3, X / 2, CAN[1] + 0.85, 0.96, painted(512, 202, '#efefec', (c, w, h) => { c.fillStyle = '#f3f3f0'; c.fillRect(0, 0, w, h); write(c, 'CHANDS', w / 2, 62, 88, w - 60, '#1f7a68'); write(c, 'CLOTHING', w / 2, 146, 80, w - 60, '#1d2126'); }), 'Chands Clothing');

  root.userData.glow = [M.shop];
  return root;
}
