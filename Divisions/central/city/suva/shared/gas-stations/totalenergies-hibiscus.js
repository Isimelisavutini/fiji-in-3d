/*
  Station 1: TotalEnergies Hibiscus (Hibiscus Autoport)
  Full corner block bounded by Victoria Parade (West, -x), Loftus Street (South, +z),
  Carnavon Street (East, +x), and Traps Bar / northern CBD buildings (North, -z),
  Suva CBD (-18.14308, 178.42356).

  Parcel dimensions (55.6 m x 41.4 m) aligned flush to the real Suva road footpaths:
    - West edge:  x = -1232.4 (Victoria Parade footpath)
    - East edge:  x = -1176.8 (Carnavon Street footpath)
    - North edge: z =   324.8 (0.3 m clear of Traps Bar #1139 & northern buildings)
    - South edge: z =   366.2 (Loftus Street footpath)
    - Center:    (-1204.6, 345.5)

  Features:
    - Full-parcel concrete forecourt with retaining plinth skirt, rounded SW & SE corner sidewalks,
      sloped driveway cuts aligned to Victoria Parade & Loftus Street OSM accesses, expansion joints,
      storm drain grate, directional lane arrows, and customer parking stalls
    - 18.0 m x 12.6 m standing-seam ribbed canopy with crimson TotalEnergies fascia, emissive soffit
      LEDs (zero dynamic lights), 3 concrete fuel islands, 6 structural columns with 1/2/3 Service
      Lane signs, 6 multi-grade dispensers with looping hoses, yellow bollards & forecourt bins
    - Swapped rear building: TotalEnergies Bonjour Shop (Left Wing) + dual-bay Service Bay with
      visible red two-post hydraulic car lifts & partially raised slatted shutters (Right Wing)
    - Eastern/southern customer parking plaza, Air/Water tyre service island, steel tubular pedestrian
      guardrail along Loftus St & Carnavon St, SE corner GIVE WAY sign, tall TotalEnergies emblem &
      FJD/L price totem on Victoria Parade, hibiscus corner planters, breeze-animated coconut palms,
      sedans/SUVs, and 5 gooseneck streetlamps (emissive only)
*/
import * as THREE from '../../../../../../city/shared/three.js';

export const STATION_1_SITE = {
  id: 'totalenergies-hibiscus',
  x: -1204.6,
  z: 345.5,
  halfW: 27.8,
  halfD: 20.7,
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
  ctx.fillText('TOTAL SERVICE BAY', 384, 98);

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

function createEntryArrowSignTexture() {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(46, 106);
  ctx.lineTo(148, 106);
  ctx.lineTo(148, 66);
  ctx.lineTo(214, 128);
  ctx.lineTo(148, 190);
  ctx.lineTo(148, 150);
  ctx.lineTo(46, 150);
  ctx.closePath();
  ctx.fill();
  return toTexture(canvas);
}

function createGiveWayTexture() {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  ctx.clearRect(0, 0, 256, 256);
  ctx.beginPath();
  ctx.moveTo(16, 20);
  ctx.lineTo(240, 20);
  ctx.lineTo(128, 236);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 22;
  ctx.strokeStyle = '#dc2626';
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.fillStyle = '#111827';
  ctx.font = '800 38px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GIVE', 128, 92);
  ctx.fillText('WAY', 128, 134);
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

function createVehicleMesh(bodyColorHex = 0xe5e7eb, isSuv = false) {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColorHex, roughness: 0.28, metalness: 0.45 });
  const cabinGlassMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.15, metalness: 0.6 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.3, metalness: 0.7 });
  const headlightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef9c3, emissiveIntensity: 0.25 });
  const taillightMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.35 });

  const bodyH = isSuv ? 0.68 : 0.56;
  const bodyL = isSuv ? 4.45 : 4.15;
  const cabinL = isSuv ? 2.65 : 2.15;
  const cabinH = isSuv ? 0.62 : 0.52;

  const chassis = createBoxWithEdges(1.82, bodyH, bodyL, bodyMat, 0.18);
  chassis.position.y = 0.22 + bodyH / 2;
  car.add(chassis);

  const cabin = createBoxWithEdges(1.54, cabinH, cabinL, cabinGlassMat, 0.18);
  cabin.position.set(0, 0.22 + bodyH + cabinH / 2 - 0.04, isSuv ? -0.25 : -0.15);
  car.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, cabinL - 0.45), bodyMat);
  roof.position.set(0, 0.22 + bodyH + cabinH - 0.02, isSuv ? -0.25 : -0.18);
  car.add(roof);

  const fBumper = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.24, 0.22), bodyMat);
  fBumper.position.set(0, 0.36, bodyL / 2 + 0.01);
  car.add(fBumper);

  const rBumper = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.24, 0.22), bodyMat);
  rBumper.position.set(0, 0.36, -bodyL / 2 - 0.01);
  car.add(rBumper);

  [-0.62, 0.62].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.06), headlightMat);
    hl.position.set(lx, 0.58, bodyL / 2 + 0.01);
    car.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.06), taillightMat);
    tl.position.set(lx, 0.62, -bodyL / 2 - 0.01);
    car.add(tl);
  });

  const wheelR = isSuv ? 0.38 : 0.34;
  const tireGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.24, 16);
  const rimGeo = new THREE.CylinderGeometry(wheelR * 0.58, wheelR * 0.58, 0.25, 12);
  const wzOff = bodyL * 0.31;
  [
    [-0.88, wheelR, wzOff],
    [0.88, wheelR, wzOff],
    [-0.88, wheelR, -wzOff],
    [0.88, wheelR, -wzOff],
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

function addGuardrailRun(parent, x0, z0, x1, z1, yBase = 0.24) {
  const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.75 });
  const len = Math.hypot(x1 - x0, z1 - z0);
  if (len < 0.5) return;
  const mx = (x0 + x1) / 2;
  const mz = (z0 + z1) / 2;
  const angle = Math.atan2(z1 - z0, x1 - x0);

  const railGroup = new THREE.Group();
  railGroup.position.set(mx, yBase, mz);
  railGroup.rotation.y = -angle;

  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, len, 8), railMat);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.y = 0.92;
  railGroup.add(topBar);

  const midBar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, len, 8), railMat);
  midBar.rotation.z = Math.PI / 2;
  midBar.position.y = 0.50;
  railGroup.add(midBar);

  const posts = Math.max(2, Math.round(len / 2.6) + 1);
  const postGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.96, 8);
  for (let i = 0; i < posts; i++) {
    const px = -len / 2 + (i * len) / (posts - 1);
    const post = new THREE.Mesh(postGeo, railMat);
    post.position.set(px, 0.48, 0);
    post.castShadow = true;
    railGroup.add(post);
  }
  parent.add(railGroup);
}

