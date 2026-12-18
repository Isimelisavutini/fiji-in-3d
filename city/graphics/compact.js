/*
  Cut the number of draw calls for a moving model (a person or a vehicle) without stopping its parts
  from moving: inside each group, the meshes that sit directly in it are merged by material, while
  child groups (arms, legs) and meshes marked userData.keep (spinning wheels) are left alone.
*/
import * as THREE from '../shared/three.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

export function compact(root) {
  const groups = [];
  root.traverse(o => { if (o.isGroup || o === root) groups.push(o); });
  for (const g of groups) {
    const byMat = new Map();
    for (const c of g.children.slice()) {
      if (!c.isMesh || c.userData.keep || c.children.length) continue;
      c.updateMatrix();
      let geo = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
      for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
      geo.applyMatrix4(c.matrix);
      (byMat.get(c.material) || byMat.set(c.material, []).get(c.material)).push(geo);
      g.remove(c);
    }
    for (const [material, geos] of byMat) {
      const m = new THREE.Mesh(mergeGeometries(geos), material); m.castShadow = m.receiveShadow = true; g.add(m);
    }
  }
  return root;
}
