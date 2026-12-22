/*
  Upgraded 4x4 ute: generic lifted double-cab 4x4 pickup, no brand (5.35 m long, 1.90 m wide, 1.88 m tall,
  3.10 m wheelbase on 18-inch all-terrain alloys).

  Upgrades over the stock single-cab ute: sculpted body with deep wheel arches and hood scoop,
  plain rectangular slatted grille, swept LED headlights with DRLs, matte-black steel bullbar with
  twin LED spotlights and silver bash plate, right-hand A-pillar snorkel, four-door double cab
  with visible RHD interior, side steps, black fender flares, sports roll bar in a spray-lined
  tray, vertical wrap-around LED tail lights, rear step bumper with tow hitch, and Fiji plates.
*/
import * as THREE from '../shared/three.js';
import { mergeGeometries, toCreasedNormals } from '../vendor/BufferGeometryUtils.js';
import { group } from '../shared/parts.js';
import { mat, C } from '../graphics/materials.js';
import { rng, pick } from '../shared/rng.js';

export const meta = { id: 'single-cab-ute', name: '4x4 ute', length: 5.35 };

const HALF = 0.95;                      // half body width (1.90 m)
const WB = [1.56, -1.54];               // front and rear axle (z)
const R = 0.42;                         // wheel radius (18" all-terrain 4x4 tyre)

const clamp01 = t => Math.max(0, Math.min(1, t));

/* subtle tumblehome: lean the cab glasshouse in towards the roof */
function bend(geo) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setX(i, p.getX(i) * (1 - 0.11 * clamp01((y - 1.24) / 0.56)));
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

/* lower ute body profile: aggressive nose, bonnet, double-cab doors & rear tray with arches cut out */
function pickupBodyShape() {
  const s = new THREE.Shape(), ar = 0.52, low = 0.38, a = Math.asin((R - low) / ar);
  s.moveTo(-2.62, low);
  s.lineTo(WB[1] - ar * Math.cos(a), low);
  s.absarc(WB[1], R, ar, Math.PI + a, -a, true);
  s.lineTo(WB[0] - ar * Math.cos(a), low);
  s.absarc(WB[0], R, ar, Math.PI + a, -a, true);
  s.lineTo(2.50, low);
  s.quadraticCurveTo(2.64, low, 2.66, 0.50);        // lower front bumper
  s.lineTo(2.67, 1.02);                             // upright grille face
  s.quadraticCurveTo(2.64, 1.18, 2.40, 1.22);       // bonnet leading edge
  s.quadraticCurveTo(1.75, 1.26, 1.06, 1.28);       // bonnet rising to windscreen
  s.lineTo(-2.60, 1.30);                            // rising beltline & tray top
  s.quadraticCurveTo(-2.66, 1.30, -2.66, 1.18);     // top of tailgate
  s.lineTo(-2.66, 0.50);
  s.quadraticCurveTo(-2.66, low, -2.62, low);
  return s;
}

/* Fiji license plate canvas texture */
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

/* chunky lathe-profiled 18" all-terrain tyre */
function makeTyreGeo() {
  const pts = [
    new THREE.Vector2(0.245, -0.135),
    new THREE.Vector2(0.34,  -0.145),
    new THREE.Vector2(0.398, -0.135),
    new THREE.Vector2(0.415, -0.105),
    new THREE.Vector2(R,     -0.068),
    new THREE.Vector2(R,      0.068),
    new THREE.Vector2(0.415,  0.105),
    new THREE.Vector2(0.398,  0.135),
    new THREE.Vector2(0.34,   0.145),
    new THREE.Vector2(0.245,  0.135)
  ];
  return new THREE.LatheGeometry(pts, 28).rotateZ(Math.PI / 2);
}

