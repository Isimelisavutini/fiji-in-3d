/*
  Suva's roads from the map: each road is laid as a flat ribbon of its real width along its real
  course, main roads get footpaths on both sides, and two-way roads get a dashed white centre line.
  Also builds the road network that the traffic and people use (traffic in Fiji keeps to the LEFT).
*/
import * as THREE from '../shared/three.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { points } from './projection.js';
import { Grid } from './grid.js';

const DRIVE = new Set(['trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'busway']);
const MAIN = new Set(['trunk', 'primary', 'secondary', 'tertiary']);
const PATHS = new Set(['footway', 'footpath', 'path', 'pedestrian', 'cycleway', 'steps', 'corridor', 'track']);

/* a ribbon along a polyline: half-width hw, at height y, optionally shifted sideways by off */
export function ribbon(P, hw, y, off = 0) {
  const pos = [], idx = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    let dx = b.x - a.x, dz = b.z - a.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    // mitre: average the directions of the two segments meeting here, but limit the stretch
    let nx = dz, nz = -dx, k = 1;
    if (i > 0 && i < P.length - 1) {
      const p = P[i - 1], c = P[i], n = P[i + 1];
      let ax = c.x - p.x, az = c.z - p.z; const la = Math.hypot(ax, az) || 1; ax /= la; az /= la;
      let bx = n.x - c.x, bz = n.z - c.z; const lb = Math.hypot(bx, bz) || 1; bx /= lb; bz /= lb;
      const mx = az + bz, mz = -(ax + bx), ml = Math.hypot(mx, mz);
      if (ml > 0.2) { nx = mx / ml; nz = mz / ml; k = Math.min(2.5, 1 / Math.max(0.4, nx * az - nz * ax)); }
    }
    const cx = P[i].x + nx * off, cz = P[i].z + nz * off;
    pos.push(cx + nx * hw * k, y, cz + nz * hw * k, cx - nx * hw * k, y, cz - nz * hw * k);
    if (i > 0) { const j = i * 2; idx.push(j - 2, j, j - 1, j - 1, j, j + 1); }
  }
  // wind the triangles so they face up (the left/right order above depends on the drawing direction)
  if (idx.length) {
    const [a, b, c] = idx.slice(0, 3).map(k => k * 3);
    const ux = pos[b] - pos[a], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vz = pos[c + 2] - pos[a + 2];
    if (uz * vx - ux * vz < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const nrm = new Float32Array(pos.length); for (let k = 1; k < nrm.length; k += 3) nrm[k] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setIndex(idx);
  return g;
}

/* dashes along a polyline: dash length, gap, half width */
function dashes(P, dash, gap, hw, y) {
  const out = [];
  let carry = 0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.01) continue;
    const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    for (let s = carry; s < L; s += dash + gap) {
      const e = Math.min(L, s + dash);
      out.push(ribbon([{ x: a.x + ux * s, z: a.z + uz * s }, { x: a.x + ux * e, z: a.z + uz * e }], hw, y));
      carry = s + dash + gap - L;
    }
  }
  return out;
}

const flatMat = (color, order) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, shadowSide: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2 - order, polygonOffsetUnits: -2 - order });

export function buildRoads(scene, map) {
  const asphalt = [], footpaths = [], paths = [], lines = [], service = [];
  const network = [];                       // drivable roads with their points, for traffic
  const walks = [];                         // walkable lines, for people
  for (const r of map.roads) {
    const P = points(r.p); if (P.length < 2) continue;
    if (DRIVE.has(r.t)) {
      (r.t === 'service' ? service : asphalt).push(ribbon(P, r.w / 2, 0.06));
      if (MAIN.has(r.t)) footpaths.push(ribbon(P, r.w / 2 + 2.2, 0.045));
      if (!r.o && r.w >= 6.5) lines.push(...dashes(P, 3, 5, 0.08, 0.075));
      network.push({ name: r.n || '', type: r.t, width: r.w, oneway: !!r.o, P, len: length(P) });
      if (r.t !== 'service' && r.t !== 'trunk' && r.t !== 'trunk_link') walks.push({ P, side: r.w / 2 + 1.2, name: r.n || '' });
    } else if (PATHS.has(r.t)) {
      paths.push(ribbon(P, r.w / 2, 0.05));
      walks.push({ P, side: 0, name: r.n || '' });
    }
  }
  const group = new THREE.Group(); group.name = 'roads';
  const add = (geos, mat, name) => { if (!geos.length) return; const m = new THREE.Mesh(mergeGeometries(geos), mat); m.receiveShadow = true; m.name = name; group.add(m); };
  add(footpaths, flatMat('#cbc6bb', 0), 'footpaths');
  add(paths, flatMat('#d8cfb6', 0), 'paths');
  add(service, flatMat('#56595d', 1), 'service-roads');
  add(asphalt, flatMat('#3d4146', 2), 'roads');
  add(lines, flatMat('#f1efe6', 3), 'centre-lines');
  scene.add(group);

  // where roads meet: points shared by two or more roads (OSM roads share their junction nodes)
  const junctions = new Map();
  network.forEach((road, ri) => road.P.forEach((p, pi) => { const k = p.x.toFixed(1) + ',' + p.z.toFixed(1); let j = junctions.get(k); if (!j) junctions.set(k, j = []); j.push({ ri, pi }); }));
  const grid = new Grid();
  network.forEach((road, ri) => road.P.forEach((p, pi) => { if (pi % 2 === 0) grid.add(p.x, p.z, { ri, pi }); }));
  const walkGrid = new Grid();
  walks.forEach((w, wi) => w.P.forEach((p, pi) => walkGrid.add(p.x, p.z, { wi, pi })));
  return { group, network, junctions, grid, walks, walkGrid };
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
