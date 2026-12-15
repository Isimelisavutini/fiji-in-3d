/*
  Fiji Ridge 001: Front fascia: full-width LED bar, hex headlights, masi grille, skid plate and headlight beams.
  From the user's FIJI RIDGE 001 page, unchanged apart from being wrapped in a function.
*/
import * as THREE from '../../shared/three.js';
import { createRoundedBox } from './shapes.js';

export function addFront(k) {
  const { amberLedMat, bodyGroup, chassisGroup, glossBlackPillarMat, hexCyanLedMat, ledBarMat, matteBlackTrimMat, plateMat, silverSkidMat, tealGrilleMasiMat } = k;

  // --- 5.3 Front Fascia: Full-Width LED Bar, Hex Headlights, Masi Grille & Skid Plate ---
  const frontGroup = new THREE.Group();
  chassisGroup.add(frontGroup);

  const getFrontSweepX = (z, baseCenterX, sweepAmount = 0.22) => {
    const zn = Math.min(Math.abs(z) / 0.94, 1.0);
    return baseCenterX + Math.pow(zn, 2.1) * sweepAmount;
  };

  const noseGeo = new THREE.PlaneGeometry(1.78, 0.44, 28, 8);
  const nPos = noseGeo.attributes.position;
  for (let i = 0; i < nPos.count; i++) {
    const u = nPos.getX(i);
    const v = nPos.getY(i);
    const yn = (v + 0.22) / 0.44;
    const z = u * (1.0 - 0.03 * yn);
    const y = 1.06 + v;
    const x = getFrontSweepX(z, -2.25, 0.22) + yn * 0.075;
    nPos.setXYZ(i, x, y, z);
  }
  noseGeo.computeVertexNormals();
  const frontNose = new THREE.Mesh(noseGeo, tealGrilleMasiMat);
  frontGroup.add(frontNose);

  const ledCurvePoints = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const z = -0.90 + t * 1.80;
    const x = getFrontSweepX(z, -2.21, 0.23);
    ledCurvePoints.push(new THREE.Vector3(x, 1.28, z));
  }
  const ledCurve = new THREE.CatmullRomCurve3(ledCurvePoints);

  const ledBarHousing = new THREE.Mesh(new THREE.TubeGeometry(ledCurve, 28, 0.038, 10, false), glossBlackPillarMat);
  frontGroup.add(ledBarHousing);

  const ledStripPoints = ledCurvePoints.map(p => new THREE.Vector3(p.x - 0.026, p.y, p.z));
  const ledStripCurve = new THREE.CatmullRomCurve3(ledStripPoints);
  const ledBarStrip = new THREE.Mesh(new THREE.TubeGeometry(ledStripCurve, 28, 0.018, 8, false), ledBarMat);
  frontGroup.add(ledBarStrip);

  [-0.69, 0.69].forEach(hz => {
    const hexGroup = new THREE.Group();
    const hx = getFrontSweepX(hz, -2.24, 0.22) + 0.04;
    hexGroup.position.set(hx, 1.07, hz);
    hexGroup.rotation.y = hz > 0 ? 0.22 : -0.22;

    const outerHex = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.08, 6), glossBlackPillarMat);
    outerHex.rotation.z = Math.PI / 2;
    hexGroup.add(outerHex);

    const hexRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 6, 6), hexCyanLedMat);
    hexRing.rotation.y = Math.PI / 2;
    hexRing.position.x = -0.04;
    hexGroup.add(hexRing);

    const projector = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), ledBarMat);
    projector.position.x = -0.025;
    hexGroup.add(projector);

    frontGroup.add(hexGroup);
  });

  const leftHeadSpot = new THREE.SpotLight(0xdcf7ff, 0, 35, Math.PI * 0.22, 0.45, 1.2);
  leftHeadSpot.position.set(-2.35, 1.08, 0.72);
  leftHeadSpot.target.position.set(-14, 0.2, 1.2);
  frontGroup.add(leftHeadSpot);
  frontGroup.add(leftHeadSpot.target);

  const rightHeadSpot = new THREE.SpotLight(0xdcf7ff, 0, 35, Math.PI * 0.22, 0.45, 1.2);
  rightHeadSpot.position.set(-2.35, 1.08, -0.72);
  rightHeadSpot.target.position.set(-14, 0.2, -1.2);
  frontGroup.add(rightHeadSpot);
  frontGroup.add(rightHeadSpot.target);

  const roofSpotLight = new THREE.SpotLight(0xeefcff, 0, 48, Math.PI * 0.3, 0.5, 1.1);
  roofSpotLight.position.set(-0.6, 2.22, 0);
  roofSpotLight.target.position.set(-16, 0.3, 0);
  frontGroup.add(roofSpotLight);
  frontGroup.add(roofSpotLight.target);

  const beamConeMat = new THREE.MeshBasicMaterial({
    color: 0xbef5ff,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });
  const headBeamGeo = new THREE.ConeGeometry(1.15, 7.5, 20, 1, true);
  headBeamGeo.translate(0, -3.75, 0);
  headBeamGeo.rotateZ(-Math.PI / 2 - 0.1);

  [-0.69, 0.69].forEach(bz => {
    const beam = new THREE.Mesh(headBeamGeo, beamConeMat);
    beam.position.set(getFrontSweepX(bz, -2.26, 0.22), 1.07, bz);
    frontGroup.add(beam);
  });

  const roofBeamGeo = new THREE.ConeGeometry(1.45, 9.0, 20, 1, true);
  roofBeamGeo.translate(0, -4.5, 0);
  roofBeamGeo.rotateZ(-Math.PI / 2 - 0.16);
  [-0.64, 0.64].forEach(bz => {
    const rBeam = new THREE.Mesh(roofBeamGeo, beamConeMat);
    rBeam.position.set(-0.56, 2.18, bz);
    frontGroup.add(rBeam);
  });

  const intakeGeo = new THREE.BoxGeometry(0.10, 0.14, 1.02, 4, 2, 16);
  const inPos = intakeGeo.attributes.position;
  for (let i = 0; i < inPos.count; i++) {
    const z = inPos.getZ(i);
    inPos.setX(i, inPos.getX(i) + Math.pow(Math.abs(z) / 0.94, 2.1) * 0.22);
  }
  intakeGeo.computeVertexNormals();
  const lowerIntake = new THREE.Mesh(intakeGeo, matteBlackTrimMat);
  lowerIntake.position.set(-2.22, 0.82, 0);
  frontGroup.add(lowerIntake);

  [-0.26, 0.0, 0.26].forEach(az => {
    const amberMarker = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.026, 0.085), amberLedMat);
    amberMarker.position.set(getFrontSweepX(az, -2.275, 0.22), 0.85, az);
    amberMarker.rotation.y = az > 0 ? 0.08 : (az < 0 ? -0.08 : 0);
    frontGroup.add(amberMarker);
  });

  const bumperGeo = new THREE.BoxGeometry(0.32, 0.28, 2.00, 10, 4, 24);
  const bPos = bumperGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    let x = bPos.getX(i);
    const y = bPos.getY(i);
    const z = bPos.getZ(i);
    const zn = Math.abs(z) / 1.0;
    x += Math.pow(zn, 2.0) * 0.26;
    if (y < 0) x += 0.04;
    bPos.setXYZ(i, x, y, z);
  }
  bumperGeo.computeVertexNormals();
  const frontBumper = new THREE.Mesh(bumperGeo, matteBlackTrimMat);
  frontBumper.position.set(-2.22, 0.66, 0);
  frontBumper.castShadow = true;
  frontGroup.add(frontBumper);

  [-0.76, 0.76].forEach(fz => {
    const fx = getFrontSweepX(fz, -2.36, 0.26);
    const fog = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.13), ledBarMat);
    fog.position.set(fx, 0.65, fz);
    fog.rotation.y = fz > 0 ? 0.24 : -0.24;
    frontGroup.add(fog);

    const airCurtain = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.055), glossBlackPillarMat);
    airCurtain.position.set(fx + 0.04, 0.67, fz > 0 ? fz + 0.12 : fz - 0.12);
    airCurtain.rotation.y = fz > 0 ? 0.34 : -0.34;
    frontGroup.add(airCurtain);
  });

  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.15, 0.52), plateMat);
  frontPlate.position.set(-2.38, 0.69, 0);
  frontGroup.add(frontPlate);

  const skidGeo = new THREE.BoxGeometry(0.42, 0.16, 1.14, 6, 2, 16);
  const skPos = skidGeo.attributes.position;
  for (let i = 0; i < skPos.count; i++) {
    const z = skPos.getZ(i);
    skPos.setX(i, skPos.getX(i) + Math.pow(Math.abs(z) / 0.8, 2.0) * 0.11);
  }
  skidGeo.computeVertexNormals();
  const skidPlate = new THREE.Mesh(skidGeo, silverSkidMat);
  skidPlate.position.set(-2.16, 0.49, 0);
  skidPlate.rotation.z = 0.46;
  skidPlate.castShadow = true;
  frontGroup.add(skidPlate);

  [-0.36, 0.36].forEach(tz => {
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.017, 10, 18, Math.PI * 1.35), silverSkidMat);
    shackle.position.set(getFrontSweepX(tz, -2.31, 0.20), 0.50, tz);
    shackle.rotation.y = Math.PI / 2;
    shackle.rotation.z = -Math.PI * 0.68;
    frontGroup.add(shackle);
  });

  [1, -1].forEach(side => {
    const rocker = new THREE.Mesh(createRoundedBox(1.86, 0.14, 0.12, 0.03, 2), matteBlackTrimMat);
    rocker.position.set(-0.01, 0.58, side * 0.96);
    rocker.castShadow = true;
    bodyGroup.add(rocker);
  });

  return { beamConeMat, leftHeadSpot, rightHeadSpot, roofSpotLight };
}
