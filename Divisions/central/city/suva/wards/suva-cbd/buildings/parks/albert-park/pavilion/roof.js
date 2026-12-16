/*
  The big roof: a dark metal top that rises toward the field, a rounded dark edge along the front
  and ends (the "curved" look in the photos), and a warm timber soffit with battens underneath.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';
import { box } from '../../../../../../../../../../city/shared/parts.js';
import { P } from './palette.js';
import { DIMS, soffitY } from './dims.js';

export function buildRoof(g, { L, D }) {
  const z0 = -D - 0.6, z1 = DIMS.overhang, W = L + DIMS.endOver * 2;
  const y0 = soffitY(z0, D), y1 = soffitY(z1, D), depth = Math.hypot(z1 - z0, y1 - y0);
  const tilt = Math.atan2(y1 - y0, z1 - z0), cz = (z0 + z1) / 2, cy = (y0 + y1) / 2;
  const slab = (h, material, lift) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(W, h, depth), material);
    m.position.set(0, cy + lift, cz); m.rotation.x = -tilt; m.castShadow = m.receiveShadow = true; g.add(m); return m;
  };
  slab(0.08, P.soffit, 0);               // timber lining
  slab(0.55, P.roofTop, 0.34);           // the roof itself
  // battens under the soffit, front to back
  for (let x = -W / 2 + 0.8; x < W / 2; x += 1.6) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, depth), P.batten);
    m.position.set(x, cy - 0.1, cz); m.rotation.x = -tilt; g.add(m);
  }
  // rounded leading edge and ends
  const R = 0.55, edge = new THREE.Mesh(new THREE.CylinderGeometry(R, R, W, 16), P.roofEdge);
  edge.rotation.z = Math.PI / 2; edge.position.set(0, y1 + 0.3, z1); edge.castShadow = true; g.add(edge);
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.8, R * 0.8, depth, 12), P.roofEdge);
    e.rotation.x = Math.PI / 2 - tilt; e.position.set(s * W / 2, cy + 0.3, cz); e.castShadow = true; g.add(e);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(R, 12, 8), P.roofEdge);
    cap.position.set(s * W / 2, y1 + 0.3, z1); g.add(cap);
  }
  // a low parapet band along the back
  box(g, W, 0.9, 0.4, P.roofEdge, 0, y0 + 0.1, z0 + 0.2);
  return { y0, y1, z0, z1, W, tilt, cy, cz, depth };
}
