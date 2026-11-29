/*
  Ram 1500 Crew Cab 4x4: full-size American pickup truck (5.82 m long, 2.04 m wide, 1.96 m tall,
  3.60 m wheelbase on 20-inch all-terrain alloys).

  Features a tall power-dome bonnet, bold hexagonal grille, swept LED headlights with C-clamp DRLs,
  heavy-duty front bumper with tow hooks and skid plate, four-door crew cab with visible RHD
  interior, side steps, open pickup bed with dark bedliner and rail caps, vertical LED tail lights,
  dual chrome exhaust tips, and seeded factory paint colours.
*/
import * as THREE from '../shared/three.js';
import { mergeGeometries, toCreasedNormals } from '../vendor/BufferGeometryUtils.js';
import { group } from '../shared/parts.js';
import { mat, C } from '../shared/materials.js';
import { rng, pick } from '../shared/rng.js';

export const meta = { id: 'suv-4x4', name: 'Ram 1500 4x4', length: 5.82 };

const HALF = 1.02;                      // half the body width
const WB = [1.82, -1.78];               // front and rear axle (z)
const R = 0.43;                         // wheel radius (all-terrain 20" truck tyre)

const clamp01 = t => Math.max(0, Math.min(1, t));

/* subtle tumblehome: lean the cab glasshouse in towards the roof */
function bend(geo) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setX(i, p.getX(i) * (1 - 0.1 * clamp01((y - 1.32) / 0.58)));
  }
  return geo;
}

/* extrude a side profile ([z, y] points or Shape) across x0..x1 */
function prism(pts, x0, x1, bevel = 0, curveSegments = 16, bevelSegments = 5) {
  const shape = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: x1 - x0 - 2 * bevel,
    curveSegments,
    steps: 1,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate(x1 - bevel, 0, 0);
  return geo;
}

/* extrude a front/rear face outline ([x, y] points or Shape) along z */
function plaque(pts, z, depth = 0.03, bevel = 0) {
  const shape = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 10
  }).translate(0, 0, z - depth / 2);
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

