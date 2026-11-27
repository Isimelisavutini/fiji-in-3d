/*
  White SUV: the pearl-white five-door mid-size SUV seen all over Fiji (families, hire cars, company
  and government fleets). An original, generic design with no make, badge or logo; its size, stance
  and styling cues follow the common Japanese mid-size SUVs: 4.69 m long, 1.82 m wide, 1.74 m tall
  over the rails, 2.7 m wheelbase on 17-inch alloys.

  More detailed than the other vehicles: the body and glasshouse are real side profiles (rounded
  edges, wheel arches cut out, tall bonnet, a window line that rises towards the back), with the
  glasshouse leaning in towards the roof. It has
  swept headlights that wrap into the wings, a large grille (no badge), a silver skid plate, fog
  lamps in black bezels, black arch flares and sills, door mirrors with repeaters, chrome handles and
  window line, arched silver roof rails, wrap-around tail lights and ten-spoke silver alloys.
  Still light for phones: about 7k triangles and 25 draw calls after compact().
*/
import * as THREE from '../shared/three.js';
import { mergeGeometries, toCreasedNormals } from '../vendor/BufferGeometryUtils.js';
import { group } from '../shared/parts.js';
import { mat, C } from '../shared/materials.js';

export const meta = { id: 'suv-white', name: 'White SUV', length: 4.69 };

const HALF = 0.91;                      // half the body width
const WB = [1.37, -1.335];              // front and rear axle (z)
const R = 0.36;                         // wheel radius (225/65 R17)
const BELT = 1.07;                      // bottom of the side windows at the front; it rises to 1.17 at the back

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
function prism(pts, x0, x1, bevel = 0) {
  const shape = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: x1 - x0 - 2 * bevel, curveSegments: 8, steps: 1,
    bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.85, bevelSegments: 3
  });
  geo.rotateY(-Math.PI / 2);            // profile x -> car z, extrusion -> car -x
  geo.translate(x1 - bevel, 0, 0);
  return geo;
}

/* a face outline (Shape or [x, y] points) extruded a little along z, standing at z (front or back) */
function plaque(pts, z, depth = 0.03) {
  const shape = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, z - depth / 2);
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
function add(g, geos, material, crease = 0.32) {
  const merged = mergeGeometries(geos.map(geo => bend(tidy(geo))));
  const m = new THREE.Mesh(toCreasedNormals(merged, crease), material);
  m.castShadow = m.receiveShadow = true;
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

/* a ten-spoke alloy: tyre, plus rim, paired spokes and hub merged into one mesh; spins about x */
function wheel(g, x, z, rimMat, tyreMat, darkMat) {
  const t = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.24, 24).rotateZ(Math.PI / 2), tyreMat);
  t.position.set(x, R, z); t.castShadow = true; t.userData.keep = true;
  const parts = [], dark = [];
  dark.push(new THREE.CylinderGeometry(0.235, 0.235, 0.236, 20).rotateZ(Math.PI / 2));           // rim well
  for (const s of [-1, 1]) {
    parts.push(new THREE.TorusGeometry(0.228, 0.014, 4, 24).rotateY(Math.PI / 2).translate(s * 0.12, 0, 0));   // rim lip
    parts.push(new THREE.CylinderGeometry(0.055, 0.06, 0.02, 12).rotateZ(Math.PI / 2).translate(s * 0.121, 0, 0));   // hub
    for (let i = 0; i < 5; i++) for (const d of [-0.13, 0.13]) {
      const a = i * Math.PI * 2 / 5 + d;
      parts.push(boxGeo(0.018, 0.17, 0.026, s * 0.121, Math.cos(a) * 0.135, Math.sin(a) * 0.135, a));
    }
  }
  const tidyW = p => { for (const k of Object.keys(p.attributes)) if (k !== 'position' && k !== 'normal') p.deleteAttribute(k); return p.index ? p.toNonIndexed() : p; };
  t.add(new THREE.Mesh(mergeGeometries(parts.map(tidyW)), rimMat));
  t.add(new THREE.Mesh(mergeGeometries(dark.map(tidyW)), darkMat));
  g.add(t);
  g.userData.wheels.push(t);
}

