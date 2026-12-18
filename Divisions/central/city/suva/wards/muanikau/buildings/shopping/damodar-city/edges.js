/*
  Damodar City: helpers for walls built along the real outline. edges(P) lists each wall of an outline
  with its length, direction and outward normal; strip() puts a thin panel along part of a wall.
  Shared by the facade, cinema and roof files in this folder.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { box } from '../../../../../../../../../city/shared/parts.js';
import { mat } from '../../../../../../../../../city/graphics/materials.js';
import { offsetOutline } from '../../../../../../../../../city/shared/outline.js';

export const area = P => { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j].x * P[i].z - P[i].x * P[j].z; return s / 2; };

/* the walls of outline P: { i, a, b, L, d (unit along), o (unit outward) } */
export function edges(P) {
  const sg = area(P) > 0 ? 1 : -1;
  return P.map((a, i) => {
    const b = P[(i + 1) % P.length], L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return { i, a, b, L, d: { x: (b.x - a.x) / L, z: (b.z - a.z) / L }, o: { x: sg * (b.z - a.z) / L, z: -sg * (b.x - a.x) / L } };
  });
}

/* a panel along wall e from t0 to t1 metres (measured from e.a), off metres out from the wall,
   bottom at y, h tall, t thick */
export function strip(g, e, t0, t1, off, y, h, t, color) {
  const len = t1 - t0; if (len <= 0.05) return null;
  const tm = (t0 + t1) / 2;
  const m = box(g, len, h, t, color, e.a.x + e.d.x * tm + e.o.x * off, y, e.a.z + e.d.z * tm + e.o.z * off);
  m.rotation.y = Math.atan2(e.o.x, e.o.z);
  return m;
}

/* a point on wall e, t metres along and off metres out */
export const at = (e, t, off = 0) => ({ x: e.a.x + e.d.x * t + e.o.x * off, z: e.a.z + e.d.z * t + e.o.z * off });

/* a band round outline P: the outline grown by out, less the outline shrunk by inn */
export function ring(g, P, out, inn, y, h, color) {
  const v = Q => Q.map(p => new THREE.Vector2(p.x, -p.z));
  const s = new THREE.Shape(v(offsetOutline(P, out))); s.holes.push(new THREE.Path(v(offsetOutline(P, -inn))));
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0);
  const m = new THREE.Mesh(geo, typeof color === 'string' ? mat(color) : color); m.castShadow = m.receiveShadow = true; g.add(m); return m;
}

/* evenly spaced positions from t0 to t1, about step apart, ends included */
export function spaced(t0, t1, step) {
  const n = Math.max(1, Math.round((t1 - t0) / step)), out = [];
  for (let k = 0; k <= n; k++) out.push(t0 + (t1 - t0) * k / n);
  return out;
}

/* a round tube from point p to point q ({x,y,z}), r thick */
export function tube(g, p, q, r, material) {
  const a = new THREE.Vector3(p.x, p.y, p.z), b = new THREE.Vector3(q.x, q.y, q.z), L = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 8), material);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  m.castShadow = true; g.add(m); return m;
}
