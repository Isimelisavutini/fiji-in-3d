/*
  Traffic lights and pedestrian crossings.

  Mapped: every traffic signal and crossing point OpenStreetMap records (Suva and the highways).
  At a signalised junction each approach gets a light on its left kerb (Fiji keeps left), facing the
  oncoming traffic, and a zebra crossing a few metres back. Marked crossings get zebra stripes, and
  signalised crossings a light on each side.
  Inferred: Nausori and Navua have no signals or crossings in OpenStreetMap yet, so in a town with none
  mapped the junctions where the main road (trunk or primary) meets another street within 450 m
  of the town centre (Nausori market, Navua's main street) get lights and zebras. These are a best guess; the list is
  in `inferred` so it can be checked against the real town.
*/
import * as THREE from '../shared/three.js';
import { batch } from '../graphics/batch.js';
import * as trafficLight from '../props/traffic-light.js';
import { seat } from '../world/terrain/drape.js';
import * as zebraCrossing from '../props/zebra-crossing.js';
import { createMarkings, signLines } from './road-markings.js';

const MAIN = new Set(['trunk', 'trunk_link', 'primary', 'primary_link']);
const key = (x, z) => x.toFixed(1) + ',' + z.toFixed(1);

/* the roads leaving a junction point: unit direction outwards, road, width */
function armsAt(roads, k) {
  const out = [];
  for (const { ri, pi } of roads.junctions.get(k) || []) {
    const road = roads.network[ri], p = road.P[pi];
    for (const [q, out_] of [[road.P[pi - 1], false], [road.P[pi + 1], true]]) {
      if (!q) continue;
      const L = Math.hypot(q.x - p.x, q.z - p.z); if (L < 0.5) continue;
      // outbound: a one-way arm whose traffic leaves the junction (it runs in the road's point order)
      out.push({ x: p.x, z: p.z, dx: (q.x - p.x) / L, dz: (q.z - p.z) / L, road, len: L, outbound: road.oneway && out_ });
    }
  }
  return out;
}
function nearestSeg(roads, x, z) {
  let best = null;
  for (const { ri, pi } of roads.grid.near(x, z, 30)) {
    const road = roads.network[ri];
    for (const j of [pi - 1, pi]) {
      const a = road.P[j], b = road.P[j + 1]; if (!a || !b) continue;
      const vx = b.x - a.x, vz = b.z - a.z, L2 = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / L2));
      const d = Math.hypot(x - a.x - vx * t, z - a.z - vz * t), L = Math.sqrt(L2);
      if (!best || d < best.d) best = { d, road, dx: vx / L, dz: vz / L, x: a.x + vx * t, z: a.z + vz * t };
    }
  }
  return best;
}

