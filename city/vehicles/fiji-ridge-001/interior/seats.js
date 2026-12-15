/*
  Fiji Ridge 001: Quilted front captain seats and the rear lounge seats.
  From the user's FIJI RIDGE 001 page, unchanged apart from being wrapped in a function.
*/
import * as THREE from '../../../shared/three.js';
import { createRoundedBox } from '../shapes.js';

export function addSeats(k) {
  const { brushedGoldMat, darkWalnutMat, interiorGroup, interiorLedMat, luxuryBlackLeatherMat, quiltedLeatherMat, woodBrownMat } = k;

  // Helper: Sculpted Plush Pillow-Top Seat Cushion & Ergonomic S-Curve Backrest
  function createPlushCushionGeo(length, height, width) {
    const geo = new THREE.BoxGeometry(length, height, width, 16, 6, 16);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      let y = pos.getY(i);
      const z = pos.getZ(i);
      const xn = x / (length * 0.5);
      const zn = z / (width * 0.5);
      if (y > 0) {
        const ribWave = Math.sin((xn + 1) * Math.PI * 2.0) * 0.009;
        const bucketDip = -Math.cos(zn * Math.PI * 0.5) * 0.022;
        const bolsterLift = Math.pow(Math.abs(zn), 2.4) * 0.036;
        y += ribWave + bucketDip + bolsterLift;
      }
      const edgeRound = Math.pow(Math.abs(xn), 3.0) * 0.022 + Math.pow(Math.abs(zn), 3.0) * 0.015;
      y -= (y > 0 ? edgeRound : -edgeRound * 0.5);
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function createErgonomicBackrestGeo(thickness, height, width) {
    const geo = new THREE.BoxGeometry(thickness, height, width, 8, 20, 16);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      const y = pos.getY(i);
      let z = pos.getZ(i);
      const yn = (y + height * 0.5) / height;
      const zn = z / (width * 0.5);
      const lumbarCurve = Math.sin(yn * Math.PI) * -0.026 + Math.sin(yn * Math.PI * 2.0) * -0.014;
      const pillowRibs = (x < 0) ? Math.sin(yn * Math.PI * 4.0) * -0.012 : 0;
      const sideHug = Math.pow(Math.abs(zn), 2.2) * -0.048 * Math.sin(yn * Math.PI * 0.85 + 0.15);
      z *= 1.0 - Math.pow(yn, 2.5) * 0.12;
      x += lumbarCurve + pillowRibs + sideHug;
      if (yn > 0.88) {
        const topT = (yn - 0.88) / 0.12;
        x += topT * topT * 0.018;
      }
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  // 8. Ergonomic Reclined Front Executive Captain Seats (Quilted Leather + Walnut + Gold)
  [-0.43, 0.42].forEach(sz => {
    const seatGroup = new THREE.Group();
    seatGroup.position.set(0.08, 1.05, sz);

    const seatBase = new THREE.Mesh(createRoundedBox(0.38, 0.075, 0.40, 0.02, 2), luxuryBlackLeatherMat);
    seatBase.position.set(-0.04, 0.038, 0);
    seatGroup.add(seatBase);

    const adjSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.018, 0.02), brushedGoldMat);
    adjSwitch.position.set(-0.06, 0.08, sz > 0 ? 0.235 : -0.235);
    seatGroup.add(adjSwitch);

    const cushionPivot = new THREE.Group();
    cushionPivot.position.set(-0.06, 0.115, 0);
    cushionPivot.rotation.z = -0.09;

    const cushion = new THREE.Mesh(createPlushCushionGeo(0.46, 0.105, 0.44), quiltedLeatherMat);
    cushionPivot.add(cushion);

    const thighRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.43, 18), quiltedLeatherMat);
    thighRoll.rotation.x = Math.PI / 2;
    thighRoll.position.set(-0.23, -0.005, 0);
    cushionPivot.add(thighRoll);

    [-0.225, 0.225].forEach(bz => {
      const sideShell = new THREE.Mesh(createRoundedBox(0.42, 0.065, 0.028, 0.012, 2), woodBrownMat);
      sideShell.position.set(0.0, -0.015, bz);
      cushionPivot.add(sideShell);
    });
    seatGroup.add(cushionPivot);

    const backPivot = new THREE.Group();
    backPivot.position.set(0.14, 0.13, 0);
    backPivot.rotation.z = -0.24;

    const seatBack = new THREE.Mesh(createErgonomicBackrestGeo(0.115, 0.50, 0.44), quiltedLeatherMat);
    seatBack.position.set(0.0, 0.25, 0);
    backPivot.add(seatBack);

    const backWoodShell = new THREE.Mesh(createRoundedBox(0.036, 0.44, 0.36, 0.018, 2), darkWalnutMat);
    backWoodShell.position.set(0.068, 0.25, 0);
    backPivot.add(backWoodShell);

    const goldShoulder = new THREE.Mesh(createRoundedBox(0.04, 0.022, 0.24, 0.008, 2), brushedGoldMat);
    goldShoulder.position.set(-0.015, 0.47, 0);
    backPivot.add(goldShoulder);

    [-0.055, 0.055].forEach(pz => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.09, 10), brushedGoldMat);
      post.position.set(0.005, 0.525, pz);
      backPivot.add(post);
    });

    const headrest = new THREE.Mesh(createRoundedBox(0.095, 0.145, 0.23, 0.04, 3), quiltedLeatherMat);
    headrest.position.set(-0.01, 0.60, 0);
    headrest.rotation.z = 0.08;
    backPivot.add(headrest);

    const neckPillow = new THREE.Mesh(createRoundedBox(0.058, 0.095, 0.20, 0.028, 3), luxuryBlackLeatherMat);
    neckPillow.position.set(-0.058, 0.56, 0);
    neckPillow.rotation.z = 0.10;
    backPivot.add(neckPillow);

    const pillowStrap = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.016, 0.215), brushedGoldMat);
    pillowStrap.position.set(-0.058, 0.56, 0);
    backPivot.add(pillowStrap);

    seatGroup.add(backPivot);
    interiorGroup.add(seatGroup);
  });

  // 9. Rear First-Class Reclining Executive Lounge Seats (Dual Captain Loungers + Leg Rests)
  [-0.42, 0.42].forEach(rz => {
    const rearSeatGroup = new THREE.Group();
    rearSeatGroup.position.set(0.92, 1.05, rz);

    const rearBase = new THREE.Mesh(createRoundedBox(0.42, 0.075, 0.48, 0.02, 2), luxuryBlackLeatherMat);
    rearBase.position.set(-0.04, 0.038, 0);
    rearSeatGroup.add(rearBase);

    const rCushionPivot = new THREE.Group();
    rCushionPivot.position.set(-0.06, 0.115, 0);
    rCushionPivot.rotation.z = -0.11;

    const rCushion = new THREE.Mesh(createPlushCushionGeo(0.47, 0.115, 0.49), quiltedLeatherMat);
    rCushionPivot.add(rCushion);

    const rThighRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.47, 18), quiltedLeatherMat);
    rThighRoll.rotation.x = Math.PI / 2;
    rThighRoll.position.set(-0.235, -0.004, 0);
    rCushionPivot.add(rThighRoll);
    rearSeatGroup.add(rCushionPivot);

    const ottoman = new THREE.Mesh(createRoundedBox(0.18, 0.052, 0.36, 0.022, 2), quiltedLeatherMat);
    ottoman.position.set(-0.33, 0.06, 0);
    ottoman.rotation.z = 0.72;
    rearSeatGroup.add(ottoman);

    const ottomanGold = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.014, 0.32), brushedGoldMat);
    ottomanGold.position.set(-0.38, 0.015, 0);
    rearSeatGroup.add(ottomanGold);

    const rBackPivot = new THREE.Group();
    rBackPivot.position.set(0.14, 0.125, 0);
    rBackPivot.rotation.z = -0.32;

    const rBack = new THREE.Mesh(createErgonomicBackrestGeo(0.125, 0.48, 0.49), quiltedLeatherMat);
    rBack.position.set(0.0, 0.24, 0);
    rBackPivot.add(rBack);

    const rWoodShell = new THREE.Mesh(createRoundedBox(0.036, 0.42, 0.40, 0.018, 2), darkWalnutMat);
    rWoodShell.position.set(0.07, 0.24, 0);
    rBackPivot.add(rWoodShell);

    const rGoldBar = new THREE.Mesh(createRoundedBox(0.04, 0.022, 0.28, 0.008, 2), brushedGoldMat);
    rGoldBar.position.set(-0.015, 0.455, 0);
    rBackPivot.add(rGoldBar);

    [-0.06, 0.06].forEach(pz => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.085, 10), brushedGoldMat);
      post.position.set(0.005, 0.505, pz);
      rBackPivot.add(post);
    });

    const rHeadrest = new THREE.Mesh(createRoundedBox(0.095, 0.145, 0.26, 0.04, 3), quiltedLeatherMat);
    rHeadrest.position.set(-0.01, 0.58, 0);
    rHeadrest.rotation.z = 0.12;
    rBackPivot.add(rHeadrest);

    const rNeckPillow = new THREE.Mesh(createRoundedBox(0.062, 0.10, 0.23, 0.03, 3), luxuryBlackLeatherMat);
    rNeckPillow.position.set(-0.06, 0.54, 0);
    rNeckPillow.rotation.z = 0.14;
    rBackPivot.add(rNeckPillow);

    const rPillowGold = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.016, 0.24), brushedGoldMat);
    rPillowGold.position.set(-0.06, 0.54, 0);
    rBackPivot.add(rPillowGold);

    rearSeatGroup.add(rBackPivot);
    interiorGroup.add(rearSeatGroup);
  });

  const rearCenterConsole = new THREE.Mesh(createRoundedBox(0.56, 0.24, 0.28, 0.035, 2), luxuryBlackLeatherMat);
  rearCenterConsole.position.set(0.92, 1.18, 0);
  interiorGroup.add(rearCenterConsole);

  const rearCenterWoodTop = new THREE.Mesh(createRoundedBox(0.50, 0.026, 0.24, 0.012, 2), woodBrownMat);
  rearCenterWoodTop.position.set(0.90, 1.31, 0);
  interiorGroup.add(rearCenterWoodTop);

  const rearCenterPad = new THREE.Mesh(createRoundedBox(0.24, 0.055, 0.24, 0.022, 2), quiltedLeatherMat);
  rearCenterPad.position.set(1.03, 1.335, 0);
  interiorGroup.add(rearCenterPad);

  [-0.055, 0.055].forEach(rz => {
    const rCup = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.0065, 8, 20), brushedGoldMat);
    rCup.rotation.x = Math.PI / 2;
    rCup.position.set(0.75, 1.328, rz);
    interiorGroup.add(rCup);
  });

  const rearLoungeLed = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.009, 0.295), interiorLedMat);
  rearLoungeLed.position.set(0.90, 1.285, 0);
  interiorGroup.add(rearLoungeLed);

  return {};
}
