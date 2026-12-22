/*
  Traffic: vehicles from vehicles/ driving Suva's real roads near the camera. Fiji drives on the
  LEFT, so each vehicle keeps to the left half of a two-way road. At junctions vehicles sometimes turn
  into another street; one-way streets are only driven the way they run. Vehicles that end up far
  from the camera are moved back near it, so the streets around you always have traffic.
*/
import * as THREE from '../shared/three.js';
import { VEHICLES, TRAFFIC_MIX } from '../vehicles/index.js';
import { compact } from '../graphics/compact.js';
import { terrain } from '../world/terrain/heights.js';
import { rng } from '../shared/rng.js';

const BY_ID = Object.fromEntries(VEHICLES.map(v => [v.meta.id, v]));
const MAIN = new Set(['trunk', 'primary', 'secondary', 'tertiary', 'trunk_link', 'primary_link']);
const SPEED = { trunk: 15, trunk_link: 10, primary: 12, primary_link: 9, secondary: 11, tertiary: 10, unclassified: 9, residential: 8, living_street: 5, service: 5, busway: 10 };

export function createTraffic(scene, roads, { count = 45, radius = 420, seed = 5, chooseTurn = null } = {}) {
  const r = rng(seed), group = new THREE.Group(); group.name = 'traffic'; scene.add(group);
  const mix = Object.entries(TRAFFIC_MIX), total = mix.reduce((s, [, w]) => s + w, 0);
  const pickKind = road => {
    for (let n = 0; n < 5; n++) {
      let x = r() * total; let id = mix[0][0];
      for (const [k, w] of mix) { x -= w; if (x <= 0) { id = k; break; } }
      if ((id === 'open-sided-bus' || id === 'small-truck') && !MAIN.has(road.type)) continue;
      return id;
    }
    return 'hatchback';
  };
  const cars = [];

  function place(car, target) {
    const near = roads.grid.near(target.x, target.z, radius).filter(e => !roads.network[e.ri].station && (roads.network[e.ri].type !== 'service' || r() < 0.15));
    if (!near.length) {
      if (car.g) car.g.visible = false;
      if (chooseTurn) car.dead = true;
      return;
    }
    const e = near[Math.floor(r() * near.length)], road = roads.network[e.ri];
    car.road = road; car.i = Math.min(e.pi, road.P.length - 2); car.t = r(); car.dir = road.oneway ? 1 : (r() < 0.5 ? 1 : -1);
    if (car.dir < 0) { car.i = Math.max(1, car.i + 1); }
    car.speed = (SPEED[road.type] || 8) * (0.75 + r() * 0.4);
    if (!car.g || car.kind !== pickKind(road)) {
      if (car.g) group.remove(car.g);
      car.kind = pickKind(road);
      car.g = compact(BY_ID[car.kind].build({ seed: Math.floor(r() * 1e6) }));
      group.add(car.g);
    }
    car.g.visible = true;
  }

  // a vehicle sits on segment i -> i + dir of its road, a fraction t of the way
  function step(car, dist) {
    let guard = 0;
    while (dist > 0 && !(chooseTurn && car.dead) && guard++ < 20) {
      const P = car.road.P, a = P[car.i], b = P[car.i + car.dir];
      if (!b) { turn(car); continue; }
      const L = Math.hypot(b.x - a.x, b.z - a.z) || 0.001, left = (1 - car.t) * L;
      if (dist < left) { car.t += dist / L; dist = 0; }
      else { dist -= left; car.i += car.dir; car.t = 0; if (!P[car.i + car.dir] || r() < 0.3) turn(car); }
    }
  }
  function turn(car) {
    const p = car.road.P[car.i], key = p.x.toFixed(1) + ',' + p.z.toFixed(1);
    const options = (roads.junctions.get(key) || []).flatMap(o => {
      const road = roads.network[o.ri], out = [];
      if (o.pi + 1 < road.P.length) out.push({ road, i: o.pi, dir: 1 });
      if (o.pi > 0 && !road.oneway) out.push({ road, i: o.pi, dir: -1 });
      return out;
    }).filter(o => !(o.road === car.road && o.dir === -car.dir) && !o.road.station && (o.road.type !== 'service' || r() < 0.2));
    const next = chooseTurn
      ? chooseTurn(car.road, car.i, car.dir, options, r)
      : options.length ? options[Math.floor(r() * options.length)] : undefined;
    if (next) {
      const sameCorridor = chooseTurn && (next.road === car.road ||
        (car.road.name && car.road.name === next.road.name && car.road.type === next.road.type));
      car.road = next.road; car.i = next.i; car.dir = next.dir; car.t = 0;
      if (!sameCorridor) car.speed = (SPEED[next.road.type] || 8) * (0.75 + r() * 0.4);
    }
    else if (!car.road.oneway && car.road.P[car.i - car.dir]) { car.dir = -car.dir; car.t = 0; }   // dead end: turn round
    else { car.dead = true; }
  }

  for (let n = 0; n < count; n++) cars.push({});
  return {
    group, cars,
    start(target) { for (const c of cars) place(c, target); },
    update(dt, target) {
      if (!group.visible) return;
      for (const car of cars) {
        if (!car.road || car.dead) { car.dead = false; place(car, target); if (!car.road || (chooseTurn && car.dead)) continue; }
        const d = car.speed * dt; step(car, d);
        if (chooseTurn && car.dead) { car.g.visible = false; continue; }
        const P = car.road.P, a = P[car.i], b = P[car.i + car.dir] || a;
        let dx = b.x - a.x, dz = b.z - a.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
        const lane = car.road.oneway ? 0 : car.road.width / 4;
        const x = a.x + (b.x - a.x) * car.t + dz * lane, z = a.z + (b.z - a.z) * car.t - dx * lane;   // left of the direction of travel
        // on the hills: at the road's height, nose up or down with the slope
        const hb = terrain.ground(x - dx * 2, z - dz * 2), hf = terrain.ground(x + dx * 2, z + dz * 2);
        car.g.position.set(x, (hb + hf) / 2 + 0.06, z);
        car.g.rotation.order = 'YXZ'; car.g.rotation.x = -Math.atan2(hf - hb, 4);
        const yaw = Math.atan2(dx, dz); let dy = yaw - car.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        car.g.rotation.y += dy * Math.min(1, dt * 6);
        for (const w of car.g.userData.wheels || []) w.rotation.x += d / (car.g.userData.wheelRadius || 0.33);
        if (Math.hypot(x - target.x, z - target.z) > radius * 1.4) place(car, target);
      }
    }
  };
}
