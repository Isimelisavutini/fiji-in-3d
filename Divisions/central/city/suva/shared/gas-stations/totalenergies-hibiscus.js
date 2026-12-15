/*
  Station 1: TotalEnergies Hibiscus (Hibiscus Autoport)
  Corner of Victoria Parade (West, -x) & Loftus Street (South, +z), Suva CBD (-18.14308, 178.42356).

  Exact 3D architectural model with:
    - Concrete forecourt slab (29 m x 29 m) with expansion joints, rounded corner sidewalk curb,
      sloped Victoria Parade & Loftus Street driveway cuts, storm drain grate, directional lane arrows,
      yellow parking bays, and Service Bay concrete apron
    - Main fuel canopy (14.6 m x 11.4 m) with 15 standing-seam roof ribs, parapet lip, crimson
      TotalEnergies fascia, glowing soffit LEDs (emissive only, zero dynamic lights), 6 structural
      columns with numbered 1/2/3 Service Lane signs, 3 concrete islands, 6 multi-grade dispensers
      with looping hoses, yellow safety bollards, and forecourt bins
    - Swapped rear building: TotalEnergies Bonjour Shop on Left Wing (orange awning, glass storefront,
      interior shelving, outdoor ice chest/coolers, rooftop HVAC) and Service Bay on Right Wing
      (SERVICE BAY sign, partially raised ribbed shutter, interior red two-post hydraulic car lift,
      utility bins)
    - Tall TotalEnergies multi-color emblem & FJD/L LED fuel-price totem pylon on Victoria Parade
      plus secondary Loftus Street directional sign
    - Three silver/white sedans, L-shaped corner planters with blooming Fijian hibiscus bushes,
      curved tapered coconut palms (breeze-animated), leafy shade tree, perimeter walls/grille fence,
      and 3 gooseneck streetlamps (emissive only)
*/
import * as THREE from '../../../../../../city/shared/three.js';

export const STATION_1_SITE = {
  id: 'totalenergies-hibiscus',
  x: -1211.5,
  z: 344.5,
  replacedFootprints: [644, 1140],
};

function makeCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext('2d') };
}

function toTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function drawRoundRect(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawTotalEnergiesEmblem(ctx, cx, cy, size) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 100;
  ctx.scale(s, s);

  const grad = ctx.createLinearGradient(-42, 30, 44, -30);
  grad.addColorStop(0.0, '#ed1c24');
  grad.addColorStop(0.28, '#f58220');
  grad.addColorStop(0.52, '#fdb913');
  grad.addColorStop(0.75, '#00a651');
  grad.addColorStop(1.0, '#0072bc');

  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = grad;

  ctx.beginPath();
  ctx.moveTo(-36, -24);
  ctx.lineTo(14, -24);
  ctx.moveTo(-12, -24);
  ctx.lineTo(-12, 22);
  ctx.bezierCurveTo(-12, 38, 12, 38, 22, 24);
  ctx.bezierCurveTo(36, 6, 40, -14, 24, -18);
  ctx.bezierCurveTo(10, -21, 4, -2, 22, 4);
  ctx.bezierCurveTo(34, 8, 42, 3, 44, -2);
  ctx.stroke();

  ctx.restore();
}

function createTotemLogoTexture() {
  const c = makeCanvas(512, 512);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#d1d5db';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 488);

  drawTotalEnergiesEmblem(ctx, 256, 210, 260);

  ctx.fillStyle = '#e11d48';
  ctx.font = '800 54px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TotalEnergies', 256, 415);

  return toTexture(canvas);
}

function createPriceBoardTexture() {
  const c = makeCanvas(512, 640);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#3f3d3a';
  ctx.fillRect(0, 0, 512, 640);

  const rows = [
    { label: 'UNLEADED', price: '2.89', color: '#22c55e' },
    { label: 'DIESEL', price: '2.54', color: '#f59e0b' },
    { label: 'PREMIX', price: '3.05', color: '#ef4444' },
  ];

  rows.forEach((row, idx) => {
    const y = 35 + idx * 195;
    ctx.fillStyle = '#292724';
    drawRoundRect(ctx, 24, y, 464, 170, 14);
    ctx.fill();
    ctx.strokeStyle = '#57534e';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = row.color;
    drawRoundRect(ctx, 42, y + 24, 150, 44, 8);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(row.label, 117, y + 53);

    ctx.fillStyle = '#fef08a';
    ctx.font = '800 84px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(row.price, 462, y + 132);

    ctx.fillStyle = '#a8a29e';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('FJD / L', 44, y + 130);
  });

  return toTexture(canvas);
}

function createCanopyFasciaTexture(text = 'TotalEnergies') {
  const c = makeCanvas(1024, 192);
  if (!c) return null;
  const { canvas, ctx } = c;

  const grad = ctx.createLinearGradient(0, 0, 0, 192);
  grad.addColorStop(0, '#dc2626');
  grad.addColorStop(0.5, '#b91c1c');
  grad.addColorStop(1, '#991b1b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 192);

  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, 12, 1024, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 174, 1024, 8);

  if (text) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 82px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 512, 98);
  }

  return toTexture(canvas);
}

function createBonjourSignTexture() {
  const c = makeCanvas(1024, 256);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#f5f5f4';
  ctx.fillRect(0, 0, 1024, 256);

  ctx.fillStyle = '#dc2626';
  ctx.font = '800 78px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TotalEnergies', 512, 108);

  ctx.fillStyle = '#44403c';
  ctx.font = '700 48px system-ui, -apple-system, sans-serif';
  ctx.fillText('Bonjour Shop', 512, 178);

  ctx.fillStyle = '#ea580c';
  ctx.fillRect(0, 224, 1024, 32);

  return toTexture(canvas);
}

