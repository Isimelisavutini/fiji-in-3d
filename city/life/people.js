/*
  People on Suva's footpaths: characters from characters/ walking along the real streets and paths
  near the camera. Who you meet depends on where you are: more office workers (civil servants) in
  the commercial centre, families and children in the suburbs, and police officers on foot patrol
  or standing at corners in town.
*/
import * as THREE from '../shared/three.js';
import { CHARACTERS, FAMILY } from '../characters/index.js';
import { compact } from '../graphics/compact.js';
import { terrain } from '../world/terrain/heights.js';
import { rng } from '../shared/rng.js';

export function createPeople(scene, roads, buildings, { count = 70, radius = 300, seed = 11 } = {}) {
  const r = rng(seed), group = new THREE.Group(); group.name = 'people'; scene.add(group);
  const walkers = [];

  const zoneAt = (x, z) => { const b = buildings.grid.near(x, z, 60)[0]; return b ? (b.id === 'verandah-shophouse' || b.id === 'office-tower' || b.id === 'government-block' || b.id === 'corner-shop' || b.id === 'small-office' ? 'town' : 'suburb') : 'suburb'; };
  const one = (list) => list[Math.floor(r() * list.length)];

  function makeBody(zone) {
    const x = r();
    if (zone === 'town') {
      if (x < 0.1) return { kind: 'police', bodies: [one(CHARACTERS['uniformed/police'])] };
      if (x < 0.45) return { kind: 'office', bodies: [one(CHARACTERS['uniformed/civil-servants'])] };
      if (x < 0.55) return { kind: 'family', bodies: [FAMILY.dad, FAMILY.mom, one([FAMILY.boy, FAMILY.girl])] };
      return { kind: 'adult', bodies: [one(CHARACTERS['civilians/adults'])] };
    }
    if (x < 0.03) return { kind: 'police', bodies: [one(CHARACTERS['uniformed/police'])] };
    if (x < 0.25) return { kind: 'family', bodies: [FAMILY.dad, FAMILY.mom, FAMILY.boy, FAMILY.girl].slice(0, 3 + (r() < 0.5 ? 1 : 0)) };
    if (x < 0.45) return { kind: 'children', bodies: [one(CHARACTERS['civilians/children']), one(CHARACTERS['civilians/children'])] };
    if (x < 0.55) return { kind: 'office', bodies: [one(CHARACTERS['uniformed/civil-servants'])] };
    return { kind: 'adult', bodies: [one(CHARACTERS['civilians/adults'])] };
  }

  function place(w, target) {
    const near = roads.walkGrid.near(target.x, target.z, radius);
    if (!near.length) { if (w.g) w.g.visible = false; return; }
    const e = near[Math.floor(r() * near.length)], path = roads.walks[e.wi];
    if (path.P.length < 2) return;
    w.path = path; w.i = Math.min(e.pi, path.P.length - 2); w.t = r(); w.dir = 1;
    w.side = path.side ? (r() < 0.5 ? 1 : -1) * path.side : 0;
    const zone = zoneAt(path.P[w.i].x, path.P[w.i].z), who = makeBody(zone);
    if (w.g) group.remove(w.g);
    w.g = new THREE.Group(); w.members = [];
    who.bodies.forEach((m, k) => {
      const body = compact(m.build({ seed: Math.floor(r() * 1e6) }));
      body.traverse(o => { if (o.isMesh) o.castShadow = false; });
      body.position.set((k % 2 ? -1 : 1) * 0.45 * Math.ceil(k / 2), 0, -0.5 * Math.floor(k / 2));
      w.g.add(body); w.members.push(body);
    });
    w.kind = who.kind;
    w.speed = who.kind === 'police' ? (r() < 0.5 ? 0 : 0.8) : who.kind === 'family' ? 0.9 : 1.1 + r() * 0.4;
    w.phase = r() * 10;
    group.add(w.g);
  }

  function step(w, dist) {
    let guard = 0;
    while (dist > 0 && guard++ < 10) {
      const P = w.path.P, a = P[w.i], b = P[w.i + w.dir];
      if (!b) { w.dir = -w.dir; w.t = 0; if (!P[w.i + w.dir]) return; continue; }
      const L = Math.hypot(b.x - a.x, b.z - a.z) || 0.001, left = (1 - w.t) * L;
      if (dist < left) { w.t += dist / L; dist = 0; } else { dist -= left; w.i += w.dir; w.t = 0; }
    }
  }

  for (let n = 0; n < count; n++) walkers.push({});
  let time = 0;
  return {
    group,
    start(target) { for (const w of walkers) place(w, target); },
    update(dt, target) {
      if (!group.visible) return;
      time += dt;
      for (const w of walkers) {
        if (!w.path) { place(w, target); if (!w.path) continue; }
        step(w, w.speed * dt);
        const P = w.path.P, a = P[w.i], b = P[w.i + w.dir] || a;
        let dx = b.x - a.x, dz = b.z - a.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
        const x = a.x + (b.x - a.x) * w.t + dz * w.side, z = a.z + (b.z - a.z) * w.t - dx * w.side;
        w.g.position.set(x, 0.05 + terrain.ground(x, z), z);
        if (w.speed > 0) w.g.rotation.y = Math.atan2(dx, dz);
        for (const m of w.members) m.userData.walk(time + w.phase, w.speed);
        if (Math.hypot(x - target.x, z - target.z) > radius * 1.4) place(w, target);
      }
    }
  };
}
