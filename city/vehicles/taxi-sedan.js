/*
  Taxi sedan: the modern four-door mid-size sedan used by Suva's taxis (4.60 m long, 1.76 m wide,
  1.48 m tall to the roof, 2.70 m wheelbase on 16-inch alloys).

  Modernised with a sculpted three-box sedan profile, clearcoat white paint, dark inner wheel
  wells, visible RHD interior with dash meter, swept LED headlights & DRLs, wrap-around LED tail
  lights, illuminated aerodynamic "TAXI" roof sign, door decals with stand number, authentic
  Fiji yellow LT taxi plates, and lathe-profiled 16-inch alloys with brake hardware.
*/
import * as THREE from '../shared/three.js';
import { mergeGeometries, toCreasedNormals } from '../vendor/BufferGeometryUtils.js';
import { group } from '../shared/parts.js';
import { mat, C } from '../graphics/materials.js';
import { rng, pick } from '../shared/rng.js';

export const meta = { id: 'taxi-sedan', name: 'Taxi sedan', length: 4.6 };

const HALF = 0.88;                      // half body width (1.76 m)
const WB = [1.36, -1.34];               // front and rear axle (z)
const R = 0.32;                         // wheel radius (205/55 R16)

const clamp01 = t => Math.max(0, Math.min(1, t));

/* lean the cabin glasshouse in towards the roof */
function bend(geo) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setX(i, p.getX(i) * (1 - 0.13 * clamp01((y - 0.96) / 0.52)));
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

function add(g, geos, material, crease = 0.36, cast = true) {
  if (!geos.length) return null;
  const merged = mergeGeometries(geos.map(geo => bend(tidy(geo))));
  const m = new THREE.Mesh(toCreasedNormals(merged, crease), material);
  m.castShadow = cast;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

/* modern mid-size sedan lower body profile with wheel arches cut out */
function sedanBodyShape() {
  const s = new THREE.Shape(), ar = 0.40, low = 0.21, a = Math.asin((R - low) / ar);
  s.moveTo(-2.22, low);
  s.lineTo(WB[1] - ar * Math.cos(a), low);
  s.absarc(WB[1], R, ar, Math.PI + a, -a, true);
  s.lineTo(WB[0] - ar * Math.cos(a), low);
  s.absarc(WB[0], R, ar, Math.PI + a, -a, true);
  s.lineTo(2.14, low);
  s.quadraticCurveTo(2.26, low, 2.28, 0.32);         // front lower lip
  s.lineTo(2.29, 0.62);                              // sleek front bumper face
  s.quadraticCurveTo(2.28, 0.78, 2.04, 0.84);        // nose up to bonnet leading edge
  s.quadraticCurveTo(1.42, 0.92, 0.84, 0.95);        // bonnet rising to windscreen
  s.lineTo(-1.58, 1.01);                             // rising beltline
  s.lineTo(-2.14, 0.99);                             // rear boot deck
  s.quadraticCurveTo(-2.27, 0.98, -2.28, 0.84);      // boot lip
  s.lineTo(-2.29, 0.38);
  s.quadraticCurveTo(-2.29, low, -2.22, low);
  return s;
}

/* glowing yellow "TAXI" roof sign texture */
function makeTaxiSignMat() {
  if (typeof document === 'undefined') return mat('#facc15', 'emissive');
  const w = 512, h = 160;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#111316';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = '#111316';
  ctx.font = '900 104px "Arial Black", "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TAXI', w / 2, h / 2 + 4);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({
    map,
    emissive: new THREE.Color('#facc15'),
    emissiveMap: map,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.05
  });
}

/* Suva taxi door decal (red/yellow stripe + TAXI + stand number) */
function makeDoorDecalMat(standNum, plateText) {
  if (typeof document === 'undefined') return mat('#d32f2f');
  const w = 512, h = 192;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f4f6f2';
  ctx.fillRect(0, 0, w, h);

  // red & yellow taxi side band
  ctx.fillStyle = '#c81d25';
  ctx.fillRect(0, 12, w, 64);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 76, w, 16);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SUVA TAXI', w / 2, 46);

  ctx.fillStyle = '#141619';
  ctx.font = 'bold 34px "Arial Narrow", Arial, sans-serif';
  ctx.fillText(`STAND #${standNum}  •  ${plateText}`, w / 2, 138);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.28, metalness: 0.08 });
}

/* authentic Fiji yellow LT taxi number plate */
function makeTaxiPlateMat(text) {
  if (typeof document === 'undefined') return mat('#facc15');
  const w = 512, h = 152;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#141619';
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
  return new THREE.MeshStandardMaterial({ map, roughness: 0.32, metalness: 0.1 });
}

