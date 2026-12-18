/*
  Puts a building on every real building footprint in the Suva map.

  For each footprint it works out the best-fitting rectangle, how many storeys it has (from the map
  where OpenStreetMap records it, otherwise from its size and the zone it stands in) and which model
  from buildings/ fits, turned to face the nearest road.

  Two levels of detail, per 200 m tile (map/grid.js):
    far   every footprint extruded to its height, coloured like its model (cheap, whole city)
    near  the real models from buildings/, built for tiles close to the camera and merged (batch.js)
*/
import { litWindows } from '../graphics/atmosphere.js';
import * as THREE from '../shared/three.js';
import { BUILDINGS } from '../buildings/index.js';
import { batch } from '../graphics/batch.js';
import { rng } from '../shared/rng.js';
import { mappedBuildingHeight } from './mapped-building-heights.js';
import { points } from './projection.js';
import { tileKey, Grid } from './grid.js';
import { nearestRoad } from './roads.js';
import { drape, seat, seatAll, groundRange } from '../world/terrain/drape.js';

import { createRoadClearance, isProcedural } from './road-building-clearance.js';

import { buildTappooCity, ROOF_HEIGHT } from '../../Divisions/central/city/suva/wards/suva-cbd/buildings/shopping/tappoo-city/model.js';
import { buildFhlTower, FHL_TOWER_HEIGHT, FHL_TOWER_OSM_INDEX, FHL_TOWER_STOREYS } from '../../Realestate-business/featured-property/fhl-tower/model.js';

const MODELS = Object.fromEntries(Object.values(BUILDINGS).flat().map(m => [m.meta.id, m]));

/* far-view colours: [walls, roof] per model */
const FAR = {
  'raised-timber-house': ['#e6dcc4', '#8f4a3a'], 'concrete-block-house': ['#ede4cf', '#7d6a5e'], 'corner-shop': ['#e9cf8a', '#9e998e'],
  bure: ['#b89b67', '#9c8452'], warehouse: ['#bcc2c4', '#8d969b'], 'market-shed': ['#a0b0b5', '#6f8f9a'],
  'verandah-shophouse': ['#ecdcb6', '#9e998e'], 'colonial-villa': ['#f4f2ec', '#5b6770'], 'walk-up-flats': ['#e3dccb', '#8d969b'],
  'small-office': ['#dfe0da', '#9e998e'], 'office-tower': ['#4f7590', '#9e998e'], 'government-block': ['#d9d3c3', '#9e998e'],
  'harbour-hotel': ['#f4f2ec', '#c9c4b8'], 'bus-terminal-shelter': ['#f2f1ea', '#aeb6ba'], 'apartment-tower': ['#ebe3d3', '#9e998e'], shed: ['#c8c3b6', '#8d969b']
};

/* smallest rectangle around a footprint (rotating calipers on the convex hull) */
export function fitRect(P) {
  const pts = P.slice().sort((a, b) => a.x - b.x || a.z - b.z), cross = (o, a, b) => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x);
  const lo = [], hi = [];
  for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.reverse()) { while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
  const hull = lo.slice(0, -1).concat(hi.slice(0, -1));
  let best = null;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length], L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 1e-6) continue;
    const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of hull) { const u = p.x * ux + p.z * uz, v = -p.x * uz + p.z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const area = (u1 - u0) * (v1 - v0);
    if (!best || area < best.area) {
      const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
      best = { area, ux, uz, w: u1 - u0, d: v1 - v0, x: cu * ux - cv * uz, z: cu * uz + cv * ux };
    }
  }
  return best;
}

function polyArea(P) { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j].x * P[i].z - P[i].x * P[j].z; return Math.abs(s) / 2; }

/* which model and how many storeys, from the map tags, the footprint size and the zone */
export function chooseModel(b, area, seed, { maxGuess = 14 } = {}) {
  const r = rng(seed), k = b.k, z = b.z;
  if (k === 'b') return { id: 'bus-terminal-shelter', storeys: 1 };   // the Suva Bus Station shelters
  if (area < 22 || k === 'x') return { id: 'shed', storeys: 1 };
  if (z === 'm' && area > 250) return { id: 'market-shed', storeys: 1 };
  if (k === 'i' || (z === 'i' && area > 220 && !b.l)) return { id: 'warehouse', storeys: 1 };
  let s = b.l;
  if (!s) {
    if (k === 't') s = 5 + Math.floor(r() * 3);
    else if (k === 'g' || k === 'o') s = area > 700 ? 5 + Math.floor(r() * 4) : 2;
    else if (k === 'a') s = area > 450 ? 5 + Math.floor(r() * 3) : 2;
    else if (k === 's') s = area > 300 ? 2 : 1;
    else if (z === 'c' || k === 'c') s = area > 1100 ? 4 + Math.floor(r() * 6) : area > 160 ? 2 : (r() < 0.5 ? 2 : 1);
    else s = area > 260 ? 2 : 1;
    s = Math.min(s, maxGuess);            // country towns: no guessed towers where the map gives no storeys
  }
  if (s >= 3) {
    const id = k === 'g' ? 'government-block' : k === 't' ? 'harbour-hotel' : (k === 'a' || z === 'r') ? 'apartment-tower' : (r() < 0.25 ? 'government-block' : 'office-tower');
    return { id, storeys: Math.min(s, 14) };
  }
  if (s === 2) {
    if (z === 'c' || k === 'c') return { id: area > 500 && r() < 0.4 ? 'small-office' : 'verandah-shophouse', storeys: 2 };
    if (k === 'o' || k === 'g' || k === 's') return { id: 'small-office', storeys: 2 };
    if (k === 'a') return { id: 'walk-up-flats', storeys: 2 };
    return { id: r() < 0.45 ? 'colonial-villa' : 'walk-up-flats', storeys: 2 };
  }
  if (z === 'c' || k === 'c') return { id: 'corner-shop', storeys: 1 };
  if (k === 's' || k === 'g' || k === 'o') return { id: 'concrete-block-house', storeys: 1 };
  if (area < 45 && r() < 0.15) return { id: 'bure', storeys: 1 };
  return { id: r() < 0.55 ? 'raised-timber-house' : 'concrete-block-house', storeys: 1 };
}