export function buildCrossings(scene, map, roads, { centre = null, radius = 450 } = {}) {
  const root = new THREE.Group(); let n = 0, lights = 0, zebras = 0, stopLines = 0;
  const marks = createMarkings();
  // a stop line for traffic at (x, z) heading along (tx, tz)
  const stopLine = (x, z, tx, tz, road) => { marks.bar(x, z, tx, tz, road.width, { oneway: road.oneway }); stopLines++; };
  const light = (x, z, fx, fz, lit) => { const g = trafficLight.build({ lit }); g.position.set(x, 0, z); g.rotation.y = Math.atan2(fx, fz); seat(g); root.add(g); lights++; };
  const zebra = (x, z, dx, dz, w) => { const g = zebraCrossing.build({ w }); g.position.set(x, 0.02, z); g.rotation.y = Math.atan2(dx, dz); seat(g, { tilt: true }); root.add(g); zebras++; };

  const signalJunction = (k, i) => {
    const arms = armsAt(roads, k).filter(a => a.road.type !== 'service');
    if (arms.length < 3) return false;
    // main roads run on green, side streets wait on red (alternating between junctions)
    for (const a of arms) {
      if (a.len < 12) continue;                            // a short link to a twin junction node: nothing to signal
      const w = a.road.width, back = Math.min(a.len - 1, Math.max(...arms.map(b => b.road.width)) / 2 + 3);
      const lx = -a.dz, lz = a.dx;                           // left of a driver coming in along this arm is (-dz, dx)
      const side = a.road.oneway ? 0 : 1;
      light(a.x + a.dx * (back + 2) + lx * (w / 2 + 1.2) * side - lx * (side ? 0 : w / 2 + 1.2), a.z + a.dz * (back + 2) + lz * (w / 2 + 1.2) * side - lz * (side ? 0 : w / 2 + 1.2), a.dx, a.dz, (MAIN.has(a.road.type) ? i % 2 === 0 : i % 2 === 1) ? 'green' : 'red');
      zebra(a.x + a.dx * back, a.z + a.dz * back, a.dx, a.dz, w);
      if (!a.outbound) stopLine(a.x + a.dx * (back + 2.5), a.z + a.dz * (back + 2.5), -a.dx, -a.dz, a.road);   // drivers coming in stop behind the zebra
    }
    n++; return true;
  };

  // mapped signals
  const done = new Set();
  (map.signals || []).forEach(([x, z], i) => {
    const k = key(x, z);
    if (done.has(k)) return; done.add(k);
    if (signalJunction(k, i)) return;
    const s = nearestSeg(roads, x, z); if (!s || s.d > 8) return;   // a signal on an approach: one light each way
    const w = s.road.width;
    for (const d of s.road.oneway ? [1] : [1, -1]) stopLine(s.x, s.z, s.dx * d, s.dz * d, s.road);   // the light's own stop line, each way
    light(s.x - s.dz * (w / 2 + 1.2), s.z + s.dx * (w / 2 + 1.2), -s.dx, -s.dz, i % 2 ? 'green' : 'red');
    if (!s.road.oneway) light(s.x + s.dz * (w / 2 + 1.2), s.z - s.dx * (w / 2 + 1.2), s.dx, s.dz, i % 2 ? 'green' : 'red');
  });
  // mapped crossings
  for (const c of map.crossings || []) {
    const s = nearestSeg(roads, c.x, c.z); if (!s || s.d > 8 || s.road.type === 'service') continue;
    if (c.m || c.s) zebra(s.x, s.z, s.dx, s.dz, s.road.width);
    if (c.s) for (const d of s.road.oneway ? [1] : [1, -1]) stopLine(s.x - s.dx * d * 2.5, s.z - s.dz * d * 2.5, s.dx * d, s.dz * d, s.road);
    if (c.s && !done.has(key(c.x, c.z))) for (const side of [1, -1]) light(s.x - s.dz * (s.road.width / 2 + 1.2) * side, s.z + s.dx * (s.road.width / 2 + 1.2) * side, -s.dx * side, -s.dz * side, 'red');
  }
  // inferred, for towns with nothing mapped
  const inferred = [];
  if (!(map.signals || []).length && !(map.crossings || []).length && centre) {
    const inCentre = (x, z) => Math.hypot(x - centre.x, z - centre.z) < radius;
    let i = 0;
    for (const k of roads.junctions.keys()) {
      const arms = armsAt(roads, k).filter(a => a.road.type !== 'service');
      if (arms.length < 3 || !arms.some(a => MAIN.has(a.road.type)) || !arms.some(a => !MAIN.has(a.road.type))) continue;
      const [x, z] = k.split(',').map(Number);
      if (!inCentre(x, z) || inferred.some(p => Math.hypot(p.x - x, p.z - z) < 60)) continue;
      if (signalJunction(k, i++)) inferred.push({ x, z, roads: [...new Set(arms.map(a => a.road.name || a.road.type))] });
    }
  }
  const signs = signLines(marks, map, roads);
  const group = batch(root, 'traffic-lights-and-crossings');
  const lines = marks.mesh(); if (lines) group.add(lines);
  scene.add(group);
  return { group, junctions: n, lights, zebras, stopLines, stopSigns: signs.stops, giveWaySigns: signs.giveWays, inferred };
}