/* lathe-profiled 205/55 R16 sedan tyre */
function makeTyreGeo() {
  const pts = [
    new THREE.Vector2(0.205, -0.105),
    new THREE.Vector2(0.265, -0.112),
    new THREE.Vector2(0.305, -0.105),
    new THREE.Vector2(0.318, -0.082),
    new THREE.Vector2(R,     -0.052),
    new THREE.Vector2(R,      0.052),
    new THREE.Vector2(0.318,  0.082),
    new THREE.Vector2(0.305,  0.105),
    new THREE.Vector2(0.265,  0.112),
    new THREE.Vector2(0.205,  0.105)
  ];
  return new THREE.LatheGeometry(pts, 28).rotateZ(Math.PI / 2);
}

/* 10-spoke 16" silver alloy with lug nuts, rotor & stationary caliper */
function wheel(g, x, z, side, rimMat, tyreMat, darkMat, rotorMat, caliperMat, chromeMat) {
  const caliper = new THREE.Mesh(
    boxGeo(0.05, 0.11, 0.075, x - side * 0.022, R + 0.018, z + (z > 0 ? -0.10 : 0.10)),
    caliperMat
  );
  caliper.castShadow = true;
  g.add(caliper);

  const t = new THREE.Mesh(makeTyreGeo(), tyreMat);
  t.position.set(x, R, z);
  t.castShadow = true;
  t.receiveShadow = true;
  t.userData.keep = true;

  const parts = [], dark = [], lugs = [];
  dark.push(new THREE.CylinderGeometry(0.208, 0.208, 0.205, 22).rotateZ(Math.PI / 2));
  for (const s of [-1, 1]) {
    parts.push(new THREE.TorusGeometry(0.205, 0.014, 6, 26).rotateY(Math.PI / 2).translate(s * 0.104, 0, 0));
    parts.push(new THREE.CylinderGeometry(0.048, 0.054, 0.02, 14).rotateZ(Math.PI / 2).translate(s * 0.104, 0, 0));
    for (let i = 0; i < 5; i++) {
      const baseA = (i * Math.PI * 2) / 5;
      if (s === side) {
        lugs.push(
          new THREE.CylinderGeometry(0.008, 0.008, 0.015, 8)
            .rotateZ(Math.PI / 2)
            .translate(s * 0.112, Math.cos(baseA) * 0.032, Math.sin(baseA) * 0.032)
        );
      }
      for (const d of [-0.12, 0.12]) {
        const a = baseA + d;
        parts.push(boxGeo(0.016, 0.155, 0.022, s * 0.104, Math.cos(a) * 0.122, Math.sin(a) * 0.122, a));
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
    new THREE.CylinderGeometry(0.145, 0.145, 0.02, 20).rotateZ(Math.PI / 2).translate(-side * 0.018, 0, 0),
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

  const plateText = `LT ${Math.floor(1000 + r() * 8999)}`;
  const standNum = pick(r, ['04', '07', '12', '14', '19', '23', '31']);

  // physically based & accent materials
  const paint = new THREE.MeshPhysicalMaterial({
    color: '#f4f6f2',
    metalness: 0.12,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#162028',
    metalness: 0.08,
    roughness: 0.06,
    transmission: 0.38,
    transparent: true,
    opacity: 0.8,
    ior: 1.5
  });
  const lensClear = new THREE.MeshPhysicalMaterial({
    color: '#eef6ff',
    roughness: 0.06,
    metalness: 0.05,
    transparent: true,
    opacity: 0.35
  });

  const trim = mat('#181a1d', 'satin');
  const chrome = mat(C.chrome, 'metal');
  const silver = mat('#cfd3d7', 'metal');
  const lamp = mat(C.lamp, 'emissive');
  const drl = mat('#f4f8ff', 'emissive');
  const brake = mat(C.brake, 'emissive');
  const amber = mat('#f59e0b', 'emissive');
  const ink = mat('#141619');
  const grilleMat = mat('#111316', 'metal');
  const housing = mat('#2f343a', 'metal');
  const cabinMat = mat('#222529', 'satin');
  const meterMat = mat('#22c55e', 'emissive');          // green LED taxi meter display
  const rotorMat = mat('#aeb4ba', 'metal');
  const caliperMat = mat('#6e747c', 'metal');

  const PAINT = [], TRIM = [], GLASS = [], CHROME = [], LAMP = [], DRL = [], BRAKE = [], AMBER = [];
  const INK = [], GRILLE = [], HOUSING = [], LENS = [], CABIN = [], METER = [];

  // 1. Sculpted sedan body, sleek sloping glasshouse & roof
  PAINT.push(prism(sedanBodyShape(), -HALF, HALF, 0.06));
  GLASS.push(prism([[0.88, 0.94], [0.02, 1.44], [-1.06, 1.44], [-1.72, 1.00]], -0.82, 0.82, 0.02));
  PAINT.push(prism([[0.08, 1.42], [-1.08, 1.42], [-1.14, 1.48], [-0.02, 1.48]], -0.78, 0.78, 0.02));
  // subtle boot lip spoiler, shark-fin antenna & wipers
  PAINT.push(boxGeo(1.42, 0.035, 0.14, 0, 1.00, -2.20, -0.08));
  TRIM.push(new THREE.ConeGeometry(0.03, 0.065, 8).scale(1, 1, 2.8).translate(0, 1.51, -0.96));
  for (const x of [-0.38, 0.16]) TRIM.push(boxGeo(0.56, 0.014, 0.022, x, 0.97, 0.82, 0, 0.12, 0.04));

  // dark inner wheel wells
  for (const z of WB) {
    INK.push(new THREE.CylinderGeometry(0.39, 0.39, 1.52, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, R, z));
  }

  // 2. Visible right-hand-drive (Fiji) taxi interior with glowing dash meter
  CABIN.push(boxGeo(1.42, 0.24, 0.46, 0, 0.92, 0.62));
  METER.push(boxGeo(0.14, 0.07, 0.02, 0.02, 1.05, 0.42, -0.15));                        // digital taxi fare meter
  CABIN.push(new THREE.TorusGeometry(0.15, 0.02, 8, 20).rotateX(0.35).translate(-0.36, 1.03, 0.34)); // RHD steering wheel (-x)
  for (const sx of [-0.36, 0.36]) {
    CABIN.push(boxGeo(0.44, 0.48, 0.13, sx, 0.98, -0.22, -0.18));
    CABIN.push(boxGeo(0.20, 0.15, 0.09, sx, 1.28, -0.28, -0.1));
  }
  CABIN.push(boxGeo(1.32, 0.44, 0.14, 0, 1.00, -1.04, -0.18));
  TRIM.push(boxGeo(0.20, 0.045, 0.025, 0, 1.35, 0.18));

  // 3. Mirrored side details
  for (const s of [-1, 1]) {
    const xo = s * 0.835, side = (pts, list) => list.push(prism(pts, xo - 0.01, xo + 0.01));
    // A, B and C pillars + chrome beltline trim
    side([[0.88, 0.94], [0.78, 0.94], [-0.06, 1.44], [0.04, 1.44]], PAINT);
    side([[-0.34, 0.97], [-0.46, 0.97], [-0.48, 1.43], [-0.36, 1.43]], TRIM);
    side([[-1.12, 0.99], [-1.24, 1.44], [-1.06, 1.44], [-1.72, 1.00]], PAINT);
    CHROME.push(prism([[0.82, 0.94], [-1.62, 1.00], [-1.62, 1.02], [0.82, 0.96]], s * 0.858 - 0.006, s * 0.858 + 0.006));

    // lower side skirt sill, door shut lines & chrome handles
    TRIM.push(boxGeo(0.04, 0.08, 1.88, s * 0.88, 0.22, 0));
    for (const [z, y0, y1] of [[0.82, 0.28, 0.94], [-0.38, 0.28, 0.97], [-1.28, 0.56, 0.99]]) {
      INK.push(boxGeo(0.012, y1 - y0, 0.012, s * 0.882, (y0 + y1) / 2, z, 0.04));
    }
    for (const [z, y] of [[0.10, 0.86], [-0.88, 0.89]]) CHROME.push(boxGeo(0.028, 0.036, 0.18, s * 0.895, y, z));

    // wing mirrors with amber LED indicators
    PAINT.push(boxGeo(0.21, 0.12, 0.11, s * 0.96, 1.04, 0.56, 0, s * 0.14));
    TRIM.push(boxGeo(0.09, 0.05, 0.08, s * 0.86, 1.00, 0.58));
    AMBER.push(boxGeo(0.12, 0.015, 0.02, s * 0.98, 1.01, 0.62, 0, s * 0.14));

    // swept modern sedan LED headlights & DRLs
    const hl = [[0.40, 0.68], [0.81, 0.72], [0.83, 0.82], [0.46, 0.78]].map(([x, y]) => [s * x, y]);
    HOUSING.push(plaque(hl, 2.27, 0.10));
    LENS.push(plaque(hl, 2.325, 0.015));
    LAMP.push(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 14).rotateX(Math.PI / 2).translate(s * 0.68, 0.75, 2.315));
    LAMP.push(new THREE.CylinderGeometry(0.04, 0.04, 0.025, 14).rotateX(Math.PI / 2).translate(s * 0.54, 0.74, 2.318));
    DRL.push(boxGeo(0.36, 0.018, 0.02, s * 0.62, 0.70, 2.322, 0, 0, s * 0.1));
    AMBER.push(boxGeo(0.05, 0.05, 0.02, s * 0.78, 0.77, 2.31));

    // lower bumper fog lamp bezels
    TRIM.push(boxGeo(0.24, 0.11, 0.04, s * 0.66, 0.36, 2.30));
    LAMP.push(boxGeo(0.12, 0.045, 0.02, s * 0.66, 0.36, 2.322));

    // wrap-around LED tail lights & reflectors
    const tl = [[0.42, 0.78], [0.83, 0.76], [0.83, 0.90], [0.48, 0.88]].map(([x, y]) => [s * x, y]);
    BRAKE.push(plaque(tl, -2.28, 0.07));
    BRAKE.push(boxGeo(0.02, 0.12, 0.20, s * 0.882, 0.83, -2.18));
    DRL.push(boxGeo(0.12, 0.03, 0.02, s * 0.60, 0.82, -2.322));
    BRAKE.push(boxGeo(0.14, 0.028, 0.02, s * 0.68, 0.34, -2.315));
  }

  // 4. Front grille, lower air dam, rear diffuser & chrome exhaust
  const upperGrille = [[-0.42, 0.76], [0.42, 0.76], [0.38, 0.64], [-0.38, 0.64]];
  GRILLE.push(plaque(upperGrille, 2.29, 0.05));
  CHROME.push(boxGeo(0.80, 0.022, 0.03, 0, 0.71, 2.32));
  const lowerGrille = [[-0.48, 0.52], [0.48, 0.52], [0.54, 0.28], [-0.54, 0.28]];
  GRILLE.push(plaque(lowerGrille, 2.29, 0.05));
  TRIM.push(boxGeo(1.56, 0.12, 0.05, 0, 0.25, -2.29));                                // rear diffuser
  CHROME.push(boxGeo(0.84, 0.022, 0.02, 0, 0.78, -2.30));                              // boot chrome garnish
  CHROME.push(new THREE.CylinderGeometry(0.032, 0.036, 0.12, 14).rotateX(Math.PI / 2).translate(0.52, 0.24, -2.31));
  INK.push(boxGeo(0.56, 0.17, 0.02, 0, 0.64, -2.295));                                 // rear plate recess

  // 5. Aerodynamic roof TAXI sign base & glowing sign pod
  TRIM.push(boxGeo(0.64, 0.025, 0.24, 0, 1.49, -0.32));                                // magnetic rubber base

  // merge & add geometry groups
  add(g, PAINT, paint);
  add(g, GLASS, glass, 0.36, false);
  add(g, TRIM, trim);
  add(g, CHROME, chrome);
  add(g, LAMP, lamp, 0.36, false);
  add(g, DRL, drl, 0.36, false);
  add(g, BRAKE, brake, 0.36, false);
  add(g, AMBER, amber, 0.36, false);
  add(g, INK, ink);
  add(g, GRILLE, grilleMat);
  add(g, HOUSING, housing);
  add(g, LENS, lensClear, 0.36, false);
  add(g, CABIN, cabinMat);
  add(g, METER, meterMat, 0.36, false);

  // glowing "TAXI" roof sign (front & rear faces + yellow housing)
  const taxiSignMat = makeTaxiSignMat();
  const signHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.16, 0.18),
    [mat('#facc15', 'emissive'), mat('#facc15', 'emissive'), mat('#facc15', 'emissive'), trim, taxiSignMat, taxiSignMat]
  );
  signHousing.position.set(0, 1.58, -0.32);
  g.add(signHousing);

  // Suva taxi door decals (left & right front doors)
  const doorDecalMat = makeDoorDecalMat(standNum, plateText);
  for (const s of [-1, 1]) {
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.30), doorDecalMat);
    decal.position.set(s * (HALF + 0.006), 0.62, 0.22);
    decal.rotation.y = s * (Math.PI / 2);
    g.add(decal);
  }

  // authentic Fiji yellow LT taxi license plates (front & rear)
  const plateMat = makeTaxiPlateMat(plateText);
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.14), plateMat);
  frontPlate.position.set(0, 0.38, 2.326);
  g.add(frontPlate);

  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.14), plateMat);
  rearPlate.position.set(0, 0.64, -2.31);
  rearPlate.rotation.y = Math.PI;
  g.add(rearPlate);

  // four 16-inch alloys with brake hardware
  const tyreMat = mat(C.tyre);
  const rimDark = mat('#2a2e33', 'satin');
  for (const z of WB) {
    for (const s of [-1, 1]) {
      wheel(g, s * 0.77, z, s, silver, tyreMat, rimDark, rotorMat, caliperMat, chrome);
    }
  }

  return g;
}