const HEIGHT = { 1: 4.2, 2: 7.8 };
const heightOf = (id, s) => id === 'warehouse' ? 8 : id === 'market-shed' ? 7 : id === 'shed' ? 3 : id === 'bure' ? 5.5 : id === 'bus-terminal-shelter' ? 5.2 : (HEIGHT[s] || s * 3.5 + 2);

/* analyse every footprint once; returns the plan the tiles are built from */
export function planBuildings(map, roads) {
  const plan = [], grid = new Grid(), clearance = createRoadClearance(map.roads), stats = { clipped: 0, skipped: 0, unchanged: 0 };
  // The mall name is stored in the business layer, not on its OSM footprint.
  const tappoo = (map.businesses || []).find(b => b.n === 'Tappoo City Mall' && b.b >= 0);
  const isSuvaMap = !map.id || map.id === 'suva';
  map.buildings.forEach((b, i) => {
    if (b.v) return;                                    // venues (stadium, Damodar City) are built by their own layer
    const original = points(b.p);
    const result = clearance.clear(original, isProcedural(b)); stats[result.status]++;
    if (!result.parts.length) return;
    const P = result.parts.length === 1 ? result.parts[0] : original;
    const parts = result.parts;
    const rect = fitRect(P); if (!rect) return;
    const area = parts.reduce((sum,p)=>sum+polyArea(p),0);
    const choice = chooseModel(b, area, i + 1, { maxGuess: map.kind === 'town' ? 2 : 14 });
    // turn the model's front (+z) towards the nearest road
    const near = nearestRoad(roads, rect.x, rect.z, 60);
    const axes = [[rect.ux, rect.uz, rect.w, rect.d], [-rect.uz, rect.ux, rect.d, rect.w], [-rect.ux, -rect.uz, rect.w, rect.d], [rect.uz, -rect.ux, rect.d, rect.w]];
    // facing directions: the rectangle's v axis (and its opposite), then its u axis
    let face = { fx: -rect.uz, fz: rect.ux, w: rect.w, d: rect.d };
    if (near) {
      const tx = near.x - rect.x, tz = near.z - rect.z;
      let bestDot = -Infinity;
      for (const [ux, uz, w, d] of axes) { const fx = -uz, fz = ux, dot = fx * tx + fz * tz; if (dot > bestDot) { bestDot = dot; face = { fx, fz, w, d }; } }
    }
    const mappedHeight = mappedBuildingHeight(b, map.id);
    const corners = [-1,1].flatMap(a=>[-1,1].map(c=>({x:rect.x+a*rect.ux*rect.w/2-c*rect.uz*rect.d/2,z:rect.z+a*rect.uz*rect.w/2+c*rect.ux*rect.d/2})));
    [corners[2],corners[3]]=[corners[3],corners[2]];
    const landmark = i === tappoo?.b ? 'tappoo-city' : (isSuvaMap && i === FHL_TOWER_OSM_INDEX ? 'fhl-tower' : null);
    const outlineOnly = !!landmark || result.status === 'clipped' || clearance.intersects(corners);
    const name = landmark === 'tappoo-city' ? tappoo.n : landmark === 'fhl-tower' ? 'FHL Tower' : b.n;
    const h = landmark === 'tappoo-city' ? ROOF_HEIGHT : landmark === 'fhl-tower' ? FHL_TOWER_HEIGHT : mappedHeight ?? heightOf(choice.id, choice.storeys);
    const storeys = landmark === 'fhl-tower' ? FHL_TOWER_STOREYS : choice.storeys;
    const item = { i, P, parts, outlineOnly, landmark, mappedHeight, name, x: rect.x, z: rect.z, w: face.w, d: face.d, yaw: Math.atan2(face.fx, face.fz), area, ...choice, storeys, h };
    // on a slope: stand a little above the lowest corner, on a concrete base (y0) down to the ground
    const [lo, hi] = groundRange(parts.flat()); item.y = lo + Math.min(1.5, (hi - lo) * 0.5); item.y0 = lo - 0.3;
    plan.push(item); grid.add(item.x, item.z, item);
  });
  return { plan, grid, clearance, stats };
}

