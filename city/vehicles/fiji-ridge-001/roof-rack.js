/*
  Fiji Ridge 001: Expedition roof rack, solar panel, spare wheel, recovery board, fuel cans and roof LEDs.
  From the user's FIJI RIDGE 001 page, unchanged apart from being wrapped in a function.
*/
import * as THREE from '../../shared/three.js';
import { createSolarTexture } from './textures.js';
import { createRoundedBox } from './shapes.js';

export function addRoofRack(k) {
  const { amberLedMat, campFloodLedMat, chassisGroup, createOffRoadWheel, matteBlackTrimMat, roofLedEmitterMat, satinBlackMetalMat, tailRedLedMat } = k;

  // --- 5.8 Expedition Roof Rack, Solar Panel, Spare Tire & Teal RotopaX Cans ---
  const roofRackGroup = new THREE.Group();
  roofRackGroup.position.set(0.65, 2.02, 0);
  chassisGroup.add(roofRackGroup);

  [-0.72, 0.72].forEach(rz => {
    const mainRail = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.05, 0.05), satinBlackMetalMat);
    mainRail.position.set(0, 0.06, rz);
    mainRail.castShadow = true;
    roofRackGroup.add(mainRail);

    const upperRail = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.035, 0.035), satinBlackMetalMat);
    upperRail.position.set(0.02, 0.16, rz);
    roofRackGroup.add(upperRail);

    [-1.05, -0.35, 0.35, 1.05].forEach(sx => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.04), satinBlackMetalMat);
      post.position.set(sx, 0.08, rz);
      roofRackGroup.add(post);
    });
  });

  [-1.16, -0.42, 0.38, 1.16].forEach(cx => {
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 1.46), satinBlackMetalMat);
    crossBar.position.set(cx, 0.07, 0);
    roofRackGroup.add(crossBar);
  });

  [-0.64, 0.64].forEach(lz => {
    const pod = new THREE.Mesh(createRoundedBox(0.09, 0.08, 0.11, 0.015, 2), satinBlackMetalMat);
    pod.position.set(-1.18, 0.16, lz);
    roofRackGroup.add(pod);

    const podFace = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.055), roofLedEmitterMat);
    podFace.rotation.y = -Math.PI / 2;
    podFace.position.set(-1.228, 0.16, lz);
    roofRackGroup.add(podFace);
  });

  const roofLedBarHousing = new THREE.Mesh(createRoundedBox(0.09, 0.075, 1.12, 0.018, 2), satinBlackMetalMat);
  roofLedBarHousing.position.set(-1.17, 0.155, 0);
  roofLedBarHousing.castShadow = true;
  roofRackGroup.add(roofLedBarHousing);

  for (let i = 0; i < 14; i++) {
    const cz = -0.49 + (i / 13) * 0.98;
    const ledCell = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.038, 0.052), roofLedEmitterMat);
    ledCell.position.set(-1.212, 0.155, cz);
    roofRackGroup.add(ledCell);
  }

  const campFloodLights = [];
  [-0.75, 0.75].forEach(sz => {
    const floodHousing = new THREE.Mesh(createRoundedBox(0.68, 0.045, 0.04, 0.01, 2), satinBlackMetalMat);
    floodHousing.position.set(-0.22, 0.12, sz);
    roofRackGroup.add(floodHousing);

    const floodStrip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.022, 0.018), campFloodLedMat);
    floodStrip.position.set(-0.22, 0.12, sz + (sz > 0 ? 0.018 : -0.018));
    roofRackGroup.add(floodStrip);

    const cLight = new THREE.PointLight(0xfff2d6, 0, 7.5, 1.5);
    cLight.position.set(-0.22, 0.05, sz * 1.45);
    roofRackGroup.add(cLight);
    campFloodLights.push(cLight);
  });

  [-0.28, 0.0, 0.28].forEach((cz, idx) => {
    const chaseMat = idx === 1 ? tailRedLedMat : amberLedMat;
    const chaseLed = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.22), chaseMat);
    chaseLed.position.set(1.18, 0.12, cz);
    roofRackGroup.add(chaseLed);
  });

  const solarFrame = new THREE.Mesh(createRoundedBox(0.92, 0.04, 1.24, 0.015, 2), satinBlackMetalMat);
  solarFrame.position.set(-0.68, 0.21, 0);
  solarFrame.rotation.z = 0.12;
  solarFrame.castShadow = true;
  roofRackGroup.add(solarFrame);

  const solarSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 1.16),
    new THREE.MeshPhysicalMaterial({
      map: createSolarTexture(),
      metalness: 0.35,
      roughness: 0.12,
      clearcoat: 1.0
    })
  );
  solarSurface.rotation.x = -Math.PI / 2;
  solarSurface.rotation.y = -0.12;
  solarSurface.position.set(-0.68, 0.233, 0);
  roofRackGroup.add(solarSurface);

  const spareWheel = createOffRoadWheel(true);
  spareWheel.rotation.x = Math.PI / 2;
  spareWheel.position.set(0.16, 0.26, 0.06);
  roofRackGroup.add(spareWheel);

  const strapMat = new THREE.MeshStandardMaterial({ color: 0x1e2429, roughness: 0.9 });
  [0, Math.PI / 2].forEach(rot => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.02, 0.055), strapMat);
    strap.position.set(0.16, 0.415, 0.06);
    strap.rotation.y = rot + 0.45;
    roofRackGroup.add(strap);
  });

  const boardMat = new THREE.MeshStandardMaterial({ color: 0x223038, roughness: 0.75 });
  const recoveryBoard = new THREE.Mesh(createRoundedBox(1.05, 0.24, 0.05, 0.015, 2), boardMat);
  recoveryBoard.position.set(0.12, 0.16, -0.76);
  roofRackGroup.add(recoveryBoard);

  const jerryCanMat = new THREE.MeshPhysicalMaterial({
    color: 0x156f82,
    roughness: 0.42,
    metalness: 0.1,
    clearcoat: 0.35
  });
  [-0.32, 0.24].forEach(cz => {
    const canGroup = new THREE.Group();
    const canBody = new THREE.Mesh(createRoundedBox(0.32, 0.44, 0.17, 0.03, 2), jerryCanMat);
    canBody.castShadow = true;
    canGroup.add(canBody);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 12), matteBlackTrimMat);
    cap.position.set(-0.08, 0.24, 0);
    canGroup.add(cap);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.04), jerryCanMat);
    handle.position.set(0.04, 0.24, 0);
    canGroup.add(handle);

    canGroup.position.set(0.84, 0.31, cz);
    roofRackGroup.add(canGroup);
  });

  return { campFloodLights };
}
