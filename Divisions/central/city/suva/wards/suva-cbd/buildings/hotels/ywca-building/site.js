/*
  The YWCA building (De Vos on the Park) on its lot beside Sukuna Park: the building, its car park on
  the lane side, and the walled garden and forecourt on Stinson Parade (from the user's street photos).
  The big car park north of it is transport/central-street-car-park/.

  OpenStreetMap has no outline for this building, so the lot is the ground the user shaded on a game
  screenshot, tied to what the map does have: the north edge of Sukuna Park (its south side), the
  looped lane off Central Street (north), Regal Lane (east) and Stinson Parade (west).
  markYwca(map) adds that lot to the map's buildings, so nothing else is planted or built there, and
  hands the businesses mapped on it to this building, so their sign posts do not stand inside it.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/graphics/batch.js';
import { inside } from '../../../../../../../../../city/shared/outline.js';
import { points } from '../../../../../../../../../city/map/projection.js';
import { terrain } from '../../../../../../../../../city/world/terrain/heights.js';
import { roadWidth } from '../../../../../../../../../city/map/road-width.js';
import { seatAll } from '../../../../../../../../../city/world/terrain/drape.js';
import { VEHICLES } from '../../../../../../../../../city/vehicles/index.js';
import { TREES } from '../../../../../../../../../city/trees/index.js';
import * as MODEL from './model.js';
import { lightUp } from './night.js';

/* the two ends of Sukuna Park's north edge (OpenStreetMap way 469404284): the lot stands on this line */
const PARK_W = { x: -1315.3, z: -84.3 }, PARK_E = { x: -1227, z: -33.4 };
const L = Math.hypot(PARK_E.x - PARK_W.x, PARK_E.z - PARK_W.z);
const U = { x: (PARK_E.x - PARK_W.x) / L, z: (PARK_E.z - PARK_W.z) / L };      // along the park edge, towards Regal Lane
export const YAW = -Math.atan2(U.z, U.x);
/* the lot in the model's frame (x along U, z towards the park) */
export const LOT = { x0: -27.6, x1: 27.8, z0: -16.2, z1: 15.9 };
const MID = { u: 27.3, v: 16.25 };                                              // the model's origin: along the park edge, and north of it
export const ORIGIN = { x: PARK_W.x + U.x * MID.u + U.z * MID.v, z: PARK_W.z + U.z * MID.u - U.x * MID.v };

/* model frame to the map */
export const toMap = (x, z) => ({ x: ORIGIN.x + x * U.x - z * U.z, z: ORIGIN.z + x * U.z + z * U.x });
export const toModel = (x, z) => ({ x: (x - ORIGIN.x) * U.x + (z - ORIGIN.z) * U.z, z: (z - ORIGIN.z) * U.x - (x - ORIGIN.x) * U.z });
export const lotOutline = () => [[LOT.x0, LOT.z0], [LOT.x1, LOT.z0], [LOT.x1, LOT.z1], [LOT.x0, LOT.z1]].map(([x, z]) => toMap(x, z));

export function markYwca(map) {
  const at = map.buildings.findIndex(b => b.v === 'ywca-building');
  if (at >= 0) return at;
  const P = lotOutline();
  const i = map.buildings.push({ p: P.flatMap(p => [p.x, p.z]), l: MODEL.meta.storeys, k: 't', v: 'ywca-building' }) - 1;
  for (const b of map.businesses || []) if (b.b < 0 && inside(P, b.x, b.z)) { b.b = i; b.m = 'in'; }
  return i;
}

/* how far a point is outside a road's edge (negative on the road) */
function offRoad(r, p) {
  const P = points(r.p); let d = Infinity;
  for (let k = 0; k + 1 < P.length; k++) {
    const a = P[k], dx = P[k + 1].x - a.x, dz = P[k + 1].z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z));
  }
  return d - roadWidth(r) / 2;
}

