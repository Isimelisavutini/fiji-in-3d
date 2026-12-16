// Suite 7B, Level 7, FHL Tower: ILLUSTRATIVE fitted-out office used by the showcase's 3D suite tour.
// This is not the real fit-out. It stays labelled "Illustrative layout" until FHL Properties supplies
// floor plans and photos. Everything is built in 1:1 metres in the same local frame as architecture.js
// (shape (x, y) -> world (x, -y)), so the suite sits exactly inside the curved prow of the Level 7 floor plate.

export const SUITE_7B = {
  id: '7B',
  level: 7,
  name: 'Suite 7B',
  layout: 'illustrative',
  // Partition wall between Suite 7B (the curved Gordon/Thurston prow) and the rest of Level 7.
  partitionX: -6.2,
  door: { z0: -1.2, z1: 0.6 },
};

// Camera stops inside the suite. pos = eye position, look = point the camera faces.
export const SUITE_7B_VIEWS = [
  { id: 'arrive', label: 'Harbour corner', pos: [-21.6, 1.62, 6.8], look: [-11, 1.0, -2.5] },
  { id: 'entrance', label: 'Entrance', pos: [-7.0, 1.62, -0.3], look: [-20, 1.1, 2.0] },
  { id: 'reception', label: 'Reception', pos: [-12.6, 1.62, 2.6], look: [-9.5, 0.9, -3.4] },
  { id: 'open-plan', label: 'Open-plan desks', pos: [-14.2, 1.62, 4.6], look: [-21, 0.7, -0.5] },
  { id: 'meeting', label: 'Meeting room', pos: [-8.7, 1.62, -7.4], look: [-13.5, 0.9, -11] },
  { id: 'kitchen', label: 'Kitchenette', pos: [-15.2, 1.62, -5.6], look: [-17.2, 0.9, -12.4] },
  { id: 'lounge', label: 'Lounge & views', pos: [-15.0, 1.62, 2.4], look: [-18.5, 1.3, 14] },
];

