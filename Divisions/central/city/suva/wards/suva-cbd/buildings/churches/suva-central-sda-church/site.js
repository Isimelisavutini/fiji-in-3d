/*
  Suva Central Seventh-Day Adventist Church & Parish Hall compound,
  bounded by Thurston Street, Gorrie Street, and FHL Tower (Lot 3, Suva CBD).
  Replaces generic OSM footprints #384 (parish hall) and #385 (heritage sanctuary)
  with their bespoke 3D architecture, manicured green lawn, Gorrie St concrete
  courtyard, and white perimeter picket fencing.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { terrain } from '../../../../../../../../../city/world/terrain/index.js';

export const SDA_CHURCH_OSM_INDICES = new Set([384, 385]);

const LAWN_POLYGON = [
  [-980.0, 483.5],
  [-923.5, 490.0],
  [-922.5, 503.0],
  [-950.5, 534.5],
  [-978.5, 498.0],
];

const COURTYARD_POLYGON = [
  [-947.8, 516.8],
  [-935.5, 524.0],
  [-946.5, 534.8],
  [-957.0, 523.5],
];

function createGablePrism(width, ridgeHeight, length, material) {
  const s = new THREE.Shape();
  s.moveTo(-width / 2, 0);
  s.lineTo(width / 2, 0);
  s.lineTo(0, ridgeHeight);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: length, bevelEnabled: false });
  geo.translate(0, 0, -length / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createPitchedRoof(width, ridgeHeight, length, overhang, material) {
  const halfW = width / 2 + overhang;
  const slopeLen = Math.hypot(halfW, ridgeHeight);
  const slopeAngle = Math.atan2(ridgeHeight, halfW);
  const group = new THREE.Group();
  const thickness = 0.16;
  const panelGeo = new THREE.BoxGeometry(slopeLen, thickness, length + overhang * 2);

  const left = new THREE.Mesh(panelGeo, material);
  left.position.set(-halfW / 2, ridgeHeight / 2, 0);
  left.rotation.z = slopeAngle;
  left.castShadow = true;
  left.receiveShadow = true;
  group.add(left);

  const right = new THREE.Mesh(panelGeo, material);
  right.position.set(halfW / 2, ridgeHeight / 2, 0);
  right.rotation.z = -slopeAngle;
  right.castShadow = true;
  right.receiveShadow = true;
  group.add(right);

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, length + overhang * 2 + 0.08), material);
  ridge.position.set(0, ridgeHeight + 0.04, 0);
  group.add(ridge);

  return group;
}

function createGothicWindow(width, height, frameMat, glassMat) {
  const g = new THREE.Group();
  const rectH = height * 0.72;
  const archR = width / 2;

  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.18, rectH, 0.14), frameMat);
  frame.position.y = rectH / 2;
  g.add(frame);

  const pane = new THREE.Mesh(new THREE.BoxGeometry(width, rectH - 0.12, 0.18), glassMat);
  pane.position.y = rectH / 2;
  g.add(pane);

  // Pointed-arch upper lancet cap
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(archR, archR, 0.18, 12, 1, false, 0, Math.PI), glassMat);
  arch.rotation.z = Math.PI / 2;
  arch.rotation.y = Math.PI / 2;
  arch.scale.set(1, 1.35, 1);
  arch.position.y = rectH;
  g.add(arch);

  const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.12, 0.24), frameMat);
  sill.position.y = 0.04;
  g.add(sill);

  return g;
}

function createPolygonGround(pts, yOffset, material) {
  const shape = new THREE.Shape();
  pts.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, terrain.ground(x, z) + yOffset);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

function addFenceSegment(group, a, b, wallMat, fenceMat, { gateGap = null } = {}) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  if (len < 1) return;
  const ux = dx / len;
  const uz = dz / len;
  const yaw = Math.atan2(dx, dz);

  const spans = gateGap
    ? [[0, Math.max(0, gateGap[0])], [Math.min(len, gateGap[1]), len]]
    : [[0, len]];

  for (const [s0, s1] of spans) {
    const sl = s1 - s0;
    if (sl < 0.8) continue;
    const sm = (s0 + s1) / 2;
    const mx = a[0] + ux * sm;
    const mz = a[1] + uz * sm;
    const gy = terrain.ground(mx, mz);

    // Low white concrete plinth base wall
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.45, sl), wallMat);
    base.position.set(mx, gy + 0.22, mz);
    base.rotation.y = yaw;
    base.receiveShadow = true;
    group.add(base);

    // Upper and lower horizontal fence rails
    for (const ry of [0.68, 1.38]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, sl), fenceMat);
      rail.position.set(mx, gy + ry, mz);
      rail.rotation.y = yaw;
      group.add(rail);
    }

    // Square fence pillars every ~3.2 m (including span endpoints / gate posts)
    const pillars = Math.max(2, Math.round(sl / 3.2) + 1);
    for (let i = 0; i < pillars; i++) {
      const s = s0 + (sl * i) / (pillars - 1);
      const px = a[0] + ux * s;
      const pz = a[1] + uz * s;
      const py = terrain.ground(px, pz);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.62, 0.28), wallMat);
      post.position.set(px, py + 0.81, pz);
      post.rotation.y = yaw;
      post.castShadow = true;
      group.add(post);
    }
  }
}

export function buildSuvaCentralSdaChurch(scene) {
  const root = new THREE.Group();
  root.name = 'suva-central-sda-church';

  const matCreamWall = new THREE.MeshStandardMaterial({ color: 0xe9e3d5, roughness: 0.86, metalness: 0.03 });
  const matTrimWhite = new THREE.MeshStandardMaterial({ color: 0xf4f2eb, roughness: 0.72, metalness: 0.04 });
  const matRoofSheet = new THREE.MeshStandardMaterial({ color: 0xc9c4b8, roughness: 0.66, metalness: 0.16 });
  const matGlassDark = new THREE.MeshPhysicalMaterial({
    color: 0x22333f,
    roughness: 0.14,
    metalness: 0.18,
    clearcoat: 0.8,
  });
  const matDoorTimber = new THREE.MeshStandardMaterial({ color: 0x5c3e2b, roughness: 0.74 });
  const matLawn = new THREE.MeshStandardMaterial({ color: 0x4b7d37, roughness: 0.94 });
  const matConcrete = new THREE.MeshStandardMaterial({ color: 0xc8c3b8, roughness: 0.92 });
  const matFoliage = new THREE.MeshStandardMaterial({ color: 0x29592d, roughness: 0.86 });

  // 1. Compound green lawn & Gorrie St paved courtyard
  const lawn = createPolygonGround(LAWN_POLYGON, 0.07, matLawn);
  lawn.name = 'sda-church-lawn';
  root.add(lawn);

  const courtyard = createPolygonGround(COURTYARD_POLYGON, 0.11, matConcrete);
  courtyard.name = 'sda-church-courtyard';
  root.add(courtyard);

  // 2. White perimeter fence & low concrete plinth along Thurston St and Gorrie St
  addFenceSegment(root, LAWN_POLYGON[0], LAWN_POLYGON[1], matTrimWhite, matTrimWhite, { gateGap: [43, 49] });
  addFenceSegment(root, LAWN_POLYGON[4], LAWN_POLYGON[3], matTrimWhite, matTrimWhite, { gateGap: [31, 38] });
  addFenceSegment(root, LAWN_POLYGON[0], LAWN_POLYGON[4], matTrimWhite, matTrimWhite);

  // Corner shrubs at the Thurston St / Gorrie St point
  const shrubGeo = new THREE.DodecahedronGeometry(0.95, 1);
  for (const [sx, sz, sc] of [
    [-976.5, 493.5, 1.25],
    [-974.5, 488.5, 1.05],
    [-971.5, 486.0, 0.9],
    [-973.0, 502.5, 1.1],
  ]) {
    const sh = new THREE.Mesh(shrubGeo, matFoliage);
    sh.position.set(sx, terrain.ground(sx, sz) + 0.75 * sc, sz);
    sh.scale.set(sc * 1.1, sc * 0.85, sc * 1.1);
    sh.castShadow = true;
    root.add(sh);
  }

  // 3. Building #384 — Church Parish Hall (adjacent to FHL Tower's Thurston St ramp)
  {
    const hall = new THREE.Group();
    hall.name = 'sda-parish-hall';
    const hx = -936.8;
    const hz = 511.6;
    const hy = terrain.ground(hx, hz);
    hall.position.set(hx, hy, hz);
    hall.rotation.y = Math.atan2(0.51, -0.86);

    const w = 13.6;
    const d = 17.8;
    const wallH = 3.8;
    const ridgeH = 2.6;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.7, d + 0.4), matConcrete);
    plinth.position.y = -0.15;
    hall.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), matCreamWall);
    body.position.y = wallH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    hall.add(body);

    const gable = createGablePrism(w, ridgeH, d, matCreamWall);
    gable.position.y = wallH;
    hall.add(gable);

    const roof = createPitchedRoof(w, ridgeH, d, 0.75, matRoofSheet);
    roof.position.y = wallH;
    hall.add(roof);

    // Front gable porch & double doors facing Thurston Street (+Z)
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 2.2), matRoofSheet);
    porchRoof.position.set(0, 3.05, d / 2 + 1.0);
    hall.add(porchRoof);
    for (const px of [-2.4, 2.4]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.0, 0.24), matTrimWhite);
      col.position.set(px, 1.5, d / 2 + 1.85);
      hall.add(col);
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.45, 0.16), matDoorTimber);
    door.position.set(0, 1.25, d / 2 + 0.04);
    hall.add(door);

    // Side windows along both flanks
    for (const side of [-1, 1]) {
      for (let z = -6.0; z <= 6.0; z += 3.0) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 1.45), matGlassDark);
        win.position.set(side * (w / 2 + 0.03), 2.15, z);
        hall.add(win);
      }
    }

    root.add(hall);
  }

  // 4. Building #385 — Suva Central Seventh-Day Adventist Church (heritage sanctuary)
  {
    const church = new THREE.Group();
    church.name = 'sda-main-sanctuary';
    const cx = -955.6;
    const cz = 503.4;
    const cy = terrain.ground(cx, cz);
    church.position.set(cx, cy, cz);
    // Align local +X along #385 long axis e0: (0.912, 0.412)
    church.rotation.y = Math.atan2(-0.412, 0.912);

    const naveLen = 22.0;
    const naveW = 11.8;
    const wallH = 6.2;
    const ridgeH = 4.1;

    // Foundation plinth for slope stability
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(naveLen + 0.5, 0.9, naveW + 0.5), matConcrete);
    plinth.position.y = -0.2;
    church.add(plinth);

    // Main nave body
    const naveBody = new THREE.Mesh(new THREE.BoxGeometry(naveLen, wallH, naveW), matCreamWall);
    naveBody.position.y = wallH / 2;
    naveBody.castShadow = true;
    naveBody.receiveShadow = true;
    church.add(naveBody);

    // Gable end walls & pitched roof oriented along local X (rotateY(PI/2))
    const naveGable = createGablePrism(naveW, ridgeH, naveLen, matCreamWall);
    naveGable.rotation.y = Math.PI / 2;
    naveGable.position.y = wallH;
    church.add(naveGable);

    const naveRoof = createPitchedRoof(naveW, ridgeH, naveLen, 0.72, matRoofSheet);
    naveRoof.rotation.y = Math.PI / 2;
    naveRoof.position.y = wallH;
    church.add(naveRoof);

    // Subtle white cross finial atop the Thurston/FHL-facing east gable peak
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.85, 0.16), matTrimWhite);
    crossV.position.set(naveLen / 2 + 0.1, wallH + ridgeH + 0.75, 0);
    church.add(crossV);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1.05), matTrimWhite);
    crossH.position.set(naveLen / 2 + 0.1, wallH + ridgeH + 1.15, 0);
    church.add(crossH);

    // Exterior buttress pilasters & tall arched nave windows along both sides (Thurston -Z & Gorrie +Z)
    for (const side of [-1, 1]) {
      for (let x = -8.5; x <= 8.5; x += 3.4) {
        const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.45, wallH, 0.42), matTrimWhite);
        pilaster.position.set(x, wallH / 2, side * (naveW / 2 + 0.12));
        church.add(pilaster);
      }
      for (let x = -6.8; x <= 6.8; x += 3.4) {
        const win = createGothicWindow(1.15, 2.8, matTrimWhite, matGlassDark);
        win.position.set(x, 2.2, side * (naveW / 2 + 0.04));
        church.add(win);
      }
    }

    // Signature paired Gothic pointed-arch windows on the east gable end (visible in front sunset photo!)
    for (const wz of [-2.2, 2.2]) {
      const gw = createGothicWindow(1.25, 3.1, matTrimWhite, matGlassDark);
      gw.rotation.y = Math.PI / 2;
      gw.position.set(naveLen / 2 + 0.06, 2.4, wz);
      church.add(gw);
    }

    // Projecting front chapel / entrance portico wing facing Thurston Street (-Z, matching #385 e2-e4)
    const porchW = 9.4;
    const porchD = 5.4;
    const porchH = 4.6;
    const porchRidge = 2.1;
    const porchGroup = new THREE.Group();
    porchGroup.position.set(5.4, 0, -(naveW / 2 + porchD / 2 - 0.3));

    const porchBody = new THREE.Mesh(new THREE.BoxGeometry(porchW, porchH, porchD), matCreamWall);
    porchBody.position.y = porchH / 2;
    porchBody.castShadow = true;
    porchBody.receiveShadow = true;
    porchGroup.add(porchBody);

    const porchGable = createGablePrism(porchW, porchRidge, porchD, matCreamWall);
    porchGable.position.y = porchH;
    porchGroup.add(porchGable);

    const porchRoof = createPitchedRoof(porchW, porchRidge, porchD, 0.6, matRoofSheet);
    porchRoof.position.y = porchH;
    porchGroup.add(porchRoof);

    // Paired Gothic windows + arched entry door facing Thurston St
    for (const px of [-2.3, 2.3]) {
      const pw = createGothicWindow(1.05, 2.35, matTrimWhite, matGlassDark);
      pw.position.set(px, 1.75, -porchD / 2 - 0.05);
      porchGroup.add(pw);
    }
    const frontDoor = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.6, 0.18), matDoorTimber);
    frontDoor.position.set(0, 1.35, -porchD / 2 - 0.04);
    porchGroup.add(frontDoor);

    const frontSteps = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.42, 1.4), matConcrete);
    frontSteps.position.set(0, 0.21, -porchD / 2 - 0.72);
    porchGroup.add(frontSteps);

    church.add(porchGroup);

    // West / Gorrie-corner rear vestry annex & entry steps (matches aerial photo)
    const annexW = 5.2;
    const annexD = 8.4;
    const annexH = 4.2;
    const annex = new THREE.Mesh(new THREE.BoxGeometry(annexW, annexH, annexD), matCreamWall);
    annex.position.set(-(naveLen / 2 + annexW / 2 - 0.4), annexH / 2, 0.4);
    annex.castShadow = true;
    annex.receiveShadow = true;
    church.add(annex);

    const annexRoof = new THREE.Mesh(new THREE.BoxGeometry(annexW + 0.5, 0.28, annexD + 0.5), matRoofSheet);
    annexRoof.position.set(-(naveLen / 2 + annexW / 2 - 0.4), annexH + 0.14, 0.4);
    church.add(annexRoof);

    const rearSteps = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 3.4), matConcrete);
    rearSteps.position.set(-(naveLen / 2 + annexW + 0.6), 0.32, 0.4);
    church.add(rearSteps);

    root.add(church);
  }

  scene.add(root);
  return { group: root, center: { x: -950, z: 506 } };
}
