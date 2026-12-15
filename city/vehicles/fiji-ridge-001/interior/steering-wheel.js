/*
  Fiji Ridge 001: Walnut, leather and gold steering wheel, column and stalks.
  From the user's FIJI RIDGE 001 page, unchanged apart from being wrapped in a function.
*/
import * as THREE from '../../../shared/three.js';
import { createRoundedBox } from '../shapes.js';

export function addSteeringWheel(k) {
  const { brushedGoldMat, interiorGroup, luxuryBlackLeatherMat, satinBlackMetalMat, woodBrownMat } = k;

  // 7. Properly Extended Luxury Walnut Wood, Black Leather & Brushed Gold Steering Wheel + Stalks
  const steeringColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.056, 0.28, 16), luxuryBlackLeatherMat);
  steeringColumn.rotation.z = Math.PI / 2 + 0.22;
  steeringColumn.position.set(-0.34, 1.375, 0.42);
  interiorGroup.add(steeringColumn);

  [-1, 1].forEach(st => {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.11, 10), satinBlackMetalMat);
    stalk.rotation.x = Math.PI / 2;
    stalk.position.set(-0.27, 1.395, 0.42 + st * 0.08);
    interiorGroup.add(stalk);

    const stalkTip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.018, 10), brushedGoldMat);
    stalkTip.rotation.x = Math.PI / 2;
    stalkTip.position.set(-0.27, 1.395, 0.42 + st * 0.135);
    interiorGroup.add(stalkTip);
  });

  const steeringGroup = new THREE.Group();
  steeringGroup.position.set(-0.21, 1.41, 0.42);
  steeringGroup.rotation.y = Math.PI / 2;
  steeringGroup.rotation.x = -0.24;

  const wheelRimWood = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.0175, 14, 36), woodBrownMat);
  steeringGroup.add(wheelRimWood);

  [-1, 1].forEach(gSide => {
    const grip = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.0195, 12, 14, 1.15), luxuryBlackLeatherMat);
    grip.rotation.z = gSide === 1 ? -0.575 : Math.PI - 0.575;
    steeringGroup.add(grip);
  });

  const topMarker = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.020, 10, 8, 0.14), brushedGoldMat);
  topMarker.rotation.z = Math.PI / 2 - 0.07;
  steeringGroup.add(topMarker);

  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.036, 24), luxuryBlackLeatherMat);
  wheelHub.rotation.x = Math.PI / 2;
  steeringGroup.add(wheelHub);

  const wheelGoldEmblem = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0055, 8, 24), brushedGoldMat);
  wheelGoldEmblem.position.z = 0.02;
  steeringGroup.add(wheelGoldEmblem);

  [-1, 0, 1].forEach(sp => {
    const spoke = new THREE.Mesh(createRoundedBox(0.024, 0.115, 0.018, 0.005, 2), brushedGoldMat);
    spoke.rotation.z = sp === 0 ? Math.PI : sp * (Math.PI / 2.15);
    spoke.position.set(sp === 0 ? 0 : sp * 0.075, sp === 0 ? -0.075 : -0.008, 0);
    steeringGroup.add(spoke);

    if (sp !== 0) {
      const thumbPad = new THREE.Mesh(createRoundedBox(0.036, 0.026, 0.02, 0.004, 2), luxuryBlackLeatherMat);
      thumbPad.position.set(sp * 0.082, -0.006, 0.006);
      steeringGroup.add(thumbPad);

      const paddle = new THREE.Mesh(createRoundedBox(0.020, 0.056, 0.006, 0.002, 2), brushedGoldMat);
      paddle.position.set(sp * 0.084, 0.018, -0.028);
      steeringGroup.add(paddle);
    }
  });
  interiorGroup.add(steeringGroup);

  return { steeringGroup };
}