/* bend, merge and add one material's parts with smooth/creased shading */
function add(g, geos, material, crease = 0.36, cast = true) {
  if (!geos.length) return null;
  const merged = mergeGeometries(geos.map(geo => bend(tidy(geo))));
  const m = new THREE.Mesh(toCreasedNormals(merged, crease), material);
  m.castShadow = cast;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

/* lower truck body profile: front nose, cab doors, and bed sides with both wheel arches cut out */
function truckBodyShape() {
  const s = new THREE.Shape(), ar = 0.54, low = 0.4, a = Math.asin((R - low) / ar);
  s.moveTo(-2.86, low);
  s.lineTo(WB[1] - ar * Math.cos(a), low);
  s.absarc(WB[1], R, ar, Math.PI + a, -a, true);
  s.lineTo(WB[0] - ar * Math.cos(a), low);
  s.absarc(WB[0], R, ar, Math.PI + a, -a, true);
  s.lineTo(2.74, low);
  s.quadraticCurveTo(2.86, low, 2.88, 0.52);       // front lower bumper
  s.lineTo(2.89, 1.12);                            // bold upright Ram nose
  s.quadraticCurveTo(2.88, 1.28, 2.66, 1.32);      // hood leading edge
  s.lineTo(1.24, 1.35);                            // long muscular bonnet
  s.lineTo(-2.84, 1.35);                           // straight pickup beltline & bed top
  s.quadraticCurveTo(-2.9, 1.35, -2.9, 1.24);      // top of tailgate
  s.lineTo(-2.9, 0.52);
  s.quadraticCurveTo(-2.9, low, -2.86, low);
  return s;
}

/* canvas Fiji number plate */
function makePlateMaterial(text) {
  if (typeof document === 'undefined') return mat('#f5f5f5');
  const w = 512, h = 152;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f7f8f6';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#15171a';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = '#111316';
  ctx.font = 'bold 94px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 4);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.35, metalness: 0.1 });
}

/* chunky lathe-profiled all-terrain truck tyre */
function makeTruckTyreGeo() {
  const pts = [
    new THREE.Vector2(0.255, -0.145),
    new THREE.Vector2(0.35,  -0.155),
    new THREE.Vector2(0.408, -0.145),
    new THREE.Vector2(0.426, -0.115),
    new THREE.Vector2(R,     -0.075),
    new THREE.Vector2(R,      0.075),
    new THREE.Vector2(0.426,  0.115),
    new THREE.Vector2(0.408,  0.145),
    new THREE.Vector2(0.35,   0.155),
    new THREE.Vector2(0.255,  0.145)
  ];
  return new THREE.LatheGeometry(pts, 30).rotateZ(Math.PI / 2);
}

/* 6-spoke heavy-duty 20" truck alloy with lug nuts, ventilated rotor & stationary caliper */
function wheel(g, x, z, side, rimMat, tyreMat, darkMat, rotorMat, caliperMat, chromeMat) {
  const caliper = new THREE.Mesh(
    boxGeo(0.065, 0.14, 0.095, x - side * 0.03, R + 0.025, z + (z > 0 ? -0.13 : 0.13)),
    caliperMat
  );
  caliper.castShadow = true;
  g.add(caliper);

  const t = new THREE.Mesh(makeTruckTyreGeo(), tyreMat);
  t.position.set(x, R, z);
  t.castShadow = true;
  t.receiveShadow = true;
  t.userData.keep = true;

  const parts = [], dark = [], lugs = [];
  dark.push(new THREE.CylinderGeometry(0.258, 0.258, 0.285, 22).rotateZ(Math.PI / 2));
  for (const s of [-1, 1]) {
    parts.push(new THREE.TorusGeometry(0.254, 0.018, 6, 26).rotateY(Math.PI / 2).translate(s * 0.142, 0, 0));
    parts.push(new THREE.CylinderGeometry(0.068, 0.075, 0.028, 16).rotateZ(Math.PI / 2).translate(s * 0.142, 0, 0));
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      parts.push(boxGeo(0.024, 0.195, 0.044, s * 0.14, Math.cos(a) * 0.152, Math.sin(a) * 0.152, a));
      if (s === side) {
        lugs.push(
          new THREE.CylinderGeometry(0.011, 0.011, 0.018, 8)
            .rotateZ(Math.PI / 2)
            .translate(s * 0.152, Math.cos(a) * 0.044, Math.sin(a) * 0.044)
        );
      }
    }
  }

  const tidyW = p => {
    for (const k of Object.keys(p.attributes)) if (k !== 'position' && k !== 'normal') p.deleteAttribute(k);
    return p.index ? p.toNonIndexed() : p;
  };

  t.add(new THREE.Mesh(mergeGeometries(parts.map(tidyW)), rimMat));
  t.add(new THREE.Mesh(mergeGeometries(dark.map(tidyW)), darkMat));
  if (lugs.length) t.add(new THREE.Mesh(mergeGeometries(lugs.map(tidyW)), chromeMat));

  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.185, 0.185, 0.024, 24).rotateZ(Math.PI / 2).translate(-side * 0.025, 0, 0),
    rotorMat
  );
  t.add(rotor);

  g.add(t);
  g.userData.wheels.push(t);
}