function createServiceBaySignTexture() {
  const c = makeCanvas(768, 192);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 768, 192);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 768, 22);
  ctx.fillRect(0, 170, 768, 22);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 62px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SERVICE BAY', 384, 98);

  return toTexture(canvas);
}

function createColumnSignTexture(numStr) {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 92px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(numStr, 128, 128);

  ctx.font = '700 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('Service Lane', 128, 195);

  return toTexture(canvas);
}

function createArrowTexture(type = 'straight') {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  ctx.clearRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
  ctx.lineWidth = 4;

  ctx.beginPath();
  if (type === 'straight') {
    ctx.moveTo(128, 28);
    ctx.lineTo(186, 98);
    ctx.lineTo(150, 98);
    ctx.lineTo(150, 224);
    ctx.lineTo(106, 224);
    ctx.lineTo(106, 98);
    ctx.lineTo(70, 98);
    ctx.closePath();
  } else {
    ctx.moveTo(100, 224);
    ctx.lineTo(138, 224);
    ctx.quadraticCurveTo(138, 136, 186, 128);
    ctx.lineTo(186, 160);
    ctx.lineTo(234, 108);
    ctx.lineTo(186, 56);
    ctx.lineTo(186, 88);
    ctx.quadraticCurveTo(100, 96, 100, 224);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  return toTexture(canvas);
}

function addArchitecturalEdges(mesh, thresholdAngle = 28, opacity = 0.22) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const lineMat = new THREE.LineBasicMaterial({
    color: 0x334155,
    transparent: true,
    opacity,
  });
  mesh.add(new THREE.LineSegments(edges, lineMat));
}

function createBoxWithEdges(w, h, d, material, edgeOpacity = 0.22) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (edgeOpacity > 0) addArchitecturalEdges(mesh, 25, edgeOpacity);
  return mesh;
}

function createSedanMesh(bodyColorHex = 0xe5e7eb) {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColorHex, roughness: 0.28, metalness: 0.45 });
  const cabinGlassMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.15, metalness: 0.6 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.3, metalness: 0.7 });
  const headlightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef9c3, emissiveIntensity: 0.25 });
  const taillightMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.35 });

  const chassis = createBoxWithEdges(1.78, 0.56, 4.15, bodyMat, 0.18);
  chassis.position.y = 0.48;
  car.add(chassis);

  const cabin = createBoxWithEdges(1.48, 0.52, 2.15, cabinGlassMat, 0.18);
  cabin.position.set(0, 0.96, -0.15);
  car.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 1.55), bodyMat);
  roof.position.set(0, 1.22, -0.18);
  car.add(roof);

  const fBumper = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.24, 0.22), bodyMat);
  fBumper.position.set(0, 0.36, 2.08);
  car.add(fBumper);

  const rBumper = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.24, 0.22), bodyMat);
  rBumper.position.set(0, 0.36, -2.08);
  car.add(rBumper);

  [-0.62, 0.62].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.06), headlightMat);
    hl.position.set(lx, 0.58, 2.08);
    car.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.06), taillightMat);
    tl.position.set(lx, 0.62, -2.08);
    car.add(tl);
  });

  const tireGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.25, 12);
  [
    [-0.86, 0.34, 1.28],
    [0.86, 0.34, 1.28],
    [-0.86, 0.34, -1.28],
    [0.86, 0.34, -1.28],
  ].forEach(([wx, wy, wz]) => {
    const tire = new THREE.Mesh(tireGeo, wheelMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, wy, wz);
    tire.castShadow = true;
    car.add(tire);

    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, wy, wz);
    car.add(rim);
  });

  return car;
}

function createCoconutPalm(palmCrowns, height = 7.5, leanX = 0.4, leanZ = 0.3, seed = 0) {
  const palm = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x785a46, roughness: 0.9 });
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.65, side: THREE.DoubleSide });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.35, height * 0.35, leanZ * 0.35),
    new THREE.Vector3(leanX * 0.75, height * 0.7, leanZ * 0.75),
    new THREE.Vector3(leanX, height, leanZ),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 12, 0.22, 8, false);
  const posAttr = trunkGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const t = Math.min(1, Math.max(0, y / height));
    const factor = 1.0 - t * 0.42;
    const center = curve.getPoint(t);
    posAttr.setX(i, center.x + (posAttr.getX(i) - center.x) * factor);
    posAttr.setZ(i, center.z + (posAttr.getZ(i) - center.z) * factor);
  }
  trunkGeo.computeVertexNormals();

  const trunkMesh = new THREE.Mesh(trunkGeo, trunkMat);
  trunkMesh.castShadow = true;
  palm.add(trunkMesh);

  const crown = new THREE.Group();
  crown.position.set(leanX, height, leanZ);

  const frondCount = 11;
  const frondGeo = new THREE.ConeGeometry(0.62, 3.3, 4);
  frondGeo.scale(1.0, 1.0, 0.18);
  frondGeo.translate(0, 1.55, 0);
  frondGeo.rotateX(Math.PI / 2);

  for (let i = 0; i < frondCount; i++) {
    const angle = (i / frondCount) * Math.PI * 2 + (i % 2) * 0.15;
    const tilt = i < 5 ? 0.35 : 0.78;
    const frondGroup = new THREE.Group();
    frondGroup.rotation.y = angle;
    frondGroup.rotation.z = tilt;

    const frondMesh = new THREE.Mesh(frondGeo, frondMat);
    frondMesh.castShadow = true;
    frondGroup.add(frondMesh);
    crown.add(frondGroup);
  }

  palm.add(crown);
  palmCrowns.push({
    mesh: crown,
    phase: (seed * 1.37) % (Math.PI * 2),
    speed: 1.1 + ((seed * 0.23) % 0.5),
  });

  return palm;
}