export function build() {
  const g = group(meta.name);
  g.userData.wheels = []; g.userData.wheelRadius = R;
  const paint = mat('#f3f4f1', 'gloss'), trim = mat('#1b1d20', 'satin'), glass = mat('#1d2730', 'glass');
  const chrome = mat(C.chrome, 'metal'), silver = mat('#c9cdd1', 'satin'), lamp = mat(C.lamp, 'emissive');
  const drl = mat('#f4f8ff', 'emissive'), brake = mat(C.brake, 'emissive'), amber = mat('#f0a020', 'emissive');
  const plate = mat('#f5f5f5'), ink = mat('#15171a'), grilleMat = mat('#121417', 'metal'), housing = mat('#3a3f45', 'metal');

  const PAINT = [], TRIM = [], GLASS = [], CHROME = [], SILVER = [], LAMP = [], DRL = [], BRAKE = [], AMBER = [], INK = [], GRILLE = [], HOUSING = [];

  // body, glasshouse, roof
  PAINT.push(prism(bodyShape(), -HALF, HALF, 0.07));
  GLASS.push(prism([[0.9, 1.08], [-0.22, 1.645], [-1.93, 1.63], [-2.21, 1.18]], -0.85, 0.85, 0.02));
  PAINT.push(prism([[-0.12, 1.63], [-1.97, 1.615], [-2.02, 1.665], [-0.24, 1.69]], -0.81, 0.81, 0.02));
  // spoiler with high brake light, fin antenna, wipers
  PAINT.push(boxGeo(1.5, 0.05, 0.24, 0, 1.655, -2.0, -0.15));
  BRAKE.push(boxGeo(0.36, 0.025, 0.02, 0, 1.655, -2.125, -0.15));
  TRIM.push(new THREE.ConeGeometry(0.035, 0.07, 6).scale(1, 1, 3).translate(0, 1.72, -1.75));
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
    const rail = new THREE.CatmullRomCurve3([[-0.15, 1.66], [-0.45, 1.725], [-1.0, 1.745], [-1.6, 1.735], [-1.92, 1.655]].map(([z, y]) => new THREE.Vector3(s * 0.74, y, z)));
    SILVER.push(new THREE.TubeGeometry(rail, 14, 0.022, 5));
    // black arch flares, sills and side step
    for (const z of WB) TRIM.push(new THREE.TorusGeometry(0.47, 0.05, 5, 16, Math.PI + 0.55).rotateZ(-0.275).rotateY(Math.PI / 2).translate(s * 0.9, R, z));
    TRIM.push(boxGeo(0.05, 0.15, 1.78, s * 0.915, 0.31, -0.0));
    TRIM.push(boxGeo(0.1, 0.03, 1.7, s * 0.95, 0.3, -0.0));
    TRIM.push(boxGeo(0.04, 0.16, 0.36, s * 0.9, 0.32, 2.1), boxGeo(0.04, 0.16, 0.36, s * 0.9, 0.32, -2.05));
    // door shut lines and chrome handles
    for (const [z, y0, y1] of [[0.92, 0.42, 1.08], [-0.54, 0.42, 1.12], [-1.62, 0.78, 1.16]]) INK.push(boxGeo(0.012, y1 - y0, 0.012, s * 0.912, (y0 + y1) / 2, z, 0.05));
    INK.push(boxGeo(0.012, 0.012, 0.25, s * 0.912, 0.78, -1.75));
    for (const [z, y] of [[0.16, 0.99], [-1.0, 1.03]]) CHROME.push(boxGeo(0.03, 0.04, 0.2, s * 0.925, y, z));
    // door mirrors: body-colour shell, black base, amber repeater
    PAINT.push(boxGeo(0.24, 0.15, 0.13, s * 1.0, 1.2, 0.62, 0, s * 0.12));
    TRIM.push(boxGeo(0.24, 0.03, 0.13, s * 1.0, 1.115, 0.62, 0, s * 0.12), boxGeo(0.1, 0.06, 0.1, s * 0.9, 1.15, 0.64));
    AMBER.push(boxGeo(0.14, 0.018, 0.02, s * 1.02, 1.135, 0.69, 0, s * 0.12));
    // headlights: a dark chrome housing on the corner that sweeps back into the wing
    HOUSING.push(plaque([[0.43, 0.8], [0.84, 0.86], [0.86, 0.96], [0.62, 0.95], [0.46, 0.88]].map(([x, y]) => [s * x, y]), 2.33, 0.12));
    HOUSING.push(prism([[2.24, 0.88], [1.98, 0.97], [1.95, 1.0], [2.25, 0.98]], s > 0 ? 0.87 : -0.93, s > 0 ? 0.93 : -0.87));
    LAMP.push(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12).rotateX(Math.PI / 2).translate(s * 0.72, 0.89, 2.395));
    LAMP.push(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12).rotateX(Math.PI / 2).translate(s * 0.58, 0.87, 2.4));
    DRL.push(boxGeo(0.4, 0.02, 0.02, s * 0.64, 0.825, 2.4, 0, 0, s * 0.15));
    DRL.push(boxGeo(0.02, 0.02, 0.24, s * 0.925, 0.91, 2.1, 0.3));
    AMBER.push(boxGeo(0.07, 0.04, 0.02, s * 0.8, 0.92, 2.385));
    // fog lamps in black bezels at the lower corners
    TRIM.push(plaque([[0.5, 0.38], [0.86, 0.4], [0.86, 0.52], [0.52, 0.5]].map(([x, y]) => [s * x, y]), 2.38, 0.06));
    LAMP.push(boxGeo(0.14, 0.05, 0.02, s * 0.72, 0.45, 2.415));
    // wrap-around tail lights (back and side), reflectors
    BRAKE.push(plaque([[0.48, 1.0], [0.86, 0.98], [0.86, 1.12], [0.55, 1.1]].map(([x, y]) => [s * x, y]), -2.31, 0.08));
    BRAKE.push(boxGeo(0.02, 0.12, 0.22, s * 0.912, 1.05, -2.2));
    DRL.push(boxGeo(0.12, 0.03, 0.02, s * 0.68, 1.03, -2.355));
    BRAKE.push(boxGeo(0.14, 0.035, 0.02, s * 0.72, 0.45, -2.4));
  }
  // grille: a large six-sided opening with a chrome surround and mesh bars, no badge
  const outline = [[-0.46, 0.84], [0.46, 0.84], [0.4, 0.6], [0.3, 0.49], [-0.3, 0.49], [-0.4, 0.6]];
  GRILLE.push(plaque(outline, 2.38, 0.06));
  const frame = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x * 1.07, (y - 0.665) * 1.12 + 0.665)));
  frame.holes.push(new THREE.Path(outline.map(([x, y]) => new THREE.Vector2(x, y)).reverse()));
  CHROME.push(plaque(frame, 2.405, 0.03));
  for (const y of [0.56, 0.63, 0.7, 0.77]) HOUSING.push(boxGeo(0.84 - (0.84 - y) * 0.6, 0.012, 0.02, 0, y, 2.415));
  // lower bumper: black lip, silver skid plate; back: black bumper, silver plate, exhaust
  TRIM.push(boxGeo(1.4, 0.1, 0.05, 0, 0.32, 2.38));
  SILVER.push(boxGeo(1.1, 0.06, 0.06, 0, 0.33, 2.405, 0.3));
  TRIM.push(boxGeo(1.7, 0.18, 0.05, 0, 0.31, -2.375));
  SILVER.push(boxGeo(0.9, 0.04, 0.04, 0, 0.33, -2.405));
  CHROME.push(new THREE.CylinderGeometry(0.035, 0.04, 0.12, 10).rotateX(Math.PI / 2).translate(0.55, 0.3, -2.39));
  // tailgate chrome garnish, number plates (Fiji: white with black letters)
  CHROME.push(boxGeo(0.92, 0.025, 0.02, 0, 0.95, -2.34));
  const PLATE = [boxGeo(0.52, 0.15, 0.03, 0, 0.78, -2.36), boxGeo(0.52, 0.15, 0.03, 0, 0.44, 2.41)];
  INK.push(boxGeo(0.4, 0.06, 0.01, 0, 0.78, -2.377), boxGeo(0.4, 0.06, 0.01, 0, 0.44, 2.427));

  add(g, PAINT, paint); add(g, GLASS, glass); add(g, TRIM, trim); add(g, CHROME, chrome); add(g, SILVER, silver);
  add(g, LAMP, lamp); add(g, DRL, drl); add(g, BRAKE, brake); add(g, AMBER, amber); add(g, INK, ink);
  add(g, PLATE, plate); add(g, GRILLE, grilleMat); add(g, HOUSING, housing);

  for (const z of WB) for (const s of [-1, 1]) wheel(g, s * 0.79, z, silver, mat(C.tyre), mat('#3b3f44', 'satin'));
  return g;
}
