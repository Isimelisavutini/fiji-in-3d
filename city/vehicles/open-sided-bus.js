/*
  Open-sided bus: the iconic Fiji commuter bus (10.5 m long, 2.45 m wide, 3.22 m tall, 5.9 m
  wheelbase on 22.5" commercial wheels with single wide fronts and genuine dual rear tyres).

  Modeled on modern Fiji open-sided buses: white body with wheel-arch-cutout sweeping red, yellow
  and black livery, crimson roof brow, horn-style overhead mirrors, black windscreen stone guard,
  twin pantograph wipers, left-side open boarding stepwell with yellow safety nosing and handrails,
  open side bays with rolled-up canvas rain blinds, visible passenger seating, overhead ceiling
  hand-straps, RHD driver cockpit, roof escape hatches, luggage hatches, louvered rear engine bay,
  vertical 4-ring LED tail light clusters, rubber arch flares, and mudflaps.
*/
import * as THREE from '../shared/three.js';
import { mergeGeometries, toCreasedNormals } from '../vendor/BufferGeometryUtils.js';
import { group } from '../shared/parts.js';
import { mat, C } from '../graphics/materials.js';
import { rng, pick } from '../shared/rng.js';

export const meta = { id: 'open-sided-bus', name: 'Open-sided bus', length: 10.5 };

const HALF = 1.225;                     // half body width (2.45 m)
const WB = [3.15, -2.75];               // front and rear axle (z)
const R = 0.58;                         // 22.5" commercial bus wheel radius
const AR = 0.67;                        // wheel-arch cutout radius
const LOW = 0.38;                       // lower body skirt height
const BELT = 1.48;                      // side window sill height
const ARCH_A = Math.asin((R - LOW) / AR);

// Seeded Fiji bus liveries (default seed=1 uses the iconic crimson/yellow/black/white scheme)
const LIVERIES = [
  { base: '#f5f6f3', roof: '#c81d25', accent1: '#f5a600', accent2: '#15171a', blind: '#1c3557', route: 'SUVA • USP • RAIWAQA', plate: 'HC 271' },
  { base: '#f5f6f3', roof: '#c81d25', accent1: '#f5a600', accent2: '#15171a', blind: '#1c3557', route: 'SUVA • NABUA • VALELEVU', plate: 'MZ 008' },
  { base: '#f4f6f8', roof: '#005f99', accent1: '#ffb703', accent2: '#15171a', blind: '#1f3a52', route: 'SUVA • NAUSORI • EXPRESS', plate: 'LT 412' },
  { base: '#f7f7f2', roof: '#1b6b3a', accent1: '#f4a21d', accent2: '#15171a', blind: '#243b2c', route: 'SUVA • LAMI • DELAINAVESI', plate: 'JV 884' }
];

function prism(pts, x0, x1, bevel = 0, curveSegments = 16, bevelSegments = 4) {
  const shape = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: x1 - x0 - 2 * bevel,
    curveSegments,
    steps: 1,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate(x1 - bevel, 0, 0);
  return geo;
}

function plaque(pts, z, depth = 0.03) {
  const shape = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, z - depth / 2);
}

function boxGeo(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (rx || ry || rz) geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  return geo.translate(x, y, z);
}

const tidy = geo => {
  for (const k of Object.keys(geo.attributes)) if (k !== 'position') geo.deleteAttribute(k);
  return geo.index ? geo.toNonIndexed() : geo;
};