function createHibiscusBush(scale = 1.0, hasRedFlowers = true) {
  const bush = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.75 });
  const flowerMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0x9f1239,
    emissiveIntensity: 0.18,
    roughness: 0.4,
  });

  const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68 * scale, 1), leafMat);
  foliage.position.y = 0.45 * scale;
  foliage.scale.set(1.15, 0.85, 1.15);
  foliage.castShadow = true;
  bush.add(foliage);

  if (hasRedFlowers) {
    const bloomGeo = new THREE.SphereGeometry(0.11 * scale, 8, 8);
    [
      [0.42, 0.78, 0.30],
      [-0.44, 0.70, 0.36],
      [0.14, 0.92, -0.40],
      [-0.30, 0.65, -0.44],
      [0.52, 0.54, -0.18],
    ].forEach(([fx, fy, fz]) => {
      const bloom = new THREE.Mesh(bloomGeo, flowerMat);
      bloom.position.set(fx * scale, fy * scale, fz * scale);
      bush.add(bloom);
    });
  }

  return bush;
}

function createLeafyTree(height = 4.6) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.22, height * 0.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.9 })
  );
  trunk.position.y = height * 0.25;
  trunk.castShadow = true;
  tree.add(trunk);

  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.75 });
  [
    [0, height * 0.62, 0, 1.45],
    [0.85, height * 0.55, 0.45, 1.05],
    [-0.8, height * 0.58, -0.35, 1.1],
    [0.15, height * 0.78, -0.25, 1.0],
  ].forEach(([px, py, pz, r]) => {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), canopyMat);
    puff.position.set(px, py, pz);
    puff.castShadow = true;
    tree.add(puff);
  });

  return tree;
}

function createStreetLamp() {
  const lamp = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.7 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 0.55 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.4, 10), poleMat);
  pole.position.y = 2.7;
  pole.castShadow = true;
  lamp.add(pole);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.25, 10), poleMat);
  base.position.y = 0.125;
  lamp.add(base);

  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 5.35, 0),
    new THREE.Vector3(0.4, 5.75, 0),
    new THREE.Vector3(1.35, 5.72, 0),
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 10, 0.055, 8, false), poleMat);
  lamp.add(arm);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.1, 0.28), poleMat);
  head.position.set(1.55, 5.7, 0);
  lamp.add(head);

  const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.2), bulbMat);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(1.55, 5.64, 0);
  lamp.add(lens);

  return lamp;
}

