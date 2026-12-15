/*
  Fiji Ridge 001: Overhead console, sun visors, dome LEDs and cabin lights, mirror, wipers, roof spoiler and antenna.
  From the user's FIJI RIDGE 001 page, unchanged apart from being wrapped in a function.
*/
import * as THREE from '../../../shared/three.js';
import { createRoundedBox } from '../shapes.js';

export function addOverhead(k) {
  const { brushedGoldMat, cabinGroup, interiorGroup, interiorLedMat, luxuryBlackLeatherMat, satinBlackMetalMat, tailRedLedMat } = k;

  // 11. Overhead Luxury Console, Sun Visors, Dome Ambient LEDs & Interior PointLights
  const overheadConsole = new THREE.Mesh(createRoundedBox(0.36, 0.045, 0.24, 0.015, 2), luxuryBlackLeatherMat);
  overheadConsole.position.set(-0.08, 1.86, 0);
  interiorGroup.add(overheadConsole);

  const overheadGoldFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.012, 0.20), brushedGoldMat);
  overheadGoldFrame.position.set(-0.08, 1.836, 0);
  interiorGroup.add(overheadGoldFrame);

  const domeLedBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.010, 0.075), interiorLedMat);
  domeLedBar.position.set(-0.08, 1.832, 0);
  interiorGroup.add(domeLedBar);

  const rearDomeLed = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.010, 0.07), interiorLedMat);
  rearDomeLed.position.set(0.86, 1.855, 0);
  interiorGroup.add(rearDomeLed);

  [-0.42, 0.42].forEach(vz => {
    const visor = new THREE.Mesh(createRoundedBox(0.16, 0.022, 0.38, 0.008, 2), luxuryBlackLeatherMat);
    visor.position.set(-0.24, 1.855, vz);
    visor.rotation.z = -0.22;
    interiorGroup.add(visor);
  });

  const interiorLight = new THREE.PointLight(0xffd27d, 1.45, 4.5, 1.5);
  interiorLight.position.set(0.18, 1.76, 0);
  interiorGroup.add(interiorLight);

  const interiorFootLight = new THREE.PointLight(0xffc966, 0.85, 2.8, 1.6);
  interiorFootLight.position.set(-0.24, 1.24, 0);
  interiorGroup.add(interiorFootLight);

  // Interior Rearview Mirror & Dual Front Windshield Wipers
  const rearViewMirror = new THREE.Mesh(createRoundedBox(0.04, 0.06, 0.22, 0.01, 2), brushedGoldMat);
  rearViewMirror.position.set(-0.52, 1.82, 0);
  cabinGroup.add(rearViewMirror);

  [-0.32, 0.36].forEach(zWiper => {
    const wiperArm = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 0.52), satinBlackMetalMat);
    wiperArm.position.set(-0.92, 1.40, zWiper);
    wiperArm.rotation.y = 0.24;
    wiperArm.rotation.z = -0.45;
    cabinGroup.add(wiperArm);
  });

  // Aerodynamic Rear Roof Spoiler & Shark-Fin Satellite Antenna
  const rearSpoiler = new THREE.Mesh(createRoundedBox(0.32, 0.06, 1.52, 0.025, 2), satinBlackMetalMat);
  rearSpoiler.position.set(1.82, 1.91, 0);
  rearSpoiler.rotation.z = -0.18;
  rearSpoiler.castShadow = true;
  cabinGroup.add(rearSpoiler);

  const thirdBrakeLed = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.022, 0.54), tailRedLedMat);
  thirdBrakeLed.position.set(1.98, 1.895, 0);
  cabinGroup.add(thirdBrakeLed);

  return { interiorFootLight, interiorLight };
}
