/*
  White SUV: the pearl-white five-door mid-size SUV seen all over Fiji (families, hire cars, company
  and government fleets). An original, generic design with no make, badge or logo; its size, stance
  and styling cues follow the common Japanese mid-size SUVs: 4.69 m long, 1.82 m wide, 1.74 m tall
  over the rails, 2.7 m wheelbase on 17-inch alloys.

  Cinematic upgrade: high-segment rounded side profiles, subtle bonnet creases, dark inner wheel
  wells, visible right-hand-drive cabin, polycarbonate headlight/taillight lenses, lathe-profiled
  225/65 R17 tyres with 10-spoke alloys, ventilated brake rotors & stationary calipers, and
  embossed Fiji "OV263" number plates.
*/
import * as THREE from '../shared/three.js';
import { mergeGeometries, toCreasedNormals } from '../vendor/BufferGeometryUtils.js';
import { group } from '../shared/parts.js';
import { mat, C } from '../graphics/materials.js';

export const meta = { id: 'suv-white', name: 'White SUV', length: 4.69 };

const HALF = 0.91;                      // half the body width
const WB = [1.37, -1.335];              // front and rear axle (z)
const R = 0.36;                         // wheel radius (225/65 R17)
const PLATE_TEXT = 'OV263';

const clamp01 = t => Math.max(0, Math.min(1, t));

/* lean the glasshouse in towards the roof (the doors below stay flat) */
function bend(geo) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setX(i, p.getX(i) * (1 - 0.11 * clamp01((y - 1.2) / 0.45)));
  }
  return geo;
}

/* a side profile (Shape or [z, y] points) extruded across the car from x0 to x1 */
function prism(pts, x0, x1, bevel = 0, curveSegments = 18, bevelSegments = 6) {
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
  geo.rotateY(-Math.PI / 2);            // profile x -> car z, extrusion -> car -x
  geo.translate(x1 - bevel, 0, 0);
  return geo;
}

/* a face outline (Shape or [x, y] points) extruded a little along z, standing at z (front or back) */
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

/* bend, merge and add one material's parts; smooth shading except across sharp creases */
function add(g, geos, material, crease = 0.36, cast = true) {
  if (!geos.length) return null;
  const merged = mergeGeometries(geos.map(geo => bend(tidy(geo))));
  const m = new THREE.Mesh(toCreasedNormals(merged, crease), material);
  m.castShadow = cast;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

/* lower body: bonnet, doors, tailgate and bumpers in one rounded profile with both arches cut out */
function bodyShape() {
  const s = new THREE.Shape(), ar = 0.46, low = 0.31, a = Math.asin((R - low) / ar);
  s.moveTo(-2.26, low);
  s.lineTo(WB[1] - ar * Math.cos(a), low);
  s.absarc(WB[1], R, ar, Math.PI + a, -a, true);
  s.lineTo(WB[0] - ar * Math.cos(a), low);
  s.absarc(WB[0], R, ar, Math.PI + a, -a, true);
  s.lineTo(2.18, low);
  s.quadraticCurveTo(2.3, low, 2.31, 0.4);         // lower lip
  s.lineTo(2.32, 0.74);                            // tall bumper face
  s.quadraticCurveTo(2.32, 0.95, 2.14, 1.0);       // nose up to the bonnet's leading edge
  s.quadraticCurveTo(1.5, 1.07, 0.86, 1.09);       // bonnet, rising to the windscreen
  s.lineTo(-1.98, 1.19);                           // rising belt line
  s.quadraticCurveTo(-2.22, 1.2, -2.25, 1.06);     // top of the tailgate
  s.lineTo(-2.3, 0.62);
  s.quadraticCurveTo(-2.31, low, -2.26, low);
  return s;
}

/* embossed Fiji number plate texture ("OV263" - white background, crisp black characters) */
function makePlateMaterial(text = PLATE_TEXT) {
  if (typeof document === 'undefined') return mat('#f5f5f5');

  const w = 512, h = 152;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');

  // reflective white base
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, '#e8eceb');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // embossed black border
  ctx.strokeStyle = '#15171a';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // mounting screws
  ctx.fillStyle = '#adb4bc';
  for (const x of [42, w - 42]) {
    ctx.beginPath();
    ctx.arc(x, h / 2, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // plate characters
  ctx.fillStyle = '#111316';
  ctx.font = 'bold 94px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 4);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  // bump map for embossed lettering
  const b = document.createElement('canvas');
  b.width = w; b.height = h;
  const bctx = b.getContext('2d');
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, w, h);
  bctx.strokeStyle = '#ffffff';
  bctx.lineWidth = 10;
  bctx.strokeRect(10, 10, w - 20, h - 20);
  bctx.fillStyle = '#ffffff';
  bctx.font = 'bold 94px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';
  bctx.fillText(text, w / 2, h / 2 + 4);

  const bumpMap = new THREE.CanvasTexture(b);
  return new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.008,
    roughness: 0.35,
    metalness: 0.1
  });
}

