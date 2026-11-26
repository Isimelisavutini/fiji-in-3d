/*
  Buildings beside the road, built for each site in sites.js by its kind (none yet; add builders to BUILD).

  Built in the site's own coordinates (sites.js): x across the front, +z towards the road, y up from
  the pad. Shared materials and a few dozen simple shapes, so it costs almost nothing to draw.
*/
import * as THREE from '../vendor/three.module.min.js';
import { FRAMES, pathStrip } from '../sites/sites.js';
import { ground } from '../ground/ground.js';

const MAT = {
  plinth: new THREE.MeshStandardMaterial({ color: '#9b958a', roughness: 0.95 }),
  wall: new THREE.MeshStandardMaterial({ color: '#efe8d8', roughness: 0.9 }),
  trim: new THREE.MeshStandardMaterial({ color: '#fbf8f0', roughness: 0.8 }),
  roof: new THREE.MeshStandardMaterial({ color: '#8f3b2c', roughness: 0.7, metalness: 0.15 }),
  glass: new THREE.MeshStandardMaterial({ color: '#2f3d48', roughness: 0.4 }),
  door: new THREE.MeshStandardMaterial({ color: '#6b4a33', roughness: 0.8 }),
  path: new THREE.MeshStandardMaterial({ color: '#b9b5ad', roughness: 1 }),
  drive: new THREE.MeshStandardMaterial({ color: '#4b5059', roughness: 0.9 }),
  kerb: new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.8 }),
  shrub: new THREE.MeshStandardMaterial({ color: '#3f6d34', roughness: 0.95 }),
  bloom: new THREE.MeshStandardMaterial({ color: '#d2443a', roughness: 0.9 })
};

/* a concrete path from the front steps to the road, laid on the (levelled) ground */
function strip(scene, f, from, to, mat, lift) {
  const pts = pathStrip(f, 40, from, to), P = [], I = [];
  pts.forEach(([x, z]) => P.push(x, ground(x, z) + lift, z));
  for (let k = 1; k < pts.length / 2; k++) { const b = (k - 1) * 2; I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.material.side = THREE.DoubleSide; m.receiveShadow = true; scene.add(m);
}
/* the way in from the road: a footpath, or (pathW and drive set on the site) an asphalt driveway with kerbs */
function path(scene, f, s) {
  if (!s.drive) { strip(scene, f, -1.1, 1.1, MAT.path, 0.06); return; }
  const w = s.pathW;
  strip(scene, f, -w, w, MAT.drive, 0.06);
  for (const side of [-1, 1]) strip(scene, f, side * (w - 0.25), side * w, MAT.kerb, 0.08);
}

const BUILD = {};   // kind -> function (group) that builds the model in the site's own coordinates

export function buildSites(scene) {
  for (const { s, f } of FRAMES) {
    const make = BUILD[s.kind]; if (!make) continue;
    const g = new THREE.Group();
    g.position.set(f.x, f.y, f.z);
    g.rotation.y = f.yaw;
    make(g);
    scene.add(g);
    path(scene, f, s);
  }
}
