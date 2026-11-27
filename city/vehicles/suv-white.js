/*
  White SUV: the pearl-white five-door mid-size SUV seen all over Fiji (families, hire cars, company
  and government fleets). An original, generic design with no make, badge or logo; only its size and
  stance follow the common Japanese mid-size SUVs: 4.7 m long, 1.84 m wide, 1.72 m tall, 2.7 m
  wheelbase on 18-inch alloys.

  More detailed than the other vehicles: the body and glasshouse are real side profiles (rounded
  edges, wheel arches cut out, sloping windscreen and tailgate, the roof narrowing towards the top),
  with swept headlights, a grille, black arch flares and sills, mirrors, door lines, handles, roof
  rails, wrap-around tail lights and five-spoke wheels. It stays light for phones: about 4k
  triangles, and compact() merges it to about 15 draw calls (one per material, plus the wheels).
*/
import * as THREE from '../shared/three.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { group } from '../shared/parts.js';
import { mat, C } from '../shared/materials.js';

export const meta = { id: 'suv-white', name: 'White SUV', length: 4.72 };

const HALF = 0.92;                      // half the body width
const WB = [1.35, -1.355];              // front and rear axle (z)
const R = 0.36;                         // wheel radius (225/60 R18)
const BELT = 1.06;                      // bottom of the side windows

const v = (z, y) => new THREE.Vector2(z, y);
const clamp01 = t => Math.max(0, Math.min(1, t));

/* a side profile (points as [z, y]) extruded across the car from x0 to x1 */
function prism(pts, x0, x1, bevel = 0) {
  const shape = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(([z, y]) => v(z, y)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: x1 - x0 - 2 * bevel, curveSegments: 10, steps: 1,
    bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.85, bevelSegments: 2
  });
  geo.rotateY(-Math.PI / 2);            // profile x -> car z, extrusion -> car -x
  geo.translate(x1 - bevel, 0, 0);
  return geo;
}

/* the glasshouse leans in: pull everything above the belt towards the centre line */
function taper(geo) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - 0.12 * clamp01((p.getY(i) - BELT) / 0.6)));
  geo.computeVertexNormals();
  return geo;
}

function boxGeo(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (rx || ry || rz) geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  return geo.translate(x, y, z);
}

function add(g, geos, material) {
  const list = (Array.isArray(geos) ? geos : [geos]).map(geo => {
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    return geo.index ? geo.toNonIndexed() : geo;
  });
  const m = new THREE.Mesh(list.length > 1 ? mergeGeometries(list) : list[0], material);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}

/* lower body: bonnet, doors, tailgate and bumpers in one rounded profile with both arches cut out */
function bodyShape() {
  const s = new THREE.Shape(), ar = 0.47, low = 0.3, a = Math.asin((R - low) / ar);
  s.moveTo(-2.27, low);
  s.lineTo(WB[1] - ar * Math.cos(a), low);
  s.absarc(WB[1], R, ar, Math.PI + a, -a, true);
  s.lineTo(WB[0] - ar * Math.cos(a), low);
  s.absarc(WB[0], R, ar, Math.PI + a, -a, true);
  s.lineTo(2.18, low);
  s.quadraticCurveTo(2.31, low, 2.32, 0.42);       // lower lip
  s.lineTo(2.33, 0.62);                            // bumper face
  s.quadraticCurveTo(2.33, 0.86, 2.2, 0.95);       // nose up to the bonnet's leading edge
  s.quadraticCurveTo(1.6, 1.03, 0.95, 1.06);       // bonnet, rising gently to the windscreen
  s.lineTo(-1.95, 1.09);                           // belt line
  s.quadraticCurveTo(-2.2, 1.09, -2.24, 0.98);     // top of the tailgate
  s.lineTo(-2.29, 0.62);
  s.quadraticCurveTo(-2.31, low, -2.27, low);
  return s;
}

/* an alloy wheel: tyre, plus rim, five spokes and hub merged into one mesh; spins about x */
function wheel(g, x, z, rimMat, tyreMat) {
  const tyreGeo = new THREE.CylinderGeometry(R, R, 0.25, 22).rotateZ(Math.PI / 2);
  const t = new THREE.Mesh(tyreGeo, tyreMat);
  t.position.set(x, R, z); t.castShadow = true; t.userData.keep = true;
  const parts = [new THREE.CylinderGeometry(0.26, 0.26, 0.255, 18).rotateZ(Math.PI / 2)];
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    for (const s of [-1, 1]) parts.push(boxGeo(0.02, 0.22, 0.06, s * 0.131, Math.cos(a) * 0.12, Math.sin(a) * 0.12, a));
  }
  for (const s of [-1, 1]) parts.push(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10).rotateZ(Math.PI / 2).translate(s * 0.135, 0, 0));
  const rim = new THREE.Mesh(mergeGeometries(parts.map(p => (p.deleteAttribute('uv'), p.index ? p.toNonIndexed() : p))), rimMat);
  t.add(rim);
  g.add(t);
  g.userData.wheels.push(t);
}