function add(g, geos, material, crease = 0.35, cast = true) {
  if (!geos.length) return null;
  const merged = mergeGeometries(geos.map(tidy));
  const m = new THREE.Mesh(toCreasedNormals(merged, crease), material);
  m.castShadow = cast;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

/* lower bus body profile with deep 0.67 m wheel arches cut out */
function lowerBodyShape() {
  const s = new THREE.Shape(), dx = AR * Math.cos(ARCH_A);
  s.moveTo(-5.18, LOW);
  s.lineTo(WB[1] - dx, LOW);
  s.absarc(WB[1], R, AR, Math.PI + ARCH_A, -ARCH_A, true);
  s.lineTo(WB[0] - dx, LOW);
  s.absarc(WB[0], R, AR, Math.PI + ARCH_A, -ARCH_A, true);
  s.lineTo(5.12, LOW);
  s.quadraticCurveTo(5.24, LOW, 5.25, 0.54);          // front lower bumper
  s.lineTo(5.23, BELT);                               // front nose up to windscreen base
  s.lineTo(-5.20, BELT);                              // window sill beltline
  s.lineTo(-5.24, 0.52);                              // rear engine bay
  s.quadraticCurveTo(-5.24, LOW, -5.18, LOW);
  return s;
}

/* wheel-arch-cutout ShapeGeometry for side livery decals (zero triangles over tyres) */
function makeSideLiveryGeo(zMin, zMax, side) {
  const s = new THREE.Shape();
  const dx = AR * Math.cos(ARCH_A);

  if (side > 0) {
    // left (+x) side: rotated +90 deg around Y -> local x = -world z
    const xStart = -zMax, xEnd = -zMin;
    const cFront = -WB[0], cRear = -WB[1];
    s.moveTo(xStart, LOW);
    s.lineTo(cFront - dx, LOW);
    s.absarc(cFront, R, AR, Math.PI + ARCH_A, -ARCH_A, true);
    s.lineTo(cRear - dx, LOW);
    s.absarc(cRear, R, AR, Math.PI + ARCH_A, -ARCH_A, true);
    s.lineTo(xEnd, LOW);
    s.lineTo(xEnd, BELT);
    s.lineTo(xStart, BELT);
    s.closePath();

    const geo = new THREE.ShapeGeometry(s, 20);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - xStart) / (xEnd - xStart), (pos.getY(i) - LOW) / (BELT - LOW));
    }
    geo.rotateY(Math.PI / 2);
    return geo;
  } else {
    // right (-x) side: rotated -90 deg around Y -> local x = +world z
    const xStart = zMin, xEnd = zMax;
    const cRear = WB[1], cFront = WB[0];
    s.moveTo(xStart, LOW);
    s.lineTo(cRear - dx, LOW);
    s.absarc(cRear, R, AR, Math.PI + ARCH_A, -ARCH_A, true);
    s.lineTo(cFront - dx, LOW);
    s.absarc(cFront, R, AR, Math.PI + ARCH_A, -ARCH_A, true);
    s.lineTo(xEnd, LOW);
    s.lineTo(xEnd, BELT);
    s.lineTo(xStart, BELT);
    s.closePath();

    const geo = new THREE.ShapeGeometry(s, 20);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - xStart) / (xEnd - xStart), (pos.getY(i) - LOW) / (BELT - LOW));
    }
    geo.rotateY(-Math.PI / 2);
    return geo;
  }
}

/* sweeping Fiji bus side livery canvas texture (white base + black, yellow & red swooshes) */
function makeSideLiveryMat(liv, flip = false) {
  if (typeof document === 'undefined') return mat(liv.base, 'gloss');
  const w = 1024, h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');

  if (flip) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }

  ctx.fillStyle = liv.base;
  ctx.fillRect(0, 0, w, h);

  // golden-yellow lower skirt sweeping upward at the rear
  ctx.fillStyle = liv.accent1;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.78);
  ctx.quadraticCurveTo(w * 0.55, h * 0.80, w * 0.78, h * 0.34);
  ctx.quadraticCurveTo(w * 0.88, h * 0.14, w, h * 0.08);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // dynamic black swoosh
  ctx.fillStyle = liv.accent2;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  ctx.quadraticCurveTo(w * 0.52, h * 0.74, w * 0.76, h * 0.24);
  ctx.quadraticCurveTo(w * 0.87, h * 0.05, w, 0);
  ctx.lineTo(w, h * 0.12);
  ctx.quadraticCurveTo(w * 0.86, h * 0.20, w * 0.72, h * 0.48);
  ctx.quadraticCurveTo(w * 0.50, h * 0.84, 0, h * 0.80);
  ctx.closePath();
  ctx.fill();

  // crimson rear wave
  ctx.fillStyle = liv.roof;
  ctx.beginPath();
  ctx.moveTo(w * 0.62, h);
  ctx.quadraticCurveTo(w * 0.78, h * 0.52, w, h * 0.22);
  ctx.lineTo(w, h * 0.62);
  ctx.quadraticCurveTo(w * 0.86, h * 0.76, w * 0.76, h);
  ctx.closePath();
  ctx.fill();

  // route lettering along the white mid-panel
  ctx.save();
  if (flip) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.fillStyle = liv.roof;
  ctx.font = 'italic bold 34px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText(liv.route, w * 0.44, h * 0.42);
  ctx.restore();

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshPhysicalMaterial({
    map,
    metalness: 0.1,
    roughness: 0.22,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1
  });
}

