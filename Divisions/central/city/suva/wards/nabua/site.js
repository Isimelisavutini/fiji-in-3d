/*
  Nabua, Suva: puts the four blocks of the town centre into the city. markNabua(map) tags the map's own
  outlines so the general building layer leaves them to this one; buildNabua(scene, map, roads) raises them.
  Built from the user's site maps and satellite views (Dec 2026) on OpenStreetMap outlines. No logos.
*/
import * as THREE from '../../../../../../city/shared/three.js';
import { batch } from '../../../../../../city/graphics/batch.js';
import { points } from '../../../../../../city/map/projection.js';
import { nearestRoad } from '../../../../../../city/map/roads.js';
import { createRoadClearance } from '../../../../../../city/map/road-building-clearance.js';
import { inside, offsetOutline } from '../../../../../../city/shared/outline.js';
import { buildStructure, ordered } from './structure.js';
import * as ratuMara from './blocks/ratu-mara-road/site.js';
import * as shopNSave from './blocks/shop-n-save/site.js';
import * as spc from './blocks/spc-campus/site.js';
import * as fletcher from './blocks/fletcher-road/site.js';

export const BLOCKS = { 'ratu-mara-road': ratuMara, 'shop-n-save': shopNSave, 'spc-campus': spc, 'fletcher-road': fletcher };
const V = 'nabua', xz = P => P.map(([x, z]) => ({ x, z }));
/* old names on the map: the cinema is something else now, and the second is the supermarket mapped twice */
const RETIRED = new Set(['State Cinema Theater', 'Shop and Save Super Market']);

export function markNabua(map) {
  const find = ([x, z]) => map.buildings.findIndex(b => inside(points(b.p), x, z)), ix = new Map(), missing = [];
  for (const block of Object.values(BLOCKS)) {
    for (const s of block.BUILDINGS) if (s.at) { const i = find(s.at); if (i < 0) missing.push(s.at); else { map.buildings[i].v = V; ix.set(s, i); } }
    for (const at of block.GONE) { const i = find(at); if (i >= 0) map.buildings[i].v = V + '-gone'; }
    (map.keepOut ||= []).push(...block.KEEP_OUT.map(xz), ...block.BUILDINGS.filter(s => s.p).map(s => xz(s.p)));
  }
  map.businesses = (map.businesses || []).filter(b => !RETIRED.has(b.n));
  map.nabua = ix;
  return { marked: ix.size, missing };
}

export function buildNabua(scene, map, roads) {
  const ix = map.nabua; if (!ix || !ix.size) return null;
  const group = new THREE.Group(); group.name = 'nabua';
  const near = (x, z) => nearestRoad(roads, x, z, 60), road = createRoadClearance(map.roads), places = {}, stats = {}, footprints = [], skipped = [];
  // every outline first, so nothing is parked or planted on a building
  const plans = Object.entries(BLOCKS).map(([name, block]) => [name, block, block.BUILDINGS.map(s => {
    const P = s.p ? xz(s.p) : ix.has(s) ? points(map.buildings[ix.get(s)].p) : null; if (!P) return null;
    const Q = offRoad(P, road); if (!Q) skipped.push(s.id || s.at || s.p[0]); return Q && { s, P: ordered(Q) };
  }).filter(Boolean)]);
  for (const [, , list] of plans) for (const { P } of list) footprints.push(P);
  const clear = (x, z) => { const r = near(x, z); return !(r && r.dist < r.road.width / 2 + 1) && !footprints.some(P => inside(P, x, z)); };
  for (const [name, block, list] of plans) {
    const root = new THREE.Group(), built = new Map(); let signs = 0;
    for (const { s, P } of list) { const b = buildStructure(root, s, P, near); signs += b.signs; if (s.id) { built.set(s.id, b); places[s.id] = { ...centre(P), height: b.height, front: b.front }; } }
    stats[name] = { buildings: list.length, signs, ...block.grounds(root, clear, built, map) }; Object.assign(places, block.PLACES);
    group.add(batch(root, 'nabua-' + name));
  }
  scene.add(group);
  return { group, places, stats, footprints, skipped };
}
const centre = P => ({ x: P.reduce((s, p) => s + p.x, 0) / P.length, z: P.reduce((s, p) => s + p.z, 0) / P.length });

/* some mapped outlines lap over a road's real width: move the building back a little, or trim it, until it is clear */
function offRoad(P, road) {
  if (!road.intersects(P)) return P;
  for (const inset of [0, 0.6, 1.2, 2]) {
    const Q = inset ? offsetOutline(P, -inset) : P;
    for (let d = inset ? 0 : 0.5; d <= 5; d += 0.5) for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, R = Q.map(p => ({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d }));
      if (!road.intersects(R)) return R;
    }
  }
  return null;
}