export function build() {
  const g = group(meta.name);
  g.userData.wheels = []; g.userData.wheelRadius = R;
  const paint = mat('#f2f3f0', 'gloss'), trim = mat('#1c1e21', 'satin'), glass = mat('#1f2a33', 'glass');
  const chrome = mat(C.chrome, 'metal'), silver = mat('#c4c8cc', 'metal'), lamp = mat(C.lamp, 'emissive');
  const drl = mat('#f4f8ff', 'emissive'), brake = mat(C.brake, 'emissive'), amber = mat('#f0a020', 'emissive');
  const plate = mat('#f5f5f5'), ink = mat('#15171a'), grille = mat('#101214', 'metal');

  // body and glasshouse
  add(g, prism(bodyShape(), -HALF, HALF, 0.06), paint);
  add(g, taper(prism([[0.98, BELT], [-0.12, 1.63], [-1.9, 1.62], [-2.2, BELT]], -0.86, 0.86, 0.02)), glass);
  add(g, taper(prism([[-0.02, 1.62], [-1.94, 1.605], [-1.99, 1.66], [-0.14, 1.69]], -0.82, 0.82, 0.02)), paint);   // roof
  const upperPaint = [], upperTrim = [], upperChrome = [];
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -0.875 : 0.855, x1 = x0 + 0.02;
    upperPaint.push(prism([[0.98, BELT], [0.86, BELT], [-0.17, 1.63], [-0.08, 1.63]], x0, x1));               // A pillar
    upperPaint.push(prism([[-1.58, 1.07], [-1.84, 1.62], [-1.93, 1.62], [-2.21, 1.07]], x0, x1));            // D pillar
    upperTrim.push(prism([[-0.5, 1.07], [-0.63, 1.07], [-0.66, 1.625], [-0.54, 1.625]], x0, x1));          // B pillar
    upperTrim.push(prism([[-1.42, 1.07], [-1.52, 1.07], [-1.6, 1.62], [-1.5, 1.62]], x0, x1));             // C pillar
    upperChrome.push(prism([[0.92, BELT - 0.01], [-2.08, BELT - 0.005], [-2.08, BELT + 0.02], [0.92, BELT + 0.015]], x0 - s * 0.005, x1 - s * 0.005));
    // roof rails with front and rear feet
    upperChrome.push(boxGeo(0.045, 0.04, 1.62, s * 0.72, 1.74, -0.98));
    for (const z of [-0.2, -1.76]) upperTrim.push(boxGeo(0.06, 0.07, 0.12, s * 0.72, 1.69, z));
  }
  upperPaint.push(boxGeo(1.56, 0.05, 0.26, 0, 1.655, -1.97, -0.12));                                       // roof spoiler
  upperTrim.push(new THREE.ConeGeometry(0.035, 0.07, 6).scale(1, 1, 3).translate(0, 1.71, -1.7));           // fin antenna
  add(g, upperPaint.map(taper), paint);
  add(g, upperTrim.map(taper), trim);
  add(g, upperChrome.map(taper), chrome);

  const H = [], T = [], P = [], K = [], S = [], L = [], D = [], B = [], A = [], N = [];
  for (const s of [-1, 1]) {
    // black arch flares, side sills and bumper corners
    for (const z of WB) {
      const flare = new THREE.TorusGeometry(0.47, 0.045, 5, 14, Math.PI + 0.5).rotateZ(-0.25).rotateY(Math.PI / 2);
      T.push(flare.translate(s * 0.905, R, z));
    }
    T.push(boxGeo(0.04, 0.14, 1.75, s * 0.925, 0.34, -0.005));
    // door shut lines and handles
    for (const [z, top] of [[0.92, 1.06], [-0.56, 1.07], [-1.6, 1.07]]) D.push(boxGeo(0.01, top - 0.42, 0.012, s * 0.922, (top + 0.42) / 2, z, 0.06));
    for (const z of [0.18, -1.0]) K.push(boxGeo(0.02, 0.035, 0.2, s * 0.93, 0.98, z));
    // mirrors: body colour shell, black stalk, amber repeater
    P.push(boxGeo(0.22, 0.14, 0.12, s * 1.0, 1.15, 0.72, 0, s * 0.15));
    T.push(boxGeo(0.12, 0.05, 0.08, s * 0.9, 1.1, 0.74));
    A.push(boxGeo(0.16, 0.02, 0.02, s * 1.0, 1.1, 0.785, 0, s * 0.15));
    // swept headlights: chrome housing, lamp lens, LED strip, indicator
    H.push(boxGeo(0.44, 0.13, 0.04, s * 0.6, 0.85, 2.335, -0.5, 0, s * 0.07));
    L.push(boxGeo(0.16, 0.08, 0.02, s * 0.68, 0.86, 2.36, -0.5, 0, s * 0.07));
    L.push(boxGeo(0.12, 0.08, 0.02, s * 0.52, 0.85, 2.365, -0.5, 0, s * 0.07));
    N.push(boxGeo(0.4, 0.022, 0.02, s * 0.6, 0.79, 2.375, -0.35, 0, s * 0.07));
    A.push(boxGeo(0.08, 0.06, 0.03, s * 0.79, 0.86, 2.31, -0.45, s * 0.5));
    // fog lamps in black bezels
    T.push(boxGeo(0.22, 0.12, 0.04, s * 0.68, 0.46, 2.385));
    L.push(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 10).rotateX(Math.PI / 2).translate(s * 0.68, 0.46, 2.405));
    // wrap-around tail lights (back and side) and rear reflectors
    B.push(boxGeo(0.34, 0.13, 0.04, s * 0.68, 0.94, -2.315, 0.1));
    B.push(boxGeo(0.02, 0.12, 0.22, s * 0.925, 0.95, -2.13));
    B.push(boxGeo(0.12, 0.04, 0.02, s * 0.72, 0.47, -2.375));
    S.push(boxGeo(0.36, 0.15, 0.03, s * 0.68, 0.94, -2.3, 0.1));
  }
  // grille: black mesh with three chrome bars and a chrome surround, no badge
  K.push(boxGeo(0.95, 0.025, 0.03, 0, 0.84, 2.383, -0.2), boxGeo(0.88, 0.025, 0.03, 0, 0.565, 2.403, -0.2));
  for (const s of [-1, 1]) K.push(boxGeo(0.03, 0.28, 0.03, s * 0.465, 0.703, 2.393, -0.2, 0, s * 0.12));
  for (const y of [0.64, 0.7, 0.76]) K.push(boxGeo(0.86, 0.014, 0.02, 0, y, 2.405 - (y - 0.6) * 0.15));
  const grilleGeo = boxGeo(0.92, 0.27, 0.04, 0, 0.7, 2.38, -0.2);
  // lower bumper: black intake, silver skid plates front and back
  T.push(boxGeo(1.1, 0.12, 0.04, 0, 0.36, 2.385), boxGeo(1.72, 0.16, 0.04, 0, 0.32, -2.35));
  S.push(boxGeo(0.8, 0.05, 0.1, 0, 0.29, 2.36, 0.5), boxGeo(0.9, 0.04, 0.06, 0, 0.31, -2.375));
  K.push(new THREE.CylinderGeometry(0.035, 0.04, 0.12, 10).rotateX(Math.PI / 2).translate(0.55, 0.29, -2.36));   // exhaust
  // tailgate: chrome garnish, wiper, high brake light, number plates (Fiji: white with black letters)
  K.push(boxGeo(0.86, 0.025, 0.02, 0, 0.83, -2.33));
  T.push(boxGeo(0.5, 0.02, 0.02, -0.08, 1.2, -2.15, 0, 0, 0.5));
  B.push(boxGeo(0.4, 0.03, 0.03, 0, 1.68, -2.1, -0.12));
  const plates = [boxGeo(0.52, 0.15, 0.02, 0, 0.66, -2.345, 0.1), boxGeo(0.52, 0.15, 0.02, 0, 0.47, 2.4)];
  const letters = [boxGeo(0.4, 0.06, 0.01, 0, 0.66, -2.357, 0.1), boxGeo(0.4, 0.06, 0.01, 0, 0.47, 2.412)];
  // underbody, so the car does not look hollow from low angles
  T.push(boxGeo(1.6, 0.06, 4.2, 0, 0.28, -0.02));

  add(g, T, trim); add(g, P, paint); add(g, K, chrome); add(g, S, silver); add(g, L, lamp);
  add(g, N, drl); add(g, B, brake); add(g, A, amber); add(g, D, ink); add(g, plates, plate); add(g, letters, ink);
  add(g, [grilleGeo, ...H], grille);

  for (const z of WB) for (const s of [-1, 1]) wheel(g, s * 0.8, z, mat('#c9cdd1', 'satin'), mat(C.tyre));
  return g;
}