/* destination board & Fiji license plate textures */
function makeTextMat(text, bg, fg, w = 512, h = 128, font = 'bold 64px "Arial Narrow", Arial, sans-serif', border = null) {
  if (typeof document === 'undefined') return mat(bg);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
  }
  ctx.fillStyle = fg;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 2);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.35, metalness: 0.08 });
}

/* lathe-profiled commercial 22.5" bus tyre with rounded shoulders */
function makeBusTyreGeo(width) {
  const hw = width / 2;
  const pts = [
    new THREE.Vector2(0.31, -hw * 0.94),
    new THREE.Vector2(0.45, -hw * 1.02),
    new THREE.Vector2(0.54, -hw * 0.96),
    new THREE.Vector2(0.57, -hw * 0.78),
    new THREE.Vector2(R,    -hw * 0.55),
    new THREE.Vector2(R,     hw * 0.55),
    new THREE.Vector2(0.57,  hw * 0.78),
    new THREE.Vector2(0.54,  hw * 0.96),
    new THREE.Vector2(0.45,  hw * 1.02),
    new THREE.Vector2(0.31,  hw * 0.94)
  ];
  return new THREE.LatheGeometry(pts, 30).rotateZ(Math.PI / 2);
}

/* commercial 22.5" bus wheel: single wide front (0.32 m) or genuine dual rear (2 x 0.25 m + air gap),
   10-lug chrome nut ring, central hub cap, and hanging rubber mudflap with reflective strip */
function busWheel(g, x, z, side, isRear, rimMat, tyreMat, darkMat, chromeMat, trimMat) {
  const t = new THREE.Group();
  t.position.set(x, R, z);
  t.userData.keep = true;

  const tyreGeos = [];
  if (isRear) {
    // two distinct side-by-side rear tyres with center air gap (total width 0.54 m)
    tyreGeos.push(makeBusTyreGeo(0.25).translate(-0.145, 0, 0));
    tyreGeos.push(makeBusTyreGeo(0.25).translate(0.145, 0, 0));
  } else {
    tyreGeos.push(makeBusTyreGeo(0.32));
  }

  const tidyW = p => {
    for (const k of Object.keys(p.attributes)) if (k !== 'position' && k !== 'normal') p.deleteAttribute(k);
    return p.index ? p.toNonIndexed() : p;
  };

  const tyreMesh = new THREE.Mesh(mergeGeometries(tyreGeos.map(tidyW)), tyreMat);
  tyreMesh.castShadow = tyreMesh.receiveShadow = true;
  t.add(tyreMesh);

  const totalW = isRear ? 0.54 : 0.32;
  const outX = side * (totalW / 2);
  const parts = [], dark = [], lugs = [];

  dark.push(new THREE.CylinderGeometry(0.315, 0.315, totalW - 0.02, 24).rotateZ(Math.PI / 2));
  parts.push(new THREE.TorusGeometry(0.31, 0.024, 8, 28).rotateY(Math.PI / 2).translate(outX - side * 0.015, 0, 0));
  parts.push(new THREE.CylinderGeometry(0.125, 0.14, 0.075, 18).rotateZ(Math.PI / 2).translate(outX + side * 0.01, 0, 0));

  // 10-lug commercial chrome nut ring
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI * 2) / 10;
    lugs.push(
      new THREE.CylinderGeometry(0.014, 0.014, 0.036, 8)
        .rotateZ(Math.PI / 2)
        .translate(outX + side * 0.012, Math.cos(a) * 0.19, Math.sin(a) * 0.19)
    );
  }

  t.add(new THREE.Mesh(mergeGeometries(parts.map(tidyW)), rimMat));
  t.add(new THREE.Mesh(mergeGeometries(dark.map(tidyW)), darkMat));
  t.add(new THREE.Mesh(mergeGeometries(lugs.map(tidyW)), chromeMat));

  g.add(t);
  g.userData.wheels.push(t);

  // stationary hanging rubber mudflap with reflective silver strip behind each wheel
  const flapW = isRear ? 0.52 : 0.34;
  const flapZ = z - 0.65;
  const flap = new THREE.Mesh(boxGeo(flapW, 0.34, 0.02, x, 0.24, flapZ), trimMat);
  flap.castShadow = true;
  g.add(flap);
  const reflector = new THREE.Mesh(boxGeo(flapW * 0.82, 0.035, 0.024, x, 0.14, flapZ - 0.004), chromeMat);
  g.add(reflector);
}

