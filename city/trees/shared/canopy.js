/*
  Pieces shared by the trees: a trunk that can lean, and a canopy made of overlapping leaf clumps.
  Each tree variety in its own folder chooses the shapes and colours.
*/
import * as THREE from '../../shared/three.js';
import { mat } from '../../graphics/materials.js';

/* a tapering trunk from (0, 0, 0) up h metres, leaning lx, lz metres at the top; returns the top point */
export function trunk(g, h, r0, r1, colour, lx = 0, lz = 0, seg = 8) {
  const geo = new THREE.CylinderGeometry(r1, r0, h, seg);
  geo.translate(0, h / 2, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const t = pos.getY(i) / h; pos.setX(i, pos.getX(i) + lx * t * t); pos.setZ(i, pos.getZ(i) + lz * t * t); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat(colour)); m.castShadow = m.receiveShadow = true; g.add(m);
  return new THREE.Vector3(lx, h, lz);
}

/* a leaf clump: a lumpy sphere so canopies do not look like perfect balls */
export function clump(g, r, colour, x, y, z, sy = 0.8, rnd = Math.random) {
  const geo = new THREE.IcosahedronGeometry(r, 1);
  const pos = geo.attributes.position;
  // the same corner appears in several triangles: give each corner one bump so the clump has no cracks
  const bumps = new Map();
  for (let i = 0; i < pos.count; i++) {
    const key = pos.getX(i).toFixed(3) + ',' + pos.getY(i).toFixed(3) + ',' + pos.getZ(i).toFixed(3);
    let f = bumps.get(key); if (f === undefined) bumps.set(key, f = 0.85 + rnd() * 0.3);
    pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f * sy, pos.getZ(i) * f);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat(colour)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m);
  return m;
}

/* a branch: a thin cylinder from point a to point b */
export function branch(g, a, b, r, colour) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const geo = new THREE.CylinderGeometry(r * 0.7, r, len, 6); geo.translate(0, len / 2, 0);
  const m = new THREE.Mesh(geo, mat(colour)); m.position.copy(a);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.castShadow = true; g.add(m);
  return m;
}