/* far view for one tile: all its footprints extruded, walls and roofs as vertex colours, one mesh */
const farMat = litWindows(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), '#526b7e');   // window bands light up at night
export function buildFarTile(items) {
  const pos = [], col = [], cw = new THREE.Color(), cr = new THREE.Color();
  for (const b of items) {
    const [wall, roof] = b.landmark === 'tappoo-city' ? ['#d9dce0', '#a7adb5'] : b.landmark === 'fhl-tower' ? ['#234457', '#d6dde3'] : FAR[b.id] || FAR.shed; cw.set(wall); cr.set(roof);
    for (const P of b.parts || [b.P]) {
    const y0 = b.y0 || 0, h = (b.y || 0) + b.h;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], c = P[(i + 1) % P.length];
      const face = (low, high, color) => {
        pos.push(a.x, low, a.z, c.x, low, c.z, c.x, high, c.z, a.x, low, a.z, c.x, high, c.z, a.x, high, a.z);
        for (let k = 0; k < 6; k++) col.push(color.r * 0.92, color.g * 0.92, color.b * 0.92);
      };
      if (b.landmark === 'tappoo-city') {
        // Storey bands sit exactly on the cleared footprint, never beyond its edge.
        const glass = new THREE.Color('#526b7e'), base = b.y || 0;
        if (base > y0) face(y0, base, cw);
        for (let level = 0; level < 6; level++) {
          const low = base + (h - base) * level / 6, high = base + (h - base) * (level + 1) / 6;
          face(low, low + (high-low)*0.22, cw);
          face(low + (high-low)*0.22, low + (high-low)*0.78, glass);
          face(low + (high-low)*0.78, high, cw);
        }
      } else if (b.landmark === 'fhl-tower') {
        const podium = new THREE.Color('#191e23'), spandrel = new THREE.Color('#0f1d26'), base = b.y || 0;
        if (base > y0) face(y0, base, podium);
        const podiumTop = base + Math.min(14.4, (h - base) * 0.23);
        face(base, podiumTop, podium);
        for (let level = 0; level < 14; level++) {
          const low = podiumTop + (h - podiumTop) * level / 14;
          const high = podiumTop + (h - podiumTop) * (level + 1) / 14;
          face(low, low + (high - low) * 0.24, spandrel);
          face(low + (high - low) * 0.24, high, cw);
        }
      } else face(y0, h, cw);
    }
    const tri = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p.x, p.z)), []);
    for (const t of tri) for (const k of t) { pos.push(P[k].x, h, P[k].z); col.push(cr.r, cr.g, cr.b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, farMat);
  // walls are drawn whichever way the footprint winds
  farMat.side = THREE.DoubleSide;
  m.castShadow = m.receiveShadow = true; m.name = 'far-buildings';
  return m;
}

const BASE = new THREE.MeshStandardMaterial({ color: '#b9b4a8', roughness: 0.95 });

/* near view for one tile: the real models, built and merged */
export function buildNearTile(items) {
  const root = new THREE.Group();
  for (const b of items) {
    const model = MODELS[b.id];
    if (!model || b.outlineOnly) continue;                              // sheds stay as their far shape
    // models that follow the real outline get it in their own frame (turned back by the yaw)
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    const outline = model.meta.id === 'bus-terminal-shelter' ? b.P.map(p => { const dx = p.x - b.x, dz = p.z - b.z; return { x: dx * c - dz * s, z: dx * s + dz * c }; }) : null;
    const g = model.build({ w: b.w, d: b.d, seed: b.i + 1, storeys: b.storeys, outline, name: b.name });
    if (b.mappedHeight !== null && b.mappedHeight !== undefined) {
      const size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
      if (size.y > 0) g.scale.y *= b.mappedHeight / size.y;
    }
    g.position.set(b.x, b.y || 0, b.z); g.rotation.y = b.yaw;
    root.add(g);
    if ((b.y || 0) - (b.y0 || 0) > 0.5) {               // the base under a building on a slope
      const f = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.y - b.y0, b.d), BASE); f.position.set(b.x, (b.y + b.y0) / 2, b.z); f.rotation.y = b.yaw; root.add(f);
    }
  }
  const merged = batch(root, 'near-buildings');
  for (const b of items) {
    if (b.landmark === 'tappoo-city') merged.add(buildTappooCity(b));
    if (b.landmark === 'fhl-tower') merged.add(buildFhlTower(b));
  }
  const sheds = items.filter(b => b.landmark !== 'tappoo-city' && b.landmark !== 'fhl-tower' && (!MODELS[b.id] || b.outlineOnly));
  if (sheds.length) merged.add(buildFarTile(sheds));
  return merged;
}

export { tileKey };
