/*
  Roads from the map: each road is laid as a strip of its real width along its real course, with
  sharp bends rounded and each junction filled. Roads with more lanes on the map are widened to fit.
  Markings: white edge lines on main roads, a dashed centre line (a double line on four-lane roads),
  lane lines from the map's lane counts and arrows on one-way streets, all stopping at junctions.
  Roads the map marks as unpainted (lane_markings=no) get no lines; clearway streets get dashed yellow
  lines along both kerbs. Stop and give-way lines are in road-markings.js.
  Town streets get raised footpaths with kerbs; small closed rings are roundabouts with a grass island
  (roundabouts.js). Service lanes are a lighter grey. The shapes are in road-geometry.js.
  Also builds the road network that the traffic and people use (traffic in Fiji keeps to the LEFT).
*/
import * as THREE from '../shared/three.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { points } from './projection.js';
import { Grid } from './grid.js';
import { ribbon, wall, dashes, solid, roundCorners, cutNear, arrow, disc, offsetLine, densify } from './road-geometry.js';
import { findRoundabouts, buildRoundaboutIslands } from './roundabouts.js';
import { drape, seat, seatAll } from '../world/terrain/drape.js';
import { GLOBAL_LOOK } from '../graphics/index.js';
import { asphaltTexture, pavingTexture, worldUV } from '../graphics/textures.js';
import { wetSurface } from '../graphics/atmosphere.js';

import { DRIVE, PATHS, roadWidth, widthSource, drawnWidth } from './road-width.js';
const MAIN = new Set(['trunk', 'primary', 'secondary', 'tertiary']);
const SIDEWALK = new Set(['residential', 'unclassified', 'living_street']);
const KERB_H = 0.14;                       // footpaths stand a kerb's height above the road


export { ribbon };

const flatMat = (color, order) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, shadowSide: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2 - order, polygonOffsetUnits: -2 - order });

