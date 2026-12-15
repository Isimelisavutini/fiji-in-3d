/*
  Fiji Ridge 001: Leather and walnut dashboard, gold trim and vents, clock, glovebox, driver cluster, windscreen HUD, centre screen and controls.
  From the user's FIJI RIDGE 001 page, unchanged apart from being wrapped in a function.
*/
import * as THREE from '../../../shared/three.js';
import { createRoundedBox } from '../shapes.js';

export function addDashboard(k) {
  const { brushedGoldMat, clusterScreenMat, darkWalnutMat, glossBlackPillarMat, hudTex, infoScreenMat, interiorGroup, interiorLedMat, luxuryBlackLeatherMat, woodBrownMat } = k;

  // 2. Sculpted Multi-Tier Luxury Dashboard (Obsidian Black Leather + Walnut Wood + Gold)
  const dashGroup = new THREE.Group();
  interiorGroup.add(dashGroup);

  const getDashCurveX = (z) => {
    const zn = Math.min(Math.abs(z) / 0.76, 1.0);
    return Math.pow(zn, 2.0) * 0.11;
  };

  // Sculpted Wrap-Around Upper Stitched Obsidian-Black Leather Dashboard Cowl
  const upperDashGeo = new THREE.BoxGeometry(0.46, 0.10, 1.50, 12, 4, 28);
  const udPos = upperDashGeo.attributes.position;
  for (let i = 0; i < udPos.count; i++) {
    let x = udPos.getX(i);
    let y = udPos.getY(i);
    const z = udPos.getZ(i);
    const zn = Math.abs(z) / 0.75;
    x += getDashCurveX(z);
    const frontFade = THREE.MathUtils.clamp((x + 0.23) / 0.46, 0, 1);
    if (y > 0) {
      y += Math.sin(frontFade * Math.PI) * 0.022;
      const binnacleMask = Math.exp(-Math.pow((z - 0.42) / 0.23, 2)) * frontFade;
      y += binnacleMask * 0.068;
      const centerRise = Math.exp(-Math.pow(z / 0.16, 2)) * frontFade;
      y += centerRise * 0.022;
    }
    if (zn > 0.85 && y > 0) y -= (zn - 0.85) * 0.08;
    udPos.setXYZ(i, x, y, z);
  }
  upperDashGeo.computeVertexNormals();
  const dashUpperPad = new THREE.Mesh(upperDashGeo, luxuryBlackLeatherMat);
  dashUpperPad.position.set(-0.66, 1.44, 0);
  dashGroup.add(dashUpperPad);

  // Sculpted Curved High-Gloss Walnut Wooden-Brown Main Wing Fascia
  const woodWingGeo = new THREE.BoxGeometry(0.14, 0.145, 1.48, 6, 4, 28);
  const wwPos = woodWingGeo.attributes.position;
  for (let i = 0; i < wwPos.count; i++) {
    let x = wwPos.getX(i);
    const y = wwPos.getY(i);
    const z = wwPos.getZ(i);
    x += getDashCurveX(z);
    x += (y > 0 ? -0.022 : 0.018);
    wwPos.setXYZ(i, x, y, z);
  }
  woodWingGeo.computeVertexNormals();
  const dashWoodFascia = new THREE.Mesh(woodWingGeo, woodBrownMat);
  dashWoodFascia.position.set(-0.49, 1.355, 0);
  dashGroup.add(dashWoodFascia);

  // Sculpted Lower Knee Bolster & Recessed Footwell Under-Dash Structure
  const lowerBolsterGeo = new THREE.BoxGeometry(0.28, 0.15, 1.46, 6, 4, 24);
  const lbPos = lowerBolsterGeo.attributes.position;
  for (let i = 0; i < lbPos.count; i++) {
    let x = lbPos.getX(i);
    const y = lbPos.getY(i);
    const z = lbPos.getZ(i);
    x += getDashCurveX(z) * 0.85;
    if (y < 0) x -= 0.06;
    lbPos.setXYZ(i, x, y, z);
  }
  lowerBolsterGeo.computeVertexNormals();
  const dashLowerBody = new THREE.Mesh(lowerBolsterGeo, luxuryBlackLeatherMat);
  dashLowerBody.position.set(-0.57, 1.23, 0);
  dashGroup.add(dashLowerBody);

  // Sweeping Curved Brushed-Gold Trim Ribbons & Recessed Warm Ambient LED Light Pipe
  const buildCurvedDashCurve = (baseX, yPos) => {
    const pts = [];
    for (let i = 0; i <= 18; i++) {
      const z = -0.72 + (i / 18) * 1.44;
      pts.push(new THREE.Vector3(baseX + getDashCurveX(z), yPos, z));
    }
    return new THREE.CatmullRomCurve3(pts);
  };

  const dashGoldUpper = new THREE.Mesh(
    new THREE.TubeGeometry(buildCurvedDashCurve(-0.432, 1.428), 32, 0.006, 8, false),
    brushedGoldMat
  );
  dashGroup.add(dashGoldUpper);

  const dashGoldLower = new THREE.Mesh(
    new THREE.TubeGeometry(buildCurvedDashCurve(-0.402, 1.288), 32, 0.007, 8, false),
    brushedGoldMat
  );
  dashGroup.add(dashGoldLower);

  const dashLedStrip = new THREE.Mesh(
    new THREE.TubeGeometry(buildCurvedDashCurve(-0.406, 1.275), 32, 0.0045, 8, false),
    interiorLedMat
  );
  dashGroup.add(dashLedStrip);

  // Centerpiece Luxury Brushed-Gold Analog Chronometer Clock (Proudly Mounted on Upper Cowl)
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-0.46, 1.505, 0.0);
  const clockPod = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.055, 24), luxuryBlackLeatherMat);
  clockPod.rotation.z = Math.PI / 2;
  clockGroup.add(clockPod);

  const clockBezel = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0055, 10, 28), brushedGoldMat);
  clockBezel.rotation.y = Math.PI / 2;
  clockBezel.position.x = 0.028;
  clockGroup.add(clockBezel);

  const clockDial = new THREE.Mesh(new THREE.CircleGeometry(0.029, 24), luxuryBlackLeatherMat);
  clockDial.rotation.y = Math.PI / 2;
  clockDial.position.x = 0.029;
  clockGroup.add(clockDial);

  for (let h = 0; h < 12; h++) {
    const ha = (h / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.0045, 0.0018), brushedGoldMat);
    tick.position.set(0.0305, Math.sin(ha) * 0.022, Math.cos(ha) * 0.022);
    tick.rotation.x = -ha;
    clockGroup.add(tick);
  }

  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.015, 0.003), brushedGoldMat);
  hourHand.position.set(0.0315, 0.005, -0.004);
  hourHand.rotation.x = 0.65;
  clockGroup.add(hourHand);

  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.021, 0.0025), brushedGoldMat);
  minHand.position.set(0.0325, 0.007, 0.005);
  minHand.rotation.x = -0.55;
  clockGroup.add(minHand);
  dashGroup.add(clockGroup);

  // 4 Jet-Turbine Knurled Brushed-Gold Air Vents Proudly Seated on Walnut Wing Fascia
  [-0.63, -0.24, 0.16, 0.63].forEach(vz => {
    const vx = -0.402 + getDashCurveX(vz);
    const ventGroup = new THREE.Group();
    ventGroup.position.set(vx, 1.355, vz);
    ventGroup.rotation.y = vz > 0.5 ? -0.18 : (vz < -0.5 ? 0.18 : 0);

    const outerGoldRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.007, 10, 24), brushedGoldMat);
    outerGoldRing.rotation.y = Math.PI / 2;
    ventGroup.add(outerGoldRing);

    const innerLedRing = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0022, 8, 24), interiorLedMat);
    innerLedRing.rotation.y = Math.PI / 2;
    innerLedRing.position.x = -0.003;
    ventGroup.add(innerLedRing);

    const ventTunnel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.032, 20), luxuryBlackLeatherMat);
    ventTunnel.rotation.z = Math.PI / 2;
    ventTunnel.position.x = -0.014;
    ventGroup.add(ventTunnel);

    for (let f = 0; f < 6; f++) {
      const vane = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.062, 0.003), brushedGoldMat);
      vane.rotation.x = (f / 6) * Math.PI;
      vane.position.x = -0.001;
      ventGroup.add(vane);
    }
    const centerKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.018, 16), brushedGoldMat);
    centerKnob.rotation.z = Math.PI / 2;
    centerKnob.position.x = 0.005;
    ventGroup.add(centerKnob);

    dashGroup.add(ventGroup);
  });

  // Passenger-Side Recessed Walnut Glovebox with Gold Latch & FIJI 001 Edition Plaque
  const glovebox = new THREE.Mesh(createRoundedBox(0.05, 0.125, 0.44, 0.014, 2), darkWalnutMat);
  glovebox.position.set(-0.44, 1.225, -0.44);
  dashGroup.add(glovebox);

  const gloveHandle = new THREE.Mesh(createRoundedBox(0.018, 0.016, 0.14, 0.005, 2), brushedGoldMat);
  gloveHandle.position.set(-0.412, 1.268, -0.44);
  dashGroup.add(gloveHandle);

  const dashPlaque = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.024, 0.18), brushedGoldMat);
  dashPlaque.position.set(-0.405, 1.355, -0.44);
  dashGroup.add(dashPlaque);

  // 3. Unobstructed 12.3" Driver Digital Instrument Cluster (Cleanly Proud of Binnacle)
  const clusterPivot = new THREE.Group();
  clusterPivot.position.set(-0.445, 1.472, 0.42);
  clusterPivot.rotation.z = 0.14;

  const clusterBackplate = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.132, 0.356), glossBlackPillarMat);
  clusterPivot.add(clusterBackplate);

  // 4-sided brushed-gold outer frame
  const cTopGold = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.006, 0.364), brushedGoldMat);
  cTopGold.position.y = 0.068;
  const cBotGold = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.006, 0.364), brushedGoldMat);
  cBotGold.position.y = -0.068;
  const cLeftGold = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.142, 0.006), brushedGoldMat);
  cLeftGold.position.z = 0.179;
  const cRightGold = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.142, 0.006), brushedGoldMat);
  cRightGold.position.z = -0.179;
  clusterPivot.add(cTopGold, cBotGold, cLeftGold, cRightGold);

  const clusterScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.352, 0.130), clusterScreenMat);
  clusterScreen.position.x = 0.009;
  clusterScreen.rotation.y = Math.PI / 2;
  clusterPivot.add(clusterScreen);
  dashGroup.add(clusterPivot);

  // Translucent Gold Windshield Head-Up Display (HUD) Projection in Driver's Line of Sight
  const hudPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.105),
    new THREE.MeshBasicMaterial({
      map: hudTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  hudPlane.position.set(-0.68, 1.63, 0.42);
  hudPlane.rotation.y = Math.PI / 2;
  dashGroup.add(hudPlane);

  // 4. Unobstructed 14.5" Panoramic Center Touchscreen (Cleanly Proud of Wood Fascia)
  const screenPivot = new THREE.Group();
  screenPivot.position.set(-0.425, 1.435, -0.02);
  screenPivot.rotation.y = 0.13;
  screenPivot.rotation.z = 0.10;

  const screenBackShell = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.194, 0.388), glossBlackPillarMat);
  screenPivot.add(screenBackShell);

  const sTopGold = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.006, 0.396), brushedGoldMat);
  sTopGold.position.y = 0.099;
  const sBotGold = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.006, 0.396), brushedGoldMat);
  sBotGold.position.y = -0.099;
  const sLeftGold = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.204, 0.006), brushedGoldMat);
  sLeftGold.position.z = 0.195;
  const sRightGold = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.204, 0.006), brushedGoldMat);
  sRightGold.position.z = -0.195;
  screenPivot.add(sTopGold, sBotGold, sLeftGold, sRightGold);

  const dashScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.384, 0.190), infoScreenMat);
  dashScreen.position.x = 0.0085;
  dashScreen.rotation.y = Math.PI / 2;
  screenPivot.add(dashScreen);
  dashGroup.add(screenPivot);

  // Illuminated Gold Engine Start/Stop Button
  const startBezel = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0035, 8, 20), brushedGoldMat);
  startBezel.rotation.y = Math.PI / 2;
  startBezel.position.set(-0.415, 1.355, 0.255);
  dashGroup.add(startBezel);

  const startCore = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 16), interiorLedMat);
  startCore.rotation.z = Math.PI / 2;
  startCore.position.set(-0.417, 1.355, 0.255);
  dashGroup.add(startCore);

  // Dual Knurled Gold Climate Control Dials & 6 Brushed-Gold Piano Toggle Keys below Screen
  [-0.12, 0.08].forEach(dz => {
    const climateDial = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.022, 20), brushedGoldMat);
    climateDial.rotation.z = Math.PI / 2;
    climateDial.position.set(-0.40, 1.305, dz);
    dashGroup.add(climateDial);
  });

  for (let k = 0; k < 6; k++) {
    const kz = -0.085 + k * 0.034;
    const pianoKey = new THREE.Mesh(createRoundedBox(0.032, 0.014, 0.024, 0.003, 2), brushedGoldMat);
    pianoKey.position.set(-0.398, 1.305, kz);
    pianoKey.rotation.z = 0.28;
    dashGroup.add(pianoKey);
  }

  return { dashGroup, hudPlane };
}
