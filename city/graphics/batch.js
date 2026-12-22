/*
  Merge many still models into a few big meshes, one per material, so thousands of buildings and trees
  draw in a few dozen calls. Moving things (people, vehicles) are left out and stay separate.
*/
import * as THREE from '../shared/three.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

export function batch(root, name = 'batched') {
  root.updateMatrixWorld(true);
  const byMat = new Map(), signs = [];
  root.traverse(o => {
    if (!o.isMesh) return;
    if (o.userData.sign) { signs.push(o); return; }   // text boards keep their own texture and UVs
    let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    geo.applyMatrix4(o.matrixWorld);
    if (o.matrixWorld.determinant() < 0) flipWinding(geo);   // a mirrored model: keep its faces facing out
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
  for (const o of signs) { const s = o.clone(); o.matrixWorld.decompose(s.position, s.quaternion, s.scale); out.add(s); }
  return out;
}

/* swap the 2nd and 3rd corner of every triangle (non-indexed geometry), so a mirrored shape still faces out */
function flipWinding(geo) {
  for (const k of Object.keys(geo.attributes)) {
    const a = geo.attributes[k], n = a.itemSize, arr = a.array;
    for (let t = 0; t + 2 < a.count; t += 3) for (let c = 0; c < n; c++) {
      const i1 = (t + 1) * n + c, i2 = (t + 2) * n + c, v = arr[i1]; arr[i1] = arr[i2]; arr[i2] = v;
    }
    a.needsUpdate = true;
  }
}
