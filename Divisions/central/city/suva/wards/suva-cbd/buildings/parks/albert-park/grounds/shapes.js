/* flat world-placed shapes for the grounds (draped onto the hills by seatAll), and polygon clipping */
import * as THREE from '../../../../../../../../../../city/shared/three.js';

export function flat(root, P, y, material) {
  const s = new THREE.Shape(P.map(p => new THREE.Vector2(p.x, -p.z)));
  const geo = new THREE.ShapeGeometry(s); geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0);
  const m = new THREE.Mesh(geo, material); m.receiveShadow = true; root.add(m); return m;
}

/* a rectangle in a frame (centre c, unit axis u along w), as world points */
export function rect(c, u, w, d, du = 0, dv = 0) {
  const v = { x: -u.z, z: u.x }, out = [];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const s = du + a * w / 2, t = dv + b * d / 2;
    out.push({ x: c.x + u.x * s + v.x * t, z: c.z + u.z * s + v.z * t });
  }
  return out;
}

/* clip polygon P to the convex polygon K (Sutherland-Hodgman) */
export function clip(P, K) {
  let area = 0; for (let i = 0; i < K.length; i++) { const a = K[i], b = K[(i + 1) % K.length]; area += a.x * b.z - b.x * a.z; }
  const s = Math.sign(area) || 1, side = (a, b, p) => s * ((b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x)) >= 0;
  let out = P;
  for (let i = 0; i < K.length && out.length; i++) {
    const a = K[i], b = K[(i + 1) % K.length], inp = out; out = [];
    for (let j = 0; j < inp.length; j++) {
      const p = inp[j], q = inp[(j + 1) % inp.length], pi = side(a, b, p), qi = side(a, b, q);
      if (pi) out.push(p);
      if (pi !== qi) {
        const dx = q.x - p.x, dz = q.z - p.z, ex = b.x - a.x, ez = b.z - a.z;
        const t = ((a.x - p.x) * ez - (a.z - p.z) * ex) / (dx * ez - dz * ex);
        out.push({ x: p.x + dx * t, z: p.z + dz * t });
      }
    }
  }
  return out;
}

/* a ring pulled in toward its centre by d metres */
export function shrink(P, d) {
  let cx = 0, cz = 0; for (const p of P) { cx += p.x; cz += p.z; } cx /= P.length; cz /= P.length;
  return P.map(p => { const dx = cx - p.x, dz = cz - p.z, L = Math.hypot(dx, dz) || 1; return { x: p.x + dx / L * d, z: p.z + dz / L * d }; });
}
