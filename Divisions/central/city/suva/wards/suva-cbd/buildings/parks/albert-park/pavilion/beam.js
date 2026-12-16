/* a square beam from point a to point b ({x, y, z}), for struts, rails and stringers */
import * as THREE from '../../../../../../../../../../city/shared/three.js';

const up = new THREE.Vector3(0, 1, 0);
export function beam(g, a, b, t, material, t2 = t) {
  const d = new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z), L = d.length();
  const m = new THREE.Mesh(new THREE.BoxGeometry(t, L, t2), material);
  m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  m.quaternion.setFromUnitVectors(up, d.normalize());
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}