export function build({ seed = 1 } = {}) {
  const r = rng(seed);
  const g = group(meta.name);
  g.userData.wheels = [];
  g.userData.wheelRadius = R;

  // factory Ram paint palette
  const bodyColor = pick(r, ['#f3f4f1', '#1a1c1f', '#5c6268', '#9c1915', '#1d324d', '#b8bdc2']);
  const paint = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    metalness: 0.22,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#162028',
    metalness: 0.08,
    roughness: 0.06,
    transmission: 0.35,
    transparent: true,
    opacity: 0.82,
    ior: 1.5
  });
  const lensClear = new THREE.MeshPhysicalMaterial({
    color: '#eef6ff',
    roughness: 0.06,
    metalness: 0.05,
    transparent: true,
    opacity: 0.34
  });

  const trim = mat('#181a1d', 'satin');
  const bedliner = mat('#141517', 'satin');
  const chrome = mat(C.chrome, 'metal');
  const silver = mat('#cfd3d7', 'satin');
  const lamp = mat(C.lamp, 'emissive');
  const drl = mat('#f4f8ff', 'emissive');
  const brake = mat(C.brake, 'emissive');
  const amber = mat('#f59e0b', 'emissive');
  const ink = mat('#121417');
  const grilleMat = mat('#101215', 'metal');
  const housing = mat('#2c3137', 'metal');
  const cabinMat = mat('#222529', 'satin');
  const screenMat = mat('#2b5a84', 'emissive');
  const rotorMat = mat('#aeb4ba', 'metal');
  const caliperMat = mat('#6e747c', 'metal');
  const plateNum = `${pick(r, ['LT', 'KV', 'MZ', 'NV', 'OV', 'KX'])}${Math.floor(100 + r() * 899)}`;
  const plateMat = makePlateMaterial(plateNum);

  const PAINT = [], TRIM = [], BED = [], GLASS = [], CHROME = [], SILVER = [], LAMP = [], DRL = [];
  const BRAKE = [], AMBER = [], INK = [], GRILLE = [], HOUSING = [], LENS = [], CABIN = [], SCREEN = [];

  // lower body: front clip + crew cab lower doors + pickup bed outer walls
  // Build the main body up to the rear of the cab (z = -0.82), then hollow bed sides behind it
  PAINT.push(prism(truckBodyShape(), -HALF, HALF, 0.06));

  // sculpted Ram power-dome hood
  PAINT.push(prism([[2.72, 1.32], [1.3, 1.35], [1.35, 1.43], [2.62, 1.38]], -0.58, 0.58, 0.04));
  for (const s of [-1, 1]) {
    TRIM.push(boxGeo(0.14, 0.018, 0.32, s * 0.54, 1.41, 1.82, -0.04)); // hood side vents
  }

  // open pickup bed recess (dark spray-in bedliner sitting inside the rear box z: -0.86 to -2.76)
  BED.push(boxGeo(1.62, 0.04, 1.9, 0, 1.335, -1.82));                 // recessed bed cover / floor illusion
  for (const s of [-1, 1]) {
    TRIM.push(boxGeo(0.16, 0.035, 2.02, s * 0.94, 1.365, -1.86));     // black bed rail caps
  }
  TRIM.push(boxGeo(2.0, 0.04, 0.1, 0, 1.365, -2.86));                 // tailgate top cap

  // crew cab glasshouse & roof (z: 1.24 front windscreen to -0.82 rear cab wall)
  GLASS.push(prism([[1.26, 1.34], [0.56, 1.93], [-0.76, 1.93], [-0.82, 1.34]], -0.94, 0.94, 0.02));
  PAINT.push(prism([[0.64, 1.91], [-0.78, 1.91], [-0.82, 1.97], [0.54, 1.97]], -0.9, 0.9, 0.02));
  // rear cab back wall (body-coloured framing around rear sliding window)
  PAINT.push(boxGeo(1.78, 0.56, 0.06, 0, 1.62, -0.84));
  GLASS.push(boxGeo(1.24, 0.36, 0.08, 0, 1.66, -0.85));
  // high-mount third brake light & white cargo lamps above rear cab window
  BRAKE.push(boxGeo(0.24, 0.035, 0.03, 0, 1.9, -0.87));
  DRL.push(boxGeo(0.08, 0.03, 0.03, -0.17, 1.9, -0.87), boxGeo(0.08, 0.03, 0.03, 0.17, 1.9, -0.87));
  // shark-fin antenna & front wipers
  TRIM.push(new THREE.ConeGeometry(0.035, 0.075, 8).scale(1, 1, 2.8).translate(0, 2.0, -0.45));
  for (const x of [-0.46, 0.2]) TRIM.push(boxGeo(0.68, 0.016, 0.025, x, 1.365, 1.2, 0, 0.1, 0.04));

  // dark inner wheel-arch wells
  for (const z of WB) {
    INK.push(new THREE.CylinderGeometry(0.52, 0.52, 1.78, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, R, z));
  }

  // visible right-hand-drive cabin interior (vertical Ram-style touchscreen)
  CABIN.push(boxGeo(1.66, 0.3, 0.52, 0, 1.3, 0.96));
  SCREEN.push(boxGeo(0.18, 0.26, 0.02, 0, 1.44, 0.72, -0.14));
  CABIN.push(new THREE.TorusGeometry(0.17, 0.024, 8, 20).rotateX(0.35).translate(-0.44, 1.44, 0.66));
  for (const sx of [-0.44, 0.44]) {
    CABIN.push(boxGeo(0.5, 0.58, 0.15, sx, 1.4, 0.12, -0.16));
    CABIN.push(boxGeo(0.24, 0.18, 0.1, sx, 1.74, 0.06, -0.1));
  }
  CABIN.push(boxGeo(1.56, 0.54, 0.16, 0, 1.4, -0.58, -0.14));
  TRIM.push(boxGeo(0.24, 0.055, 0.03, 0, 1.82, 0.54));

  // side details (mirrored left & right)
  for (const s of [-1, 1]) {
    const xo = s * 0.955, side = (pts, list) => list.push(prism(pts, xo - 0.012, xo + 0.012));
    // A, B and C cab pillars
    side([[1.26, 1.34], [1.14, 1.34], [0.46, 1.93], [0.58, 1.93]], PAINT);
    side([[0.12, 1.34], [-0.04, 1.34], [-0.04, 1.92], [0.12, 1.92]], TRIM);
    side([[-0.66, 1.34], [-0.82, 1.34], [-0.82, 1.92], [-0.66, 1.92]], PAINT);
    // chrome window beltline trim
    CHROME.push(prism([[1.2, 1.335], [-0.74, 1.335], [-0.74, 1.365], [1.2, 1.365]], s * 0.98 - 0.008, s * 0.98 + 0.008));

    // chunky off-road fender flares
    for (const z of WB) {
      TRIM.push(new THREE.TorusGeometry(0.545, 0.058, 8, 24, Math.PI + 0.48).rotateZ(-0.24).rotateY(Math.PI / 2).translate(s * 1.01, R, z));
    }

    // cab-length side steps / running boards
    TRIM.push(boxGeo(0.18, 0.05, 2.04, s * 1.08, 0.37, 0.08));
    CHROME.push(boxGeo(0.03, 0.042, 2.0, s * 1.175, 0.37, 0.08));

    // door shut lines, bed-to-cab seam, and chrome truck door handles
    for (const z of [1.18, 0.04, -0.82]) {
      INK.push(boxGeo(0.014, 0.92, 0.014, s * 1.022, 0.88, z));
    }
    for (const z of [0.24, -0.58]) CHROME.push(boxGeo(0.04, 0.05, 0.22, s * 1.04, 1.18, z));

    // large truck tow mirrors with amber turn signal
    TRIM.push(boxGeo(0.14, 0.07, 0.12, s * 1.02, 1.44, 0.92));
    PAINT.push(boxGeo(0.28, 0.2, 0.14, s * 1.15, 1.5, 0.9, 0, s * 0.1));
    TRIM.push(boxGeo(0.28, 0.04, 0.14, s * 1.15, 1.39, 0.9, 0, s * 0.1));
    AMBER.push(boxGeo(0.18, 0.022, 0.02, s * 1.17, 1.42, 0.975, 0, s * 0.1));

    // swept Ram LED headlights with C-clamp DRLs & amber side markers
    const hlOutline = [[0.54, 1.04], [0.96, 1.06], [0.98, 1.24], [0.58, 1.22]].map(([x, y]) => [s * x, y]);
    HOUSING.push(plaque(hlOutline, 2.86, 0.1));
    LENS.push(plaque(hlOutline, 2.918, 0.016));
    LAMP.push(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 14).rotateX(Math.PI / 2).translate(s * 0.84, 1.14, 2.905));
    LAMP.push(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 14).rotateX(Math.PI / 2).translate(s * 0.68, 1.13, 2.908));
    // upper & lower LED DRL bars
    DRL.push(boxGeo(0.42, 0.022, 0.02, s * 0.76, 1.225, 2.912));
    DRL.push(boxGeo(0.42, 0.022, 0.02, s * 0.76, 1.055, 2.912));
    AMBER.push(boxGeo(0.06, 0.14, 0.03, s * 0.98, 1.14, 2.86));

    // front fog lamps & heavy-duty tow hooks
    TRIM.push(boxGeo(0.26, 0.14, 0.05, s * 0.76, 0.64, 2.92));
    LAMP.push(boxGeo(0.16, 0.07, 0.02, s * 0.76, 0.64, 2.948));
    TRIM.push(new THREE.TorusGeometry(0.055, 0.018, 6, 12).rotateX(Math.PI / 2).translate(s * 0.42, 0.56, 2.95));

    // vertical wrap-around Ram LED tail lights
    const tlOutline = [[0.76, 0.82], [0.98, 0.82], [0.98, 1.26], [0.76, 1.26]].map(([x, y]) => [s * x, y]);
    BRAKE.push(plaque(tlOutline, -2.89, 0.08));
    BRAKE.push(boxGeo(0.025, 0.42, 0.16, s * 1.022, 1.04, -2.82));
    DRL.push(boxGeo(0.12, 0.05, 0.02, s * 0.87, 0.92, -2.935)); // reverse lamp

    // dual chrome exhaust tips recessed under rear bumper
    CHROME.push(new THREE.CylinderGeometry(0.052, 0.056, 0.18, 16).rotateX(Math.PI / 2).translate(s * 0.62, 0.42, -2.93));
  }

  // iconic bold hexagonal Ram grille with chrome surround & twin horizontal bars
  const grilleOutline = [[-0.54, 1.24], [0.54, 1.24], [0.6, 1.02], [0.46, 0.82], [-0.46, 0.82], [-0.6, 1.02]];
  GRILLE.push(plaque(grilleOutline, 2.89, 0.07));
  const grilleFrame = new THREE.Shape(grilleOutline.map(([x, y]) => new THREE.Vector2(x * 1.08, (y - 1.03) * 1.12 + 1.03)));
  grilleFrame.holes.push(new THREE.Path(grilleOutline.map(([x, y]) => new THREE.Vector2(x, y)).reverse()));
  CHROME.push(plaque(grilleFrame, 2.922, 0.036, 0.006));
  for (const y of [0.94, 1.03, 1.12]) CHROME.push(boxGeo(1.04, 0.022, 0.025, 0, y, 2.935));

  // heavy-duty chrome front bumper, black lower valance & silver skid plate
  CHROME.push(boxGeo(2.04, 0.24, 0.12, 0, 0.64, 2.91));
  TRIM.push(boxGeo(1.94, 0.12, 0.08, 0, 0.47, 2.89));
  SILVER.push(boxGeo(1.05, 0.08, 0.14, 0, 0.43, 2.86, 0.35));

  // heavy-duty chrome rear bumper with central step pad & tailgate handle
  CHROME.push(boxGeo(2.04, 0.22, 0.12, 0, 0.56, -2.92));
  TRIM.push(boxGeo(0.9, 0.03, 0.13, 0, 0.675, -2.92));
  TRIM.push(boxGeo(0.24, 0.07, 0.03, 0, 1.22, -2.91)); // tailgate handle
  INK.push(boxGeo(0.58, 0.19, 0.02, 0, 0.56, -2.98));  // rear plate recess

  // merge & add geometry groups
  add(g, PAINT, paint);
  add(g, GLASS, glass, 0.36, false);
  add(g, TRIM, trim);
  add(g, BED, bedliner);
  add(g, CHROME, chrome);
  add(g, SILVER, silver);
  add(g, LAMP, lamp, 0.36, false);
  add(g, DRL, drl, 0.36, false);
  add(g, BRAKE, brake, 0.36, false);
  add(g, AMBER, amber, 0.36, false);
  add(g, INK, ink);
  add(g, GRILLE, grilleMat);
  add(g, HOUSING, housing);
  add(g, LENS, lensClear, 0.36, false);
  add(g, CABIN, cabinMat);
  add(g, SCREEN, screenMat, 0.36, false);

  // front & rear Fiji number plates
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.145), plateMat);
  frontPlate.position.set(0, 0.62, 2.976);
  g.add(frontPlate);

  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.145), plateMat);
  rearPlate.position.set(0, 0.56, -2.992);
  rearPlate.rotation.y = Math.PI;
  g.add(rearPlate);

  // four 20-inch all-terrain wheels with brake hardware
  const tyreMat = mat(C.tyre);
  const rimDark = mat('#2a2e33', 'satin');
  for (const z of WB) {
    for (const s of [-1, 1]) {
      wheel(g, s * 0.89, z, s, silver, tyreMat, rimDark, rotorMat, caliperMat, chrome);
    }
  }

  return g;
}
