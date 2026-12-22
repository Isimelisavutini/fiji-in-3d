/*
  Trees for one tile: the trees mapped in OpenStreetMap where they stand, plus planting chosen by
  place, the way Suva looks: coconut palms along the sea front, big shade trees in the parks
  (Albert Park, Thurston Gardens), flame trees and frangipani on the streets, and mango and
  breadfruit in the house yards. Nothing is planted on a road, a footprint, a sports ground, a car park or in the sea.
*/
import * as THREE from '../shared/three.js';
import { TREES, PLANTING } from '../trees/index.js';
import { batch } from '../graphics/batch.js';
import { rng } from '../shared/rng.js';
import { TILE } from './grid.js';
import { nearestRoad } from './roads.js';
import { onLand } from '../world/ground.js';
import { points } from './projection.js';
import { terrain } from '../world/terrain/heights.js';

import { hotelLayout } from '../../Divisions/central/city/suva/wards/suva-cbd/buildings/hotels/grand-pacific-hotel/layout.js';
import { hotelPlanting } from '../../Divisions/central/city/suva/wards/suva-cbd/buildings/hotels/grand-pacific-hotel/planting.js';
import { avenueEdges } from '../../Divisions/central/city/suva/wards/suva-cbd/buildings/parks/albert-park/grounds/edges.js';
import { hotelGrounds } from '../../Divisions/central/city/suva/wards/suva-cbd/buildings/hotels/grand-pacific-hotel/grounds.js';

const BY_ID = Object.fromEntries(TREES.map(t => [t.meta.id, t]));

function weighted(r, table) {
  const list = Object.entries(table), total = list.reduce((s, [, w]) => s + w, 0);
  let x = r() * total; for (const [id, w] of list) { x -= w; if (x <= 0) return id; } return list[0][0];
}
function inPoly(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].z > z) !== (P[j].z > z) && x < (P[j].x - P[i].x) * (z - P[i].z) / (P[j].z - P[i].z) + P[i].x) c = !c; return c; }

export function prepareAreas(map) {
  return map.areas.filter(a => ['park', 'grass', 'wood', 'campus', 'residential', 'pitch', 'parking'].includes(a.k)).map(a => {
    const P = points(a.p); let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    return { k: a.k, P, box: [x0, z0, x1, z1] };
  });
}

export function buildTreesTile(tx, tz, ctx) {
  const { map, roads, buildings, areas, coastNear } = ctx;
  const r = rng(7919 * (tx + 1000) + tz + 17), root = new THREE.Group();
  const x0 = tx * TILE, z0 = tz * TILE;
  const clearOf = (x, z, gap) => {
    const near = nearestRoad(roads, x, z, 30); if (near && near.dist < near.road.width / 2 + gap) return false;
    for (const b of buildings.grid.near(x, z, 30)) if (Math.hypot(b.x - x, b.z - z) < Math.max(b.w, b.d) / 2 + gap) return false;
    return onLand(map, x, z);
  };
  // landmarks built by their own layer (venues, CWM, Holiday Inn): nothing on their buildings, and
  // no extra planting in grounds that are laid out by hand (the Holiday Inn lawn)
  if (!ctx.keepOut) {
    const box = P => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const p of P) { a = Math.min(a, p.x); c = Math.max(c, p.x); b = Math.min(b, p.z); d = Math.max(d, p.z); } return [a, b, c, d]; };
    const shapes = map.buildings.filter(b => b.v).map(b => points(b.p));
    const grounds = map.venues && map.venues['holiday-inn'] ? [points(map.venues['holiday-inn'].p)] : [];
    const hotel = hotelLayout(map);
    const harbour = hotelGrounds(map, hotel);
    if (harbour) grounds.push(...[harbour.lawn, harbour.pool].filter(Boolean));
    ctx.keepOut = {
      hotel: hotelPlanting(hotel),
      // and the Albert Park avenue verges, where only the laid-out palm rows stand
      all: shapes.concat(avenueEdges(map).bands, map.keepOut || []).map(P => ({ P, box: box(P) })),   // keepOut: strips laid out by hand (the Sukuna Park seawall)
      laid: grounds.map(P => ({ P, box: box(P) })),
    };
  }
  const outOf = (list, x, z) => !list.some(o => x >= o.box[0] && x <= o.box[2] && z >= o.box[1] && z <= o.box[3] && inPoly(o.P, x, z));
  const hotel = ctx.keepOut.hotel;
  const inTile = (x, z) => x >= x0 && x < x0 + TILE && z >= z0 && z < z0 + TILE;
  const plant = (id, x, z, scale = 1, arranged = false) => {
    const seed = Math.floor(r() * 1e6), yaw = r() * 6.28;
    if (!arranged && hotel?.hotelFrontage(x, z)) return;
    const tree = BY_ID[id].build({ seed, scale });
    tree.position.set(x, terrain.ground(x, z), z);
    tree.rotation.y = yaw;
    root.add(tree);
  };

  // mapped trees
  for (let i = 0; i < map.trees.length; i += 2) {
    const x = map.trees[i], z = map.trees[i + 1];
    if (x >= x0 && x < x0 + TILE && z >= z0 && z < z0 + TILE && outOf(ctx.keepOut.all, x, z)) plant(weighted(r, PLANTING.street), x, z);
  }
  // planting by place
  const tries = 90;
  for (let i = 0; i < tries; i++) {
    const x = x0 + r() * TILE, z = z0 + r() * TILE;
    if (!outOf(ctx.keepOut.all, x, z) || !outOf(ctx.keepOut.laid, x, z)) continue;
    let place = null;
    if (coastNear(x, z)) place = 'seafront';
    else for (const a of areas) {
      if (x < a.box[0] || x > a.box[2] || z < a.box[1] || z > a.box[3] || !inPoly(a.P, x, z)) continue;
      place = a.k === 'park' || a.k === 'grass' || a.k === 'wood' || a.k === 'campus' ? 'park' : a.k === 'pitch' || a.k === 'parking' ? 'none' : 'yard';
      if (a.k !== 'residential') break;
    }
    if (place === 'none') continue;                     // nothing planted on sports grounds or car parks
    if (!place) { if (r() < 0.7) continue; place = 'street'; }
    const keep = { seafront: 0.6, park: 0.55, yard: 0.35, street: 0.25 }[place];
    if (r() > keep) continue;
    if (!clearOf(x, z, place === 'park' ? 4 : 2.5)) continue;
    plant(weighted(r, PLANTING[place]), x, z, place === 'yard' ? 0.8 : 1);
  }
  if (hotel) {
    for (const { x, z, scale } of hotel.palms) {
      if (inTile(x, z) && outOf(ctx.keepOut.all, x, z) && clearOf(x, z, 1.5)) {
        plant('coconut-palm', x, z, scale, true);
      }
    }
  }
  return batch(root, 'trees');
}