export function buildRoads(scene, map, look = GLOBAL_LOOK) {
  const R = look.roads;
  const town = map.kind !== 'highways';
  const asphalt = [], service = [], footpaths = [], kerbs = [], paths = [], lines = [], yellow = [];
  const network = [];                       // drivable roads with their points, for traffic
  const walks = [];                         // walkable lines, for people
  const roundabouts = findRoundabouts(map, points, DRIVE), loops = new Set(roundabouts.map(r => r.road));
  // the drivable roads, widened where the map gives more lanes than the usual width holds
  const drive = [];
  for (const r of map.roads) {
    const P = points(r.p); if (P.length < 2) continue;
    if (r.deck) {                                                          // a bridge deck, drawn by its own model: only driven and walked on
      const w = roadWidth(r);
      network.push({ name: r.n || '', type: r.t, width: w, widthSource: widthSource(r), oneway: !!r.o, P, len: length(P) });
      walks.push({ P, side: w / 2 + 1.2, name: r.n || '' });
    } else if (DRIVE.has(r.t)) drive.push({ r, P, w: drawnWidth(r) });
    else if (PATHS.has(r.t)) { paths.push(ribbon(roundCorners(P, 2), roadWidth(r) / 2, 0.05)); walks.push({ P, side: 0, name: r.n || '' }); }
  }
  // junctions: points where roads meet (OSM roads share their junction nodes), sized by the widest road there
  const key = p => p.x.toFixed(1) + ',' + p.z.toFixed(1), meet = new Map();
  for (const d of drive) d.P.forEach((p, i) => {
    let j = meet.get(key(p)); if (!j) meet.set(key(p), j = { x: p.x, z: p.z, ends: 0, roads: new Set(), hw: 0 });
    j.ends += (i === 0 || i === d.P.length - 1) ? 1 : 2; j.roads.add(d); j.hw = Math.max(j.hw, d.w / 2);
  });
  const isJunction = j => j.roads.size > 1 && j.ends >= 3;
  for (const j of meet.values()) if (isJunction(j) && ![...j.roads].some(d => loops.has(d.r))) asphalt.push(disc(j.x, j.z, j.hw, 0.06, 24));   // fill the corner gaps
  // every drivable stretch in 20 m cells, so footpaths can keep off the other roads
  const cells = new Map(), cellKey = (x, z) => Math.floor(x / 20) + ',' + Math.floor(z / 20);
  for (const d of drive) for (let i = 1; i < d.P.length; i++) {
    const a = d.P[i - 1], b = d.P[i], seg = { d, a, b, hw: d.w / 2 }, n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 10);
    const seen = new Set();
    for (let k = 0; k <= n; k++) { const ck = cellKey(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n); if (!seen.has(ck)) { seen.add(ck); (cells.get(ck) || cells.set(ck, []).get(ck)).push(seg); } }
  }
  const onOtherRoad = (q, self, pad) => {
    const cx = Math.floor(q.x / 20), cz = Math.floor(q.z / 20);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of cells.get((cx + i) + ',' + (cz + j)) || []) {
      if (s.d === self) continue;
      const dx = s.b.x - s.a.x, dz = s.b.z - s.a.z, t = Math.max(0, Math.min(1, ((q.x - s.a.x) * dx + (q.z - s.a.z) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(q.x - s.a.x - dx * t, q.z - s.a.z - dz * t) < s.hw + pad) return true;
    }
    return false;
  };
  for (const d of drive) {
    const { r, P, w } = d, hw = w / 2, main = MAIN.has(r.t) || r.t.endsWith('_link'), loop = loops.has(r);
    (r.t === 'service' ? service : asphalt).push(ribbon(roundCorners(P, hw + 2), hw, 0.06));
    network.push({ name: r.n || '', type: r.t, width: w, widthSource: widthSource(r), oneway: !!r.o || loop, P, len: length(P) });
    if (r.t !== 'service' && r.t !== 'trunk' && r.t !== 'trunk_link') walks.push({ P, side: hw + 1.2, name: r.n || '' });
    // markings and footpaths stop short of each junction on this road
    const cut = extra => P.map((p, i) => { const j = meet.get(key(p)); return j && isJunction(j) ? { i, r: j.hw + extra } : null; }).filter(Boolean);
    // ... and wherever the road runs onto another road's surface (crossings without a shared node, carriageways side by side)
    const clear = [];
    for (const Q0 of cutNear(P, cut(1.5))) {
      let run = [];
      for (const q of densify(roundCorners(Q0, hw + 2), 3)) { if (onOtherRoad(q, d, -0.5)) { if (run.length > 1) clear.push(run); run = []; } else run.push(q); }
      if (run.length > 1) clear.push(run);
    }
    if (r.cw && !loop) for (const Q of clear) for (const s of [1, -1]) yellow.push(...dashes(Q, 1.5, 1.5, 0.07, 0.11, s * (hw - 0.2)));   // clearway: dashed yellow at each kerb
    if (r.t !== 'service' && !loop && !r.um) {
      const lanes = r.l || (w >= 9 ? 2 : w >= 6.5 ? 2 : 1), lw = w / lanes;
      for (const Q of clear) {
        if (main) for (const s of [1, -1]) {                                                           // edge lines, kept off other roads
          let run = [];
          for (const q of offsetLine(Q, s * (hw - 0.4))) { if (onOtherRoad(q, d, -0.3)) { if (run.length > 1) lines.push(solid(run, 0.06, 0.075)); run = []; } else run.push({ x: q.x, z: q.z }); }
          if (run.length > 1) lines.push(solid(run, 0.06, 0.075));
        }
        if (r.o) {
          for (let k = 1; k < lanes; k++) lines.push(...dashes(Q, 3, 5, 0.07, 0.078, hw - k * lw));     // lane lines, one way
        } else if (w >= 6.5) {
          const each = Math.max(1, Math.floor(lanes / 2));
          if (lanes >= 4) for (const s of [1, -1]) lines.push(solid(Q, 0.06, 0.08, s * 0.16));         // double centre line
          else lines.push(...dashes(Q, 3, 5, 0.075, 0.08));                                              // dashed centre line
          for (let k = 1; k < each; k++) for (const s of [1, -1]) lines.push(...dashes(Q, 3, 5, 0.07, 0.078, s * k * (hw / each)));
        }
      }
      if (r.o && w >= 5) {                                                                                // arrows on one-way streets
        const lanesO = Math.max(1, lanes), lwO = w / lanesO;
        for (const Q of clear) {
          let walked = 0;
          for (let i = 1; i < Q.length; i++) {
            const a = Q[i - 1], b = Q[i], L = Math.hypot(b.x - a.x, b.z - a.z);
            for (let s = 30 - walked; s < L; s += 60) {
              if (s < 0) continue;
              const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
              for (let k = 0; k < lanesO; k++) { const o = hw - lwO * (k + 0.5); lines.push(arrow(a.x + ux * s + uz * o, a.z + uz * s - ux * o, ux, uz, 0.08)); }
            }
            walked = (walked + L) % 60;
          }
        }
      }
    }
    // raised footpaths with kerbs along town streets (not on the highways between towns, nor service lanes)
    if (town && (main || SIDEWALK.has(r.t)) && !loop) {
      const fw = main ? 2.2 : 1.6;
      for (const Q0 of cutNear(P, cut(fw + 1))) {
        const Q = roundCorners(Q0, hw + 2);
        for (const s of r.fs || [1, -1]) {                    // fs: the sides that have a footpath, where known
          // only the stretches of this side that do not run onto another road (dual carriageways, crossings)
          const O = offsetLine(densify(Q, 4), s * (hw + fw / 2));
          let run = [];
          const flush = () => { if (run.length > 1) { footpaths.push(ribbon(run, fw / 2, KERB_H, 0)); kerbs.push(wall(run, -s * fw / 2, 0.04, KERB_H)); } run = []; };
          for (const q of O) { if (onOtherRoad(q, d, fw / 2 + 0.3)) flush(); else run.push({ x: q.x, z: q.z }); }
          flush();
        }
      }
    }
  }
  const group = new THREE.Group(); group.name = 'roads';
  // surface textures when the look asks for them (styles/), laid on by world position so they keep their size
  const textured = (mat, tex, metres) => { if (R.textures && tex) { mat.map = tex; mat.userData.uvMetres = metres; } return mat; };
  const add = (geos, mat, name) => {
    if (!geos.length) return;
    const geo = drape(mergeGeometries(geos)); if (mat.userData.uvMetres) worldUV(geo, mat.userData.uvMetres);
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.name = name; group.add(m);
  };
  add(footpaths, textured(flatMat(R.footpath, 4), pavingTexture(), 6), 'footpaths');
  add(kerbs, new THREE.MeshStandardMaterial({ color: R.kerb, roughness: 0.9, side: THREE.DoubleSide }), 'kerbs');
  add(paths, flatMat(R.path, 0), 'paths');
  add(service, wetSurface(textured(flatMat(R.service, 1), asphaltTexture(), 8)), 'service-roads');
  add(asphalt, wetSurface(textured(flatMat(R.asphalt, 2), asphaltTexture(), 8)), 'roads');
  add(lines, flatMat(R.lines, 3), 'centre-lines');
  add(yellow, flatMat(R.yellowLines || '#e3b512', 3), 'clearway-lines');
  group.add(seatAll(buildRoundaboutIslands(roundabouts)));
  scene.add(group);

  // where roads meet: points shared by two or more roads (OSM roads share their junction nodes)
  const junctions = new Map();
  network.forEach((road, ri) => road.P.forEach((p, pi) => { const k = p.x.toFixed(1) + ',' + p.z.toFixed(1); let j = junctions.get(k); if (!j) junctions.set(k, j = []); j.push({ ri, pi }); }));
  const grid = new Grid();
  network.forEach((road, ri) => road.P.forEach((p, pi) => { if (pi % 2 === 0) grid.add(p.x, p.z, { ri, pi }); }));
  const walkGrid = new Grid();
  walks.forEach((w, wi) => w.P.forEach((p, pi) => walkGrid.add(p.x, p.z, { wi, pi })));
  return { group, network, junctions, grid, walks, walkGrid, roundabouts };
}

function length(P) { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); return s; }

/* nearest road point to (x, z) within r metres: { road, pi, dist, x, z } or null */
export function nearestRoad(roads, x, z, r = 80) {
  let best = null;
  for (const { ri, pi } of roads.grid.near(x, z, r)) {
    const road = roads.network[ri];
    for (const j of [pi - 1, pi]) {
      if (j < 0 || j + 1 >= road.P.length) continue;
      const a = road.P[j], b = road.P[j + 1], vx = b.x - a.x, vz = b.z - a.z, L2 = vx * vx + vz * vz || 1;
      const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / L2)), px = a.x + vx * t, pz = a.z + vz * t;
      const d = Math.hypot(x - px, z - pz);
      if (!best || d < best.dist) best = { road, pi: j, dist: d, x: px, z: pz };
    }
  }
  return best;
}
