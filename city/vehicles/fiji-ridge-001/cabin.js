/*
  Fiji Ridge 001: The cabin: roof, curved windscreen and rear hatch glass, pillars and side windows.
  From the user's FIJI RIDGE 001 page, unchanged apart from being wrapped in a function.
*/
import * as THREE from '../../shared/three.js';

export function addCabin(k) {
  const { chassisGroup, glassMat, glossBlackPillarMat, luxuryBlackLeatherMat, tealPaintMat } = k;

  // --- 5.2 Cabin Greenhouse, Curved Rear Hatch & Luxury Wood/Black/Gold Interior ---
  const cabinGroup = new THREE.Group();
  chassisGroup.add(cabinGroup);

  const roofGeo = new THREE.BoxGeometry(2.34, 0.11, 1.56, 20, 4, 16);
  const rfPos = roofGeo.attributes.position;
  for (let i = 0; i < rfPos.count; i++) {
    let x = rfPos.getX(i);
    let y = rfPos.getY(i);
    let z = rfPos.getZ(i);
    const zn = Math.abs(z) / 0.78;
    y += Math.cos(zn * Math.PI * 0.5) * 0.035;
    if (x > 0.6) {
      const rt = (x - 0.6) / 0.57;
      y -= rt * rt * 0.06;
      z *= 1.0 - rt * 0.05;
    }
    rfPos.setXYZ(i, x, y, z);
  }
  roofGeo.computeVertexNormals();
  const roofCap = new THREE.Mesh(roofGeo, tealPaintMat);
  roofCap.position.set(0.68, 1.94, 0);
  roofCap.castShadow = true;
  cabinGroup.add(roofCap);

  const headliner = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.04, 1.44), luxuryBlackLeatherMat);
  headliner.position.set(0.66, 1.885, 0);
  cabinGroup.add(headliner);

  const windshieldGlassMat = glassMat.clone();
  windshieldGlassMat.clearcoat = 1.0;
  windshieldGlassMat.clearcoatRoughness = 0.03;
  windshieldGlassMat.side = THREE.DoubleSide;

  const wsGeo = new THREE.PlaneGeometry(1.54, 0.92, 28, 14);
  const wsPos = wsGeo.attributes.position;
  for (let i = 0; i < wsPos.count; i++) {
    const u = wsPos.getX(i);
    const v = wsPos.getY(i);
    const tn = (v + 0.46) / 0.92;
    const zn = u / 0.77;

    const z = u * (1.0 - 0.055 * tn);
    const y = 1.38 + tn * 0.56 + Math.sin(tn * Math.PI) * 0.038;
    const x = -0.98 + tn * 0.66 + (zn * zn) * 0.17 - Math.sin(tn * Math.PI) * 0.055;
    wsPos.setXYZ(i, x, y, z);
  }
  wsGeo.computeVertexNormals();
  const windshield = new THREE.Mesh(wsGeo, windshieldGlassMat);
  cabinGroup.add(windshield);

  const headerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.15, 1.94, -0.73),
    new THREE.Vector3(-0.27, 1.945, -0.38),
    new THREE.Vector3(-0.32, 1.95, 0.0),
    new THREE.Vector3(-0.27, 1.945, 0.38),
    new THREE.Vector3(-0.15, 1.94, 0.73)
  ]);
  const headerTrim = new THREE.Mesh(new THREE.TubeGeometry(headerCurve, 20, 0.036, 8, false), glossBlackPillarMat);
  cabinGroup.add(headerTrim);

  // Curved Panoramic Rear Fastback Hatch Glass
  const rearGlassGeo = new THREE.PlaneGeometry(1.50, 0.74, 24, 12);
  const rgPos = rearGlassGeo.attributes.position;
  for (let i = 0; i < rgPos.count; i++) {
    const u = rgPos.getX(i);
    const v = rgPos.getY(i);
    const tn = (v + 0.37) / 0.74;
    const zn = u / 0.75;

    const z = u * (1.0 - 0.06 * tn);
    const y = 1.34 + tn * 0.56 + Math.sin(tn * Math.PI) * 0.035;
    const x = 2.08 - tn * 0.34 - (zn * zn) * 0.18 + Math.sin(tn * Math.PI) * 0.05;
    rgPos.setXYZ(i, x, y, z);
  }
  rearGlassGeo.computeVertexNormals();
  const rearHatchGlass = new THREE.Mesh(rearGlassGeo, windshieldGlassMat);
  cabinGroup.add(rearHatchGlass);

  [-1, 1].forEach(side => {
    const pillarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.81, 1.38, side * 0.77),
      new THREE.Vector3(-0.54, 1.695, side * 0.75),
      new THREE.Vector3(-0.15, 1.94, side * 0.73)
    ]);
    const aPillar = new THREE.Mesh(new THREE.TubeGeometry(pillarCurve, 18, 0.044, 10, false), glossBlackPillarMat);
    aPillar.castShadow = true;
    cabinGroup.add(aPillar);

    const dPillarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.94, 1.34, side * 0.78),
      new THREE.Vector3(1.88, 1.64, side * 0.75),
      new THREE.Vector3(1.66, 1.90, side * 0.72)
    ]);
    const dPillar = new THREE.Mesh(new THREE.TubeGeometry(dPillarCurve, 18, 0.056, 10, false), glossBlackPillarMat);
    dPillar.castShadow = true;
    cabinGroup.add(dPillar);

    const upperRailTrim = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.055, 0.045), glossBlackPillarMat);
    upperRailTrim.position.set(0.75, 1.92, side * 0.74);
    cabinGroup.add(upperRailTrim);
  });

  [1, -1].forEach(side => {
    const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 0.50), glassMat);
    sideGlass.position.set(0.68, 1.63, side * 0.775);
    if (side === -1) sideGlass.rotation.y = Math.PI;
    cabinGroup.add(sideGlass);

    [0.24, 1.18].forEach(px => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.56, 0.035), glossBlackPillarMat);
      pillar.position.set(px, 1.63, side * 0.77);
      cabinGroup.add(pillar);
    });
  });

  // =========================================================================
  // BESPOKE LUXURY INTERIOR (WOODEN BROWN, BLACK & GOLD ONLY + AMBIENT LEDs)
  // =========================================================================
  const interiorGroup = new THREE.Group();
  cabinGroup.add(interiorGroup);

  return { cabinGroup, interiorGroup };
}
