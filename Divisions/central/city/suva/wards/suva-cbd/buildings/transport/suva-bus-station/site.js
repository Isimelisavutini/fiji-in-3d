/*
  The Suva Bus Station ("the bus stand") on Rodwell Road, next to the Municipal Market.

  From OpenStreetMap: the station yard outline, the terminal shelters with their names (built by
  divisions/central/city/suva/buildings/transport/suva-bus-station/shelter.js on their real outlines), the named stops
  (Lautoka and Coral Coast buses, Colo-i-Suva, Pacific Transport, the main platform), the bean carts
  and the lanes through the yard.
  Laid out here: bus bays along each shelter where the yard leaves room (angled nose-in, white
  lines on the 2025-26 resealed asphalt), buses parked in most of them with destination boards from
  the shelter's routes, passengers waiting on the platforms, a hump on each lane (also from the
  upgrade), stop signs and the bean carts. The bay angle and count are a best fit, not surveyed.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/graphics/batch.js';
import { rng, pick } from '../../../../../../../../../city/shared/rng.js';
import { signBoard } from '../../../../../../../../../city/shared/sign.js';
import { inside } from '../../../../../../../../../city/shared/outline.js';
import { points } from '../../../../../../../../../city/map/projection.js';
import { nearestRoad } from '../../../../../../../../../city/map/roads.js';
import { BUILDINGS } from '../../../../../../../../../city/buildings/index.js';
import * as bus from '../../../../../../../../../city/vehicles/open-sided-bus.js';
import { CHARACTERS } from '../../../../../../../../../city/characters/index.js';
import * as busStopSign from '../../../../../../../../../city/props/bus-stop-sign.js';
import * as beanCart from '../../../../../../../../../city/props/bean-cart.js';
import { seatAll } from '../../../../../../../../../city/world/terrain/drape.js';
import * as speedHump from '../../../../../../../../../city/props/speed-hump.js';

const SHELTER = BUILDINGS['single-storey'].find(m => m.meta.id === 'bus-terminal-shelter');
const BUS_L = 10.5, BUS_W = 2.45, ANGLE = 60 * Math.PI / 180, BAY_STEP = 3.8;
const RIDERS = [...CHARACTERS['civilians/adults'], ...CHARACTERS['civilians/family'], ...CHARACTERS['civilians/children'], ...CHARACTERS['uniformed/civil-servants']];

/* a rectangle on the ground: centre, unit heading (length axis), half length, half width */
const rect = (x, z, hx, hz, hl, hw) => ({ x, z, hx, hz, hl, hw });
function corners(r, grow = 0) {
  const px = -r.hz, pz = r.hx, L = r.hl + grow, W = r.hw + grow;
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => ({ x: r.x + r.hx * L * a + px * W * b, z: r.z + r.hz * L * a + pz * W * b }));
}
function overlap(a, b) {                                    // separating axis test for two rectangles
  const A = corners(a), B = corners(b);
  for (const r of [a, b]) for (const [ax, az] of [[r.hx, r.hz], [-r.hz, r.hx]]) {
    const pa = A.map(p => p.x * ax + p.z * az), pb = B.map(p => p.x * ax + p.z * az);
    if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
  }
  return true;
}
function segDist(x, z, P) {
  let d = Infinity;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], vx = b.x - a.x, vz = b.z - a.z, L2 = vx * vx + vz * vz || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / L2));
    d = Math.min(d, Math.hypot(x - a.x - vx * t, z - a.z - vz * t));
  }
  return d;
}

/* the routes a shelter serves, from its name: "Tamavua, Nasinu, Nausori buses" -> [Tamavua, Nasinu, Nausori] */
export function routesOf(name = '') {
  const inner = (name.match(/\(([^)]*)\)/) || [])[1] || name.replace(/suva\s*-?\s*/i, '');
  return inner.replace(/\b(bus(es)?|station|ferrys?|ferries)\b/gi, '').split(/,|\band\b|-/).map(s => s.trim()).filter(Boolean);
}

