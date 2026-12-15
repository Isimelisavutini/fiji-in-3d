/*
  Fiji Ridge 001: Cabin floor, black mats with gold piping and the walnut cargo deck.
  From the user's FIJI RIDGE 001 page, unchanged apart from being wrapped in a function.
*/
import * as THREE from '../../../shared/three.js';

export function addFloor(k) {
  const { brushedGoldMat, interiorGroup, luxuryBlackLeatherMat, quiltedLeatherMat, woodBrownMat } = k;

  // 1. Cabin Floor, Plush Black Floor Mats with Gold Piping & Walnut Cargo Deck
  const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.05, 1.50), luxuryBlackLeatherMat);
  cabinFloor.position.set(0.55, 1.02, 0);
  interiorGroup.add(cabinFloor);

  [
    { x: -0.26, z: 0.42, w: 0.48, d: 0.44 },
    { x: -0.26, z: -0.42, w: 0.48, d: 0.44 },
    { x: 0.56, z: 0.42, w: 0.42, d: 0.44 },
    { x: 0.56, z: -0.42, w: 0.42, d: 0.44 }
  ].forEach(fm => {
    const matBase = new THREE.Mesh(new THREE.BoxGeometry(fm.w, 0.014, fm.d), quiltedLeatherMat);
    matBase.position.set(fm.x, 1.052, fm.z);
    interiorGroup.add(matBase);

    const matTrim = new THREE.Mesh(new THREE.BoxGeometry(fm.w + 0.018, 0.01, fm.d + 0.018), brushedGoldMat);
    matTrim.position.set(fm.x, 1.049, fm.z);
    interiorGroup.add(matTrim);
  });

  const cargoWoodDeck = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.028, 1.34), woodBrownMat);
  cargoWoodDeck.position.set(1.58, 1.11, 0);
  interiorGroup.add(cargoWoodDeck);

  [-0.46, 0.0, 0.46].forEach(gz => {
    const cargoStrip = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.012, 0.024), brushedGoldMat);
    cargoStrip.position.set(1.58, 1.128, gz);
    interiorGroup.add(cargoStrip);
  });

  return {};
}