/* lathe-profiled 225/65 R17 tyre with rounded shoulders */
function makeTyreGeo() {
  const pts = [
    new THREE.Vector2(0.228, -0.118),
    new THREE.Vector2(0.295, -0.125),
    new THREE.Vector2(0.342, -0.118),
    new THREE.Vector2(0.358, -0.095),
    new THREE.Vector2(R,     -0.06),
    new THREE.Vector2(R,      0.06),
    new THREE.Vector2(0.358,  0.095),
    new THREE.Vector2(0.342,  0.118),
    new THREE.Vector2(0.295,  0.125),
    new THREE.Vector2(0.228,  0.118)
  ];
  return new THREE.LatheGeometry(pts, 32).rotateZ(Math.PI / 2);
}

/* ten-spoke alloy with rounded tyre, lug nuts, ventilated rotor and stationary caliper */
function wheel(g, x, z, side, rimMat, tyreMat, darkMat, rotorMat, caliperMat, chromeMat) {
  // stationary brake caliper mounted to the chassis (does not spin with the wheel)
  const caliper = new THREE.Mesh(
    boxGeo(0.055, 0.125, 0.085, x - side * 0.025, R + 0.02, z + (z > 0 ? -0.115 : 0.115)),
    caliperMat
  );
  caliper.castShadow = true;
  g.add(caliper);

  // spinning wheel assembly
  const t = new THREE.Mesh(makeTyreGeo(), tyreMat);
  t.position.set(x, R, z);
  t.castShadow = true;
  t.receiveShadow = true;
  t.userData.keep = true;

  const parts = [], dark = [], lugs = [];
  dark.push(new THREE.CylinderGeometry(0.232, 0.232, 0.234, 24).rotateZ(Math.PI / 2));            // rim well
  for (const s of [-1, 1]) {
    parts.push(new THREE.TorusGeometry(0.228, 0.015, 6, 28).rotateY(Math.PI / 2).translate(s * 0.118, 0, 0));
    parts.push(new THREE.CylinderGeometry(0.056, 0.062, 0.022, 16).rotateZ(Math.PI / 2).translate(s * 0.118, 0, 0));
    for (let i = 0; i < 5; i++) {
      const baseA = (i * Math.PI * 2) / 5;
      if (s === side) {
        lugs.push(
          new THREE.CylinderGeometry(0.009, 0.009, 0.016, 8)
            .rotateZ(Math.PI / 2)
            .translate(s * 0.126, Math.cos(baseA) * 0.036, Math.sin(baseA) * 0.036)
        );
      }
      for (const d of [-0.13, 0.13]) {
        const a = baseA + d;
        parts.push(boxGeo(0.018, 0.172, 0.024, s * 0.118, Math.cos(a) * 0.136, Math.sin(a) * 0.136, a));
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

  // ventilated brake rotor (spins with the wheel)
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.165, 0.022, 24).rotateZ(Math.PI / 2).translate(-side * 0.02, 0, 0),
    rotorMat
  );
  t.add(rotor);

  g.add(t);
  g.userData.wheels.push(t);
}

export function build() {
  const g = group(meta.name);
  g.userData.wheels = [];
  g.userData.wheelRadius = R;

  // upgraded physically based materials (pearl clearcoat paint + reflective tinted glass)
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
    opacity: 0.36
  });
  const lensRuby = new THREE.MeshPhysicalMaterial({
    color: '#9e0b16',
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.72
  });

  const trim = mat('#191b1e', 'satin');
  const chrome = mat(C.chrome, 'metal');
  const silver = mat('#cfd3d7', 'satin');
  const lamp = mat(C.lamp, 'emissive');
  const drl = mat('#f4f8ff', 'emissive');
  const brake = mat(C.brake, 'emissive');
  const amber = mat('#f0a020', 'emissive');
  const ink = mat('#141619');
  const grilleMat = mat('#111316', 'metal');
  const housing = mat('#32373d', 'metal');
  const cabinMat = mat('#222529', 'satin');
  const screenMat = mat('#2b5a84', 'emissive');
  const rotorMat = mat('#aeb4ba', 'metal');
  const caliperMat = mat('#6e747c', 'metal');
  const plateMat = makePlateMaterial(PLATE_TEXT);

  const PAINT = [], TRIM = [], GLASS = [], CHROME = [], SILVER = [], LAMP = [], DRL = [], BRAKE = [], AMBER = [];
  const INK = [], GRILLE = [], HOUSING = [], LENS = [], RUBY = [], CABIN = [], SCREEN = [];

  // main body, glasshouse, roof
  PAINT.push(prism(bodyShape(), -HALF, HALF, 0.07));
  GLASS.push(prism([[0.9, 1.08], [-0.22, 1.645], [-1.93, 1.63], [-2.21, 1.18]], -0.85, 0.85, 0.02));
  PAINT.push(prism([[-0.12, 1.63], [-1.97, 1.615], [-2.02, 1.665], [-0.24, 1.69]], -0.81, 0.81, 0.02));

  // subtle sculpted bonnet power creases
  for (const s of [-1, 1]) {
    PAINT.push(boxGeo(0.08, 0.016, 1.12, s * 0.52, 1.075, 1.54, -0.055, s * 0.06, 0));
  }

  // dark inner wheel-arch wells (prevents seeing through behind the wheels)
  for (const z of WB) {
    INK.push(new THREE.CylinderGeometry(0.45, 0.45, 1.56, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, R, z));
  }

  // right-hand-drive (Fiji) interior silhouette visible through tinted glass
  CABIN.push(boxGeo(1.48, 0.28, 0.52, 0, 1.04, 0.66));                                 // dashboard
  SCREEN.push(boxGeo(0.24, 0.14, 0.02, 0, 1.18, 0.42, -0.12));                          // infotainment screen
  CABIN.push(new THREE.TorusGeometry(0.16, 0.022, 8, 20).rotateX(0.35).translate(-0.38, 1.16, 0.36)); // RHD steering wheel (-x)
  for (const sx of [-0.38, 0.38]) {
    CABIN.push(boxGeo(0.46, 0.56, 0.14, sx, 1.12, -0.26, -0.18));                       // front seatbacks
    CABIN.push(boxGeo(0.22, 0.18, 0.1, sx, 1.46, -0.32, -0.1));                         // front headrests
  }
  CABIN.push(boxGeo(1.36, 0.52, 0.16, 0, 1.14, -1.16, -0.16));                          // rear bench
  for (const sx of [-0.42, 0, 0.42]) CABIN.push(boxGeo(0.22, 0.15, 0.09, sx, 1.44, -1.2, -0.1));
  TRIM.push(boxGeo(0.22, 0.055, 0.03, 0, 1.52, 0.18));                                  // interior rearview mirror

  // spoiler with high brake light, shark-fin antenna, wipers
  PAINT.push(boxGeo(1.5, 0.05, 0.24, 0, 1.655, -2.0, -0.15));
  BRAKE.push(boxGeo(0.36, 0.025, 0.02, 0, 1.655, -2.125, -0.15));
  TRIM.push(new THREE.ConeGeometry(0.035, 0.07, 8).scale(1, 1, 3).translate(0, 1.72, -1.75));
  for (const x of [-0.42, 0.18]) TRIM.push(boxGeo(0.62, 0.015, 0.025, x, 1.115, 0.83, 0, 0.12, 0.05));
  TRIM.push(boxGeo(0.42, 0.015, 0.02, -0.06, 1.31, -2.12, 0, 0, 0.45));

  for (const s of [-1, 1]) {
    const xo = s * 0.865, side = (pts, list) => list.push(prism(pts, xo - 0.01, xo + 0.01));
    // pillars: black A, B and C (window frames), body-colour D pillar, chrome window line
    side([[0.9, 1.08], [0.8, 1.085], [-0.27, 1.645], [-0.17, 1.645]], TRIM);
    side([[-0.48, 1.12], [-0.6, 1.125], [-0.64, 1.64], [-0.52, 1.64]], TRIM);
    side([[-1.42, 1.155], [-1.52, 1.16], [-1.6, 1.635], [-1.5, 1.635]], TRIM);
    side([[-1.66, 1.165], [-1.84, 1.635], [-1.94, 1.63], [-2.22, 1.18]], PAINT);
    CHROME.push(prism([[0.86, 1.075], [-2.05, 1.175], [-2.05, 1.2], [0.86, 1.1]], s * 0.888 - 0.006, s * 0.888 + 0.006));

    // arched roof rails
    const rail = new THREE.CatmullRomCurve3(
      [[-0.15, 1.66], [-0.45, 1.725], [-1.0, 1.745], [-1.6, 1.735], [-1.92, 1.655]]
        .map(([z, y]) => new THREE.Vector3(s * 0.74, y, z))
    );
    SILVER.push(new THREE.TubeGeometry(rail, 20, 0.022, 8));

    // black arch flares, sills and side step
    for (const z of WB) {
      TRIM.push(new THREE.TorusGeometry(0.47, 0.05, 8, 24, Math.PI + 0.55).rotateZ(-0.275).rotateY(Math.PI / 2).translate(s * 0.9, R, z));
    }
    TRIM.push(boxGeo(0.05, 0.15, 1.78, s * 0.915, 0.31, 0));
    TRIM.push(boxGeo(0.1, 0.03, 1.7, s * 0.95, 0.3, 0));
    TRIM.push(boxGeo(0.04, 0.16, 0.36, s * 0.9, 0.32, 2.1), boxGeo(0.04, 0.16, 0.36, s * 0.9, 0.32, -2.05));

    // door shut lines and chrome handles
    for (const [z, y0, y1] of [[0.92, 0.42, 1.08], [-0.54, 0.42, 1.12], [-1.62, 0.78, 1.16]]) {
      INK.push(boxGeo(0.012, y1 - y0, 0.012, s * 0.912, (y0 + y1) / 2, z, 0.05));
    }
    INK.push(boxGeo(0.012, 0.012, 0.25, s * 0.912, 0.78, -1.75));
    for (const [z, y] of [[0.16, 0.99], [-1.0, 1.03]]) CHROME.push(boxGeo(0.03, 0.04, 0.2, s * 0.925, y, z));

    // door mirrors: body-colour shell, black base, amber repeater
    PAINT.push(boxGeo(0.24, 0.15, 0.13, s * 1.0, 1.2, 0.62, 0, s * 0.12));
    TRIM.push(boxGeo(0.24, 0.03, 0.13, s * 1.0, 1.115, 0.62, 0, s * 0.12), boxGeo(0.1, 0.06, 0.1, s * 0.9, 1.15, 0.64));
    AMBER.push(boxGeo(0.14, 0.018, 0.02, s * 1.02, 1.135, 0.69, 0, s * 0.12));

    // headlights: dark chrome housing, dual projectors, LED DRLs, clear polycarbonate lens
    const hlOutline = [[0.43, 0.8], [0.84, 0.86], [0.86, 0.96], [0.62, 0.95], [0.46, 0.88]].map(([x, y]) => [s * x, y]);
    HOUSING.push(plaque(hlOutline, 2.33, 0.12));
    HOUSING.push(prism([[2.24, 0.88], [1.98, 0.97], [1.95, 1.0], [2.25, 0.98]], s > 0 ? 0.87 : -0.93, s > 0 ? 0.93 : -0.87));
    LENS.push(plaque(hlOutline, 2.402, 0.016));
    LAMP.push(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16).rotateX(Math.PI / 2).translate(s * 0.72, 0.89, 2.392));
    LAMP.push(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 16).rotateX(Math.PI / 2).translate(s * 0.58, 0.87, 2.397));
    DRL.push(boxGeo(0.4, 0.02, 0.02, s * 0.64, 0.825, 2.398, 0, 0, s * 0.15));
    DRL.push(boxGeo(0.02, 0.02, 0.24, s * 0.925, 0.91, 2.1, 0.3));
    AMBER.push(boxGeo(0.07, 0.04, 0.02, s * 0.8, 0.92, 2.385));

    // fog lamps in black bezels at the lower corners
    TRIM.push(plaque([[0.5, 0.38], [0.86, 0.4], [0.86, 0.52], [0.52, 0.5]].map(([x, y]) => [s * x, y]), 2.38, 0.06));
    LAMP.push(boxGeo(0.14, 0.05, 0.02, s * 0.72, 0.45, 2.415));

    // wrap-around tail lights with ruby outer housing, LED strips and lower reflectors
    const tlOutline = [[0.48, 1.0], [0.86, 0.98], [0.86, 1.12], [0.55, 1.1]].map(([x, y]) => [s * x, y]);
    BRAKE.push(plaque(tlOutline, -2.31, 0.08));
    RUBY.push(plaque(tlOutline, -2.352, 0.015));
    BRAKE.push(boxGeo(0.02, 0.12, 0.22, s * 0.912, 1.05, -2.2));
    DRL.push(boxGeo(0.12, 0.03, 0.02, s * 0.68, 1.03, -2.362));
    BRAKE.push(boxGeo(0.14, 0.035, 0.02, s * 0.72, 0.45, -2.4));
  }

  // grille: large six-sided opening with chrome surround and horizontal bars, no badge
  const outline = [[-0.46, 0.84], [0.46, 0.84], [0.4, 0.6], [0.3, 0.49], [-0.3, 0.49], [-0.4, 0.6]];
  GRILLE.push(plaque(outline, 2.38, 0.06));
  const frame = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x * 1.07, (y - 0.665) * 1.12 + 0.665)));
  frame.holes.push(new THREE.Path(outline.map(([x, y]) => new THREE.Vector2(x, y)).reverse()));
  CHROME.push(plaque(frame, 2.405, 0.03, 0.005));
  for (const y of [0.56, 0.63, 0.7, 0.77]) HOUSING.push(boxGeo(0.84 - (0.84 - y) * 0.6, 0.012, 0.02, 0, y, 2.415));

  // lower bumper: black lip, silver skid plate; back: black bumper, silver plate, exhaust
  TRIM.push(boxGeo(1.4, 0.1, 0.05, 0, 0.32, 2.38));
  SILVER.push(boxGeo(1.1, 0.06, 0.06, 0, 0.33, 2.405, 0.3));
  TRIM.push(boxGeo(1.7, 0.18, 0.05, 0, 0.31, -2.375));
  SILVER.push(boxGeo(0.9, 0.04, 0.04, 0, 0.33, -2.405));
  CHROME.push(new THREE.CylinderGeometry(0.035, 0.04, 0.12, 16).rotateX(Math.PI / 2).translate(0.55, 0.3, -2.39));

  // tailgate chrome garnish & recessed plate pocket with LED plate lights
  CHROME.push(boxGeo(0.92, 0.025, 0.02, 0, 0.95, -2.34));
  INK.push(boxGeo(0.58, 0.19, 0.02, 0, 0.78, -2.345));
  DRL.push(boxGeo(0.06, 0.012, 0.015, -0.11, 0.875, -2.358), boxGeo(0.06, 0.012, 0.015, 0.11, 0.875, -2.358));

  // merge & add geometry groups
  add(g, PAINT, paint);
  add(g, GLASS, glass, 0.36, false);
  add(g, TRIM, trim);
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
  add(g, RUBY, lensRuby, 0.36, false);
  add(g, CABIN, cabinMat);
  add(g, SCREEN, screenMat, 0.36, false);

  // embossed "OV263" Fiji number plates (front & rear, facing outward)
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.145), plateMat);
  frontPlate.position.set(0, 0.44, 2.426);
  g.add(frontPlate);
  const frontBacking = new THREE.Mesh(boxGeo(0.52, 0.16, 0.025, 0, 0.44, 2.412), trim);
  g.add(frontBacking);

  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.145), plateMat);
  rearPlate.position.set(0, 0.78, -2.371);
  rearPlate.rotation.y = Math.PI;
  g.add(rearPlate);
  const rearBacking = new THREE.Mesh(boxGeo(0.52, 0.16, 0.02, 0, 0.78, -2.359), trim);
  g.add(rearBacking);

  // four 17-inch alloys with brake rotors & stationary calipers
  const tyreMat = mat(C.tyre);
  const rimDark = mat('#363a3f', 'satin');
  for (const z of WB) {
    for (const s of [-1, 1]) {
      wheel(g, s * 0.79, z, s, silver, tyreMat, rimDark, rotorMat, caliperMat, chrome);
    }
  }

  return g;
}
