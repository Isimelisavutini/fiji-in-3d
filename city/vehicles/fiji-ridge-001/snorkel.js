/*
  Fiji Ridge 001: Raised air snorkel on the A-pillar.
  From the user's FIJI RIDGE 001 page, unchanged apart from being wrapped in a function.
*/
import * as THREE from '../../shared/three.js';
import { createRoundedBox } from './shapes.js';

export function addSnorkel(k) {
  const { chassisGroup, matteBlackTrimMat } = k;

  // --- 5.7 Passenger-Side Raised Air Snorkel (Right A-Pillar, -Z side) ---
  const snorkelGroup = new THREE.Group();
  chassisGroup.add(snorkelGroup);

  const snorkelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.05, 1.24, -0.96),
    new THREE.Vector3(-0.84, 1.38, -0.88),
    new THREE.Vector3(-0.56, 1.70, -0.81),
    new THREE.Vector3(-0.24, 2.01, -0.78)
  ]);
  const snorkelTube = new THREE.Mesh(new THREE.TubeGeometry(snorkelCurve, 20, 0.048, 12, false), matteBlackTrimMat);
  snorkelTube.castShadow = true;
  snorkelGroup.add(snorkelTube);

  const snorkelHead = new THREE.Mesh(createRoundedBox(0.18, 0.13, 0.12, 0.02, 2), matteBlackTrimMat);
  snorkelHead.position.set(-0.30, 2.06, -0.78);
  snorkelHead.castShadow = true;
  snorkelGroup.add(snorkelHead);

  return {};
}
