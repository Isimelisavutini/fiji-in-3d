/*
  Fiji Ridge 001: Wheel arches, coilover suspension, battery tray and the underglow lights.
  From the user's FIJI RIDGE 001 page, unchanged apart from being wrapped in a function.
*/
import * as THREE from '../../shared/three.js';
import { createRoundedBox } from './shapes.js';

export function addArches(k) {
  const { bodyGroup, brushedGoldMat, cabinGroup, glossBlackPillarMat, matteBlackTrimMat, roofLedEmitterMat, satinBlackMetalMat, silverSkidMat, underglowLedMats } = k;

  // --- 5.5 Wheel Arches, Heavy-Duty Coilover Suspensors, Battery Tray & Multi-Color Underglow ---
  const wheelCoords = [
    { x: -1.36, z: 0.94, isFront: true, isLeft: true },
    { x: -1.36, z: -0.94, isFront: true, isLeft: false },
    { x: 1.34, z: 0.94, isFront: false, isLeft: true },
    { x: 1.34, z: -0.94, isFront: false, isLeft: false }
  ];

  wheelCoords.forEach(wp => {
    const archShape = new THREE.Shape();
    archShape.absarc(0, 0, 0.62, 0.04, Math.PI - 0.04, false);
    archShape.absarc(0, 0, 0.52, Math.PI - 0.04, 0.04, true);
    const archGeo = new THREE.ExtrudeGeometry(archShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2
    });
    const archMesh = new THREE.Mesh(archGeo, matteBlackTrimMat);
    archMesh.position.set(wp.x, 0.56, wp.isLeft ? 0.92 : -1.06);
    archMesh.castShadow = true;
    bodyGroup.add(archMesh);

    if (wp.isFront) {
      const markerMat = new THREE.MeshStandardMaterial({
        color: 0xffaa22,
        emissive: 0xff8800,
        emissiveIntensity: 1.8
      });
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.025), markerMat);
      marker.position.set(wp.x - 0.18, 1.13, wp.isLeft ? 1.07 : -1.07);
      bodyGroup.add(marker);
    }

    const suspensorGroup = new THREE.Group();
    const sSign = wp.isLeft ? 1 : -1;

    const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.44), satinBlackMetalMat);
    lowerArm.position.set(wp.x, 0.40, sSign * 0.58);
    lowerArm.rotation.x = sSign * -0.18;
    suspensorGroup.add(lowerArm);

    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.36), satinBlackMetalMat);
    upperArm.position.set(wp.x, 0.64, sSign * 0.56);
    upperArm.rotation.x = sSign * -0.14;
    suspensorGroup.add(upperArm);

    const axleShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.48, 10), silverSkidMat);
    axleShaft.rotation.x = Math.PI / 2;
    axleShaft.position.set(wp.x, 0.46, sSign * 0.58);
    suspensorGroup.add(axleShaft);

    const strutAssembly = new THREE.Group();
    const shockPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.62, 12), silverSkidMat);
    strutAssembly.add(shockPiston);

    const shockBody = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.30, 14), satinBlackMetalMat);
    shockBody.position.y = 0.14;
    strutAssembly.add(shockBody);

    const reservoir = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 14), brushedGoldMat);
    reservoir.position.set(wp.isFront ? 0.075 : -0.075, 0.14, 0);
    strutAssembly.add(reservoir);

    for (let c = 0; c < 8; c++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.015, 8, 18), brushedGoldMat);
      coil.rotation.x = Math.PI / 2 + 0.14;
      coil.position.y = -0.22 + c * 0.062;
      strutAssembly.add(coil);
    }

    const topHat = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.03, 16), satinBlackMetalMat);
    topHat.position.y = 0.28;
    strutAssembly.add(topHat);

    strutAssembly.position.set(wp.x, 0.66, sSign * 0.68);
    strutAssembly.rotation.x = sSign * 0.14;
    suspensorGroup.add(strutAssembly);

    bodyGroup.add(suspensorGroup);
  });

  const batteryTray = new THREE.Mesh(createRoundedBox(2.35, 0.11, 1.48, 0.03, 2), matteBlackTrimMat);
  batteryTray.position.set(0.0, 0.48, 0);
  bodyGroup.add(batteryTray);

  const rockPointLights = [];
  const underglowConfigs = [
    { x: -0.01, z: 0.92, len: 1.82, rotY: 0, idx: 0 },
    { x: -0.01, z: -0.92, len: 1.82, rotY: 0, idx: 1 },
    { x: -1.85, z: 0.0, len: 1.24, rotY: Math.PI / 2, idx: 2 },
    { x: 1.85, z: 0.0, len: 1.24, rotY: Math.PI / 2, idx: 3 }
  ];
  underglowConfigs.forEach(ug => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(ug.len, 0.026, 0.045), underglowLedMats[ug.idx]);
    strip.position.set(ug.x, 0.46, ug.z);
    strip.rotation.y = ug.rotY;
    bodyGroup.add(strip);

    const uLight = new THREE.PointLight(0x38e4ff, 0, 5.8, 1.5);
    uLight.position.set(ug.x, 0.36, ug.z * 1.05);
    bodyGroup.add(uLight);
    rockPointLights.push(uLight);
  });

  [-0.84, 0.84].forEach(dz => {
    const ditchGroup = new THREE.Group();
    ditchGroup.position.set(-0.82, 1.43, dz);
    ditchGroup.rotation.y = dz > 0 ? 0.35 : -0.35;

    const podBody = new THREE.Mesh(createRoundedBox(0.08, 0.07, 0.09, 0.014, 2), satinBlackMetalMat);
    ditchGroup.add(podBody);

    const podLens = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.048), roofLedEmitterMat);
    podLens.rotation.y = -Math.PI / 2;
    podLens.position.x = -0.042;
    ditchGroup.add(podLens);

    cabinGroup.add(ditchGroup);
  });

  const sharkFin = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 4), satinBlackMetalMat);
  sharkFin.position.set(1.62, 2.04, 0);
  sharkFin.rotation.z = -0.35;
  sharkFin.scale.set(1.8, 1, 0.55);
  cabinGroup.add(sharkFin);

  [1, -1].forEach(side => {
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.16), matteBlackTrimMat);
    mirrorArm.position.set(-0.56, 1.38, side * 0.96);
    cabinGroup.add(mirrorArm);

    const mirrorCap = new THREE.Mesh(createRoundedBox(0.18, 0.14, 0.24, 0.04, 2), glossBlackPillarMat);
    mirrorCap.position.set(-0.54, 1.42, side * 1.07);
    mirrorCap.castShadow = true;
    cabinGroup.add(mirrorCap);
  });

  return { rockPointLights, wheelCoords };
}