// Keep only the part of a polygon with x <= maxX (one-plane Sutherland-Hodgman clip).
function clipLeftOf(points, maxX) {
  const out = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const aIn = a.x <= maxX;
    const bIn = b.x <= maxX;
    if (aIn) out.push(a);
    if (aIn !== bIn) {
      const t = (maxX - a.x) / (b.x - a.x);
      out.push({ x: maxX, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}

function polygonArea(points) {
  let a = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const q = points[(i + 1) % points.length];
    a += p.x * q.y - q.x * p.y;
  }
  return Math.abs(a) / 2;
}

function makeSignTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#21343b';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#d9b46a';
  ctx.font = '600 92px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SUITE 7B', 256, 104);
  ctx.fillStyle = '#b9f3d9';
  ctx.font = '600 30px system-ui, sans-serif';
  ctx.fillText('LEVEL 7 · FHL TOWER', 256, 184);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the furnished Suite 7B interior.
 * @param THREE three.js namespace
 * @param opts.createTowerFootprintShape from createFhlTowerArchitecture()
 * @param opts.floorY world Y of the Level 7 slab top
 * @param opts.ceilingY world Y of the Level 7 ceiling underside
 */
export function createSuite7B(THREE, { createTowerFootprintShape, floorY, ceilingY }) {
  const group = new THREE.Group();
  group.name = 'fhl-suite-7b';
  group.position.y = floorY;
  const H = ceilingY - floorY; // clear ceiling height

  const mat = (color, roughness = 0.7, metalness = 0.02, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const M = {
    carpet: mat(0x4b5661, 0.98),
    rug: mat(0x8e6f55, 0.95),
    wall: mat(0xebe7df, 0.85, 0.02, { emissive: new THREE.Color(0xebe7df), emissiveIntensity: 0.32 }),
    timber: mat(0xa8774c, 0.55),
    deskTop: mat(0xf2f0ea, 0.45),
    metal: mat(0x2b2f33, 0.45, 0.6),
    chair: mat(0x2f6d6b, 0.8),
    chairDark: mat(0x23282c, 0.75),
    screen: mat(0x0f1418, 0.3, 0.2, { emissive: new THREE.Color(0x2a5d7a), emissiveIntensity: 0.55 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0xcfe9f1, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false,
    }),
    frame: mat(0x30363b, 0.5, 0.5),
    quartz: mat(0xe2ded6, 0.35),
    cabinet: mat(0x3e4b54, 0.6),
    fridge: mat(0xcfd3d5, 0.3, 0.6),
    sofa: mat(0xc6b497, 0.9),
    pot: mat(0x5b5148, 0.8),
    leaf: mat(0x3e7a45, 0.85),
    leafLight: mat(0x5c9a58, 0.85),
    stripe: mat(0xd9b46a, 0.4, 0.3),
  };

  const add = (geo, material, x, y, z, rotY = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    m.castShadow = false;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  const box = (w, h, d, material, x, y, z, rotY = 0) => add(new THREE.BoxGeometry(w, h, d), material, x, y, z, rotY);
  const cyl = (r0, r1, h, material, x, y, z, seg = 16) => add(new THREE.CylinderGeometry(r0, r1, h, seg), material, x, y, z);

  // ---- Floor: carpet clipped to the suite (curved prow west of the partition) ----
  const plate = createTowerFootprintShape(0.62).getSpacedPoints(220).map(p => ({ x: p.x, y: p.y }));
  const suitePoly = clipLeftOf(plate, SUITE_7B.partitionX);
  const areaSqm = polygonArea(suitePoly);
  const carpetShape = new THREE.Shape(suitePoly.map(p => new THREE.Vector2(p.x, p.y)));
  const carpetGeo = new THREE.ShapeGeometry(carpetShape);
  carpetGeo.rotateX(-Math.PI / 2); // (x, y) -> (x, -y) in world, matching architecture.js
  const carpet = add(carpetGeo, M.carpet, 0, 0.012, 0);
  carpet.material.side = THREE.DoubleSide;

  // ---- Partition wall with glass entry door ----
  const zs = suitePoly.filter(p => Math.abs(p.x - SUITE_7B.partitionX) < 1e-6).map(p => -p.y);
  const zMin = Math.min(...zs);
  const zMax = Math.max(...zs);
  const px = SUITE_7B.partitionX;
  const { z0: d0, z1: d1 } = SUITE_7B.door;
  box(0.14, H, d0 - zMin, M.wall, px, H / 2, (zMin + d0) / 2);
  box(0.14, H, zMax - d1, M.wall, px, H / 2, (d1 + zMax) / 2);
  box(0.14, H - 2.3, d1 - d0, M.wall, px, 2.3 + (H - 2.3) / 2, (d0 + d1) / 2);
  box(0.03, 2.3, d1 - d0 - 0.06, M.glass, px, 1.15, (d0 + d1) / 2);
  box(0.06, 1.1, 0.04, M.metal, px - 0.08, 1.05, d1 - 0.18);

  // Feature timber panel + suite sign on the inside face of the partition
  box(0.05, H - 0.3, 3.6, M.timber, px - 0.1, (H - 0.3) / 2, 2.6);
  const signTex = makeSignTexture(THREE);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 0.8),
    new THREE.MeshStandardMaterial({ map: signTex, color: signTex ? 0xffffff : 0x21343b, roughness: 0.5, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.25 }),
  );
  sign.position.set(px - 0.14, 1.65, 2.6);
  sign.rotation.y = -Math.PI / 2;
  group.add(sign);

  // ---- Reception ----
  box(2.8, 1.05, 0.75, M.timber, -9.5, 0.525, -3.35);
  box(3.0, 0.05, 0.95, M.deskTop, -9.5, 1.08, -3.3);
  box(2.4, 0.04, 0.6, M.deskTop, -9.5, 0.74, -3.75);
  box(0.6, 0.34, 0.04, M.screen, -9.0, 0.95, -3.6);
  chair(-9.5, -4.35, 0);

  // ---- Glass meeting room ----
  const mx0 = -14.2;
  const mx1 = -8.0;
  const mz0 = -12.4;
  const mz1 = -6.8;
  const glassWall = (len, x, z, rotY) => {
    box(len, H - 0.02, 0.03, M.glass, x, H / 2, z, rotY);
    box(len, 0.06, 0.06, M.frame, x, H - 0.03, z, rotY);
    box(len, 0.06, 0.06, M.frame, x, 0.03, z, rotY);
  };
  // front (with a 1.0 m door gap), west and east glass walls
  glassWall(mx1 - mx0 - 1.0 - 0.6, (mx0 + (mx1 - 1.6)) / 2, mz1, 0);
  glassWall(0.6, mx1 - 0.3, mz1, 0);
  glassWall(mz1 - mz0, mx0, (mz0 + mz1) / 2, Math.PI / 2);
  glassWall(mz1 - mz0, mx1, (mz0 + mz1) / 2, Math.PI / 2);
  box(0.04, 1.2, 0.02, M.stripe, mx1 - 1.05, 1.1, mz1 + 0.03);
  const mcx = (mx0 + mx1) / 2;
  const mcz = (mz0 + mz1) / 2;
  box(3.2, 0.06, 1.25, M.timber, mcx, 0.74, mcz);
  box(0.12, 0.7, 0.8, M.metal, mcx - 1.1, 0.36, mcz);
  box(0.12, 0.7, 0.8, M.metal, mcx + 1.1, 0.36, mcz);
  for (const dx of [-1.05, 0, 1.05]) {
    chair(mcx + dx, mcz - 1.0, Math.PI);
    chair(mcx + dx, mcz + 1.0, 0);
  }
  box(1.6, 0.92, 0.06, M.screen, mx0 + 0.12, 1.45, mcz, Math.PI / 2);
  plant(mx1 - 0.45, mz0 + 0.45, 0.9);

  // ---- Kitchenette along the rear glass ----
  box(2.9, 0.88, 0.62, M.cabinet, -16.95, 0.44, -12.0);
  box(2.95, 0.04, 0.66, M.quartz, -16.95, 0.9, -12.0);
  box(0.5, 0.06, 0.36, M.metal, -16.4, 0.93, -12.0);
  box(0.8, 1.9, 0.68, M.fridge, -15.05, 0.95, -12.0);
  box(0.42, 0.32, 0.36, M.metal, -17.9, 1.08, -12.05);
  const tableTop = cyl(0.55, 0.55, 0.04, M.deskTop, -17.0, 1.02, -9.6, 28);
  tableTop.receiveShadow = true;
  cyl(0.05, 0.05, 1.0, M.metal, -17.0, 0.5, -9.6);
  cyl(0.3, 0.3, 0.02, M.metal, -17.0, 0.01, -9.6, 20);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const sx = -17.0 + Math.cos(a) * 0.85;
    const sz = -9.6 + Math.sin(a) * 0.85;
    cyl(0.2, 0.2, 0.06, M.chair, sx, 0.72, sz, 18);
    cyl(0.03, 0.03, 0.7, M.metal, sx, 0.35, sz, 8);
  }

  // ---- Open-plan bench: 8 desks, two facing rows ----
  for (let i = 0; i < 4; i++) {
    const dx = -22.0 + i * 1.6;
    for (const side of [-1, 1]) {
      const dz = side * 0.42;
      box(1.5, 0.04, 0.78, M.deskTop, dx, 0.74, dz);
      box(0.04, 0.72, 0.7, M.metal, dx - 0.72, 0.36, dz);
      box(0.6, 0.36, 0.03, M.screen, dx, 1.02, dz - side * 0.22);
      box(0.06, 0.2, 0.06, M.metal, dx, 0.86, dz - side * 0.27);
      box(0.42, 0.02, 0.14, M.chairDark, dx + 0.05, 0.77, dz + side * 0.1);
      chair(dx, dz + side * 0.82, side > 0 ? 0 : Math.PI);
    }
    box(1.5, 0.4, 0.03, M.chair, dx, 0.96, 0);
  }
  box(0.04, 0.72, 1.5, M.metal, -22.0 + 3 * 1.6 + 0.73, 0.36, 0);

  // Storage and printer between desks and reception
  box(1.8, 1.05, 0.5, M.cabinet, -13.4, 0.525, -1.3);
  box(0.62, 0.42, 0.5, M.chairDark, -13.4, 1.26, -1.3);
  box(1.8, 0.02, 0.5, M.quartz, -13.4, 1.06, -1.3);

  // ---- Lounge facing the curved prow glass ----
  box(8.0, 0.012, 3.4, M.rug, -17.5, 0.02, 8.2);
  sofa(-17.5, 7.0, 0);
  box(1.2, 0.36, 0.6, M.timber, -17.5, 0.18, 8.45);
  armchair(-20.3, 8.6, Math.PI / 2 - 0.35);
  armchair(-14.7, 8.6, -Math.PI / 2 + 0.35);

  // Plants along the glass
  plant(-23.8, -2.6, 1.4);
  plant(-21.6, 10.6, 1.2);
  plant(-12.4, 11.2, 1.1);
  plant(-8.4, 4.6, 1.3);
  plant(-19.6, -11.2, 1.0);
  plant(-24.2, 4.2, 1.1);

  function chair(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const part = (geo, material, px2, py, pz) => {
      const m = new THREE.Mesh(geo, material);
      m.position.set(px2, py, pz);
      m.receiveShadow = true;
      g.add(m);
    };
    part(new THREE.BoxGeometry(0.5, 0.08, 0.48), M.chair, 0, 0.47, 0);
    part(new THREE.BoxGeometry(0.48, 0.52, 0.06), M.chair, 0, 0.8, 0.24);
    part(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), M.metal, 0, 0.24, 0);
    part(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 5), M.metal, 0, 0.03, 0);
    group.add(g);
  }

  function sofa(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const part = (w, h, d, px2, py, pz) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.sofa);
      m.position.set(px2, py, pz);
      g.add(m);
    };
    part(2.6, 0.42, 0.9, 0, 0.21, 0);
    part(2.6, 0.5, 0.2, 0, 0.62, -0.35);
    part(0.2, 0.3, 0.9, -1.2, 0.55, 0);
    part(0.2, 0.3, 0.9, 1.2, 0.55, 0);
    group.add(g);
  }

  function armchair(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const part = (w, h, d, px2, py, pz, material = M.chair) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      m.position.set(px2, py, pz);
      g.add(m);
    };
    part(0.85, 0.42, 0.8, 0, 0.21, 0);
    part(0.85, 0.45, 0.16, 0, 0.62, -0.32);
    group.add(g);
  }

  function plant(x, z, h) {
    cyl(0.22, 0.17, 0.42, M.pot, x, 0.21, z, 14);
    const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), M.leaf);
    leaves.position.set(x, 0.42 + h * 0.55, z);
    leaves.scale.set(1, h * 1.1, 1);
    group.add(leaves);
    const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), M.leafLight);
    top.position.set(x + 0.08, 0.42 + h * 0.95, z - 0.05);
    group.add(top);
  }

  // ---- Interior lights (switched on only while the tour is running) ----
  const lights = [];
  for (const [lx, lz] of [[-19.5, 0.5], [-11.0, -9.6], [-12.5, 2.0], [-17.5, 7.5]]) {
    const l = new THREE.PointLight(0xfff0d8, 14, 13, 1.6);
    l.position.set(lx, H - 0.25, lz);
    l.visible = false;
    group.add(l);
    lights.push(l);
  }

  return { group, lights, areaSqm, views: SUITE_7B_VIEWS, outline: suitePoly };
}