export function buildTotalEnergiesHibiscus() {
  const root = new THREE.Group();
  root.name = 'station-1-totalenergies-hibiscus';
  const palmCrowns = [];
  root.userData.palmCrowns = palmCrowns;

  const HW = STATION_1_SITE.halfW; // 27.8 m (total 55.6 m: Victoria Parade to Carnavon St)
  const HD = STATION_1_SITE.halfD; // 20.7 m (total 41.4 m: Traps Bar to Loftus St)

  // =========================================================================
  // 1. FULL-PARCEL FORECOURT SLAB, ROUNDED CORNER SIDEWALKS, DRIVEWAYS & MARKINGS
  // =========================================================================
  const siteGroup = new THREE.Group();
  siteGroup.name = 'forecourt-site';

  const forecourtMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.82 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.8 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9 });

  // Solid concrete retaining skirt underneath the full parcel so edges never float on slopes
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 - 0.3, 1.4, HD * 2 - 0.3), plinthMat);
  skirt.position.set(0, -0.62, 0);
  skirt.receiveShadow = true;
  siteGroup.add(skirt);

  // Raised perimeter sidewalk with rounded SW (Victoria Parade & Loftus St) and SE (Loftus & Carnavon) corners
  const swShape = new THREE.Shape();
  const r = 3.0;
  swShape.moveTo(-HW, -HD);
  swShape.lineTo(HW, -HD);
  swShape.lineTo(HW, HD - r);
  swShape.absarc(HW - r, HD - r, r, 0, Math.PI * 0.5, false);
  swShape.lineTo(-HW + r, HD);
  swShape.absarc(-HW + r, HD - r, r, Math.PI * 0.5, Math.PI, false);
  swShape.lineTo(-HW, -HD);

  const swGeo = new THREE.ExtrudeGeometry(swShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  swGeo.rotateX(Math.PI / 2);
  const sidewalkBase = new THREE.Mesh(swGeo, sidewalkMat);
  sidewalkBase.position.y = 0.22;
  sidewalkBase.receiveShadow = true;
  addArchitecturalEdges(sidewalkBase, 30, 0.2);
  siteGroup.add(sidewalkBase);

  // Main smooth concrete forecourt apron filling the interior of the parcel (53.4 m x 39.2 m)
  const apronW = HW * 2 - 2.2;
  const apronD = HD * 2 - 2.2;
  const apron = new THREE.Mesh(new THREE.BoxGeometry(apronW, 0.24, apronD), forecourtMat);
  apron.position.set(0, 0.12, 0);
  apron.receiveShadow = true;
  siteGroup.add(apron);

  // Concrete expansion joint grid lines across the entire forecourt
  const jointMat = new THREE.MeshBasicMaterial({ color: 0xa8a29e, depthWrite: false });
  for (let x = -25; x <= 25; x += 5) {
    const jLine = new THREE.Mesh(new THREE.PlaneGeometry(0.05, apronD - 0.4), jointMat);
    jLine.rotation.x = -Math.PI / 2;
    jLine.position.set(x, 0.244, 0);
    siteGroup.add(jLine);
  }
  for (let z = -15; z <= 15; z += 5) {
    const jLine = new THREE.Mesh(new THREE.PlaneGeometry(apronW - 0.4, 0.05), jointMat);
    jLine.rotation.x = -Math.PI / 2;
    jLine.position.set(0, 0.244, z);
    siteGroup.add(jLine);
  }

  // Sloped driveway curb cuts aligned directly to Suva's real OSM driveways (#287, #283, #286)
  // 1. Victoria Parade North Entry beside Traps Bar (world z ≈ 330.3 -> local z = -15.2)
  const vicNorthDrive = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 5.8), forecourtMat);
  vicNorthDrive.position.set(-HW + 0.6, 0.13, -15.2);
  vicNorthDrive.rotation.z = -0.06;
  siteGroup.add(vicNorthDrive);

  // 2. Victoria Parade Main Entry/Exit (world z ≈ 350.5 -> local z = +5.0)
  const vicMainDrive = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 7.4), forecourtMat);
  vicMainDrive.position.set(-HW + 0.6, 0.13, 5.0);
  vicMainDrive.rotation.z = -0.06;
  siteGroup.add(vicMainDrive);

  // 3. Loftus Street Main Exit/Entry (world x ≈ -1196.0 -> local x = +8.6)
  const loftusDrive = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.18, 2.2), forecourtMat);
  loftusDrive.position.set(8.6, 0.13, HD - 0.6);
  loftusDrive.rotation.x = 0.06;
  siteGroup.add(loftusDrive);

  // Storm Drain Grate on Victoria Parade near SW corner curb
  const grateGroup = new THREE.Group();
  const grateFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.06, 1.45),
    new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.6, roughness: 0.4 })
  );
  grateGroup.add(grateFrame);
  const slotMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  for (let i = -0.5; i <= 0.5; i += 0.2) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.07), slotMat);
    slot.position.z = i;
    grateGroup.add(slot);
  }
  grateGroup.position.set(-HW - 0.15, 0.10, 10.6);
  siteGroup.add(grateGroup);

  // Forecourt Directional Arrows guiding flow from Victoria Parade -> Canopy -> Loftus St Exit
  const straightArrowTex = createArrowTexture('straight');
  const curveArrowTex = createArrowTexture('curve');
  if (straightArrowTex) {
    const aVicIn = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.2),
      new THREE.MeshBasicMaterial({ map: straightArrowTex, transparent: true, depthWrite: false })
    );
    aVicIn.rotation.x = -Math.PI / 2;
    aVicIn.rotation.z = -Math.PI / 2;
    aVicIn.position.set(-22.5, 0.252, 5.0);
    siteGroup.add(aVicIn);

    const aLoftusOut = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.2),
      new THREE.MeshBasicMaterial({ map: straightArrowTex, transparent: true, depthWrite: false })
    );
    aLoftusOut.rotation.x = -Math.PI / 2;
    aLoftusOut.rotation.z = Math.PI;
    aLoftusOut.position.set(7.2, 0.252, 15.2);
    siteGroup.add(aLoftusOut);
  }
  if (curveArrowTex) {
    const aTurn = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 2.3),
      new THREE.MeshBasicMaterial({ map: curveArrowTex, transparent: true, depthWrite: false })
    );
    aTurn.rotation.x = -Math.PI / 2;
    aTurn.rotation.z = Math.PI;
    aTurn.position.set(10.5, 0.252, 12.2);
    siteGroup.add(aTurn);
  }

  // Painted Yellow Customer Parking Stalls (matching real-world forecourt layout)
  const bayMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 });
  // 1. Rear-left stalls beside Traps Bar (4 stalls)
  for (let i = 0; i < 5; i++) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 4.4), bayMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(-23.2 + i * 2.4, 0.252, -16.8);
    siteGroup.add(line);
  }
  // 2. Eastern Carnavon Street customer parking row (6 stalls)
  for (let i = 0; i < 7; i++) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.14), bayMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(22.6, 0.252, -14.2 + i * 2.6);
    siteGroup.add(line);
  }
  // 3. South-East Loftus Street customer parking row (5 stalls)
  for (let i = 0; i < 6; i++) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 4.6), bayMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(13.8 + i * 2.5, 0.252, 14.8);
    siteGroup.add(line);
  }

  // Service Bay concrete driveway approach & yellow safety guide lines
  const serviceApron = new THREE.Mesh(
    new THREE.PlaneGeometry(10.0, 6.2),
    new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 })
  );
  serviceApron.rotation.x = -Math.PI / 2;
  serviceApron.position.set(7.6, 0.246, -8.5);
  siteGroup.add(serviceApron);

  [-4.9, 0, 4.9].forEach((offset) => {
    const guideLine = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 6.2), bayMat);
    guideLine.rotation.x = -Math.PI / 2;
    guideLine.position.set(7.6 + offset, 0.254, -8.5);
    siteGroup.add(guideLine);
  });

  root.add(siteGroup);

  // =========================================================================
  // 2. MAIN FUEL CANOPY, 6 COLUMNS, 3 FUEL ISLANDS & 6 DISPENSERS
  // =========================================================================
  const canopyGroup = new THREE.Group();
  canopyGroup.name = 'canopy';
  canopyGroup.position.set(-9.5, 0.24, 1.5);

  const canopyW = 18.0;
  const canopyD = 12.6;
  const canopyH = 1.08;
  const clearanceY = 4.75;

  const whiteMetalMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.35, metalness: 0.15 });
  const roofDeckMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.6 });
  const greyTrimMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.5, metalness: 0.25 });

  const mainDeck = createBoxWithEdges(canopyW, canopyH, canopyD, whiteMetalMat, 0.28);
  mainDeck.position.set(0, clearanceY + canopyH / 2, 0);
  canopyGroup.add(mainDeck);

  // 17 standing-seam roof ribs
  const ribCount = 17;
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

  const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(canopyW + 0.24, 0.58, 0.14), brandedFasciaMat);
  frontFascia.position.set(0, clearanceY + 0.50, canopyD / 2 + 0.05);
  canopyGroup.add(frontFascia);

  const leftFascia = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, canopyD + 0.24), brandedFasciaMat);
  leftFascia.position.set(-canopyW / 2 - 0.05, clearanceY + 0.50, 0);
  canopyGroup.add(leftFascia);

  const rightFascia = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, canopyD + 0.24), brandedFasciaMat);
  rightFascia.position.set(canopyW / 2 + 0.05, clearanceY + 0.50, 0);
  canopyGroup.add(rightFascia);

  const backFascia = new THREE.Mesh(new THREE.BoxGeometry(canopyW + 0.24, 0.58, 0.14), plainFasciaMat);
  backFascia.position.set(0, clearanceY + 0.50, -canopyD / 2 - 0.05);
  canopyGroup.add(backFascia);

  // Soffit glowing LED light panels (emissive only, zero real PointLights)
  const soffitLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfffbeb,
    emissiveIntensity: 0.9,
  });

  const islandXPositions = [-5.5, 0, 5.5];
  const colZPositions = [-2.9, 2.9];

  islandXPositions.forEach((ix) => {
    colZPositions.forEach((cz) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.05, 1.2), soffitLightMat);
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
    const islandMesh = createBoxWithEdges(1.42, 0.22, 9.2, islandConcreteMat, 0.24);
    islandMesh.position.set(ix, 0.11, 0);
    canopyGroup.add(islandMesh);

    colZPositions.forEach((cz, colIdx) => {
      const colMesh = createBoxWithEdges(0.6, clearanceY, 0.6, colMat, 0.22);
      colMesh.position.set(ix, clearanceY / 2, cz);
      canopyGroup.add(colMesh);

      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.45, 0.68), colBaseMat);
      collar.position.set(ix, 0.32, cz);
      canopyGroup.add(collar);

      if (colIdx === 1) {
        const signTex = createColumnSignTexture(String(islandIdx + 1));
        const signMat = new THREE.MeshStandardMaterial({
          color: signTex ? 0xffffff : 0xdc2626,
          map: signTex,
          roughness: 0.4,
        });
        const signBox = createBoxWithEdges(0.72, 0.62, 0.12, signMat, 0.18);
        signBox.position.set(ix, 2.85, cz + 0.36);
        canopyGroup.add(signBox);
      }
    });

    // Yellow Steel Bollards at both ends of each island
    [-4.2, 4.2].forEach((bz) => {
      [-0.45, 0.45].forEach((bx) => {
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
    [-1.4, 1.4].forEach((pz) => {
      const pumpGroup = new THREE.Group();
      pumpGroup.position.set(ix, 0.22, pz);

      const base = createBoxWithEdges(0.7, 0.85, 0.96, pumpBodyMat, 0.22);
      base.position.y = 0.425;
      pumpGroup.add(base);

      const sideL = createBoxWithEdges(0.74, 1.88, 0.14, pumpRedMat, 0.18);
      sideL.position.set(0, 0.94, -0.44);
      pumpGroup.add(sideL);

      const sideR = createBoxWithEdges(0.74, 1.88, 0.14, pumpRedMat, 0.18);
      sideR.position.set(0, 0.94, 0.44);
      pumpGroup.add(sideR);

      const head = createBoxWithEdges(0.68, 0.64, 0.78, pumpDarkMat, 0.18);
      head.position.y = 1.5;
      pumpGroup.add(head);

      const screen1 = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.44), screenMat);
      screen1.rotation.y = Math.PI / 2;
      screen1.position.set(0.345, 1.5, 0);
      pumpGroup.add(screen1);

      const screen2 = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.44), screenMat);
      screen2.rotation.y = -Math.PI / 2;
      screen2.position.set(-0.345, 1.5, 0);
      pumpGroup.add(screen2);

      const topCap = createBoxWithEdges(0.78, 0.22, 1.06, pumpRedMat, 0.2);
      topCap.position.y = 1.97;
      pumpGroup.add(topCap);

      [-0.37, 0.37].forEach((hx) => {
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
    const bin = createBoxWithEdges(0.54, 0.88, 0.54, binMat, 0.22);
    bin.position.set(ix, 0.66, 0);
    canopyGroup.add(bin);
  });

  root.add(canopyGroup);

  // =========================================================================
  // 3. BONJOUR SHOP (LEFT WING) & DUAL SERVICE BAY (RIGHT WING)
  // =========================================================================
  const buildingGroup = new THREE.Group();
  buildingGroup.name = 'rear-building';
  buildingGroup.position.set(2.0, 0.24, -14.8);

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

  // LEFT WING: TotalEnergies Bonjour Shop (local X = -6.2 -> station X = -4.2)
  const shopGroup = new THREE.Group();
  shopGroup.name = 'bonjour-shop';
  shopGroup.position.set(-6.2, 0, 0);

  const shopW = 13.0, shopH = 4.3, shopD = 6.4;
  const shopBody = createBoxWithEdges(shopW, shopH, shopD, wallMat, 0.24);
  shopBody.position.set(0, shopH / 2, 0);
  shopGroup.add(shopBody);

  const roofCoping = createBoxWithEdges(shopW + 0.26, 0.26, shopD + 0.26, trimDarkMat, 0.22);
  roofCoping.position.set(0, shopH + 0.13, 0);
  shopGroup.add(roofCoping);

  const hvacMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.6 });
  const hvac1 = createBoxWithEdges(1.6, 0.78, 1.3, hvacMat, 0.22);
  hvac1.position.set(2.2, shopH + 0.58, -1.0);
  shopGroup.add(hvac1);
  const hvac2 = createBoxWithEdges(1.3, 0.68, 1.1, hvacMat, 0.22);
  hvac2.position.set(-2.4, shopH + 0.53, -1.1);
  shopGroup.add(hvac2);

  const bonjourTex = createBonjourSignTexture();
  const bonjourSignMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: bonjourTex,
    roughness: 0.35,
    emissive: 0xffffff,
    emissiveIntensity: 0.12,
  });
  const bonjourSign = createBoxWithEdges(9.4, 1.2, 0.18, bonjourSignMat, 0.18);
  bonjourSign.position.set(0, 3.45, shopD / 2 + 0.08);
  shopGroup.add(bonjourSign);

  const awning = createBoxWithEdges(12.2, 0.16, 1.3, orangeAwningMat, 0.22);
  awning.position.set(0, 2.72, shopD / 2 + 0.60);
  shopGroup.add(awning);

  const shopWalk = createBoxWithEdges(13.1, 0.14, 1.75, sidewalkMat, 0.2);
  shopWalk.position.set(0, 0.07, shopD / 2 + 0.85);
  shopGroup.add(shopWalk);

  [-5.6, -2.8, 0, 2.8, 5.6].forEach((bx) => {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.88, 10), bollardYellowMat);
    bollard.position.set(bx, 0.44, shopD / 2 + 1.56);
    bollard.castShadow = true;
    shopGroup.add(bollard);
  });

  const glassPane = new THREE.Mesh(new THREE.BoxGeometry(11.4, 2.38, 0.1), glassMat);
  glassPane.position.set(0, 1.28, shopD / 2 + 0.02);
  shopGroup.add(glassPane);

  for (let mx = -5.6; mx <= 5.6; mx += 1.4) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.48, 0.16), frameMat);
    mullion.position.set(mx, 1.28, shopD / 2 + 0.03);
    shopGroup.add(mullion);
  }

  const shelfMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.7 });
  for (let sx = -4.2; sx <= 4.2; sx += 2.1) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.72, 0.52), shelfMat);
    shelf.position.set(sx, 0.94, shopD / 2 - 1.2);
    shopGroup.add(shelf);
  }

  const cooler1 = createBoxWithEdges(1.3, 0.96, 0.68, wallMat, 0.22);
  cooler1.position.set(-4.5, 0.60, shopD / 2 + 0.60);
  shopGroup.add(cooler1);

  const rack = createBoxWithEdges(1.1, 1.38, 0.56, orangeAwningMat, 0.22);
  rack.position.set(3.2, 0.80, shopD / 2 + 0.58);
  shopGroup.add(rack);

  const cooler2 = createBoxWithEdges(1.15, 1.48, 0.66, pumpRedMat, 0.22);
  cooler2.position.set(4.7, 0.86, shopD / 2 + 0.60);
  shopGroup.add(cooler2);

  buildingGroup.add(shopGroup);

  // RIGHT WING: Dual Service / Garage Bay (local X = +5.6 -> station X = +7.6)
  const bayGroup = new THREE.Group();
  bayGroup.name = 'service-bay';
  bayGroup.position.set(5.6, 0, -0.15);

  const bayW = 10.4, bayH = 4.15, bayD = 6.0;
  const bayBody = createBoxWithEdges(bayW, bayH, bayD, wallMat, 0.24);
  bayBody.position.set(0, bayH / 2, 0);
  bayGroup.add(bayBody);

  const bayCoping = createBoxWithEdges(bayW + 0.24, 0.24, bayD + 0.24, trimDarkMat, 0.22);
  bayCoping.position.set(0, bayH + 0.12, 0);
  bayGroup.add(bayCoping);

  const serviceSignTex = createServiceBaySignTexture();
  const serviceSignMat = new THREE.MeshStandardMaterial({
    color: serviceSignTex ? 0xffffff : 0x334155,
    map: serviceSignTex,
    roughness: 0.4,
    emissive: 0xffffff,
    emissiveIntensity: 0.1,
  });
  const serviceSign = createBoxWithEdges(7.6, 0.72, 0.16, serviceSignMat, 0.18);
  serviceSign.position.set(0, 3.55, bayD / 2 + 0.08);
  bayGroup.add(serviceSign);

  // Two wide garage service bays with visible red two-post hydraulic car lifts
  const recessMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
  const liftMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.5, metalness: 0.2 });

  [-2.35, 2.35].forEach((bx) => {
    const garageFrame = createBoxWithEdges(3.55, 2.95, 0.18, frameMat, 0.22);
    garageFrame.position.set(bx, 1.48, bayD / 2 + 0.06);
    bayGroup.add(garageFrame);

    const interiorRecess = new THREE.Mesh(new THREE.BoxGeometry(3.32, 2.82, 0.1), recessMat);
    interiorRecess.position.set(bx, 1.42, bayD / 2 + 0.04);
    bayGroup.add(interiorRecess);

    [-0.95, 0.95].forEach((lx) => {
      const liftPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.28, 0.06), liftMat);
      liftPost.position.set(bx + lx, 1.14, bayD / 2 + 0.10);
      bayGroup.add(liftPost);

      const liftArm = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.06), liftMat);
      liftArm.position.set(bx + lx * 0.72, 0.56, bayD / 2 + 0.10);
      bayGroup.add(liftArm);
    });

    const garageDoor = new THREE.Mesh(new THREE.BoxGeometry(3.34, 0.96, 0.10), doorMat);
    garageDoor.position.set(bx, 2.36, bayD / 2 + 0.14);
    bayGroup.add(garageDoor);

    for (let sy = 1.96; sy <= 2.78; sy += 0.18) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.03, 0.13), trimDarkMat);
      slat.position.set(bx, sy, bayD / 2 + 0.15);
      bayGroup.add(slat);
    }
  });

  // Utility & recycling bins beside the east end of the Service Bay
  [0x57534e, 0x16a34a, 0x2563eb].forEach((col, idx) => {
    const uBin = createBoxWithEdges(
      0.66,
      0.92,
      0.66,
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 }),
      0.22
    );
    uBin.position.set(bayW / 2 + 0.65, 0.46, -1.6 + idx * 0.92);
    bayGroup.add(uBin);
  });

  buildingGroup.add(bayGroup);
  root.add(buildingGroup);

  // =========================================================================
  // 4. AIR / WATER & TYRE SERVICE ISLAND (EASTERN FORECOURT)
  // =========================================================================
  const airIsland = new THREE.Group();
  airIsland.name = 'air-water-island';
  airIsland.position.set(16.2, 0.24, -0.5);

  const airCurb = createBoxWithEdges(2.2, 0.22, 4.6, islandConcreteMat, 0.22);
  airCurb.position.y = 0.11;
  airIsland.add(airCurb);

  const airMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
  const airTower = createBoxWithEdges(0.62, 1.55, 0.42, airMat, 0.2);
  airTower.position.set(0, 0.98, 0);
  airIsland.add(airTower);
  const airFace = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.45), whiteMetalMat);
  airFace.position.set(0, 1.38, 0);
  airIsland.add(airFace);

  [-1.8, 1.8].forEach((bz) => {
    [-0.65, 0.65].forEach((bx) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.88, 10), bollardYellowMat);
      b.position.set(bx, 0.60, bz);
      b.castShadow = true;
      airIsland.add(b);
    });
  });
  root.add(airIsland);

  // =========================================================================
  // 5. TALL TOTEM PRICE SIGN (VICTORIA PARADE), ENTRANCE ARROW & GIVE WAY SIGN
  // =========================================================================
  const totemGroup = new THREE.Group();
  totemGroup.name = 'price-pylon';
  totemGroup.position.set(-25.8, 0.24, -3.6);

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

  const plinth = createBoxWithEdges(1.25, 0.48, 1.55, new THREE.MeshStandardMaterial({ color: 0xa8a29e }), 0.22);
  plinth.position.y = 0.24;
  totemGroup.add(plinth);

  const spine = createBoxWithEdges(0.66, 8.2, 0.82, pylonGreyMat, 0.24);
  spine.position.set(0, 4.1, -0.58);
  totemGroup.add(spine);

  const logoCabinet = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 2.4, 2.4),
    [logoMat, logoMat, pylonGreyMat, pylonGreyMat, pylonGreyMat, pylonGreyMat]
  );
  logoCabinet.position.set(0, 6.95, 0.36);
  logoCabinet.castShadow = true;
  addArchitecturalEdges(logoCabinet, 25, 0.24);
  totemGroup.add(logoCabinet);

  const priceCabinet = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 3.0, 1.96),
    [priceMat, priceMat, pylonGreyMat, pylonGreyMat, pylonGreyMat, pylonGreyMat]
  );
  priceCabinet.position.set(0, 4.05, 0.26);
  priceCabinet.castShadow = true;
  addArchitecturalEdges(priceCabinet, 25, 0.24);
  totemGroup.add(priceCabinet);

  root.add(totemGroup);

  // Victoria Parade North Entry red-arrow sign beside Traps Bar (seen in Street View)
  const entryArrowTex = createEntryArrowSignTexture();
  const entrySign = new THREE.Group();
  entrySign.position.set(-25.4, 0.24, -18.8);
  const ePost = createBoxWithEdges(0.32, 1.35, 0.92, pylonGreyMat, 0.2);
  ePost.position.y = 0.68;
  entrySign.add(ePost);
  if (entryArrowTex) {
    const eMat = new THREE.MeshStandardMaterial({ map: entryArrowTex, roughness: 0.35 });
    const eFace = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), eMat);
    eFace.rotation.y = -Math.PI / 2;
    eFace.position.set(-0.17, 0.92, 0);
    entrySign.add(eFace);
  }
  root.add(entrySign);

  // Secondary directional TotalEnergies sign near Loftus Street exit
  const smallSign = new THREE.Group();
  smallSign.position.set(13.8, 0.24, 18.6);
  const sPost = createBoxWithEdges(1.05, 1.95, 0.26, pylonGreyMat, 0.22);
  sPost.position.y = 0.98;
  smallSign.add(sPost);
  const sHeader = createBoxWithEdges(1.08, 0.54, 0.28, logoMat, 0.18);
  sHeader.position.y = 1.72;
  smallSign.add(sHeader);
  root.add(smallSign);

  // Iconic SE Corner GIVE WAY sign at Loftus Street & Carnavon Street (seen in Street View)
  const gwGroup = new THREE.Group();
  gwGroup.position.set(HW - 1.2, 0.24, HD - 1.2);
  gwGroup.rotation.y = Math.PI * 0.25;
  const gwPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 2.7, 8),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.4 })
  );
  gwPole.position.y = 1.35;
  gwGroup.add(gwPole);
  const gwTex = createGiveWayTexture();
  const gwBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: gwTex,
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide,
      roughness: 0.35,
    })
  );
  gwBoard.position.set(0, 2.45, 0.05);
  gwGroup.add(gwBoard);
  root.add(gwGroup);

  // =========================================================================
  // 6. REFUELING & PARKED SUVA VEHICLES (MATCHING BUSY REAL-WORLD FORECOURT)
  // =========================================================================
  [
    { x: -6.8, z: 3.4, ry: Math.PI / 2, color: 0xd1d5db, suv: false },     // Silver sedan refueling
    { x: -12.4, z: 1.6, ry: Math.PI / 2, color: 0x1d4ed8, suv: true },     // Blue pickup/SUV refueling (image 4)
    { x: -20.8, z: -16.6, ry: 0.04, color: 0xcbd5e1, suv: false },         // Parked beside Traps Bar
    { x: 10.2, z: -8.2, ry: 0.12, color: 0xf1f5f9, suv: true },            // Parked outside Service Bay
    { x: 16.4, z: 14.8, ry: Math.PI, color: 0xdc2626, suv: true },         // Red SUV in SE Loftus St bay (image 5)
    { x: 21.4, z: 14.8, ry: Math.PI, color: 0x334155, suv: false },        // Dark sedan in SE Loftus St bay
    { x: 22.6, z: -6.4, ry: -Math.PI / 2, color: 0xe2e8f0, suv: false },   // White sedan along Carnavon St
    { x: 22.6, z: -11.6, ry: -Math.PI / 2, color: 0x475569, suv: true },   // Charcoal SUV along Carnavon St
  ].forEach((v) => {
    const mesh = createVehicleMesh(v.color, v.suv);
    mesh.position.set(v.x, 0.24, v.z);
    mesh.rotation.y = v.ry;
    root.add(mesh);
  });

  // =========================================================================
  // 7. PLANTERS, GUARDRAIL, HIBISCUS BUSHES, PALMS, WALLS & STREETLAMPS
  // =========================================================================
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.75 });
  const stoneWallMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.88 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x57483b, roughness: 0.95 });
  const boundaryWallMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.8 });

  function addPlanter(x, z, w, d, stone = false) {
    const g = new THREE.Group();
    g.position.set(x, 0.23, z);
    const curb = createBoxWithEdges(w, 0.30, d, stone ? stoneWallMat : curbMat, 0.22);
    curb.position.y = 0.15;
    g.add(curb);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(w - 0.26, 0.26, d - 0.26), soilMat);
    soil.position.y = 0.18;
    g.add(soil);
    root.add(g);
  }

  // Low stone planter along Victoria Parade between the two driveways (matches image 4!)
  addPlanter(-25.8, -5.0, 2.0, 12.2, true);
  // SW Corner L-shaped planter bed (Victoria Parade & Loftus Street)
  addPlanter(-25.8, 14.0, 2.0, 10.6, true);
  addPlanter(-11.4, 18.8, 28.8, 2.0, false);
  // SE Loftus St & East Carnavon St perimeter planter strips
  addPlanter(20.6, 18.8, 11.8, 1.8, false);
  addPlanter(26.1, -1.5, 1.8, 36.2, false);

  // Steel Tubular Pedestrian Guardrail along Loftus Street SE & Carnavon Street (images 4, 5, 6!)
  addGuardrailRun(root, 13.6, HD - 0.55, HW - 3.2, HD - 0.55, 0.24);
  addGuardrailRun(root, HW - 0.55, HD - 3.2, HW - 0.55, -18.5, 0.24);

  // Blooming Red Fijian Hibiscus bushes along Victoria Parade & Loftus Street
  [
    [-25.8, -9.6], [-25.8, -7.2], [-25.8, -0.4],
    [-25.8, 10.4], [-25.8, 13.4], [-25.8, 16.6],
    [-23.2, 18.8], [-19.4, 18.8], [-15.2, 18.8], [-11.0, 18.8], [-6.8, 18.8], [-2.2, 18.8], [1.6, 18.8],
  ].forEach(([hx, hz], idx) => {
    const bush = createHibiscusBush(0.95 + (idx % 2) * 0.14, true);
    bush.position.set(hx, 0.48, hz);
    root.add(bush);
  });

  // Tropical foliage shrubs along SE Loftus St & East Carnavon St planters
  [16.2, 19.6, 23.0].forEach((px, i) => {
    const shrub = createHibiscusBush(0.85, i === 1);
    shrub.position.set(px, 0.48, 18.8);
    root.add(shrub);
  });
  [-16.5, -12.0, -7.5, -3.0, 1.5, 6.0, 10.5, 14.5].forEach((pz, i) => {
    const shrub = createHibiscusBush(0.82, i % 3 === 0);
    shrub.position.set(26.1, 0.48, pz);
    root.add(shrub);
  });

  // Small ornamental corner palm on Loftus St planter
  const cornerPalm = createCoconutPalm(palmCrowns, 3.0, 0.2, 0.2, 1);
  cornerPalm.position.set(-14.2, 0.48, 18.7);
  root.add(cornerPalm);

  // Rear-left shade tree beside Traps Bar
  const rearLeftTree = createLeafyTree(5.0);
  rearLeftTree.position.set(-25.5, 0.48, -19.2);
  root.add(rearLeftTree);

  // Tall Coconut Palm Trees framing the full block perimeter
  [
    { x: -24.0, z: -19.6, h: 8.6, lx: -0.4, lz: 0.3 },
    { x: -15.5, z: -19.6, h: 6.8, lx: 0.3, lz: 0.2 },
    { x: -1.5, z: -19.6, h: 7.8, lx: -0.2, lz: -0.3 },
    { x: 15.2, z: -19.4, h: 8.4, lx: 0.35, lz: 0.25 },
    { x: 25.8, z: -18.5, h: 8.2, lx: 0.4, lz: 0.3 },
    { x: 26.0, z: 3.5, h: 7.4, lx: 0.35, lz: 0.2 },
  ].forEach((p, idx) => {
    const palm = createCoconutPalm(palmCrowns, p.h, p.lx, p.lz, idx + 2);
    palm.position.set(p.x, 0.24, p.z);
    root.add(palm);
  });

  // Full-length Northern Boundary Wall & NW Steel Grille Fence (along Traps Bar / rear neighbors)
  const backWall = createBoxWithEdges(HW * 2 - 0.8, 1.7, 0.26, boundaryWallMat, 0.22);
  backWall.position.set(0, 1.09, -HD + 0.35);
  root.add(backWall);

  const fenceBarMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 });
  const barGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.9, 6);
  for (let fx = -24.5; fx <= -13.0; fx += 0.4) {
    const bar = new THREE.Mesh(barGeo, fenceBarMat);
    bar.position.set(fx, 1.19, -HD + 0.55);
    root.add(bar);
  }

  // 5 Modern Curved Gooseneck Streetlamps around Victoria Parade, Loftus Street & Carnavon Street
  [
    { x: -HW + 0.7, z: 13.5, ry: Math.PI },
    { x: -HW + 0.7, z: -10.5, ry: Math.PI },
    { x: -6.5, z: HD - 0.7, ry: -Math.PI / 2 },
    { x: 16.5, z: HD - 0.7, ry: -Math.PI / 2 },
    { x: HW - 0.7, z: -5.5, ry: 0 },
  ].forEach((l) => {
    const lamp = createStreetLamp();
    lamp.position.set(l.x, 0.24, l.z);
    lamp.rotation.y = l.ry;
    root.add(lamp);
  });

  return root;
}
