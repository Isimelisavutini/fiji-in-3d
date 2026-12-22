/*
  Street pieces for the Fletcher Road roundabout: black and white kerbs, round and diamond road signs, notice
  boards, wire fences, timber power poles and arched verandas. Plain lettering only, no logos.
*/
import * as THREE from '../../../../../../../../city/shared/three.js';
import { wall, bx, painted, write, sign } from '../../../../../../../../city/shared/facade.js';
import { mat } from '../../../../../../../../city/graphics/materials.js';
import { terrain } from '../../../../../../../../city/world/terrain/heights.js';
import { put, xz } from '../../grounds.js';

const WHITE = '#efeee8', BLACK = '#2a2c2e', STEEL = '#b9bdbf';
export const facing = (dx, dz) => Math.atan2(dx, dz);              // the yaw that turns a model's front (+z) towards (dx, dz)
const cache = new Map(), once = (k, make) => cache.get(k) || cache.set(k, make()).get(k);

/* evenly spaced points along a line; closed joins the end back to the start */
export function walk(P, step, closed = false) {
  const Q = P.map(xz); if (closed) Q.push(Q[0]);
  const total = Q.slice(1).reduce((s, q, i) => s + Math.hypot(q.x - Q[i].x, q.z - Q[i].z), 0), n = Math.max(1, Math.round(total / step)), out = [];
  for (let k = 0, i = 0, done = 0; k <= n; k++) {
    const want = Math.min(total, k * total / n); let L = Math.hypot(Q[i + 1].x - Q[i].x, Q[i + 1].z - Q[i].z);
    while (want > done + L + 1e-6 && i < Q.length - 2) { done += L; i++; L = Math.hypot(Q[i + 1].x - Q[i].x, Q[i + 1].z - Q[i].z); }
    const t = L ? (want - done) / L : 0; out.push({ x: Q[i].x + (Q[i + 1].x - Q[i].x) * t, z: Q[i].z + (Q[i + 1].z - Q[i].z) * t });
  }
  return out;
}
/* boxes laid end to end along a line, each at its own ground height */
export function strip(root, P, { step = 1, closed = false, h = 0.2, up = 0, thick = 0.25, colors = [WHITE, BLACK] } = {}) {
  const Q = walk(P, step, closed);
  for (let i = 0; i + 1 < Q.length; i++) {
    const a = Q[i], b = Q[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), o = new THREE.Mesh(new THREE.BoxGeometry(L + 0.02, h + 0.3, thick), mat(colors[i % colors.length]));
    put(root, o, (a.x + b.x) / 2, (a.z + b.z) / 2, -Math.atan2(b.z - a.z, b.x - a.x), up + h / 2 - 0.15); o.castShadow = true;
  }
  return Q.length - 1;
}
const post = (g, h, r = 0.04, c = STEEL) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8), mat(c)); o.position.y = h / 2; o.castShadow = true; g.add(o); };

