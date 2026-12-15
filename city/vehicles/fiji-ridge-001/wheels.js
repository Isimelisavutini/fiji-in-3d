/*
  Fiji Ridge 001: Off-road wheels with knobbly all-terrain tyres, beadlock rims and cyan calipers.
  From the user's FIJI RIDGE 001 page, unchanged apart from being wrapped in a function.
*/
import * as THREE from '../../shared/three.js';
import { createRoundedBox } from './shapes.js';

export function addWheels(k) {
  const { caliperMat, gunmetalRimMat, machinedRimMat, rubberTireMat, satinBlackMetalMat, tireSidewallMat, tireTreadMat, vehicleRoot, wheelCoords } = k;

  // --- 5.6 Off-Road Wheels & All-Terrain Knobby Tires ---
  function createBulgedSidewallGeo(innerR, outerR, bulge = 0.036) {
    const geo = new THREE.RingGeometry(innerR, outerR, 48, 6);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const r = Math.hypot(x, y);
      const t = THREE.MathUtils.clamp((r - innerR) / (outerR - innerR), 0, 1);
      pos.setZ(i, Math.sin(t * Math.PI) * bulge);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function createOffRoadWheel(isSpare = false) {
    const wheelGroup = new THREE.Group();
    const outerR = isSpare ? 0.41 : 0.46;
    const width = isSpare ? 0.26 : 0.32;
    const rimR = outerR * 0.565;

    const treadGeo = new THREE.CylinderGeometry(outerR, outerR, width * 0.90, 48, 6, true);
    const tPos = treadGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const x = tPos.getX(i);
      const y = tPos.getY(i);
      const z = tPos.getZ(i);
      const ty = Math.abs(y) / (width * 0.45);
      const crown = 1.0 - Math.pow(ty, 2.2) * 0.058;
      tPos.setX(i, x * crown);
      tPos.setZ(i, z * crown);
    }
    treadGeo.computeVertexNormals();
    treadGeo.rotateX(Math.PI / 2);

    const treadMesh = new THREE.Mesh(treadGeo, tireTreadMat);
    treadMesh.castShadow = true;
    treadMesh.receiveShadow = true;
    wheelGroup.add(treadMesh);

    const sidewallGeo = createBulgedSidewallGeo(rimR * 0.96, outerR * 0.955, 0.036);
    const outerSidewall = new THREE.Mesh(sidewallGeo, tireSidewallMat);
    outerSidewall.position.z = width * 0.43;
    outerSidewall.castShadow = true;
    outerSidewall.receiveShadow = true;
    wheelGroup.add(outerSidewall);

    const innerSidewall = new THREE.Mesh(sidewallGeo, tireSidewallMat);
    innerSidewall.rotation.y = Math.PI;
    innerSidewall.position.z = -width * 0.43;
    innerSidewall.castShadow = true;
    wheelGroup.add(innerSidewall);

    const numShoulderLugs = 24;
    const shoulderLugGeo = createRoundedBox(0.068, 0.034, width * 0.28, 0.008, 2);
    const centerLugGeo = createRoundedBox(0.056, 0.024, width * 0.24, 0.006, 2);

    for (let i = 0; i < numShoulderLugs; i++) {
      const angle = (i / numShoulderLugs) * Math.PI * 2;
      const alt = i % 2 === 0 ? 1 : -1;

      [-1, 1].forEach(side => {
        const lugAngle = angle + (side === 1 ? 0 : Math.PI / numShoulderLugs);
        const lug = new THREE.Mesh(shoulderLugGeo, rubberTireMat);
        const rad = outerR + (i % 2 === 0 ? 0.004 : 0.001);
        lug.position.set(
          Math.cos(lugAngle) * rad,
          Math.sin(lugAngle) * rad,
          side * (width * 0.34)
        );
        lug.rotation.z = lugAngle + Math.PI / 2;
        lug.rotation.y = side * 0.24;
        lug.rotation.x = side * -0.18;
        wheelGroup.add(lug);
      });

      const cLug = new THREE.Mesh(centerLugGeo, rubberTireMat);
      cLug.position.set(
        Math.cos(angle) * (outerR + 0.006),
        Math.sin(angle) * (outerR + 0.006),
        alt * (width * 0.11)
      );
      cLug.rotation.z = angle + Math.PI / 2;
      cLug.rotation.y = alt * -0.28;
      wheelGroup.add(cLug);
    }

    const rimBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(rimR, rimR, width * 0.82, 32),
      gunmetalRimMat
    );
    rimBarrel.rotation.x = Math.PI / 2;
    wheelGroup.add(rimBarrel);

    const innerRecess = new THREE.Mesh(
      new THREE.CylinderGeometry(rimR * 0.88, rimR * 0.88, width * 0.65, 28),
      satinBlackMetalMat
    );
    innerRecess.rotation.x = Math.PI / 2;
    innerRecess.position.z = 0.02;
    wheelGroup.add(innerRecess);

    const rimLip = new THREE.Mesh(
      new THREE.TorusGeometry(rimR * 0.96, 0.024, 12, 32),
      gunmetalRimMat
    );
    rimLip.position.z = width * 0.42;
    wheelGroup.add(rimLip);

    const machinedRing = new THREE.Mesh(
      new THREE.TorusGeometry(rimR * 0.88, 0.008, 8, 32),
      machinedRimMat
    );
    machinedRing.position.z = width * 0.41;
    wheelGroup.add(machinedRing);

    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      const spokeGroup = new THREE.Group();
      spokeGroup.rotation.z = a;

      const stem = new THREE.Mesh(
        createRoundedBox(0.052, rimR * 0.44, 0.042, 0.008, 2),
        gunmetalRimMat
      );
      stem.position.set(0, rimR * 0.36, width * 0.36);
      stem.rotation.x = -0.14;
      spokeGroup.add(stem);

      [-1, 1].forEach(branch => {
        const arm = new THREE.Mesh(
          createRoundedBox(0.036, rimR * 0.38, 0.036, 0.006, 2),
          gunmetalRimMat
        );
        arm.position.set(branch * 0.036, rimR * 0.72, width * 0.39);
        arm.rotation.z = branch * -0.34;
        spokeGroup.add(arm);
      });

      wheelGroup.add(spokeGroup);
    }

    const hubBowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.098, 0.055, 24),
      gunmetalRimMat
    );
    hubBowl.rotation.x = Math.PI / 2;
    hubBowl.position.z = width * 0.35;
    wheelGroup.add(hubBowl);

    const centerCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.046, 0.05, 18),
      satinBlackMetalMat
    );
    centerCap.rotation.x = Math.PI / 2;
    centerCap.position.z = width * 0.38;
    wheelGroup.add(centerCap);

    for (let n = 0; n < 6; n++) {
      const na = (n / 6) * Math.PI * 2 + Math.PI / 6;
      const lugNut = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.011, 0.03, 6),
        machinedRimMat
      );
      lugNut.rotation.x = Math.PI / 2;
      lugNut.position.set(Math.cos(na) * 0.068, Math.sin(na) * 0.068, width * 0.385);
      wheelGroup.add(lugNut);
    }

    const valve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.006, 0.032, 8),
      machinedRimMat
    );
    valve.position.set(0, rimR * 0.83, width * 0.42);
    valve.rotation.x = 0.35;
    wheelGroup.add(valve);

    if (!isSpare) {
      const rotor = new THREE.Mesh(
        new THREE.CylinderGeometry(rimR * 0.76, rimR * 0.76, 0.024, 28),
        machinedRimMat
      );
      rotor.rotation.x = Math.PI / 2;
      rotor.position.z = 0.035;
      wheelGroup.add(rotor);
    }

    return wheelGroup;
  }

  const wheelPivots = [];
  wheelCoords.forEach(wp => {
    const pivot = new THREE.Group();
    pivot.position.set(wp.x, 0.46, wp.z);
    const wheel = createOffRoadWheel(false);
    if (!wp.isLeft) wheel.rotation.y = Math.PI;
    if (wp.isFront) pivot.rotation.y = 0.14;
    pivot.add(wheel);

    const caliper = new THREE.Mesh(
      createRoundedBox(0.11, 0.17, 0.09, 0.02, 2),
      caliperMat
    );
    caliper.position.set(wp.isFront ? 0.15 : -0.15, 0.05, wp.isLeft ? 0.035 : -0.035);
    caliper.rotation.z = wp.isFront ? -0.3 : 0.3;
    pivot.add(caliper);

    vehicleRoot.add(pivot);
    wheelPivots.push({ pivot, wheel, isFront: wp.isFront, isLeft: wp.isLeft });
  });

  return { createOffRoadWheel, wheelPivots };
}
