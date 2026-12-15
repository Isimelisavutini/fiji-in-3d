/*
  Fiji Ridge 001: Inner door cards: quilted leather, walnut, gold handles, speakers and LEDs.
  From the user's FIJI RIDGE 001 page, unchanged apart from being wrapped in a function.
*/
import * as THREE from '../../../shared/three.js';
import { createRoundedBox } from '../shapes.js';

export function addDoorCards(k) {
  const { brushedGoldMat, darkWalnutMat, interiorGroup, interiorLedMat, luxuryBlackLeatherMat, quiltedLeatherMat, woodBrownMat } = k;

  // 10. Sculpted Inner Door Cards (Quilted Leather + Walnut Wood + Gold Handles, Speakers & LEDs)
  [-1, 1].forEach(side => {
    const doorCardBase = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.36, 0.035), luxuryBlackLeatherMat);
    doorCardBase.position.set(0.38, 1.22, side * 0.76);
    interiorGroup.add(doorCardBase);

    const doorQuiltInsert = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.18, 0.02), quiltedLeatherMat);
    doorQuiltInsert.position.set(0.38, 1.24, side * 0.742);
    interiorGroup.add(doorQuiltInsert);

    const doorWoodTrim = new THREE.Mesh(createRoundedBox(1.88, 0.075, 0.048, 0.015, 2), woodBrownMat);
    doorWoodTrim.position.set(0.38, 1.34, side * 0.735);
    interiorGroup.add(doorWoodTrim);

    const doorGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.014, 0.018), brushedGoldMat);
    doorGoldTrim.position.set(0.38, 1.382, side * 0.722);
    interiorGroup.add(doorGoldTrim);

    const doorLedStrip = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.010, 0.010), interiorLedMat);
    doorLedStrip.position.set(0.38, 1.298, side * 0.718);
    interiorGroup.add(doorLedStrip);

    [-0.08, 0.72].forEach(dx => {
      const pullHandle = new THREE.Mesh(createRoundedBox(0.18, 0.024, 0.042, 0.008, 2), brushedGoldMat);
      pullHandle.position.set(dx, 1.28, side * 0.71);
      interiorGroup.add(pullHandle);

      const speakerRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.008, 8, 24), brushedGoldMat);
      speakerRing.position.set(dx - 0.14, 1.14, side * 0.732);
      interiorGroup.add(speakerRing);

      const speakerCore = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.01, 20), darkWalnutMat);
      speakerCore.rotation.x = Math.PI / 2;
      speakerCore.position.set(dx - 0.14, 1.14, side * 0.735);
      interiorGroup.add(speakerCore);
    });
  });

  return {};
}