const FACES = {
  chevrons: ['#1d5fae', (g, s) => { g.strokeStyle = '#fff'; g.lineWidth = s * 0.075; g.lineJoin = 'miter'; for (const k of [0.3, 0.5, 0.7]) { g.beginPath(); g.moveTo(s * (k + 0.07), s * 0.3); g.lineTo(s * (k - 0.09), s * 0.5); g.lineTo(s * (k + 0.07), s * 0.7); g.stroke(); } }],
  keepLeft: ['#1d5fae', (g, s) => { g.strokeStyle = '#fff'; g.lineWidth = s * 0.1; g.beginPath(); g.moveTo(s * 0.72, s * 0.28); g.lineTo(s * 0.32, s * 0.68); g.moveTo(s * 0.3, s * 0.38); g.lineTo(s * 0.3, s * 0.7); g.lineTo(s * 0.62, s * 0.7); g.stroke(); }],
  hazard: ['#e9b91f', () => {}], stop: ['#c3272b', (g, s) => write(g, 'STOP', s / 2, s * 0.52, s * 0.3, s * 0.8, '#fff')],
  giveWay: ['#f6f5f0', (g, s) => { g.fillStyle = '#c3272b'; g.fillRect(0, 0, s, s); g.fillStyle = '#f6f5f0'; g.beginPath(); g.moveTo(s * 0.17, s * 0.355); g.lineTo(s * 0.83, s * 0.355); g.lineTo(s * 0.5, s * 0.87); g.fill(); write(g, 'GIVE', s / 2, s * 0.44, s * 0.13, s * 0.4, '#222'); write(g, 'WAY', s / 2, s * 0.57, s * 0.13, s * 0.3, '#222'); }]
};
const SIDES = { chevrons: [28, 0], keepLeft: [28, 0], hazard: [4, 0], stop: [8, Math.PI / 8], giveWay: [3, -Math.PI / 2] };
/* a road sign on a post, its face towards (dx, dz) */
export function roadSign(root, kind, x, z, dx, dz, { h = 2.1, r = 0.38 } = {}) {
  const g = new THREE.Group(), [plain, draw] = FACES[kind], [n, a] = SIDES[kind]; post(g, h);
  const back = new THREE.Mesh(new THREE.CircleGeometry(r, n, a + Math.PI), mat('#3b4146')); back.rotation.y = Math.PI; if (n === 3) back.rotation.z = Math.PI; back.position.set(0, h, 0.045); g.add(back);
  const face = new THREE.Mesh(new THREE.CircleGeometry(r, n, a), once(kind, () => painted(256, 256, plain, (c, s) => { c.fillStyle = plain; c.fillRect(0, 0, s, s); draw(c, s); })));
  face.position.set(0, h, 0.06); face.userData.sign = true; face.name = 'sign: ' + kind; g.add(face);
  return put(root, g, x, z, facing(dx, dz));
}
/* a notice board on two posts: lines of plain text */
export function board(root, x, z, dx, dz, { w = 3, h = 1.5, up = 1.4, lines = [], bg = '#f4f3ee', ink = '#25324a' } = {}) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) bx(g, s * (w / 2 - 0.12) - 0.05, s * (w / 2 - 0.12) + 0.05, -0.3, up + h, -0.14, -0.04, mat('#5b6166'));
  bx(g, -w / 2, w / 2, up, up + h, -0.05, 0, mat('#c9ccca'));
  const H = 256, W = Math.round(H * w / h), text = lines.join(' ');
  sign(g, w - 0.08, h - 0.08, 0, up + h / 2, 0.012, painted(W, H, bg, c => { c.fillStyle = bg; c.fillRect(0, 0, W, H); lines.forEach((t, i) => write(c, t, W / 2, H * (i + 0.5) / lines.length, H / lines.length * 0.62, W * 0.9, ink, '700')); }), text || 'blank hoarding');
  return put(root, g, x, z, facing(dx, dz));
}
/* a wire fence: posts, a top rail and thin wires */
export function fence(root, P, { h = 1.5, up = 0, step = 3, color = '#a9aca6', wires = 5 } = {}) {
  const Q = walk(P, step), m = mat(color);
  for (let i = 0; i < Q.length; i++) {
    const a = Q[i], ya = terrain.ground(a.x, a.z) + up, p = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.2, 0.08), m); p.position.set(a.x, ya + h / 2 - 0.1, a.z); p.castShadow = true; root.add(p);
    const b = Q[i + 1]; if (!b) break; const yb = terrain.ground(b.x, b.z) + up;
    for (let k = 1; k <= wires; k++) cable(root, [a.x, ya + h * k / wires, a.z], [b.x, yb + h * k / wires, b.z], k === wires ? 0.025 : 0.01, color);
  }
}
/* a straight bar between two points in the air */
export function cable(root, a, b, r, color) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 4, 1, true), mat(color));
  o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); root.add(o);
}
/* timber power poles with a crossarm, and three sagging wires from each to the next */
export function powerLine(root, P, { h = 9.5 } = {}) {
  const Q = P.map(xz), tops = Q.map((p, i) => {
    const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, g = new THREE.Group();
    post(g, h, 0.15, '#6d5a48'); bx(g, -1.1, 1.1, h - 0.7, h - 0.55, -0.08, 0.08, mat('#5d4b3b')); put(root, g, p.x, p.z, facing(ux, uz));
    const y = terrain.ground(p.x, p.z) + h - 0.45; return [-1, 0, 1].map(k => [p.x + uz * k, y, p.z - ux * k]);
  });
  for (let i = 0; i + 1 < tops.length; i++) for (let k = 0; k < 3; k++) {
    const a = tops[i][k], b = tops[i + 1][k], at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 2.4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    for (let s = 0; s < 6; s++) cable(root, at(s / 6), at((s + 1) / 6), 0.018, '#24272a');
  }
  return Q.length;
}
/* a veranda with round arches in front of the wall a-b: floor at y, h high, n arches, with a railing */
export function arches(root, a, b, y, h, n, { depth = 1.8, color = '#f3f1ea', rail = true, roof = null } = {}) {
  const g = wall(root, xz(a), xz(b)); g.position.y = y; const L = g.L, m = mat(color), bay = L / n, r = bay / 2 - 0.18, s = new THREE.Shape([[0, 0], [L, 0], [L, h], [0, h]].map(p => new THREE.Vector2(...p)));
  for (let i = 0; i < n; i++) { const c = bay * (i + 0.5), top = h - 0.3 - Math.min(r, 0.9), H = new THREE.Path(); H.moveTo(c - r, 0.02); H.lineTo(c + r, 0.02); H.lineTo(c + r, top); H.absellipse(c, top, r, Math.min(r, 0.9), 0, Math.PI, false); H.lineTo(c - r, 0.02); s.holes.push(H); }
  const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 10 }), m); o.position.z = depth - 0.2; o.castShadow = o.receiveShadow = true; g.add(o);
  bx(g, 0, L, -0.2, 0, 0, depth, m);
  if (rail) { bx(g, 0, L, 0.85, 0.95, depth - 0.16, depth - 0.04, m); for (let x = 0.15; x < L; x += 0.3) bx(g, x - 0.04, x + 0.04, 0, 0.85, depth - 0.14, depth - 0.06, m); }
  if (roof) bx(g, -0.4, L + 0.4, h, h + 0.16, -0.2, depth + 0.4, mat(roof));
  return g;
}
