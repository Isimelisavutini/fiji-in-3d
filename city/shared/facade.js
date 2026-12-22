/*
  Building street fronts wall by wall. Go round a building anticlockwise on the map (north side heading
  west, west side heading south): then each wall's frame has x along it and +z pointing out to the street.
*/
import * as THREE from './three.js';

/* a frame for the wall from a to b ({x, z}); .L is its length */
export function wall(root, a, b) {
  const g = new THREE.Group(); g.position.set(a.x, 0, a.z); g.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
  g.L = Math.hypot(b.x - a.x, b.z - a.z); root.add(g); return g;
}
/* a box between two corners */
export function bx(g, x0, x1, y0, y1, z0, z1, m) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
  o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; g.add(o); return o;
}
/* the same section run along a line of points, z0 to z1 out from it: straight walls and round corners alike */
export function run(root, P, y0, y1, z0, z1, m) {
  for (let i = 0; i + 1 < P.length; i++) { const g = wall(root, P[i], P[i + 1]), e = P.length > 2 ? Math.max(0, z1) * 0.09 : 0; bx(g, -e, g.L + e, y0, y1, z0, z1, m); }
}
/* a quarter turn (or part of one) as points: centre c, radius r, from angle a0 to a1 measured from north towards west */
export function arc(c, r, a0, a1, n = 12) { return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return { x: c.x - r * Math.sin(a), z: c.z - r * Math.cos(a) }; }); }
/* an outline filled from y0 to y1 */
export function fill(root, P, y0, y1, m) {
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(p.x, -p.z))), { depth: y1 - y0, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2); geo.translate(0, y0, 0); const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; root.add(o); return o;
}

/* a canvas drawing as a material; a plain colour where there is no browser (tests) */
export function painted(w, h, plain, draw, more = {}) {
  if (typeof document === 'undefined') return new THREE.MeshStandardMaterial({ color: plain });
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, ...more });
}
/* one line of text centred at (x, y), fitted to `width` */
export function write(g, text, x, y, size, width, color, font = '800') {
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${font} ${size}px Poppins, Arial, system-ui, sans-serif`;
  const k = Math.min(1, width / g.measureText(text).width); g.save(); g.translate(x, y); g.scale(k, 1); g.fillText(text, 0, 0); g.restore();
}
/* a flat sign on a wall frame */
export function sign(g, w, h, x, y, z, m, name) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.userData.sign = true; o.name = 'sign: ' + name; g.add(o); return o; }
/* a sign wrapped round a line of points, `out` metres in front of it */
export function wrapSign(root, P, y0, y1, out, m, name) {
  const pos = [], uv = [], run = [0]; for (let i = 1; i < P.length; i++) run.push(run[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z));
  const N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.z - a.z); return { x: p.x - (b.z - a.z) / L * out, z: p.z + (b.x - a.x) / L * out }; });
  for (let i = 0; i + 1 < P.length; i++) { const a = N[i], b = N[i + 1], u = run[i] / run[run.length - 1], v = run[i + 1] / run[run.length - 1]; for (const [p, y, s, t] of [[a, y0, u, 0], [b, y0, v, 0], [b, y1, v, 1], [a, y0, u, 0], [b, y1, v, 1], [a, y1, u, 1]]) { pos.push(p.x, y, p.z); uv.push(s, t); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
  const o = new THREE.Mesh(geo, m); o.userData.sign = true; o.name = 'sign: ' + name; root.add(o); return o;
}
