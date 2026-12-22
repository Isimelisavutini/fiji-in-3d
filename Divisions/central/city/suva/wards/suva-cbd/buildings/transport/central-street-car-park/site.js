/*
  The car park beside De Vos on the Park, Suva: the open ground between Central Street, Stinson Parade,
  Regal Lane and the building, from the user's street photos and satellite views (Dec 2026).
    - worn dark asphalt with no painted bays, reached from Regal Lane past the grey office, the cream
      ticket kiosk and the red-and-white barrier
    - a bare earth verge with big spreading shade trees along Central Street and Stinson Parade, and a
      low white two-rail fence between the trees and the cars
    - a row of white bollards along Regal Lane, and the green hoarding by the hotel's forecourt
  The edges are worked out from the map's roads, so the surface meets the kerbs and lanes. The looped
  service lane OpenStreetMap draws here is the way round the car park itself: markCarPark(map) takes
  it off the road list (call it before the roads are built) and the car park's surface replaces it.
  How many cars, which kinds and where they stand are made up.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/graphics/batch.js';
import { points } from '../../../../../../../../../city/map/projection.js';
import { roadWidth, PATHS } from '../../../../../../../../../city/map/road-width.js';
import { seatAll } from '../../../../../../../../../city/world/terrain/drape.js';
import { VEHICLES } from '../../../../../../../../../city/vehicles/index.js';
import { TREES } from '../../../../../../../../../city/trees/index.js';
import { LOT, YAW, toMap, toModel } from '../../hotels/ywca-building/site.js';

const CENTRE = { x: -1273, z: -116 };             // a point well inside, that every edge can be seen from
const KERB = 0.2, FENCE = 6.3;                    // metres from the kerb: where the earth verge starts (it runs under the footpath) and the fence
const LOOP_AT = { x: -1288.3, z: -112.5 };        // a point on the looped service lane

export function markCarPark(map) {
  if (map.carPark) return map.carPark;
  const loop = map.roads.findIndex(r => r.t === 'service' && !r.n && points(r.p).some(p => Math.hypot(p.x - LOOP_AT.x, p.z - LOOP_AT.z) < 1));
  if (loop >= 0) map.roads.splice(loop, 1);
  const outline = edge(map, 0.4, KERB);
  (map.keepOut ||= []).push(outline);             // its trees are planted here, not by the general planting
  return (map.carPark = { outline, loop });
}

/* the edge of the ground as seen from CENTRE, `lane` metres off Regal Lane and `street` metres off the
   kerbs of the other roads; each point says which side it is on */
function edge(map, lane, street, step = 3) {
  const near = map.roads.filter(r => !PATHS.has(r.t)).map(r => ({ P: points(r.p), pad: roadWidth(r) / 2 + (r.n === 'Regal Lane' ? lane : street), side: r.n === 'Regal Lane' ? 'lane' : 'street' }))
    .filter(r => r.P.some(p => Math.hypot(p.x - CENTRE.x, p.z - CENTRE.z) < 90));
  const stop = (x, z) => {
    if (toModel(x, z).z > LOT.z0 + 0.05) return 'hotel';
    for (const r of near) for (let k = 0; k + 1 < r.P.length; k++) {
      const a = r.P[k], b = r.P[k + 1], dx = b.x - a.x, dz = b.z - a.z;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(a.x + dx * t - x, a.z + dz * t - z) < r.pad) return r.side;
    }
    return null;
  };
  const out = [];
  for (let deg = 0; deg < 360; deg += step) {
    const ux = Math.cos(deg * Math.PI / 180), uz = Math.sin(deg * Math.PI / 180);
    let d = 1, side = null;
    while (d < 60 && !(side = stop(CENTRE.x + ux * d, CENTRE.z + uz * d))) d += 0.1;
    out.push({ x: CENTRE.x + ux * d, z: CENTRE.z + uz * d, side });
  }
  return out;
}

const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].z > z) !== (P[j].z > z) && x < (P[j].x - P[i].x) * (z - P[i].z) / (P[j].z - P[i].z) + P[i].x) c = !c; return c; };

