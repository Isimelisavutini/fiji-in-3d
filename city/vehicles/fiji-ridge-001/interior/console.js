/*
  Fiji Ridge 001: Waterfall centre console in walnut, leather and gold.
  From the user's FIJI RIDGE 001 page, unchanged apart from being wrapped in a function.
*/
import * as THREE from '../../../shared/three.js';
import { createRoundedBox } from '../shapes.js';

export function addConsole(k) {
  const { brushedGoldMat, interiorGroup, interiorLedMat, luxuryBlackLeatherMat, quiltedLeatherMat, woodBrownMat } = k;

  // 6. Flowing Waterfall Center Console (Walnut Wood + Black Leather + Gold Controls)
  const consoleBridge = new THREE.Mesh(createRoundedBox(0.36, 0.14, 0.30, 0.03, 2), luxuryBlackLeatherMat);
  consoleBridge.position.set(-0.32, 1.21, -0.02);
  consoleBridge.rotation.z = -0.34;
  interiorGroup.add(consoleBridge);

  const consoleBridgeWood = new THREE.Mesh(createRoundedBox(0.32, 0.02, 0.24, 0.008, 2), woodBrownMat);
  consoleBridgeWood.position.set(-0.30, 1.275, -0.02);
  consoleBridgeWood.rotation.z = -0.34;
  interiorGroup.add(consoleBridgeWood);

  const consoleBody = new THREE.Mesh(createRoundedBox(1.16, 0.24, 0.31, 0.035, 2), luxuryBlackLeatherMat);
  consoleBody.position.set(0.14, 1.13, -0.02);
  interiorGroup.add(consoleBody);

  const consoleWoodDeck = new THREE.Mesh(createRoundedBox(0.74, 0.026, 0.25, 0.012, 2), woodBrownMat);
  consoleWoodDeck.position.set(-0.02, 1.258, -0.02);
  interiorGroup.add(consoleWoodDeck);

  [-0.145, 0.145].forEach(cz => {
    const cGold = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.014, 0.014), brushedGoldMat);
    cGold.position.set(0.12, 1.256, -0.02 + cz);
    interiorGroup.add(cGold);

    const cLed = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.008, 0.008), interiorLedMat);
    cLed.position.set(0.10, 1.236, -0.02 + cz * 1.04);
    interiorGroup.add(cLed);
  });

  const chargePad = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.012, 0.12), luxuryBlackLeatherMat);
  chargePad.position.set(-0.31, 1.288, -0.02);
  chargePad.rotation.z = -0.34;
  interiorGroup.add(chargePad);

  const phoneBody = new THREE.Mesh(createRoundedBox(0.13, 0.01, 0.068, 0.004, 2), brushedGoldMat);
  phoneBody.position.set(-0.305, 1.298, -0.02);
  phoneBody.rotation.z = -0.34;
  interiorGroup.add(phoneBody);

  const driveDialBase = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.018, 24), luxuryBlackLeatherMat);
  driveDialBase.position.set(-0.12, 1.278, -0.02);
  interiorGroup.add(driveDialBase);

  const driveDial = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.044, 0.036, 24), brushedGoldMat);
  driveDial.position.set(-0.12, 1.302, -0.02);
  interiorGroup.add(driveDial);

  const terrainDial = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.024, 18), brushedGoldMat);
  terrainDial.position.set(-0.12, 1.290, 0.075);
  interiorGroup.add(terrainDial);

  [0.04, 0.17].forEach(cx => {
    const cupWell = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.03, 20), luxuryBlackLeatherMat);
    cupWell.position.set(cx, 1.266, -0.02);
    interiorGroup.add(cupWell);

    const cupRing = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.007, 8, 24), brushedGoldMat);
    cupRing.rotation.x = Math.PI / 2;
    cupRing.position.set(cx, 1.278, -0.02);
    interiorGroup.add(cupRing);
  });

  const centerArmrest = new THREE.Mesh(createRoundedBox(0.42, 0.08, 0.28, 0.025, 2), quiltedLeatherMat);
  centerArmrest.position.set(0.46, 1.30, -0.02);
  interiorGroup.add(centerArmrest);

  const rearConsoleVent = new THREE.Mesh(createRoundedBox(0.025, 0.08, 0.16, 0.008, 2), brushedGoldMat);
  rearConsoleVent.position.set(0.72, 1.21, -0.02);
  interiorGroup.add(rearConsoleVent);

  return {};
}
