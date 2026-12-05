/*
  The office tower that rises out of the MHCC podium (seen behind it from Thomson Street and the
  creek bridge): a slim block of dark blue reflective glass with cut corners (a box with a facet across each corner), about thirteen
  floors above the podium, a stepped crown and a mast.
  tower(w, d, base, floors, tex) is centred on the origin, standing from y = base.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { tiled } from '../../../../../shared/canvas-texture.js';

export const TOWER_FLOOR = 3.6;
const mastMat = new THREE.MeshStandardMaterial({ color: '#9aa3ab', roughness: 0.4, metalness: 0.7 });
const capMat = new THREE.MeshStandardMaterial({ color: '#1d2833', roughness: 0.3, metalness: 0.6 });

/* a block with cut corners: a box with a narrow glass facet across each corner */
function cutBlock(w, d, h, map, colour) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : colour, map, roughness: 0.18, metalness: 0.35 });
  const cut = Math.min(w, d) * 0.12;
  const core = new THREE.Mesh(new THREE.BoxGeometry(w - 2 * cut, h, d), mat);
  const side = new THREE.Mesh(new THREE.BoxGeometry(w, h, d - 2 * cut), mat);
  g.add(core, side);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(cut * Math.SQRT2, h, 0.3), mat);
    f.position.set(sx * (w / 2 - cut / 2), 0, sz * (d / 2 - cut / 2)); f.rotation.y = sx * sz * Math.PI / 4;
    g.add(f);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return g;
}

export function tower(w, d, base, floors, tex) {
  const g = new THREE.Group(); g.name = 'mhcc-tower';
  const h = floors * TOWER_FLOOR;
  const shaft = cutBlock(w, d, h, tiled(tex?.towerGlass, w, h, 1.6, TOWER_FLOOR), '#3d5f85');
  shaft.position.y = base + h / 2; g.add(shaft);
  const crownH = 2 * TOWER_FLOOR;
  const crown = cutBlock(w * 0.72, d * 0.72, crownH, tiled(tex?.towerGlass, w * 0.72, crownH, 1.6, TOWER_FLOOR), '#3d5f85');
  crown.position.y = base + h + crownH / 2; g.add(crown);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.8, d * 0.55), capMat);
  cap.position.y = base + h + crownH + 0.4; g.add(cap);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.3, 11, 6), mastMat);
  mast.position.set(w * 0.12, base + h + crownH + 6, 0); g.add(mast);
  // a dark plinth band where the tower meets the podium roof
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, 1.2, d * 1.04), capMat);
  plinth.position.y = base + 0.6; g.add(plinth);
  return g;
}
