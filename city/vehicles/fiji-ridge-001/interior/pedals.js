/*
  Fiji Ridge 001: Gold pedals with black grip pads and footwell LEDs.
  From the user's FIJI RIDGE 001 page, unchanged apart from being wrapped in a function.
*/
import * as THREE from '../../../shared/three.js';
import { createRoundedBox } from '../shapes.js';

export function addPedals(k) {
  const { brushedGoldMat, interiorGroup, interiorLedMat, satinBlackMetalMat } = k;

  // 5. Driver Footwell Pedals (Brushed Gold with Black Grip Pads) & Footwell LEDs
  [-0.10, 0.06].forEach((pz, idx) => {
    const pedalArm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.15, 0.018), satinBlackMetalMat);
    pedalArm.position.set(-0.62, 1.13, 0.42 + pz);
    pedalArm.rotation.z = 0.42;
    interiorGroup.add(pedalArm);

    const pedalPad = new THREE.Mesh(
      createRoundedBox(0.018, idx === 0 ? 0.095 : 0.068, idx === 0 ? 0.048 : 0.082, 0.005, 2),
      brushedGoldMat
    );
    pedalPad.position.set(-0.57, 1.07, 0.42 + pz);
    pedalPad.rotation.z = 0.48;
    interiorGroup.add(pedalPad);
  });

  [-0.42, 0.42].forEach(fz => {
    const footLed = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.009, 0.28), interiorLedMat);
    footLed.position.set(-0.56, 1.16, fz);
    interiorGroup.add(footLed);
  });

  return {};
}
