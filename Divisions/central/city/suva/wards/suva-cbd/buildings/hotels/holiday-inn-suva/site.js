/*
  Holiday Inn Suva on Victoria Parade, between the Government Buildings and the harbour, next to
  the Grand Pacific Hotel.

  From OpenStreetMap: the hotel's outline and 2 levels (built by divisions/central/city/suva/buildings/hotels/holiday-inn-suva/model.js),
  the hotel grounds, the two courtyard pools (drawn with the other map areas in world/ground.js) and
  the coastline along the back of the grounds.
  Laid out here: a lawn over the grounds, a sea wall on the harbour side, two thatched bure on the
  lawn by the sea wall, a row of coconut palms along it, loungers beside the pools, and the covered
  drive-in entrance and its apron on the Victoria Parade side. These are best guesses from photos.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/graphics/batch.js';
import { box } from '../../../../../../../../../city/shared/parts.js';
import { C, mat } from '../../../../../../../../../city/graphics/materials.js';
import { inside } from '../../../../../../../../../city/shared/outline.js';
import { points } from '../../../../../../../../../city/map/projection.js';
import { BUILDINGS } from '../../../../../../../../../city/buildings/index.js';
import { seatAll } from '../../../../../../../../../city/world/terrain/drape.js';
import { TREES } from '../../../../../../../../../city/trees/index.js';

const HOTEL = BUILDINGS['double-storey'].find(m => m.meta.id === 'resort-hotel');
const BURE = BUILDINGS['single-storey'].find(m => m.meta.id === 'bure');
const PALM = TREES.find(t => t.meta.id === 'coconut-palm');

const centre = P => ({ x: P.reduce((s, p) => s + p.x, 0) / P.length, z: P.reduce((s, p) => s + p.z, 0) / P.length });

function nearestOn(P, q, closed = true) {
  let best = null;
  const n = closed ? P.length : P.length - 1;
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % P.length], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / L2)), x = a.x + dx * t, z = a.z + dz * t, d = Math.hypot(q.x - x, q.z - z);
    if (!best || d < best.d) best = { x, z, d, i, t };
  }
  return best;
}

function flat(root, P, y, color) {
  const shape = new THREE.Shape(P.map(p => new THREE.Vector2(p.x, -p.z)));
  const geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  m.receiveShadow = true; root.add(m); return m;
}

export function buildHolidayInn(scene, map) {
  const b = map.buildings.find(b => b.v === 'holiday-inn'), v = map.venues && map.venues['holiday-inn'];
  if (!b) return null;
  const root = new THREE.Group();
  const P = points(b.p), c = centre(P);
  const G = v && v.p ? points(v.p) : null;

  // the front: the point of Victoria Parade nearest the hotel, and the wall facing it
  const vp = (map.roads || []).filter(r => r.n === 'Victoria Parade').map(r => nearestOn(points(r.p), c, false)).sort((a, b) => a.d - b.d)[0];
  let entrance = null, front = null;
  if (vp) {
    const w = nearestOn(P, vp), a = P[w.i], bb = P[(w.i + 1) % P.length];
    let nx = -(bb.z - a.z), nz = bb.x - a.x; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
    if (nx * (vp.x - w.x) + nz * (vp.z - w.z) < 0) { nx = -nx; nz = -nz; }
    front = { x: w.x, z: w.z, nx, nz, road: vp };
    entrance = { x: w.x - c.x, z: w.z - c.z, yaw: Math.atan2(nx, nz) };
  }
  const hotel = HOTEL.build({ outline: P.map(p => ({ x: p.x - c.x, z: p.z - c.z })), storeys: b.l || 2, name: b.n || 'Hotel', entrance });
  hotel.position.set(c.x, 0, c.z); root.add(hotel);

  if (G) {
    flat(root, G, 0.02, '#5f9a45');                                        // the lawn

    // sea wall: the side of the grounds farthest from the road
    let wall = null;
    for (let i = 0; i < G.length; i++) {
      const a = G[i], bb = G[(i + 1) % G.length], L = Math.hypot(bb.x - a.x, bb.z - a.z); if (L < 25) continue;
      const m = { x: (a.x + bb.x) / 2, z: (a.z + bb.z) / 2 }, d = front ? Math.hypot(m.x - front.road.x, m.z - front.road.z) : 0;
      if (!wall || d > wall.d) wall = { a, b: bb, L, d, m };
    }
    if (wall) {
      const ux = (wall.b.x - wall.a.x) / wall.L, uz = (wall.b.z - wall.a.z) / wall.L;
      let ix = -uz, iz = ux;                                                // inland, towards the hotel
      if (ix * (c.x - wall.m.x) + iz * (c.z - wall.m.z) < 0) { ix = -ix; iz = -iz; }
      const yaw = Math.atan2(ux, uz);
      const sw = box(root, 0.7, 1.1, wall.L, C.concrete, wall.m.x, -0.3, wall.m.z); sw.rotation.y = yaw;
      const cap = box(root, 0.9, 0.12, wall.L, C.kerb, wall.m.x, 0.8, wall.m.z); cap.rotation.y = yaw;
      // two bure on the lawn by the sea wall, looking out to sea
      const hut = BURE.build({ w: 6, d: 6 });
      for (const t of [0.33, 0.67]) {
        const x = wall.a.x + ux * wall.L * t + ix * 9, z = wall.a.z + uz * wall.L * t + iz * 9;
        if (inside(P, x, z)) continue;
        const h = hut.clone(); h.position.set(x, 0, z); h.rotation.y = Math.atan2(-ix, -iz); root.add(h);
      }
      // coconut palms along the sea wall
      let k = 0;
      for (let s = 5; s < wall.L - 4; s += 9) {
        const x = wall.a.x + ux * s + ix * 3, z = wall.a.z + uz * s + iz * 3;
        const p = PALM.build({ seed: 40 + k++ }); p.position.set(x, 0, z); root.add(p);
      }
    }
  }

  // loungers beside each courtyard pool
  const lounger = new THREE.Group();
  box(lounger, 0.7, 0.35, 1.9, '#ffffff', 0, 0, 0); box(lounger, 0.7, 0.5, 0.15, '#ffffff', 0, 0.35, -0.85);
  for (const a of map.areas || []) {
    if (a.k !== 'pool') continue;
    const Q = points(a.p), q = centre(Q);
    if (!inside(G || P, q.x, q.z)) continue;
    let x0 = Infinity, x1 = -Infinity; for (const p of Q) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); }
    const zz = Math.max(...Q.map(p => p.z));
    for (let x = x0 + 1; x < x1 - 0.5; x += 1.6) { const l = lounger.clone(); l.position.set(x, 0, zz + 2); root.add(l); }
  }

  // the drive-in apron from Victoria Parade to the entrance canopy, and two palms beside it
  if (front) {
    const L = Math.hypot(front.road.x - front.x, front.road.z - front.z), yaw = Math.atan2(front.nx, front.nz);
    const ap = box(root, 14, 0.06, L, mat('#c9c6bf'), front.x + front.nx * L / 2, 0.02, front.z + front.nz * L / 2); ap.rotation.y = yaw;
    for (const s of [-1, 1]) {
      const p = PALM.build({ seed: 7 + s }); p.position.set(front.x + front.nx * 11 + front.nz * s * 9.5, 0, front.z + front.nz * 11 - front.nx * s * 9.5); root.add(p);
    }
  }

  const out = batch(seatAll(root), 'holiday-inn-suva');
  scene.add(out);
  return { group: out, name: b.n, storeys: b.l || 2, front, grounds: !!G };
}