export function buildYwca(scene, map) {
  const lot = map.buildings.find(b => b.v === 'ywca-building');
  if (!lot) return null;
  // The ground rises about 2 m from Stinson Parade to Regal Lane. The building stands level with the
  // ground at its corner entrance, on a concrete base that shows more towards the sea; everything
  // around it (root) is seated piece by piece on the slope.
  const root = new THREE.Group(), site = new THREE.Group();
  const floor = Math.max(...[[24, 14], [27.5, 14.5], [27.5, 6]].map(([x, z]) => { const p = toMap(x, z); return terrain.ground(p.x, p.z); })) + 0.05;
  site.position.set(ORIGIN.x, floor, ORIGIN.z); site.rotation.y = YAW;
  const place = (x, z, yaw = 0) => { const g = new THREE.Group(), p = toMap(x, z); g.position.set(p.x, 0, p.z); g.rotation.y = YAW + yaw; root.add(g); return g; };
  const building = MODEL.build(); site.add(building);
  const box = (g, x0, x1, y0, y1, z0, z1, m) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
    o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; g.add(o); return o;
  };
  const std = (color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
  const M = { wall: std('#d3cfc4'), rail: std('#2f3336', 0.6), line: std('#e8e8e2'), leaf: std('#4c7a35'), flower: std('#c8323a'), slate: std('#3a4247'), pink: std('#c99a90'), cone: std('#d9622b'), white: std('#eceae4') };

  // the base, down to the lowest ground
  box(site, -23.9, 24, -3, 0, -8.9, 13.9, M.wall); box(site, -23.4, -3.4, -3, 0, -12, -8.9, M.wall);
  box(site, 3.6, 22.8, -3, 0, -11, -8.9, M.wall); box(site, 24, 26, -3, 0, 6.2, 15, M.wall);
  for (const x of [21.75, 16.25, 5.25]) box(site, x - 0.14, x + 0.14, -3, 0, -13.18, -12.9, M.wall);

  // the paved lot, laid over the ground: flat shapes in map coordinates, so seatAll drapes them
  const flat = (x0, x1, z0, z1, y, m, name) => {
    const g = new THREE.BoxGeometry(x1 - x0, 0.08, z1 - z0);
    g.rotateY(YAW); const c = toMap((x0 + x1) / 2, (z0 + z1) / 2); g.translate(c.x, y, c.z);
    const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; root.add(o);
  };
  flat(LOT.x0, LOT.x1, LOT.z0, LOT.z1, 0.04, std('#aaa69b'), 'YWCA lot');
  flat(-4, LOT.x1, LOT.z0, -9.2, 0.06, std('#55575a'), 'YWCA car park');

  // the car park on the lane side, nose in to the building (Perspective 03)
  const cars = VEHICLES.filter(v => ['hatchback', 'taxi-sedan', 'suv-4x4', 'suv-white', 'minivan'].includes(v.meta.id));
  let parked = 0;
  for (let i = 0; i <= 10; i++) {
    const x = -3 + i * 2.75;
    flat(x - 0.05, x + 0.05, LOT.z0 + 0.2, -13.6, 0.08, M.line, 'bay line');
    if (i === 10 || i === 4 || i === 7) continue;
    const v = cars[(i * 3) % cars.length], car = v.build({ seed: 11 + i });
    car.position.y = 0.1; car.scale.setScalar(Math.min(1, 4.7 / v.meta.length)); place(x + 1.375, -13.75).add(car); parked++;
  }
  for (let i = 0; i < 5; i++) {                                                  // the row of cones
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.75, 8), M.cone); c.position.y = 0.45; place(8.3 + i * 0.5, -15.4).add(c);
  }
  // the forecourt on Stinson Parade: asphalt from the garden wall to the kerb (its width follows the road)
  const kerbAt = z => {
    let x = LOT.x0;
    for (; x > LOT.x0 - 14; x -= 0.1) {
      const p = toMap(x, z);
      if (map.roads.some(r => r.n === 'Stinson Parade' && offRoad(r, p) < 0.25)) break;
    }
    return x;
  };
  const pave = std('#66625c', 0.97), corner = (x, z) => { const p = toMap(x, z); return [p.x, 0.17, p.z]; }, pos = [];
  for (let z = LOT.z0; z < LOT.z1 - 0.1; z += 2) {
    const z1 = Math.min(z + 2, LOT.z1), a = corner(kerbAt(z), z), b = corner(LOT.x0 + 0.1, z), c = corner(LOT.x0 + 0.1, z1), d = corner(kerbAt(z1), z1);
    pos.push(...a, ...d, ...c, ...a, ...c, ...b);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  const forecourt = new THREE.Mesh(geo, pave); forecourt.name = 'YWCA forecourt'; root.add(forecourt);
  // the slate planter wall with three flagpoles, and the two bins beside it
  const planter = place(-30.6, -6.5);
  box(planter, -0.45, 0.45, -0.3, 1.15, -3, 3, M.slate);
  for (const z of [-2, 0, 2]) box(planter, -0.05, 0.05, 1.1, 7.2, z - 0.05, z + 0.05, M.white);
  for (const z of [-2.6, -1.6]) box(place(-30.2, z), -0.35, 0.35, 0, 0.95, -0.35, 0.35, M.rail);

  // the garden wall: low slate wall and railings under bougainvillea, gate pillars, and the pink and white panels at the park end
  const wx = LOT.x0 + 0.1, SEG = 2.7;
  for (const [z0, n] of [[-12, 4], [2.4, 3]]) for (let i = 0; i < n; i++) {
    const g = place(wx, z0 + SEG * (i + 0.5)), h = SEG / 2;
    box(g, 0, 0.25, -0.4, 0.9, -h, h, M.slate); box(g, 0.08, 0.16, 1.9, 1.98, -h, h, M.rail); box(g, 0.6, 1.5, -0.4, 1.3, -h, h, M.leaf);
    for (let z = -h + 0.2; z < h; z += 0.4) box(g, 0.1, 0.14, 0.9, 1.9, z - 0.02, z + 0.02, M.rail);
    for (const [k, z] of [-0.7, 0.6].entries()) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), M.leaf); b.position.set(1, 1.75 + ((i + k) % 3) * 0.12, z); b.scale.set(0.8, 0.85, 1); g.add(b);
      const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0), (i + k) % 3 ? M.white : M.flower); f.position.set(0.75, 2.25 + ((i + k) % 2) * 0.15, z + 0.3); g.add(f);
    }
  }
  for (let i = 0; i < 3; i++) { const g = place(wx, 10.5 + 1.8 * (i + 0.5)); box(g, 0, 0.2, -0.4, 1.9, -0.88, 0.88, i === 1 ? M.pink : M.white); }
  for (const z of [-0.9, 2.1]) box(place(wx, z), -0.05, 0.35, -0.4, 2.3, -0.18, 0.18, M.slate);
  // the hipped shelter in the garden
  const shelter = place(-25.6, -8.6);
  for (const x of [-1.1, 1.1]) for (const z of [-1.9, 1.9]) box(shelter, x - 0.06, x + 0.06, -0.4, 2.5, z - 0.06, z + 0.06, M.rail);
  const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.25, Math.SQRT1_2, 1, 4, 1), M.slate); hip.rotation.y = Math.PI / 4;
  const hipped = new THREE.Group(); hipped.add(hip); hipped.scale.set(2.9, 0.8, 4.8); hipped.position.y = 2.9; shelter.add(hipped);

  // palms at the west end, potted plants by the entrance steps
  const palm = TREES.find(t => t.meta.id === 'coconut-palm');
  const palms = [[-25.2, 14.6], [-20.5, -14.2], [-14.5, -14.4]];
  palms.forEach(([x, z], i) => place(x, z, i * 2.1).add(palm.build({ seed: 41 + i, scale: 0.85 })));
  for (const z of [12.2, 8.6, 4.2]) {
    const g = place(27.2, z), pot = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.25, 0.55, 10), M.wall); pot.position.y = 0.35; g.add(pot);
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), M.leaf); b.position.y = 0.95; g.add(b);
  }

  const size = new THREE.Box3().setFromObject(MODEL.build()).getSize(new THREE.Vector3());
  const out = batch(seatAll(root).add(site), 'ywca-building');
  scene.add(out);
  lightUp(building.userData.materials);
  return { group: out, x: ORIGIN.x, z: ORIGIN.z, lot: points(lot.p), parked, palms: palms.length, width: size.x, depth: size.z, height: size.y };
}
