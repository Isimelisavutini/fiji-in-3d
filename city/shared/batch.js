/*
  Merge many still models into a few big meshes, one per material, so thousands of buildings and trees
  draw in a few dozen calls. Moving things (people, vehicles) are left out and stay separate.
*/
import * as THREE from './three.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

export function batch(root, name = 'batched') {
  root.updateMatrixWorld(true);
  const byMat = new Map();
  root.traverse(o => {
    if (!o.isMesh) return;
    let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    geo.applyMatrix4(o.matrixWorld);
    const list = byMat.get(o.material) || [];
    list.push(geo); byMat.set(o.material, list);
  });
  const out = new THREE.Group(); out.name = name;
  for (const [material, geos] of byMat) {
    const merged = mergeGeometries(geos, false);
    geos.forEach(x => x.dispose());
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = mesh.receiveShadow = true;
    out.add(mesh);
  }
  return out;
}
