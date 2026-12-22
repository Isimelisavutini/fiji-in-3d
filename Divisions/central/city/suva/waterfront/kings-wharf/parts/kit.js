/* Shared by the port's parts: its paints, a box given by its two corners, and an upright flat shape. */
import * as THREE from '../../../../../../../city/shared/three.js';

const std = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
export const paints = () => ({
  wall: std('#9b958b'), wallDark: std('#8f887b'), block: std('#a89d89'), cream: std('#d8cba2', 0.75), iron: std('#a8a69e', 0.65, { metalness: 0.15 }), blue: std('#2b4a80', 0.75), lightBlue: std('#5b86ad', 0.75),
  glass: std('#243640', 0.25, { metalness: 0.2 }), dark: std('#1c1e1f', 1), base: std('#8d8980', 0.95), white: std('#e6e6e1', 0.7), steel: std('#a9b0b2', 0.5, { metalness: 0.4 }),
  wire: std('#9aa3a6', 0.6, { transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }), grass: std('#66853f', 1), tarmac: std('#6f6d68', 0.97, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  green: std('#24483a', 0.7), orange: std('#ef5a23', 0.7), yellow: std('#e3b224', 0.7), black: std('#232323', 0.9), craneBlue: std('#28508f', 0.6), red: std('#b9322c', 0.75),
});
export function block(g, x0, x1, y0, y1, z0, z1, m) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
  o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; g.add(o); return o;
}
/* a side view [[z, y], ...] stretched from x0 to x1 */
export function along(g, x0, x1, side, m) {
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(side.map(([z, y]) => new THREE.Vector2(-z, y))), { depth: x1 - x0, bevelEnabled: false });
  geo.rotateY(Math.PI / 2); geo.translate(x0, 0, 0);
  const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o;
}
/* a front view [[x, y], ...] stretched from z0 back to z1 */
export function through(g, z0, z1, front, m) {
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(front.map(([x, y]) => new THREE.Vector2(x, y))), { depth: Math.abs(z1 - z0), bevelEnabled: false });
  geo.translate(0, 0, Math.min(z0, z1));
  const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o;
}
/* a straight bar between two points [x, y, z] */
export function bar(g, a, b, t, m) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = new THREE.Mesh(new THREE.BoxGeometry(t, t, A.distanceTo(B)), m);
  o.position.copy(A).add(B).multiplyScalar(0.5); o.lookAt(B); o.castShadow = true; g.add(o); return o;
}