/* flat surfaces in map coordinates, facing up; seatAll lays them over the slope */
function surface(tris, y, material, name) {
  const pos = [];
  for (const [a, b, c] of tris) {
    const up = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z) > 0;
    for (const p of up ? [a, b, c] : [a, c, b]) pos.push(p.x, y, p.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.name = name; m.receiveShadow = true; return m;
}

/* evenly spaced points along a run of points, with the direction there */
function walk(run, gap, start = gap / 2) {
  const out = []; let next = start, s = 0;
  for (let i = 0; i + 1 < run.length; i++) {
    const a = run[i], b = run[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z);
    for (; next <= s + L; next += gap) { const t = (next - s) / L; out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: (b.x - a.x) / L, dz: (b.z - a.z) / L }); }
    s += L;
  }
  return out;
}

export function buildCarPark(scene, map) {
  if (!map.carPark) return null;
  const root = new THREE.Group();
  const std = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const M = {
    asphalt: std('#5d5953', 0.97), earth: std('#6e5c49', 1), white: std('#eeede8', 0.8), cream: std('#ddd6c2'), grey: std('#8d9094'),
    base: std('#3f4756'), roof: std('#a3a6a6', 0.7), dark: std('#2b3036', 0.4), red: std('#b9322c', 0.7), green: std('#2f7d74', 0.7), post: std('#6b6f72'),
  };
  const place = (x, z, yaw = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; root.add(g); return g; };
  const box = (g, w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); g.add(o); return o; };

  // the ground: the verge fills from the kerb to the fence, the asphalt from the fence inwards
  const outer = map.carPark.outline, inner = edge(map, 0.4, FENCE), n = outer.length;
  const verge = [], fan = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    fan.push([CENTRE, inner[i], inner[j]]);
    if (outer[i].side === 'street' || outer[j].side === 'street') verge.push([inner[i], outer[i], outer[j]], [inner[i], outer[j], inner[j]]);
  }
  root.add(surface(verge, 0.05, M.earth, 'car park verge'), surface(fan, 0.07, M.asphalt, 'car park surface'));

  // the street side in order, from Stinson Parade by the hotel round to Regal Lane
  const from = (list, side) => { const k = list.findIndex((p, i) => p.side === side && list[(i + n - 1) % n].side !== side); const out = []; for (let i = 0; i < n && list[(k + i) % n].side === side; i++) out.push(list[(k + i) % n]); return out; };
  const fenceLine = from(inner, 'street'), laneLine = from(inner, 'lane');

  // the low white fence: posts and two rails
  let fence = 0;
  for (const p of walk(fenceLine, 2.2)) {
    const g = place(p.x, p.z, -Math.atan2(p.dz, p.dx));
    box(g, 0.12, 0.95, 0.12, -1.1, 0, 0, M.white); box(g, 2.24, 0.14, 0.06, 0, 0.72, 0, M.white); box(g, 2.24, 0.12, 0.06, 0, 0.36, 0, M.white); fence += 2.2;
  }
  // the shade trees on the verge
  const mid = fenceLine.map(p => { const k = inner.indexOf(p); return { x: p.x + (outer[k].x - p.x) * 0.32, z: p.z + (outer[k].z - p.z) * 0.32 }; });
  const rain = TREES.find(t => t.meta.id === 'rain-tree');
  const trees = walk(mid, 9.5, 5).map((p, i) => { place(p.x, p.z, i * 2.3).add(rain.build({ seed: 61 + i, scale: 0.5 + (i * 7 % 4) * 0.05 })); return p; });

  // the way in from Regal Lane, at its Central Street end: office, kiosk, barrier, and bollards along the rest
  const lane = walk(laneLine, 0.5, 0.1), LL = lane.length * 0.5;
  const north = lane[0].z < lane.at(-1).z, along = s => lane[Math.max(0, Math.min(lane.length - 1, Math.round((north ? s : LL - s) / 0.5)))];
  const inward = p => { const a = { x: -p.dz, z: p.dx }, s = Math.sign(a.x * (CENTRE.x - p.x) + a.z * (CENTRE.z - p.z)); return { x: a.x * s, z: a.z * s }; };
  const GATE = 15, gate = along(GATE), off = (p, o) => { const q = inward(p); return { x: p.x + q.x * o, z: p.z + q.z * o, yaw: Math.atan2(q.x, q.z) }; };
  const o = off(along(6.5), 6.2), office = place(o.x, o.z, o.yaw);           // its long side to the lane
  box(office, 6.4, 1, 4.2, 0, 0, 0, M.base); box(office, 6.4, 1.7, 4.2, 0, 1, 0, M.grey);
  box(office, 1, 2, 0.08, -1.8, 0.1, -2.12, M.dark); box(office, 1.4, 0.8, 0.08, 1.2, 1.3, -2.12, M.dark); box(office, 0.08, 0.8, 1.4, 3.22, 1.3, 0, M.dark);
  const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.45, Math.SQRT1_2, 1, 4, 1), M.roof); hip.rotation.y = Math.PI / 4;
  const roof = new THREE.Group(); roof.add(hip); roof.scale.set(7.6, 0.8, 5.4); roof.position.y = 3.1; office.add(roof);
  const k = off(along(GATE - 3.4), 4), kiosk = place(k.x, k.z, k.yaw);
  box(kiosk, 1.9, 2.4, 1.9, 0, 0, 0, M.cream); box(kiosk, 2.6, 0.18, 2.6, 0, 2.4, 0, M.white);
  box(kiosk, 1.2, 0.9, 0.08, 0, 1.1, -0.96, M.dark); box(kiosk, 0.08, 0.9, 1.2, 0.96, 1.1, 0, M.dark);
  const b = off(gate, 3.6), bar = place(b.x, b.z, b.yaw);
  box(bar, 0.3, 1.05, 0.3, -2.2, 0, 0, M.red);
  for (let i = 0; i < 8; i++) box(bar, 0.55, 0.1, 0.07, -1.8 + i * 0.55, 0.85, 0, i % 2 ? M.white : M.red);
  let bollards = 0;
  for (let s = 1; s < LL - 1; s += 1.8) if (Math.abs(s - GATE) > 3.4) { const p = off(along(s), 0.5); box(place(p.x, p.z), 0.18, 0.8, 0.18, 0, 0, 0, M.white); bollards++; }

  // the green hoarding at the corner by the hotel's forecourt
  const h = toMap(LOT.x0 - 1.2, LOT.z0 - 1), board = place(h.x, h.z, YAW - Math.PI / 2);
  box(board, 3.4, 2.1, 0.1, 0, 1.3, 0, M.green); for (const x of [-1.6, 1.6]) box(board, 0.1, 3.4, 0.1, x, 0, 0.08, M.post);

  // parked cars: nose to the fence all the way round, then rows across the middle with room to drive between
  const kinds = VEHICLES.filter(v => ['hatchback', 'taxi-sedan', 'suv-4x4', 'suv-white', 'minivan', 'double-cab-ute'].includes(v.meta.id));
  const parked = [], blocked = [[o, 5.2], [k, 4], [b, 5.5], [off(gate, 9), 4.5], [h, 3]];
  const park = (x, z, yaw, row) => {
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    for (const [f, r] of [[2.4, 1], [2.4, -1], [-2.4, 1], [-2.4, -1]]) { const px = x + fx * f + fz * r, pz = z + fz * f - fx * r; if (!inPoly(inner, px, pz)) return; }
    if (blocked.some(([p, r]) => Math.hypot(p.x - x, p.z - z) < r)) return;
    if (parked.some(p => Math.hypot(p.x - x, p.z - z) < (p.row === row ? 2.6 : 9.2))) return;
    if (toModel(x, z).z > LOT.z0 - 7.5 && toModel(x, z).x > -6 && row !== 'fence') return;            // the way past the bays at the building
    const i = parked.length; parked.push({ x, z, yaw, row });
    if (i % 9 === 5) return;                                                                         // a few empty spaces
    const v = kinds[(i * 5 + (i >> 2)) % kinds.length], car = v.build({ seed: 200 + i });
    car.position.y = 0.09; car.scale.setScalar(Math.min(1, 4.7 / v.meta.length)); place(x, z, yaw).add(car); parked.at(-1).car = true;
  };
  for (const p of walk(fenceLine, 2.8, 1.6)) { const q = inward(p); park(p.x + q.x * 3, p.z + q.z * 3, Math.atan2(-q.x, -q.z), 'fence'); }
  for (let z = LOT.z0 - 8.5; z > LOT.z0 - 45; z -= 1.5) {
    const before = parked.length;
    for (let x = -40; x < 40; x += 2.8) { const p = toMap(x, z); park(p.x, p.z, YAW, z); }
    if (parked.length > before) z -= 9;
  }

  const out = batch(seatAll(root), 'central-street-car-park');
  scene.add(out);
  return { group: out, x: CENTRE.x, z: CENTRE.z, outline: outer, surface: inner, fence, trees, bollards, parked, cars: parked.filter(p => p.car).length, gate: { x: gate.x, z: gate.z } };
}