export function buildBusStand(scene, map, roads, buildings, { seed = 7 } = {}) {
  const yardArea = map.areas.find(a => a.k === 'busyard');
  if (!yardArea) return null;
  const Y = points(yardArea.p), r = rng(seed), root = new THREE.Group();
  const inYard = (x, z) => inside(Y, x, z);
  const shelters = buildings.plan.filter(b => b.id === 'bus-terminal-shelter');
  // lanes through the yard: kept for buses (no town traffic) and kept clear of parked buses
  const lanes = roads.network.filter(n => n.type === 'service' && n.P.some(p => inYard(p.x, p.z)));
  lanes.forEach(n => { n.station = true; });
  const footprints = buildings.grid.near((Y[0].x + Y[4].x) / 2, (Y[0].z + Y[4].z) / 2, 260).map(b => b.P);
  const taken = [];                                       // rectangles already used by bays and buses

  const fits = (rc, own = null) => {
    const pts = [...corners(rc), { x: rc.x, z: rc.z }];
    if (!pts.every(p => inYard(p.x, p.z))) return false;
    if (footprints.some(P => pts.some(p => inside(P, p.x, p.z)) || P.some(q => inside(corners(rc), q.x, q.z)))) return false;
    if (own !== 'any-lane' && lanes.some(l => l !== own && pts.some(p => segDist(p.x, p.z, l.P) < l.width / 2 + 0.3))) return false;
    return !taken.some(t => overlap(t, rc));
  };

  // the Lautoka / Coral Coast shelter is only a point on the map: a shelter there, along its lane
  for (const s of map.busStops || []) {
    if (!s.roof || !inYard(s.x, s.z)) continue;
    const near = nearestRoad(roads, s.x, s.z, 40), a = near ? near.road.P[near.pi] : null, b = near ? near.road.P[near.pi + 1] : null;
    const yaw = a && b ? Math.atan2(-(b.z - a.z), b.x - a.x) : 0;  // long side along the lane
    const g = SHELTER.build({ w: 22, d: 6, name: s.n }); g.position.set(s.x, 0, s.z); g.rotation.y = yaw; root.add(g);
    const P = corners(rect(s.x, s.z, Math.cos(yaw), -Math.sin(yaw), 11.5, 3.5));
    footprints.push(P); shelters.push({ P, x: s.x, z: s.z, w: 22, d: 6, yaw, name: s.n });
  }

  const bays = [], buses = new THREE.Group(), riders = new THREE.Group(), lines = [];
  const addRider = (x, z, face, pool = RIDERS) => {
    const m = pick(r, r() < 0.04 ? CHARACTERS['uniformed/police'] : pool), p = m.build({ seed: 1 + Math.floor(r() * 1e6) });
    p.position.set(x, 0.32, z); p.rotation.y = face + (r() - 0.5) * 0.8; riders.add(p);
  };
  const parkBus = (rc, routes) => {
    const g = bus.build({ seed: 1 + Math.floor(r() * 1e6) });
    if (routes.length) signBoard(g, pick(r, routes).toUpperCase(), 1.55, 0.28, 0, 2.81, BUS_L / 2 + 0.05, 0, '#111111', '#ffb000');
    g.position.set(rc.x, 0, rc.z); g.rotation.y = Math.atan2(rc.hx, rc.hz); buses.add(g);
  };
  const paint = (rc) => {                                  // two white bay lines along the bay's sides
    const px = -rc.hz, pz = rc.hx;
    for (const s of [-1, 1]) lines.push({ x: rc.x + px * s * (rc.hw + 0.1), z: rc.z + pz * s * (rc.hw + 0.1), yaw: Math.atan2(rc.hx, rc.hz), len: rc.hl * 2 });
  };

  // angled nose-in bays along both long sides of every shelter
  for (const sh of shelters) {
    const c = Math.cos(sh.yaw), s = Math.sin(sh.yaw);
    const ex = { x: c, z: -s }, ez = { x: s, z: c };       // the model's local x and z, in the world
    const long = sh.w >= sh.d, ax = long ? ex : ez, nx = long ? ez : ex, half = (long ? sh.w : sh.d) / 2;
    const routes = routesOf(sh.name);
    const edgeAt = (u, n) => {                            // the platform edge, out from the centre line
      for (let t = 0; t < 30; t += 0.25) { const x = sh.x + ax.x * u + n.x * t, z = sh.z + ax.z * u + n.z * t; if (!inside(sh.P, x, z)) return { x, z }; }
      return null;
    };
    for (const side of [-1, 1]) {
      const n = { x: nx.x * side, z: nx.z * side }, before = bays.length;
      for (const dir of [-1, 1]) {
      const h = { x: -n.x * Math.sin(ANGLE) + ax.x * dir * Math.cos(ANGLE), z: -n.z * Math.sin(ANGLE) + ax.z * dir * Math.cos(ANGLE) };
      for (let u = -half + 2; u <= half - 2; u += BAY_STEP) {
        // find the platform edge out from the centre line
        const e = edgeAt(u, n);
        if (!e || !inside(sh.P, e.x - n.x * 0.6, e.z - n.z * 0.6)) continue;
        const nose = { x: e.x + n.x * 1.3, z: e.z + n.z * 1.3 };
        const rc = rect(nose.x - h.x * (BUS_L / 2 + 0.25), nose.z - h.z * (BUS_L / 2 + 0.25), h.x, h.z, BUS_L / 2 + 0.25, BUS_W / 2 + 0.35);
        if (!fits(rc)) continue;
        taken.push(rc); bays.push({ rc, shelter: sh.name, edge: e, n });
        paint(rc);
        const busThere = r() < 0.75;
        if (busThere) parkBus({ ...rc }, routes);
        const waiting = Math.floor(r() * (busThere ? 4 : 2));
        for (let k = 0; k < waiting; k++) addRider(e.x - n.x * (0.8 + r() * 1.6) + ax.x * (r() - 0.5) * 2.5, e.z - n.z * (0.8 + r() * 1.6) + ax.z * (r() - 0.5) * 2.5, Math.atan2(n.x, n.z));
      }
      }
      if (bays.length > before) continue;
      // no room for angled bays (a lane runs along this side): buses pull up alongside the platform
      for (let u = -half + BUS_L / 2 + 0.5; u <= half - BUS_L / 2; u += BUS_L + 1.5) {
        const e = edgeAt(u, n);
        if (!e || !inside(sh.P, e.x - n.x * 0.6, e.z - n.z * 0.6)) continue;
        // facing so the platform is on the bus's left, where its door is (keep left)
        const f = (ax.z * -n.x - ax.x * -n.z) > 0 ? 1 : -1;
        const rc = rect(e.x + n.x * (BUS_W / 2 + 0.45), e.z + n.z * (BUS_W / 2 + 0.45), ax.x * f, ax.z * f, BUS_L / 2, BUS_W / 2 + 0.15);
        if (!fits(rc, 'any-lane')) continue;
        taken.push(rc); bays.push({ rc, shelter: sh.name, edge: e, n, kerbside: true });
        const busThere = r() < 0.7;
        if (busThere) parkBus(rc, routes);
        for (let k = 0, w = Math.floor(r() * 4); k < w; k++) addRider(e.x - n.x * (0.8 + r() * 1.6) + ax.x * (r() - 0.5) * 6, e.z - n.z * (0.8 + r() * 1.6) + ax.z * (r() - 0.5) * 6, Math.atan2(n.x, n.z));
      }
    }
  }
  // buses waiting along the short lanes in the yard (the long-distance side), parked on the left
  for (const l of lanes) {
    if (l.len > 45 || !l.P.every(p => inYard(p.x, p.z))) continue;
    const a = l.P[0], b = l.P[l.P.length - 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, hx = (b.x - a.x) / L, hz = (b.z - a.z) / L;
    const left = { x: hz, z: -hx };                        // left of the direction of travel (Fiji drives on the left)
    for (let t = BUS_L / 2 + 1; t <= L - BUS_L / 2; t += BUS_L + 1.5) {
      const off = l.width / 2 + BUS_W / 2 + 0.5;
      const rc = rect(a.x + hx * t + left.x * off, a.z + hz * t + left.z * off, hx, hz, BUS_L / 2, BUS_W / 2 + 0.2);
      if (!fits(rc, l)) continue;
      taken.push(rc); bays.push({ rc, lane: true });
      if (r() < 0.8) parkBus(rc, ['LAUTOKA', 'SIGATOKA', 'NADI', 'NAVUA', 'CORAL COAST']);
    }
  }
  // a hump on each longer lane through the yard
  for (const l of lanes) {
    if (l.len < 25) continue;
    let acc = 0;
    for (let i = 1; i < l.P.length; i++) {
      const a = l.P[i - 1], b = l.P[i], d = Math.hypot(b.x - a.x, b.z - a.z);
      if (acc + d >= l.len / 2) {
        const t = (l.len / 2 - acc) / d, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
        if (inYard(x, z)) { const g = speedHump.build({ w: l.width + 0.6 }); g.position.set(x, 0.02, z); g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2; root.add(g); }
        break;
      }
      acc += d;
    }
  }
  // named stops and the bean carts
  for (const s of map.busStops || []) {
    const near = nearestRoad(roads, s.x, s.z, 40), face = near ? Math.atan2(near.x - s.x, near.z - s.z) : 0;
    if (s.shop) {
      for (let k = 0; k < 3; k++) {
        const g = beanCart.build(), ox = Math.cos(face) * (k - 1) * 2.2, oz = -Math.sin(face) * (k - 1) * 2.2;
        g.position.set(s.x + ox, 0, s.z + oz); g.rotation.y = face; root.add(g);
        addRider(s.x + ox - Math.sin(face) * 1.1, s.z + oz - Math.cos(face) * 1.1, face, CHARACTERS['civilians/adults']);
      }
    } else if (!s.roof) {
      const g = busStopSign.build({ name: s.n }); g.position.set(s.x, 0, s.z); g.rotation.y = face; root.add(g);
    }
  }
  // the bay lines, one merged mesh
  const lineMat = new THREE.MeshStandardMaterial({ color: '#f3f1e8', roughness: 0.9 });
  for (const L of lines) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, L.len), lineMat);
    m.position.set(L.x, 0.06, L.z); m.rotation.y = L.yaw; root.add(m);
  }
  root.add(buses, riders);
  const out = batch(seatAll(root), 'suva-bus-station');
  scene.add(out);
  const cx = Y.reduce((s, p) => s + p.x, 0) / Y.length, cz = Y.reduce((s, p) => s + p.z, 0) / Y.length;
  return { group: out, bays, buses: buses.children.length, riders: riders.children.length, center: { x: cx, z: cz }, lanes };
}
