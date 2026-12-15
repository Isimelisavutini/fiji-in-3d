/*
  Fiji Ridge 001: Curved rear fascia, wrap-around LED tail lights, rear bumper and plate.
  From the user's FIJI RIDGE 001 page, unchanged apart from being wrapped in a function.
*/
import * as THREE from '../../shared/three.js';

export function addRear(k) {
  const { chassisGroup, glossBlackPillarMat, ledBarMat, matteBlackTrimMat, plateMat, tailRedLedMat } = k;

  // --- 5.4 Curved Rear Fascia, Wrap-Around LED Taillights & Curved Rear Bumper ---
  const rearGroup = new THREE.Group();
  chassisGroup.add(rearGroup);

  const getRearSweepX = (z, baseCenterX, sweepAmount = 0.22) => {
    const zn = Math.min(Math.abs(z) / 0.94, 1.0);
    return baseCenterX - Math.pow(zn, 2.1) * sweepAmount;
  };

  const rearLedPoints = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const z = -0.88 + t * 1.76;
    const x = getRearSweepX(z, 2.13, 0.22);
    rearLedPoints.push(new THREE.Vector3(x, 1.24, z));
  }
  const rearLedCurve = new THREE.CatmullRomCurve3(rearLedPoints);
  const rearBarHousing = new THREE.Mesh(new THREE.TubeGeometry(rearLedCurve, 26, 0.042, 10, false), glossBlackPillarMat);
  rearGroup.add(rearBarHousing);

  const rearStripPoints = rearLedPoints.map(p => new THREE.Vector3(p.x + 0.026, p.y, p.z));
  const rearCenterLedStrip = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rearStripPoints), 26, 0.018, 8, false),
    tailRedLedMat
  );
  rearGroup.add(rearCenterLedStrip);

  [-0.72, 0.72].forEach(rz => {
    const rx = getRearSweepX(rz, 2.13, 0.22);
    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.068, 0.30), tailRedLedMat);
    tailLight.position.set(rx, 1.24, rz);
    tailLight.rotation.y = rz > 0 ? -0.22 : 0.22;
    rearGroup.add(tailLight);

    const reverseLed = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.15), ledBarMat);
    reverseLed.position.set(rx + 0.015, 1.195, rz);
    reverseLed.rotation.y = rz > 0 ? -0.22 : 0.22;
    rearGroup.add(reverseLed);
  });

  const rearBumperGeo = new THREE.BoxGeometry(0.30, 0.28, 1.96, 8, 4, 24);
  const rbPos = rearBumperGeo.attributes.position;
  for (let i = 0; i < rbPos.count; i++) {
    let x = rbPos.getX(i);
    const z = rbPos.getZ(i);
    const zn = Math.abs(z) / 0.98;
    x -= Math.pow(zn, 2.0) * 0.24;
    rbPos.setX(i, x);
  }
  rearBumperGeo.computeVertexNormals();
  const rearBumper = new THREE.Mesh(rearBumperGeo, matteBlackTrimMat);
  rearBumper.position.set(2.12, 0.66, 0);
  rearBumper.castShadow = true;
  rearGroup.add(rearBumper);

  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.48), plateMat);
  rearPlate.position.set(2.16, 0.94, 0);
  rearGroup.add(rearPlate);

  return {};
}
