/*
  Tiko's Floating Restaurant on its berth: moored against the Suva seawall on Stinson Parade, off
  Sukuna Park, where the OpenStreetMap / Overture place point "Tiko's Floating Restaurant" is
  (-18.13998, 178.42195; Suva map x -1380, z -3).

  The ship lies stern-to the seawall (the OpenStreetMap coastline nearest the point): its stern, with
  the door, faces the gap in the wall where the arch stands, the gangway runs straight out from the
  gap to the door, and the bow points out into the harbour, as in Isimeli's reference picture and
  scene (21 Dec 2026). It floats: its waterline is on the sea (y -0.6, see city/world/sea.js), not on
  the ground.
  On the seawall: a low concrete parapet along the berth with a gap where the arch and gangway are,
  the "SEA FOOD Tiko's STEAK HOUSE" arch, the gangway down to the stern door, the old anchor, the
  mooring lines from bow and stern to the wall, the anchor chains and the little raft off the stern.

  markTikos(map) tags the place point so the business-sign layer does not put a board on a post in
  the sea for it (the arch carries the name), and drops the second, misspelt copy of the place
  ("Ticos Floating Restaurant") that the place data puts by a building at Walu Bay.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/shared/batch.js';
import { inside } from '../../../../../../../../../city/shared/outline.js';
import { points, toXZ } from '../../../../../../../../../city/map/projection.js';
import { terrain } from '../../../../../../../../../city/world/terrain/heights.js';
import * as MODEL from './model.js';
import { arch, gangway, anchor, pontoon, concrete } from './entrance.js';
import { lightUp } from './night.js';

export const TIKOS_POINT = toXZ(-18.13998, 178.42195);
export const SEA_Y = -0.6;                      // the sea plane (city/world/sea.js)
const STERN_GAP = 4.6;                          // from the wall face to the stern: the gangway's run

const isTikos = n => /^(tiko'?s|ticos) floating restaurant$/i.test(n || '');

export function markTikos(map) {
  const list = map.businesses || [];
  const own = list.find(b => /^tiko'?s floating restaurant$/i.test(b.n));
  for (let i = list.length - 1; i >= 0; i--) if (isTikos(list[i].n) && list[i] !== own) list.splice(i, 1);   // the misplaced copy
  if (own) own.v = 'tikos';
  return own ? { x: own.x, z: own.z } : null;
}

/* the coastline segment nearest p: the foot on it, the direction along it and the direction out to sea */
function berth(map, p) {
  let best = null;
  for (const ring of map.land) {
    const P = points(ring);
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz;
      if (!L2) continue;
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / L2));
      const fx = a.x + dx * t, fz = a.z + dz * t, dist = Math.hypot(p.x - fx, p.z - fz);
      if (!best || dist < best.dist) best = { dist, foot: { x: fx, z: fz }, ring: P, along: { x: dx / Math.sqrt(L2), z: dz / Math.sqrt(L2) } };
    }
  }
  if (!best) return null;
  let { along } = best;
  if (along.z < 0) along = { x: -along.x, z: -along.z };            // towards the bow: south (+z)
  // out to sea: the side of the wall that is not land
  let sea = { x: -along.z, z: along.x };
  if (inside(best.ring, best.foot.x + sea.x * 4, best.foot.z + sea.z * 4)) sea = { x: -sea.x, z: -sea.z };
  return { foot: best.foot, along, sea };
}

/* a rope or chain from a to b, hanging in a shallow curve */
function line(group, a, b, sag, r, material) {
  const n = 8, pts = [];
  for (let k = 0; k <= n; k++) { const t = k / n, p = a.clone().lerp(b, t); p.y -= Math.sin(Math.PI * t) * sag; pts.push(p); }
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, r, 5, false), material);
  group.add(tube); return tube;
}