/* 6-spoke gunmetal/machined 4x4 alloy with lug nuts, ventilated rotor & stationary caliper */
function wheel(g, x, z, side, rimMat, tyreMat, darkMat, rotorMat, caliperMat, chromeMat) {
  const caliper = new THREE.Mesh(
    boxGeo(0.06, 0.13, 0.09, x - side * 0.028, R + 0.02, z + (z > 0 ? -0.12 : 0.12)),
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
  dark.push(new THREE.CylinderGeometry(0.248, 0.248, 0.265, 22).rotateZ(Math.PI / 2));
  for (const s of [-1, 1]) {
    parts.push(new THREE.TorusGeometry(0.244, 0.017, 6, 26).rotateY(Math.PI / 2).translate(s * 0.132, 0, 0));
    parts.push(new THREE.CylinderGeometry(0.064, 0.07, 0.026, 16).rotateZ(Math.PI / 2).translate(s * 0.132, 0, 0));
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      parts.push(boxGeo(0.022, 0.185, 0.04, s * 0.13, Math.cos(a) * 0.145, Math.sin(a) * 0.145, a));
      if (s === side) {
        lugs.push(
          new THREE.CylinderGeometry(0.01, 0.01, 0.018, 8)
            .rotateZ(Math.PI / 2)
            .translate(s * 0.142, Math.cos(a) * 0.04, Math.sin(a) * 0.04)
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
    new THREE.CylinderGeometry(0.175, 0.175, 0.022, 22).rotateZ(Math.PI / 2).translate(-side * 0.022, 0, 0),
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

  // common Fiji paint colours
  const bodyColor = pick(r, ['#f3f4f1', '#4b5056', '#9e1b18', '#1b365d', '#1b1d20', '#c0c5ca']);
  const paint = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    metalness: 0.2,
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

  const trim = mat('#17191c', 'satin');
  const bedliner = mat('#131416', 'satin');
  const chrome = mat(C.chrome, 'metal');
  const silver = mat('#c8ccd0', 'satin');
  const rimGunmetal = mat('#646a72', 'metal');
  const lamp = mat(C.lamp, 'emissive');
  const drl = mat('#f4f8ff', 'emissive');
  const brake = mat(C.brake, 'emissive');
  const amber = mat('#f59e0b', 'emissive');
  const ink = mat('#121417');
  const grilleMat = mat('#101215', 'metal');
  const housing = mat('#2a2f35', 'metal');
  const cabinMat = mat('#222529', 'satin');
  const screenMat = mat('#2b5a84', 'emissive');
  const rotorMat = mat('#aeb4ba', 'metal');
  const caliperMat = mat('#8c1d18', 'metal');          // red-painted performance calipers
  const plateNum = `${pick(r, ['KV', 'LT', 'MZ', 'NV', 'KX', 'OV'])}${Math.floor(100 + r() * 899)}`;
  const plateMat = makePlateMaterial(plateNum);

  const PAINT = [], TRIM = [], BED = [], GLASS = [], CHROME = [], SILVER = [], LAMP = [], DRL = [];
  const BRAKE = [], AMBER = [], INK = [], GRILLE = [], HOUSING = [], LENS = [], CABIN = [], SCREEN = [];

  // 1. Main body & sculpted bonnet scoop
  PAINT.push(prism(pickupBodyShape(), -HALF, HALF, 0.06));
  PAINT.push(prism([[2.12, 1.24], [1.46, 1.27], [1.54, 1.34], [2.04, 1.31]], -0.26, 0.26, 0.025));
  TRIM.push(boxGeo(0.46, 0.045, 0.04, 0, 1.295, 2.08));                                // scoop intake mesh

  // 2. Open rear tray with dark spray-in bedliner, rail caps & matte-black sports roll bar
  BED.push(boxGeo(1.54, 0.04, 1.62, 0, 1.285, -1.78));
  for (const s of [-1, 1]) {
    TRIM.push(boxGeo(0.15, 0.035, 1.72, s * 0.87, 1.315, -1.80));                      // bed rail caps
    // sports roll bar side legs & diagonal rear braces
    const leg = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.84, 1.32, -1.02),
      new THREE.Vector3(s * 0.78, 1.84, -1.04),
      new THREE.Vector3(s * 0.62, 1.88, -1.04)
    ]);
    TRIM.push(new THREE.TubeGeometry(leg, 12, 0.036, 8));
    const brace = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.78, 1.80, -1.04),
      new THREE.Vector3(s * 0.84, 1.32, -1.78)
    ]);
    TRIM.push(new THREE.TubeGeometry(brace, 8, 0.032, 8));
  }
  // roll bar top crossbar & integrated high-mount LED brake light
  TRIM.push(new THREE.CylinderGeometry(0.036, 0.036, 1.28, 10).rotateZ(Math.PI / 2).translate(0, 1.88, -1.04));
  BRAKE.push(boxGeo(0.32, 0.028, 0.025, 0, 1.88, -1.08));
  TRIM.push(boxGeo(1.86, 0.04, 0.09, 0, 1.315, -2.62));                                // tailgate top cap

  // 3. Double-cab glasshouse & roof (z: 1.08 windscreen to -0.88 rear cab wall)
  GLASS.push(prism([[1.08, 1.27], [0.38, 1.85], [-0.82, 1.85], [-0.88, 1.28]], -0.88, 0.88, 0.02));
  PAINT.push(prism([[0.46, 1.83], [-0.84, 1.83], [-0.88, 1.89], [0.36, 1.89]], -0.84, 0.84, 0.02));
  PAINT.push(boxGeo(1.66, 0.54, 0.06, 0, 1.56, -0.90));
  GLASS.push(boxGeo(1.18, 0.34, 0.08, 0, 1.60, -0.91));
  TRIM.push(new THREE.ConeGeometry(0.032, 0.07, 8).scale(1, 1, 2.8).translate(0, 1.92, -0.52)); // shark-fin antenna
  for (const x of [-0.42, 0.18]) TRIM.push(boxGeo(0.62, 0.015, 0.024, x, 1.30, 1.04, 0, 0.1, 0.04));

  // dark inner wheel-arch wells
  for (const z of WB) {
    INK.push(new THREE.CylinderGeometry(0.50, 0.50, 1.66, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, R, z));
  }

  // 4. Visible right-hand-drive (Fiji) cabin interior
  CABIN.push(boxGeo(1.54, 0.28, 0.48, 0, 1.24, 0.80));
  SCREEN.push(boxGeo(0.24, 0.14, 0.02, 0, 1.38, 0.58, -0.14));
  CABIN.push(new THREE.TorusGeometry(0.16, 0.022, 8, 20).rotateX(0.35).translate(-0.40, 1.38, 0.52)); // RHD steering wheel (-x)
  for (const sx of [-0.40, 0.40]) {
    CABIN.push(boxGeo(0.46, 0.54, 0.14, sx, 1.34, 0.02, -0.16));
    CABIN.push(boxGeo(0.22, 0.16, 0.1, sx, 1.66, -0.04, -0.1));
  }
  CABIN.push(boxGeo(1.44, 0.50, 0.15, 0, 1.34, -0.66, -0.14));
  TRIM.push(boxGeo(0.22, 0.05, 0.03, 0, 1.74, 0.38));

  // 5. Right-hand A-pillar 4x4 snorkel (-x side)
  const snorkelPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.96, 1.12, 1.48),
    new THREE.Vector3(-0.97, 1.26, 1.04),
    new THREE.Vector3(-0.88, 1.84, 0.42),
    new THREE.Vector3(-0.88, 1.94, 0.44)
  ]);
  TRIM.push(new THREE.TubeGeometry(snorkelPath, 16, 0.044, 8));
  TRIM.push(boxGeo(0.11, 0.12, 0.14, -0.88, 1.96, 0.46));                              // snorkel ram head

  // 6. Mirrored side details
  for (const s of [-1, 1]) {
    const xo = s * 0.895, side = (pts, list) => list.push(prism(pts, xo - 0.012, xo + 0.012));
    // A, B and C pillars
    side([[1.08, 1.27], [0.96, 1.27], [0.28, 1.85], [0.40, 1.85]], PAINT);
    side([[-0.02, 1.28], [-0.16, 1.28], [-0.16, 1.84], [-0.02, 1.84]], TRIM);
    side([[-0.74, 1.28], [-0.88, 1.28], [-0.88, 1.84], [-0.74, 1.84]], PAINT);
    CHROME.push(prism([[1.02, 1.265], [-0.80, 1.275], [-0.80, 1.30], [1.02, 1.29]], s * 0.915 - 0.008, s * 0.915 + 0.008));

    // bolted off-road matte-black fender flares
    for (const z of WB) {
      TRIM.push(new THREE.TorusGeometry(0.525, 0.056, 8, 24, Math.PI + 0.5).rotateZ(-0.25).rotateY(Math.PI / 2).translate(s * 0.94, R, z));
    }

    // heavy-duty side steps / rock sliders
    TRIM.push(boxGeo(0.16, 0.048, 1.88, s * 1.00, 0.35, 0.02));
    SILVER.push(boxGeo(0.03, 0.036, 1.82, s * 1.08, 0.35, 0.02));

    // door shut lines, tray seam & chrome handles
    for (const z of [0.98, -0.06, -0.90]) INK.push(boxGeo(0.014, 0.86, 0.014, s * 0.952, 0.84, z));
    for (const z of [0.14, -0.66]) CHROME.push(boxGeo(0.038, 0.045, 0.20, s * 0.968, 1.12, z));

    // wing mirrors with amber LED indicators
    TRIM.push(boxGeo(0.12, 0.06, 0.10, s * 0.94, 1.36, 0.78));
    PAINT.push(boxGeo(0.24, 0.16, 0.13, s * 1.06, 1.41, 0.76, 0, s * 0.12));
    TRIM.push(boxGeo(0.24, 0.03, 0.13, s * 1.06, 1.32, 0.76, 0, s * 0.12));
    AMBER.push(boxGeo(0.15, 0.02, 0.02, s * 1.08, 1.35, 0.825, 0, s * 0.12));

    // swept angular LED headlights & DRLs
    const hlOutline = [[0.48, 0.96], [0.89, 1.00], [0.91, 1.14], [0.54, 1.12]].map(([x, y]) => [s * x, y]);
    HOUSING.push(plaque(hlOutline, 2.64, 0.10));
    LENS.push(plaque(hlOutline, 2.695, 0.016));
    LAMP.push(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 14).rotateX(Math.PI / 2).translate(s * 0.78, 1.05, 2.685));
    LAMP.push(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 14).rotateX(Math.PI / 2).translate(s * 0.62, 1.04, 2.688));
    DRL.push(boxGeo(0.38, 0.02, 0.02, s * 0.70, 0.98, 2.692, 0, 0, s * 0.08));
    AMBER.push(boxGeo(0.06, 0.09, 0.025, s * 0.90, 1.06, 2.65));

    // vertical wrap-around LED tail lights
    const tlOutline = [[0.72, 0.78], [0.92, 0.78], [0.92, 1.22], [0.72, 1.22]].map(([x, y]) => [s * x, y]);
    BRAKE.push(plaque(tlOutline, -2.65, 0.08));
    BRAKE.push(boxGeo(0.024, 0.40, 0.15, s * 0.952, 1.00, -2.58));
    DRL.push(boxGeo(0.11, 0.045, 0.02, s * 0.82, 0.88, -2.695));
  }

  // 7. Generic rectangular grille (no badge), matte-black steel bullbar, twin LED spotlights & bash plate
  const grilleOutline = [[-0.47, 1.12], [0.47, 1.12], [0.47, 0.82], [-0.47, 0.82]];
  GRILLE.push(plaque(grilleOutline, 2.66, 0.07));
  const grilleFrame = new THREE.Shape(grilleOutline.map(([x, y]) => new THREE.Vector2(x * 1.09, (y - 0.97) * 1.14 + 0.97)));
  grilleFrame.holes.push(new THREE.Path(grilleOutline.map(([x, y]) => new THREE.Vector2(x, y)).reverse()));
  TRIM.push(plaque(grilleFrame, 2.692, 0.036, 0.006));
  for (const y of [0.87, 0.92, 0.97, 1.02, 1.07]) HOUSING.push(boxGeo(0.9, 0.018, 0.02, 0, y, 2.70));

  // heavy-duty steel bullbar / nudge bar + twin round LED spotlights + silver skid plate
  TRIM.push(boxGeo(1.94, 0.24, 0.16, 0, 0.62, 2.74));                                 // main steel bullbar bumper
  TRIM.push(new THREE.CylinderGeometry(0.032, 0.032, 1.12, 10).rotateZ(Math.PI / 2).translate(0, 1.14, 2.78)); // top hoop bar
  for (const s of [-1, 1]) {
    TRIM.push(new THREE.CylinderGeometry(0.03, 0.03, 0.54, 10).translate(s * 0.56, 0.87, 2.78)); // vertical uprights
    // round LED driving spotlights mounted on bullbar
    TRIM.push(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 16).rotateX(Math.PI / 2).translate(s * 0.30, 0.84, 2.79));
    LAMP.push(new THREE.CylinderGeometry(0.072, 0.072, 0.02, 16).rotateX(Math.PI / 2).translate(s * 0.30, 0.84, 2.82));
    // bullbar fog lamps & amber indicators
    LAMP.push(boxGeo(0.14, 0.06, 0.02, s * 0.76, 0.62, 2.825));
    AMBER.push(boxGeo(0.12, 0.035, 0.02, s * 0.76, 0.69, 2.825));
  }
  SILVER.push(boxGeo(0.98, 0.07, 0.18, 0, 0.42, 2.70, 0.42));                          // front skid / bash plate

  // 8. Rear step bumper, tow hitch, exhaust & tailgate handle
  TRIM.push(boxGeo(1.92, 0.20, 0.14, 0, 0.54, -2.69));
  TRIM.push(boxGeo(0.14, 0.10, 0.16, 0, 0.42, -2.76));                                 // towbar receiver
  CHROME.push(new THREE.SphereGeometry(0.035, 10, 10).translate(0, 0.49, -2.81));      // chrome tow ball
  CHROME.push(new THREE.CylinderGeometry(0.045, 0.048, 0.16, 14).rotateX(Math.PI / 2).translate(0.58, 0.40, -2.71));
  TRIM.push(boxGeo(0.22, 0.065, 0.03, 0, 1.16, -2.67));                                // tailgate handle
  INK.push(boxGeo(0.56, 0.18, 0.02, 0, 0.54, -2.755));                                 // rear plate recess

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
  frontPlate.position.set(0, 0.62, 2.826);
  g.add(frontPlate);

  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.145), plateMat);
  rearPlate.position.set(0, 0.54, -2.768);
  rearPlate.rotation.y = Math.PI;
  g.add(rearPlate);

  // four 18-inch all-terrain 4x4 wheels with brake hardware
  const tyreMat = mat(C.tyre);
  const rimDark = mat('#23272c', 'satin');
  for (const z of WB) {
    for (const s of [-1, 1]) {
      wheel(g, s * 0.83, z, s, rimGunmetal, tyreMat, rimDark, rotorMat, caliperMat, chrome);
    }
  }

  return g;
}