export function build({ seed = 1 } = {}) {
  const r = rng(seed);
  const liv = seed === 1 ? LIVERIES[0] : pick(r, LIVERIES);
  const g = group(meta.name);
  g.userData.wheels = [];
  g.userData.wheelRadius = R;

  // physically based & accent materials
  const basePaint = new THREE.MeshPhysicalMaterial({ color: liv.base, metalness: 0.1, roughness: 0.22, clearcoat: 0.85, clearcoatRoughness: 0.1 });
  const roofPaint = new THREE.MeshPhysicalMaterial({ color: liv.roof, metalness: 0.12, roughness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.08 });
  const yellowPaint = new THREE.MeshPhysicalMaterial({ color: liv.accent1, metalness: 0.1, roughness: 0.22, clearcoat: 0.8 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#141e26', metalness: 0.08, roughness: 0.06, transmission: 0.4, transparent: true, opacity: 0.78, ior: 1.5 });

  const trim = mat('#15171a', 'satin');
  const blindMat = mat(liv.blind, 'satin');
  const railMat = mat('#eab308', 'metal');
  const seatMat = mat('#2a4365', 'satin');
  const floorMat = mat('#2c3035', 'satin');
  const chrome = mat(C.chrome, 'metal');
  const silver = mat('#cfd3d7', 'metal');
  const lamp = mat(C.lamp, 'emissive');
  const drl = mat('#f4f8ff', 'emissive');
  const brake = mat(C.brake, 'emissive');
  const amber = mat('#f59e0b', 'emissive');
  const housing = mat('#22262b', 'metal');

  const BASE = [], ROOF = [], YELLOW = [], TRIM = [], GLASS = [], BLIND = [], RAIL = [];
  const SEAT = [], FLOOR = [], CHROME = [], SILVER = [], LAMP = [], DRL = [], BRAKE = [], AMBER = [], HOUSING = [];

  // 1. Lower body, roof band, crowned roof, roof escape hatches & corner clearance lights
  BASE.push(prism(lowerBodyShape(), -HALF, HALF, 0.05));
  ROOF.push(prism([[5.02, 2.74], [-5.14, 2.74], [-5.20, 3.04], [4.90, 3.06]], -HALF, HALF, 0.06));
  BASE.push(boxGeo(2.26, 0.08, 9.9, 0, 3.12, -0.14));
  // dual roof emergency escape hatches
  for (const hz of [1.4, -2.2]) {
    BASE.push(boxGeo(0.76, 0.06, 0.68, 0, 3.19, hz));
    TRIM.push(boxGeo(0.80, 0.03, 0.72, 0, 3.165, hz));
  }
  // roof corner clearance LEDs (amber front, red rear)
  for (const s of [-1, 1]) {
    AMBER.push(boxGeo(0.08, 0.035, 0.04, s * 1.06, 3.01, 4.96));
    BRAKE.push(boxGeo(0.08, 0.035, 0.04, s * 1.06, 3.01, -5.20));
    // rear corner pillars (black lower + yellow upper accent wrap)
    TRIM.push(boxGeo(0.28, 1.15, 0.24, s * 1.09, 0.96, -5.14));
    YELLOW.push(boxGeo(0.28, 0.56, 0.24, s * 1.09, 2.48, -5.14));
    TRIM.push(boxGeo(0.28, 0.72, 0.24, s * 1.09, 1.84, -5.14));
    // rubber wheel-arch flares framing all four arches
    for (const z of WB) {
      TRIM.push(
        new THREE.TorusGeometry(AR + 0.01, 0.045, 8, 28, Math.PI + 2 * ARCH_A)
          .rotateZ(-ARCH_A)
          .rotateY(Math.PI / 2)
          .translate(s * (HALF + 0.005), R, z)
      );
    }
    // side luggage/battery compartment seams, chrome latches & amber side markers
    for (const lz of [1.3, 0.1, -1.1]) {
      TRIM.push(boxGeo(0.015, 0.62, 0.015, s * (HALF + 0.012), 0.72, lz));
      CHROME.push(boxGeo(0.02, 0.03, 0.07, s * (HALF + 0.014), 0.58, lz + 0.55));
    }
    for (const mz of [4.1, 0.6, -1.6, -4.4]) {
      AMBER.push(boxGeo(0.02, 0.032, 0.08, s * (HALF + 0.014), 0.48, mz));
    }
  }
  // fuel filler cap (right side) & chrome rear exhaust pipe
  TRIM.push(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 14).rotateZ(Math.PI / 2).translate(-HALF - 0.01, 0.88, -0.45));
  CHROME.push(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 14).rotateX(Math.PI / 2).translate(-0.78, 0.34, -5.28));

  // inset dark inner wheel wells (1.76 m front, 1.32 m rear to cleanly clear inner dual tyres)
  TRIM.push(new THREE.CylinderGeometry(AR - 0.01, AR - 0.01, 1.76, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, R, WB[0]));
  TRIM.push(new THREE.CylinderGeometry(AR - 0.01, AR - 0.01, 1.32, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, R, WB[1]));

  // 2. Open-sided window bay posts, rolled-up canvas rain blinds & interior yellow grab rails
  const bayCount = 7;
  const zStart = 3.55, zEnd = -4.95;
  for (let i = 0; i <= bayCount; i++) {
    const z = zStart + (i * (zEnd - zStart)) / bayCount;
    for (const s of [-1, 1]) {
      if (s === 1 && i === 0) continue; // leave front-left boarding doorway open
      TRIM.push(boxGeo(0.07, 1.28, 0.09, s * (HALF - 0.045), 2.11, z));
    }
  }
  for (const s of [-1, 1]) {
    const zBlindStart = s === 1 ? 2.4 : 3.55;
    const blindLen = zBlindStart - zEnd;
    const zMid = (zBlindStart + zEnd) / 2;
    BLIND.push(new THREE.CylinderGeometry(0.075, 0.075, blindLen, 10).rotateX(Math.PI / 2).translate(s * (HALF - 0.08), 2.66, zMid));
    RAIL.push(new THREE.CylinderGeometry(0.016, 0.016, blindLen, 8).rotateX(Math.PI / 2).translate(s * (HALF - 0.08), 1.62, zMid));
    RAIL.push(new THREE.CylinderGeometry(0.016, 0.016, blindLen, 8).rotateX(Math.PI / 2).translate(s * (HALF - 0.08), 1.76, zMid));
    // overhead ceiling standing rails + hanging yellow hand-straps
    RAIL.push(new THREE.CylinderGeometry(0.016, 0.016, 7.6, 8).rotateX(Math.PI / 2).translate(s * 0.42, 2.62, -0.8));
    for (let k = 0; k < 8; k++) {
      const sz = 2.4 - k * 0.92;
      TRIM.push(boxGeo(0.018, 0.14, 0.025, s * 0.42, 2.54, sz));
      RAIL.push(new THREE.TorusGeometry(0.045, 0.01, 6, 12).rotateY(Math.PI / 2).translate(s * 0.42, 2.44, sz));
    }
  }

  // 3. Left-side open boarding stepwell (+x) with silver steps, yellow safety nosing & handrails
  FLOOR.push(boxGeo(0.7, 0.95, 0.95, 0.88, 0.92, 4.32));
  SILVER.push(boxGeo(0.45, 0.04, 0.88, 1.02, 0.44, 4.32));
  YELLOW.push(boxGeo(0.05, 0.044, 0.88, 1.22, 0.44, 4.32));                           // lower step safety nosing
  SILVER.push(boxGeo(0.45, 0.04, 0.88, 0.86, 0.72, 4.32));
  YELLOW.push(boxGeo(0.05, 0.044, 0.88, 1.06, 0.72, 4.32));                           // middle step safety nosing
  RAIL.push(new THREE.CylinderGeometry(0.018, 0.018, 1.55, 8).translate(1.16, 1.45, 3.88));
  RAIL.push(new THREE.CylinderGeometry(0.018, 0.018, 1.55, 8).translate(1.16, 1.45, 4.74));

  // 4. Visible interior: floor, 2x2 commuter seat rows, RHD driver cockpit
  FLOOR.push(boxGeo(2.26, 0.08, 9.6, 0, 1.05, -0.25));
  for (let i = 0; i < 9; i++) {
    const z = 2.6 - i * 0.84;
    for (const s of [-1, 1]) {
      SEAT.push(boxGeo(0.84, 0.1, 0.44, s * 0.68, 1.42, z));
      SEAT.push(boxGeo(0.84, 0.56, 0.1, s * 0.68, 1.72, z - 0.2, -0.14));
      RAIL.push(boxGeo(0.82, 0.024, 0.024, s * 0.68, 2.02, z - 0.24));
    }
  }
  TRIM.push(boxGeo(1.05, 0.34, 0.52, -0.58, 1.42, 4.72));
  SEAT.push(boxGeo(0.52, 0.62, 0.14, -0.68, 1.65, 3.92, -0.12));
  TRIM.push(new THREE.TorusGeometry(0.22, 0.025, 8, 20).rotateX(0.55).translate(-0.68, 1.68, 4.42));

  // 5. Front fascia: panoramic windscreen, black stone guard, twin pantograph wipers, horn mirrors
  GLASS.push(boxGeo(2.26, 1.28, 0.05, 0, 2.12, 5.14, -0.12));
  TRIM.push(boxGeo(2.38, 0.1, 0.12, 0, 1.49, 5.20));
  TRIM.push(boxGeo(2.16, 0.035, 0.035, 0, 1.98, 5.30));
  TRIM.push(boxGeo(2.16, 0.035, 0.035, 0, 1.56, 5.34));
  for (let i = -5; i <= 5; i++) {
    TRIM.push(boxGeo(0.024, 0.44, 0.024, i * 0.21, 1.77, 5.32, -0.1));
  }
  // twin pantograph wipers
  for (const x of [-0.46, 0.24]) {
    TRIM.push(boxGeo(0.022, 0.86, 0.022, x, 1.96, 5.21, -0.12, 0, 0.22));
    TRIM.push(boxGeo(0.018, 0.56, 0.018, x + 0.06, 1.82, 5.22, -0.12, 0, 0.22));
  }
  // red & white horn-style overhead bus mirrors
  for (const s of [-1, 1]) {
    const arm = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 1.14, 2.84, 5.02),
      new THREE.Vector3(s * 1.42, 2.90, 5.32),
      new THREE.Vector3(s * 1.48, 2.66, 5.44)
    ]);
    TRIM.push(new THREE.TubeGeometry(arm, 12, 0.032, 8));
    ROOF.push(boxGeo(0.18, 0.46, 0.12, s * 1.48, 2.48, 5.44, 0, s * -0.18));
    BASE.push(boxGeo(0.11, 0.24, 0.03, s * 1.49, 2.58, 5.50, 0, s * -0.18));
  }

  // front grille, red accent smile, golden-yellow bumper, tow eye & swept headlights
  const grillePts = [[-0.58, 1.38], [0.58, 1.38], [0.46, 1.04], [-0.46, 1.04]];
  TRIM.push(plaque(grillePts, 5.24, 0.06));
  CHROME.push(boxGeo(0.86, 0.035, 0.04, 0, 1.24, 5.28));
  ROOF.push(boxGeo(1.16, 0.045, 0.03, 0, 0.99, 5.27));
  YELLOW.push(boxGeo(2.42, 0.34, 0.12, 0, 0.56, 5.25));
  TRIM.push(boxGeo(2.44, 0.08, 0.13, 0, 0.76, 5.25));
  TRIM.push(new THREE.TorusGeometry(0.045, 0.016, 6, 12).rotateX(Math.PI / 2).translate(0.55, 0.44, 5.32)); // front tow eye

  for (const s of [-1, 1]) {
    const hl = [[0.58, 0.98], [1.14, 1.06], [1.16, 1.24], [0.64, 1.14]].map(([x, y]) => [s * x, y]);
    HOUSING.push(plaque(hl, 5.24, 0.08));
    LAMP.push(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 14).rotateX(Math.PI / 2).translate(s * 0.96, 1.12, 5.285));
    LAMP.push(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 14).rotateX(Math.PI / 2).translate(s * 0.76, 1.08, 5.285));
    DRL.push(boxGeo(0.46, 0.025, 0.02, s * 0.88, 1.01, 5.29, 0, 0, s * 0.16));
    LAMP.push(boxGeo(0.22, 0.075, 0.03, s * 0.86, 0.58, 5.315));
  }

  // 6. Rear fascia: black-framed rear window, white louvered engine hatch, 4-ring stacked LED tail lights
  GLASS.push(boxGeo(1.76, 0.78, 0.05, 0, 2.48, -5.24));
  TRIM.push(boxGeo(1.94, 0.92, 0.04, 0, 2.48, -5.22));
  TRIM.push(boxGeo(2.44, 0.28, 0.12, 0, 0.52, -5.24));
  for (const y of [1.46, 1.54, 1.62]) {
    for (const x of [-0.54, -0.18, 0.18, 0.54]) TRIM.push(boxGeo(0.28, 0.028, 0.03, x, y, -5.25));
  }
  for (const s of [-1, 1]) {
    TRIM.push(boxGeo(0.24, 0.86, 0.06, s * 1.08, 1.24, -5.24));
    BRAKE.push(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 14).rotateX(Math.PI / 2).translate(s * 1.08, 1.54, -5.275));
    BRAKE.push(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 14).rotateX(Math.PI / 2).translate(s * 1.08, 1.34, -5.275));
    AMBER.push(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 14).rotateX(Math.PI / 2).translate(s * 1.08, 1.14, -5.275));
    DRL.push(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 14).rotateX(Math.PI / 2).translate(s * 1.08, 0.94, -5.275));
  }
  TRIM.push(boxGeo(0.18, 0.09, 0.12, 0, 3.08, -5.18));
  BRAKE.push(boxGeo(0.12, 0.04, 0.02, 0, 3.08, -5.245));

  // merge & add geometry groups
  add(g, BASE, basePaint);
  add(g, ROOF, roofPaint);
  add(g, YELLOW, yellowPaint);
  add(g, TRIM, trim);
  add(g, GLASS, glass, 0.35, false);
  add(g, BLIND, blindMat);
  add(g, RAIL, railMat);
  add(g, SEAT, seatMat);
  add(g, FLOOR, floorMat);
  add(g, CHROME, chrome);
  add(g, SILVER, silver);
  add(g, LAMP, lamp, 0.35, false);
  add(g, DRL, drl, 0.35, false);
  add(g, BRAKE, brake, 0.35, false);
  add(g, AMBER, amber, 0.35, false);
  add(g, HOUSING, housing);

  // 7. Wheel-arch-cutout side livery decals (left stops at z=3.82 ahead of open stepwell)
  const leftSide = new THREE.Mesh(makeSideLiveryGeo(-5.16, 3.82, 1), makeSideLiveryMat(liv, false));
  leftSide.position.x = HALF + 0.008;
  g.add(leftSide);

  const rightSide = new THREE.Mesh(makeSideLiveryGeo(-5.16, 5.10, -1), makeSideLiveryMat(liv, true));
  rightSide.position.x = -HALF - 0.008;
  g.add(rightSide);

  // 8. Destination route board & Fiji license plates
  const routeBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 0.24),
    makeTextMat(liv.route, '#111316', '#facc15', 512, 96, 'bold 42px Arial, sans-serif')
  );
  routeBoard.position.set(0, 2.66, 5.09);
  routeBoard.rotation.x = -0.12;
  g.add(routeBoard);

  const plateMat = makeTextMat(liv.plate, '#f6f7f5', '#111316', 512, 152, 'bold 92px "Arial Narrow", Arial, sans-serif', '#15171a');
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.145), plateMat);
  frontPlate.position.set(0, 0.56, 5.318);
  g.add(frontPlate);

  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.145), plateMat);
  rearPlate.position.set(0, 0.92, -5.255);
  rearPlate.rotation.y = Math.PI;
  g.add(rearPlate);

  // 9. Flush 22.5" commercial wheels (single wide fronts, genuine dual rears) + mudflaps
  const tyreMat = mat(C.tyre);
  const rimDark = mat('#2a2e33', 'satin');
  for (const s of [-1, 1]) {
    busWheel(g, s * 1.06, WB[0], s, false, silver, tyreMat, rimDark, chrome, trim);
    busWheel(g, s * 0.95, WB[1], s, true, silver, tyreMat, rimDark, chrome, trim);
  }

  return g;
}