export function buildTikos(scene, map) {
  const own = (map.businesses || []).find(b => b.v === 'tikos');
  const p = own ? { x: own.x, z: own.z } : TIKOS_POINT;
  const B = berth(map, p); if (!B) return null;
  const { foot, along, sea } = B;
  const at = (s, o) => ({ x: foot.x + along.x * s + sea.x * o, z: foot.z + along.z * s + sea.z * o });
  const ground = q => terrain.ground(q.x, q.z);
  const root = new THREE.Group(); root.name = "Tiko's Floating Restaurant";

  // ---- the ship: model +x (the bow) points out to sea, the stern to the gap in the wall; it floats
  const ship = MODEL.build();
  const centre = at(0, STERN_GAP + MODEL.LENGTH / 2);
  ship.position.set(centre.x, SEA_Y - MODEL.DRAFT, centre.z);
  ship.rotation.y = Math.atan2(-sea.z, sea.x);                      // local +x -> out to sea
  root.add(ship); ship.updateMatrixWorld(true);
  const toWorld = v => v.clone().applyMatrix4(ship.matrixWorld);

  // ---- the seawall parapet along the berth, with the gap for the gangway
  const archS = 0;                                                  // the gap is right behind the stern
  const wall = new THREE.Group(); wall.name = 'seawall'; root.add(wall);
  for (let s = -30; s < 30; s += 3) {
    if (Math.abs(s + 1.5 - archS) < 3) continue;
    const q = at(s + 1.5, -0.35), y = ground(q);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.75, 0.5), concrete);
    seg.position.set(q.x, y + 0.37, q.z); seg.rotation.y = Math.atan2(along.x, along.z); wall.add(seg);
    const face = new THREE.Mesh(new THREE.BoxGeometry(3.02, y - SEA_Y + 1.2, 0.6), concrete);   // the wall face down into the sea
    const f = at(s + 1.5, 0.1); face.position.set(f.x, (y + SEA_Y - 1.2) / 2, f.z); face.rotation.y = seg.rotation.y; wall.add(face);
  }

  // ---- the arch over the gap, facing the promenade; the gangway from the gap to the stern door
  const shoreEnd = at(archS, 0), door = toWorld(ship.userData.door);
  const gy = ground(shoreEnd);
  const run = new THREE.Vector3(door.x - shoreEnd.x, 0, door.z - shoreEnd.z), len = run.length() - 0.2;
  const yaw = Math.atan2(run.x, run.z);                              // +z of the gangway frame -> towards the door
  const a = arch(); a.position.set(shoreEnd.x, gy, shoreEnd.z); a.rotation.y = yaw + Math.PI; root.add(a);   // its front towards the promenade
  const gw = gangway(len, gy - door.y); gw.position.set(shoreEnd.x, gy, shoreEnd.z); gw.rotation.y = yaw; root.add(gw);
  // the old anchor beside the arch, on the promenade
  const an = anchor(), aq = at(archS + 3.6, -2.2); an.position.set(aq.x, ground(aq), aq.z); an.rotation.y = Math.atan2(sea.x, sea.z) + Math.PI / 2; root.add(an);
  // the raft beside the stern
  const raft = pontoon(), rq = at(MODEL.BEAM / 2 + 3.5, STERN_GAP + 4); raft.position.set(rq.x, SEA_Y, rq.z); raft.rotation.y = ship.rotation.y; root.add(raft);

  // ---- stern lines to the wall either side of the gap; bow lines and anchor chains out into the harbour
  const rope = new THREE.MeshStandardMaterial({ color: '#cfc6ad', roughness: 0.95 });
  const chain = new THREE.MeshStandardMaterial({ color: '#2b2a28', roughness: 0.7, metalness: 0.4 });
  const [bow1, bow2, st1, st2] = ship.userData.lines.map(toWorld);
  const wallPt = s => { const q = at(s, -0.3); return new THREE.Vector3(q.x, ground(q) + 0.5, q.z); };
  const seaFloor = (s, o) => { const q = at(s, o); return new THREE.Vector3(q.x, SEA_Y - 2, q.z); };
  const sideOf = v => Math.sign((v.x - centre.x) * along.x + (v.z - centre.z) * along.z) || 1;   // which side of the ship, along the wall
  for (const st of [st1, st2]) line(root, st, wallPt(sideOf(st) * 6), 0.4, 0.05, rope);
  const st3 = toWorld(new THREE.Vector3(-MODEL.LENGTH / 2 + 1.2, MODEL.LEVELS.deck + 0.4, MODEL.BEAM / 2 - 0.3));
  line(root, st3, wallPt(sideOf(st3) * 6), 0.4, 0.05, rope);
  for (const b of [bow1, bow2]) line(root, b, seaFloor(sideOf(b) * 6, STERN_GAP + MODEL.LENGTH + 6), 0.3, 0.05, rope);
  for (const [k, c] of ship.userData.anchorLines.map(toWorld).entries()) line(root, c, seaFloor((k ? 1 : -1) * 4, STERN_GAP + MODEL.LENGTH + 10), 0.3, 0.05, chain);

  // signs and the flag keep their own textures
  root.traverse(o => { if (o.isMesh && o.material.map) o.userData.sign = true; });
  const parts = ship.userData.parts;
  const out = batch(root, 'tikos-floating-restaurant');
  scene.add(out);
  lightUp(parts);
  const front = at(archS, 6);
  return { group: out, x: front.x, z: front.z, ship: { x: centre.x, z: centre.z, yaw: ship.rotation.y }, foot, along, sea, gangway: len };
}