export function buildTotalEnergiesHibiscus() {
  const root = new THREE.Group();
  root.name = 'station-1-totalenergies-hibiscus';
  const palmCrowns = [];
  root.userData.palmCrowns = palmCrowns;

  // =========================================================================
  // 1. FORECOURT SLAB, ROUNDED CORNER SIDEWALK, DRIVEWAYS & MARKINGS
  // =========================================================================
  const siteGroup = new THREE.Group();
  siteGroup.name = 'forecourt-site';

  const forecourtMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.82 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.8 });

  // Main Concrete Forecourt Slab (29 m x 29 m)
  const forecourt = createBoxWithEdges(29, 0.24, 29, forecourtMat, 0.22);
  forecourt.position.set(0, 0.08, 0);
  siteGroup.add(forecourt);

  // Raised Sidewalk with Rounded Corner Curb at (-15.4, +15.4)
  const swShape = new THREE.Shape();
  const xMin = -15.4, xMax = 14.5, zMin = -14.5, zMax = 15.4, r = 2.8;
  swShape.moveTo(xMin, zMin);
  swShape.lineTo(xMax, zMin);
  swShape.lineTo(xMax, zMax);
  swShape.lineTo(xMin + r, zMax);
  swShape.absarc(xMin + r, zMax - r, r, Math.PI * 0.5, Math.PI, false);
  swShape.lineTo(xMin, zMin);

  const swGeo = new THREE.ExtrudeGeometry(swShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  swGeo.rotateX(Math.PI / 2);
  const sidewalkBase = new THREE.Mesh(swGeo, sidewalkMat);
  sidewalkBase.position.y = 0.21;
  sidewalkBase.receiveShadow = true;
  addArchitecturalEdges(sidewalkBase, 30, 0.22);
  siteGroup.add(sidewalkBase);

  // Smooth concrete apron flush inside the sidewalk perimeter
  const apron = new THREE.Mesh(new THREE.BoxGeometry(27.2, 0.24, 27.2), forecourtMat);
  apron.position.set(0.3, 0.11, -0.3);
  apron.receiveShadow = true;
  siteGroup.add(apron);

  // Concrete expansion joint lines across the forecourt
  const jointMat = new THREE.MeshBasicMaterial({ color: 0xa8a29e, depthWrite: false });
  for (let x = -10; x <= 10; x += 5) {
    const jLine = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 27.0), jointMat);
    jLine.rotation.x = -Math.PI / 2;
    jLine.position.set(x, 0.234, -0.3);
    siteGroup.add(jLine);
  }
  for (let z = -10; z <= 10; z += 5) {
    const jLine = new THREE.Mesh(new THREE.PlaneGeometry(27.0, 0.05), jointMat);
    jLine.rotation.x = -Math.PI / 2;
    jLine.position.set(0.3, 0.234, z);
    siteGroup.add(jLine);
  }

  // Driveway curb cuts (sloped aprons)
  const vicDrive = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 6.2), forecourtMat);
  vicDrive.position.set(-14.8, 0.10, -7.2);
  vicDrive.rotation.z = -0.08;
  siteGroup.add(vicDrive);

  const loftusDrive = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 1.8), forecourtMat);
  loftusDrive.position.set(3.2, 0.10, 14.8);
  loftusDrive.rotation.x = 0.08;
  siteGroup.add(loftusDrive);

  // Storm Drain Grate on Victoria Parade near the corner curb
  const grateGroup = new THREE.Group();
  const grateFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.06, 1.35),
    new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.6, roughness: 0.4 })
  );
  grateGroup.add(grateFrame);
  const slotMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  for (let i = -0.45; i <= 0.45; i += 0.18) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.07), slotMat);
    slot.position.z = i;
    grateGroup.add(slot);
  }
  grateGroup.position.set(-16.05, 0.05, 10.4);
  siteGroup.add(grateGroup);

  // Forecourt Directional Arrows
  const straightArrowTex = createArrowTexture('straight');
  const curveArrowTex = createArrowTexture('curve');
  if (curveArrowTex) {
    const arrow1 = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 2.1),
      new THREE.MeshBasicMaterial({ map: curveArrowTex, transparent: true, depthWrite: false })
    );
    arrow1.rotation.x = -Math.PI / 2;
    arrow1.rotation.z = Math.PI;
    arrow1.position.set(4.6, 0.242, 9.2);
    siteGroup.add(arrow1);
  }
  if (straightArrowTex) {
    const arrow2 = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.9),
      new THREE.MeshBasicMaterial({ map: straightArrowTex, transparent: true, depthWrite: false })
    );
    arrow2.rotation.x = -Math.PI / 2;
    arrow2.rotation.z = Math.PI;
    arrow2.position.set(1.2, 0.242, 9.5);
    siteGroup.add(arrow2);
  }

  // Painted Yellow Parking Bay Lines (Left rear 3 stalls & Right approach 2 stalls)
  const bayMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 });
  for (let i = 0; i < 4; i++) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 3.2), bayMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(-11.2 + i * 2.1, 0.242, -11.8);
    siteGroup.add(line);
  }
  for (let i = 0; i < 3; i++) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.14), bayMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(11.4, 0.242, 2.2 + i * 2.3);
    siteGroup.add(line);
  }

  // Service Bay concrete driveway approach & yellow safety guide lines
  const serviceApron = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 5.2),
    new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 })
  );
  serviceApron.rotation.x = -Math.PI / 2;
  serviceApron.position.set(10.7, 0.236, -3.5);
  siteGroup.add(serviceApron);

  [-1.85, 1.85].forEach((offset) => {
    const guideLine = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 5.2), bayMat);
    guideLine.rotation.x = -Math.PI / 2;
    guideLine.position.set(10.7 + offset, 0.244, -3.5);
    siteGroup.add(guideLine);
  });

  root.add(siteGroup);

  // =========================================================================
  // 2. MAIN FUEL CANOPY, 6 COLUMNS, 3 FUEL ISLANDS & 6 DISPENSERS
  // =========================================================================
  const canopyGroup = new THREE.Group();
  canopyGroup.name = 'canopy';
  canopyGroup.position.set(-2.2, 0.23, 0.6);

  const canopyW = 14.6;
  const canopyD = 11.4;
  const canopyH = 1.05;
  const clearanceY = 4.65;

  const whiteMetalMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.35, metalness: 0.15 });
  const roofDeckMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.6 });
  const greyTrimMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.5, metalness: 0.25 });

  const mainDeck = createBoxWithEdges(canopyW, canopyH, canopyD, whiteMetalMat, 0.28);
  mainDeck.position.set(0, clearanceY + canopyH / 2, 0);
  canopyGroup.add(mainDeck);

  // 15 standing-seam roof ribs
  const ribCount = 15;
  for (let i = 0; i < ribCount; i++) {
    const rx = -canopyW / 2 + 0.5 + (i * (canopyW - 1.0)) / (ribCount - 1);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, canopyD - 0.5), greyTrimMat);
    rib.position.set(rx, clearanceY + canopyH + 0.04, 0);
    canopyGroup.add(rib);
  }

  // Perimeter parapet lip
  const parapetF = createBoxWithEdges(canopyW + 0.16, 0.18, 0.22, roofDeckMat, 0.22);
  parapetF.position.set(0, clearanceY + canopyH + 0.08, canopyD / 2);
  canopyGroup.add(parapetF);
  const parapetB = parapetF.clone();
  parapetB.position.z = -canopyD / 2;
  canopyGroup.add(parapetB);

  const parapetL = createBoxWithEdges(0.22, 0.18, canopyD + 0.16, roofDeckMat, 0.22);
  parapetL.position.set(-canopyW / 2, clearanceY + canopyH + 0.08, 0);
  canopyGroup.add(parapetL);
  const parapetR = parapetL.clone();
  parapetR.position.x = canopyW / 2;
  canopyGroup.add(parapetR);

  // Crimson Red TotalEnergies Fascia Bands
  const fasciaBrandedTex = createCanopyFasciaTexture('TotalEnergies');
  const fasciaPlainTex = createCanopyFasciaTexture('');
  const brandedFasciaMat = new THREE.MeshStandardMaterial({
    color: fasciaBrandedTex ? 0xffffff : 0xdc2626,
    map: fasciaBrandedTex,
    roughness: 0.3,
    metalness: 0.1,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.22,
  });
  const plainFasciaMat = new THREE.MeshStandardMaterial({
    color: fasciaPlainTex ? 0xffffff : 0xdc2626,
    map: fasciaPlainTex,
    roughness: 0.3,
    metalness: 0.1,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.22,
  });

  const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(canopyW + 0.24, 0.56, 0.14), brandedFasciaMat);
  frontFascia.position.set(0, clearanceY + 0.48, canopyD / 2 + 0.05);
  canopyGroup.add(frontFascia);

  const leftFascia = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, canopyD + 0.24), brandedFasciaMat);
  leftFascia.position.set(-canopyW / 2 - 0.05, clearanceY + 0.48, 0);
  canopyGroup.add(leftFascia);

  const rightFascia = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, canopyD + 0.24), plainFasciaMat);
  rightFascia.position.set(canopyW / 2 + 0.05, clearanceY + 0.48, 0);
  canopyGroup.add(rightFascia);

  const backFascia = new THREE.Mesh(new THREE.BoxGeometry(canopyW + 0.24, 0.56, 0.14), plainFasciaMat);
  backFascia.position.set(0, clearanceY + 0.48, -canopyD / 2 - 0.05);
  canopyGroup.add(backFascia);

  // Soffit glowing LED light panels (emissive only, zero real PointLights)
  const soffitLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfffbeb,
    emissiveIntensity: 0.9,
  });

  const islandXPositions = [-4.4, 0, 4.4];
  const colZPositions = [-2.5, 2.5];

  islandXPositions.forEach((ix) => {
    colZPositions.forEach((cz) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 1.1), soffitLightMat);
      panel.position.set(ix, clearanceY - 0.02, cz);
      canopyGroup.add(panel);
    });
  });

  // 6 Structural Columns + 3 Concrete Islands + 6 Multi-Grade Dispensers
  const colMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.45 });
  const colBaseMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.6 });
  const islandConcreteMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.75 });
  const bollardYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
  const bollardCapMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 });
  const pumpRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
  const pumpBodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const pumpDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.65 });
  const hoseMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });
  const binMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.7 });

  const dispensersGroup = new THREE.Group();
  dispensersGroup.name = 'fuel-dispensers';
  canopyGroup.add(dispensersGroup);

  islandXPositions.forEach((ix, islandIdx) => {
    const islandMesh = createBoxWithEdges(1.35, 0.22, 8.2, islandConcreteMat, 0.24);
    islandMesh.position.set(ix, 0.11, 0);
    canopyGroup.add(islandMesh);

    colZPositions.forEach((cz, colIdx) => {
      const colMesh = createBoxWithEdges(0.56, clearanceY, 0.56, colMat, 0.22);
      colMesh.position.set(ix, clearanceY / 2, cz);
      canopyGroup.add(colMesh);

      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.45, 0.64), colBaseMat);
      collar.position.set(ix, 0.32, cz);
      canopyGroup.add(collar);

      if (colIdx === 1) {
        const signTex = createColumnSignTexture(String(islandIdx + 1));
        const signMat = new THREE.MeshStandardMaterial({
          color: signTex ? 0xffffff : 0xdc2626,
          map: signTex,
          roughness: 0.4,
        });
        const signBox = createBoxWithEdges(0.68, 0.58, 0.12, signMat, 0.18);
        signBox.position.set(ix, 2.75, cz + 0.34);
        canopyGroup.add(signBox);
      }
    });

    // Yellow Steel Bollards at both ends of each island
    [-3.75, 3.75].forEach((bz) => {
      [-0.42, 0.42].forEach((bx) => {
        const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.95, 10), bollardYellowMat);
        bollard.position.set(ix + bx, 0.62, bz);
        bollard.castShadow = true;
        canopyGroup.add(bollard);

        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.14, 10), bollardCapMat);
        cap.position.set(ix + bx, 1.05, bz);
        canopyGroup.add(cap);
      });
    });

    // 2 Multi-Grade Fuel Dispensers per island (6 total)
    [-1.25, 1.25].forEach((pz) => {
      const pumpGroup = new THREE.Group();
      pumpGroup.position.set(ix, 0.22, pz);

      const base = createBoxWithEdges(0.68, 0.85, 0.92, pumpBodyMat, 0.22);
      base.position.y = 0.425;
      pumpGroup.add(base);

      const sideL = createBoxWithEdges(0.72, 1.85, 0.14, pumpRedMat, 0.18);
      sideL.position.set(0, 0.925, -0.42);
      pumpGroup.add(sideL);

      const sideR = createBoxWithEdges(0.72, 1.85, 0.14, pumpRedMat, 0.18);
      sideR.position.set(0, 0.925, 0.42);
      pumpGroup.add(sideR);

      const head = createBoxWithEdges(0.66, 0.62, 0.76, pumpDarkMat, 0.18);
      head.position.y = 1.48;
      pumpGroup.add(head);

      const screen1 = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.42), screenMat);
      screen1.rotation.y = Math.PI / 2;
      screen1.position.set(0.335, 1.48, 0);
      pumpGroup.add(screen1);

      const screen2 = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.42), screenMat);
      screen2.rotation.y = -Math.PI / 2;
      screen2.position.set(-0.335, 1.48, 0);
      pumpGroup.add(screen2);

      const topCap = createBoxWithEdges(0.76, 0.22, 1.02, pumpRedMat, 0.2);
      topCap.position.y = 1.94;
      pumpGroup.add(topCap);

      [-0.36, 0.36].forEach((hx) => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(hx, 1.15, 0.28),
          new THREE.Vector3(hx * 1.25, 0.62, 0.32),
          new THREE.Vector3(hx * 1.15, 0.45, 0.0),
          new THREE.Vector3(hx, 0.95, -0.26),
        ]);
        pumpGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.024, 6, false), hoseMat));
      });

      dispensersGroup.add(pumpGroup);
    });

    // Forecourt trash bin in center of island
    const bin = createBoxWithEdges(0.52, 0.88, 0.52, binMat, 0.22);
    bin.position.set(ix, 0.66, 0);
    canopyGroup.add(bin);
  });

  root.add(canopyGroup);

  // =========================================================================
  // 3. BONJOUR SHOP (LEFT WING) & SERVICE BAY (RIGHT WING)
  // =========================================================================
  const buildingGroup = new THREE.Group();
  buildingGroup.name = 'rear-building';
  buildingGroup.position.set(7.4, 0.23, -8.8);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.75 });
  const trimDarkMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.6 });
  const orangeAwningMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.5 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.72,
    emissive: 0xfef3c7,
    emissiveIntensity: 0.2,
  });

  // LEFT WING: TotalEnergies Bonjour Shop (local X = -3.8 -> world X = 3.6)
  const shopGroup = new THREE.Group();
  shopGroup.name = 'bonjour-shop';
  shopGroup.position.set(-3.8, 0, 0);

  const shopW = 9.0, shopH = 4.1, shopD = 5.4;
  const shopBody = createBoxWithEdges(shopW, shopH, shopD, wallMat, 0.24);
  shopBody.position.set(0, shopH / 2, 0);
  shopGroup.add(shopBody);

  const roofCoping = createBoxWithEdges(shopW + 0.24, 0.24, shopD + 0.24, trimDarkMat, 0.22);
  roofCoping.position.set(0, shopH + 0.12, 0);
  shopGroup.add(roofCoping);

  // Rooftop HVAC units
  const hvacMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.6 });
  const hvac1 = createBoxWithEdges(1.4, 0.75, 1.2, hvacMat, 0.22);
  hvac1.position.set(1.4, shopH + 0.55, -0.8);
  shopGroup.add(hvac1);
  const hvac2 = createBoxWithEdges(1.1, 0.65, 1.0, hvacMat, 0.22);
  hvac2.position.set(-1.6, shopH + 0.5, -1.0);
  shopGroup.add(hvac2);

  // "TotalEnergies Bonjour Shop" fascia signboard
  const bonjourTex = createBonjourSignTexture();
  const bonjourSignMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: bonjourTex,
    roughness: 0.35,
    emissive: 0xffffff,
    emissiveIntensity: 0.12,
  });
  const bonjourSign = createBoxWithEdges(7.2, 1.15, 0.18, bonjourSignMat, 0.18);
  bonjourSign.position.set(0, 3.25, shopD / 2 + 0.08);
  shopGroup.add(bonjourSign);

  // Cantilevered orange sunshade awning
  const awning = createBoxWithEdges(8.5, 0.16, 1.15, orangeAwningMat, 0.22);
  awning.position.set(0, 2.58, shopD / 2 + 0.52);
  shopGroup.add(awning);

  // Storefront sidewalk apron & yellow bollards
  const shopWalk = createBoxWithEdges(9.1, 0.14, 1.55, sidewalkMat, 0.2);
  shopWalk.position.set(0, 0.07, shopD / 2 + 0.75);
  shopGroup.add(shopWalk);

  [-3.8, -1.3, 1.3, 3.8].forEach((bx) => {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.88, 10), bollardYellowMat);
    bollard.position.set(bx, 0.44, shopD / 2 + 1.38);
    bollard.castShadow = true;
    shopGroup.add(bollard);
  });

  // Glass storefront windows, mullions & visible interior shelving
  const glassPane = new THREE.Mesh(new THREE.BoxGeometry(8.0, 2.25, 0.1), glassMat);
  glassPane.position.set(0, 1.22, shopD / 2 + 0.02);
  shopGroup.add(glassPane);

  for (let mx = -3.9; mx <= 3.9; mx += 1.3) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.35, 0.16), frameMat);
    mullion.position.set(mx, 1.22, shopD / 2 + 0.03);
    shopGroup.add(mullion);
  }

  const shelfMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.7 });
  for (let sx = -2.6; sx <= 2.6; sx += 1.75) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.65, 0.5), shelfMat);
    shelf.position.set(sx, 0.9, shopD / 2 - 1.1);
    shopGroup.add(shelf);
  }

  // Outdoor ice chest, display rack & beverage cooler
  const cooler1 = createBoxWithEdges(1.15, 0.92, 0.65, wallMat, 0.22);
  cooler1.position.set(-2.9, 0.58, shopD / 2 + 0.55);
  shopGroup.add(cooler1);

  const rack = createBoxWithEdges(0.95, 1.35, 0.52, orangeAwningMat, 0.22);
  rack.position.set(1.8, 0.78, shopD / 2 + 0.52);
  shopGroup.add(rack);

  const cooler2 = createBoxWithEdges(1.05, 1.45, 0.62, pumpRedMat, 0.22);
  cooler2.position.set(3.0, 0.84, shopD / 2 + 0.55);
  shopGroup.add(cooler2);

  buildingGroup.add(shopGroup);

  // RIGHT WING: Service / Garage Bay (local X = +2.85 -> world X = 10.25)
  const bayGroup = new THREE.Group();
  bayGroup.name = 'service-bay';
  bayGroup.position.set(2.85, 0, -0.1);

  const bayW = 4.2, bayH = 3.95, bayD = 5.2;
  const bayBody = createBoxWithEdges(bayW, bayH, bayD, wallMat, 0.24);
  bayBody.position.set(0, bayH / 2, 0);
  bayGroup.add(bayBody);

  const bayCoping = createBoxWithEdges(bayW + 0.22, 0.22, bayD + 0.22, trimDarkMat, 0.22);
  bayCoping.position.set(0, bayH + 0.11, 0);
  bayGroup.add(bayCoping);

  const serviceSignTex = createServiceBaySignTexture();
  const serviceSignMat = new THREE.MeshStandardMaterial({
    color: serviceSignTex ? 0xffffff : 0x334155,
    map: serviceSignTex,
    roughness: 0.4,
    emissive: 0xffffff,
    emissiveIntensity: 0.1,
  });
  const serviceSign = createBoxWithEdges(3.3, 0.62, 0.16, serviceSignMat, 0.18);
  serviceSign.position.set(0, 3.38, bayD / 2 + 0.08);
  bayGroup.add(serviceSign);

  // Garage door frame, dark interior recess & red two-post hydraulic car lift
  const garageFrame = createBoxWithEdges(2.95, 2.88, 0.18, frameMat, 0.22);
  garageFrame.position.set(0, 1.44, bayD / 2 + 0.06);
  bayGroup.add(garageFrame);

  const interiorRecess = new THREE.Mesh(
    new THREE.BoxGeometry(2.72, 2.74, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 })
  );
  interiorRecess.position.set(0, 1.38, bayD / 2 + 0.04);
  bayGroup.add(interiorRecess);

  const liftMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  [-0.82, 0.82].forEach((lx) => {
    const liftPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.25, 0.06), liftMat);
    liftPost.position.set(lx, 1.13, bayD / 2 + 0.10);
    bayGroup.add(liftPost);

    const liftArm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.06), liftMat);
    liftArm.position.set(lx * 0.72, 0.55, bayD / 2 + 0.10);
    bayGroup.add(liftArm);
  });

  // Partially open ribbed roll-up shutter curtain at top of bay
  const doorMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.5, metalness: 0.2 });
  const garageDoor = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.95, 0.10), doorMat);
  garageDoor.position.set(0, 2.32, bayD / 2 + 0.14);
  bayGroup.add(garageDoor);

  for (let sy = 1.92; sy <= 2.74; sy += 0.18) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.03, 0.13), trimDarkMat);
    slat.position.set(0, sy, bayD / 2 + 0.15);
    bayGroup.add(slat);
  }

  // Utility & recycling bins beside the Service Bay
  [0x57534e, 0x16a34a, 0x2563eb].forEach((col, idx) => {
    const uBin = createBoxWithEdges(
      0.62,
      0.88,
      0.62,
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 }),
      0.22
    );
    uBin.position.set(2.6, 0.44, -1.5 + idx * 0.85);
    bayGroup.add(uBin);
  });

  buildingGroup.add(bayGroup);
  root.add(buildingGroup);

  // =========================================================================
  // 4. TALL TOTEM PRICE SIGN (VICTORIA PARADE) & SMALL LOFTUS SIGN
  // =========================================================================
  const totemGroup = new THREE.Group();
  totemGroup.name = 'price-pylon';
  totemGroup.position.set(-13.3, 0.23, 2.4);

  const pylonGreyMat = new THREE.MeshStandardMaterial({ color: 0x6b665f, roughness: 0.55 });
  const logoTex = createTotemLogoTexture();
  const priceTex = createPriceBoardTexture();

  const logoMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: logoTex,
    roughness: 0.3,
    emissive: 0xffffff,
    emissiveIntensity: 0.15,
  });
  const priceMat = new THREE.MeshStandardMaterial({
    color: priceTex ? 0xffffff : 0x3f3d3a,
    map: priceTex,
    roughness: 0.35,
    emissive: 0xfef08a,
    emissiveIntensity: 0.22,
  });

  const plinth = createBoxWithEdges(1.15, 0.45, 1.45, new THREE.MeshStandardMaterial({ color: 0xa8a29e }), 0.22);
  plinth.position.y = 0.225;
  totemGroup.add(plinth);

  const spine = createBoxWithEdges(0.62, 7.6, 0.78, pylonGreyMat, 0.24);
  spine.position.set(0, 3.8, -0.55);
  totemGroup.add(spine);

  const logoCabinet = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 2.25, 2.25),
    [logoMat, logoMat, pylonGreyMat, pylonGreyMat, pylonGreyMat, pylonGreyMat]
  );
  logoCabinet.position.set(0, 6.45, 0.35);
  logoCabinet.castShadow = true;
  addArchitecturalEdges(logoCabinet, 25, 0.24);
  totemGroup.add(logoCabinet);

  const priceCabinet = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 2.85, 1.85),
    [priceMat, priceMat, pylonGreyMat, pylonGreyMat, pylonGreyMat, pylonGreyMat]
  );
  priceCabinet.position.set(0, 3.75, 0.25);
  priceCabinet.castShadow = true;
  addArchitecturalEdges(priceCabinet, 25, 0.24);
  totemGroup.add(priceCabinet);

  root.add(totemGroup);

  // Secondary small directional sign near Loftus Street driveway
  const smallSign = new THREE.Group();
  smallSign.position.set(9.2, 0.23, 12.6);
  const sPost = createBoxWithEdges(0.95, 1.85, 0.24, pylonGreyMat, 0.22);
  sPost.position.y = 0.925;
  smallSign.add(sPost);
  const sHeader = createBoxWithEdges(0.98, 0.48, 0.26, logoMat, 0.18);
  sHeader.position.y = 1.62;
  smallSign.add(sHeader);
  root.add(smallSign);

  // =========================================================================
  // 5. THREE SILVER/WHITE SEDANS (REFUELING & PARKED)
  // =========================================================================
  const car1 = createSedanMesh(0xd1d5db);
  car1.position.set(-0.35, 0.23, 2.35);
  car1.rotation.y = Math.PI / 2;
  root.add(car1);

  const car2 = createSedanMesh(0xcbd5e1);
  car2.position.set(-10.1, 0.23, -11.4);
  car2.rotation.y = 0.04;
  root.add(car2);

  const car3 = createSedanMesh(0xf1f5f9);
  car3.position.set(11.3, 0.23, -1.8);
  car3.rotation.y = -Math.PI / 2 + 0.08;
  root.add(car3);

  // =========================================================================
  // 6. TROPICAL LANDSCAPING, HIBISCUS BUSHES, PALMS, WALLS & STREETLAMPS
  // =========================================================================
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.75 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x57483b, roughness: 0.95 });
  const boundaryWallMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.8 });

  function addPlanter(x, z, w, d) {
    const g = new THREE.Group();
    g.position.set(x, 0.22, z);
    const curb = createBoxWithEdges(w, 0.26, d, curbMat, 0.22);
    curb.position.y = 0.13;
    g.add(curb);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(w - 0.24, 0.24, d - 0.24), soilMat);
    soil.position.y = 0.15;
    g.add(soil);
    root.add(g);
  }

  // Front corner L-shaped planter bed
  addPlanter(-13.3, 4.8, 2.0, 17.5);
  addPlanter(-7.8, 13.0, 11.2, 2.0);

  [
    [-13.3, -1.8],
    [-13.3, 0.4],
    [-13.3, 5.4],
    [-13.3, 8.2],
    [-13.3, 11.2],
    [-11.2, 13.0],
    [-8.4, 13.0],
    [-5.2, 13.0],
  ].forEach(([hx, hz], idx) => {
    const bush = createHibiscusBush(0.95 + (idx % 2) * 0.15, true);
    bush.position.set(hx, 0.44, hz);
    root.add(bush);
  });

  const cornerPalm = createCoconutPalm(palmCrowns, 2.8, 0.2, 0.2, 1);
  cornerPalm.position.set(-4.2, 0.44, 12.9);
  root.add(cornerPalm);

  // Right planter bed along Loftus Street
  addPlanter(10.8, 12.2, 6.8, 2.0);
  addPlanter(13.5, 4.5, 1.8, 15.5);

  [8.4, 10.6, 12.6].forEach((px, i) => {
    const shrub = createHibiscusBush(0.85, i === 1);
    shrub.position.set(px, 0.44, 12.2);
    root.add(shrub);
  });
  [1.2, 4.2, 7.2, 9.8].forEach((pz) => {
    const shrub = createHibiscusBush(0.85, false);
    shrub.position.set(13.5, 0.44, pz);
    root.add(shrub);
  });

  // Rear-left planter bed & leafy tree
  addPlanter(-13.3, -12.4, 2.0, 3.8);
  const rearLeftTree = createLeafyTree(4.8);
  rearLeftTree.position.set(-13.2, 0.44, -12.4);
  root.add(rearLeftTree);

  // 5 Tall Coconut Palm Trees
  [
    { x: -13.2, z: -13.8, h: 8.6, lx: -0.4, lz: 0.3 },
    { x: -10.5, z: -14.1, h: 6.4, lx: 0.3, lz: 0.2 },
    { x: 13.6, z: -2.2, h: 8.2, lx: 0.45, lz: 0.35 },
    { x: 13.2, z: -9.5, h: 6.2, lx: 0.3, lz: -0.2 },
    { x: -3.5, z: -14.2, h: 7.4, lx: -0.2, lz: -0.3 },
  ].forEach((p, idx) => {
    const palm = createCoconutPalm(palmCrowns, p.h, p.lx, p.lz, idx + 2);
    palm.position.set(p.x, 0.23, p.z);
    root.add(palm);
  });

  // Perimeter Boundary Walls & Rear-Left Steel Fence Grille
  const backWall = createBoxWithEdges(28.5, 1.65, 0.25, boundaryWallMat, 0.22);
  backWall.position.set(0, 1.05, -14.3);
  root.add(backWall);

  const rightWall = createBoxWithEdges(0.25, 1.65, 18.5, boundaryWallMat, 0.22);
  rightWall.position.set(14.3, 1.05, -5.0);
  root.add(rightWall);

  const fenceBarMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 });
  const barGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.85, 6);
  for (let fx = -12.2; fx <= -7.2; fx += 0.35) {
    const bar = new THREE.Mesh(barGeo, fenceBarMat);
    bar.position.set(fx, 1.15, -14.1);
    root.add(bar);
  }

  // 3 Modern Curved Streetlamps along Victoria Parade & Loftus Street
  const lamp1 = createStreetLamp();
  lamp1.position.set(-14.7, 0.22, 10.6);
  lamp1.rotation.y = Math.PI;
  root.add(lamp1);

  const lamp2 = createStreetLamp();
  lamp2.position.set(-14.7, 0.22, -11.2);
  lamp2.rotation.y = Math.PI;
  root.add(lamp2);

  const lamp3 = createStreetLamp();
  lamp3.position.set(8.2, 0.22, 14.7);
  lamp3.rotation.y = -Math.PI / 2;
  root.add(lamp3);

  return root;
}
