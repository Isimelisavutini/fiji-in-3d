/*
  The Suva seawall and promenade along Sukuna Park, Stinson Parade, where Tiko's Floating Restaurant
  is moored. Built from Isimeli's photos and Street View (Dec 2026):
    - a solid concrete seawall, its face standing about 2.5 m out of the sea, with a low parapet
      (about 0.85 m) along the top and a gap at Tiko's gangway
    - behind it the promenade: about 6.5 m of dark asphalt crossed by white tile lines, with a red
      brick diamond every 12 m, level with the top of the wall
    - then a grass verge down to the Stinson Parade kerb, under big rain trees and red-flowering flame
      trees, with orange-and-teal benches and tall lamp posts
  The line is the OpenStreetMap coastline here (© OpenStreetMap contributors, ODbL); the road edge is
  found from the map's roads. The ground model (Copernicus DEM) is only about 0.8 m above the sea at
  this shore, so the wall and promenade are built up to their real height and the verge slopes down to
  the road. markSeawall(map) keeps the general planting (sea-front palms) off the strip; the trees
  here are planted by this layer.
*/
import * as THREE from '../../../../../city/shared/three.js';
import { terrain, addSeaCut } from '../../../../../city/world/terrain/heights.js';
import { batch } from '../../../../../city/graphics/batch.js';
import { TREES } from '../../../../../city/trees/index.js';
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../city/graphics/time-of-day.js';

export const SEA_Y = -0.6;                       // the sea plane (city/world/sea.js)
export const PROMENADE_Y = SEA_Y + 2.5;          // walking level, the top of the wall
export const PARAPET = 0.85;                     // the parapet above the walk
const WALL_T = 0.5, WALK_W = 6.5, STEP = 2;

/* the coastline along Stinson Parade and Sukuna Park, north to south (OpenStreetMap coastline
   points): from the corner by the Victoria Parade end of Stinson Parade, past Tiko's, to the park's
   south end (cut 12 m along the next segment) */
export const SEAWALL_LINE = [
  { x: -1206.1, z: -293.2 }, { x: -1304.8, z: -159.9 }, { x: -1356.5, z: -51.8 }, { x: -1390.4, z: 33.4 }, { x: -1393.3, z: 45.0 },
];

const HAS_DOM = typeof document !== 'undefined';
const NOOP = new Proxy(function () {}, { get: () => NOOP, apply: () => NOOP, set: () => true });
const doc = HAS_DOM ? document : { createElement: () => ({ width: 0, height: 0, getContext: () => NOOP }) };

/* stations every STEP metres: position, distance along, direction along (south) and inland normal */
export function stations(line = SEAWALL_LINE) {
  const out = []; let s0 = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), d = { x: (b.x - a.x) / L, z: (b.z - a.z) / L };
    for (let t = i ? STEP - (s0 % STEP || STEP) : 0; t < L - 1e-6; t += STEP) out.push({ x: a.x + d.x * t, z: a.z + d.z * t, s: s0 + t, d });
    s0 += L;
    if (i + 2 === line.length) out.push({ x: b.x, z: b.z, s: s0, d });
  }
  // inland normals, averaged at the corners so the strips do not tear
  for (let k = 0; k < out.length; k++) {
    const p = out[Math.max(0, k - 1)].d, n = out[Math.min(out.length - 1, k + 1)].d, dx = p.x + n.x, dz = p.z + n.z, L = Math.hypot(dx, dz);
    out[k].n = { x: dz / L, z: -dx / L };               // the left of the walk south = inland (east)
  }
  return out;
}

/* how far inland the road's kerb is from (x, z) along n, from the map's roads */
function roadEdge(map, p) {
  for (let o = WALK_W + 1; o <= 22; o += 0.5) {
    const x = p.x + p.n.x * o, z = p.z + p.n.z * o;
    for (const r of map.roads) {
      if (r.t === 'footway' || r.t === 'path') continue;
      const q = r.p, half = (r.width || r.w || 6) / 2;
      for (let k = 0; k + 3 < q.length; k += 2) {
        const ax = q[k], az = q[k + 1], dx = q[k + 2] - ax, dz = q[k + 3] - az, L2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        if (Math.hypot(ax + dx * t - x, az + dz * t - z) < half + 0.3) return o;
      }
    }
  }
  return 16;
}

/* the strip from the sea face to the kerb, as a polygon, so the general planting keeps off it */
export function markSeawall(map) {
  const st = stations();
  const inner = st.map(p => { const o = roadEdge(map, p); return { x: p.x + p.n.x * o, z: p.z + p.n.z * o }; });
  const outer = st.map(p => ({ x: p.x - p.n.x * 1.5, z: p.z - p.n.z * 1.5 }));
  const poly = outer.concat(inner.reverse());
  (map.keepOut ||= []).push(poly);
  return poly;
}

function pavingTexture() {
  const W = 512, H = 278, c = doc.createElement('canvas'); c.width = W; c.height = H;   // 12 m along x 6.5 m across
  const g = c.getContext('2d'), kx = W / 12, kz = H / 6.5;
  g.fillStyle = '#4d5054'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)'; g.fillRect(Math.random() * W, Math.random() * H, 3, 3); }
  // the red brick diamond in the middle, bordered with pale tiles
  const cx = 6 * kx, cz = 3.25 * kz, rx = 2.4 * kx, rz = 1.6 * kz;
  const diamond = (sx, sz) => { g.beginPath(); g.moveTo(cx - sx, cz); g.lineTo(cx, cz - sz); g.lineTo(cx + sx, cz); g.lineTo(cx, cz + sz); g.closePath(); };
  g.fillStyle = '#c9c7bf'; diamond(rx + 0.25 * kx, rz + 0.25 * kz); g.fill();
  g.fillStyle = '#8f4a3c'; diamond(rx, rz); g.fill();
  g.strokeStyle = 'rgba(60,25,20,0.35)'; g.lineWidth = 1;
  g.save(); diamond(rx, rz); g.clip();                                                 // brick courses inside the diamond
  for (let k = -40; k <= 40; k++) { g.beginPath(); g.moveTo(cx - rx + k * 8, cz - rz); g.lineTo(cx - rx + k * 8 + rz * 1.2, cz + rz); g.stroke(); }
  g.restore();
  // white tile lines: from the diamond's points out to the edges and along the walk
  g.strokeStyle = '#d9d8d2'; g.lineWidth = 0.22 * kz;
  g.beginPath();
  g.moveTo(0, cz); g.lineTo(cx - rx - 0.25 * kx, cz);
  g.moveTo(cx + rx + 0.25 * kx, cz); g.lineTo(W, cz);
  g.moveTo(cx, cz - rz - 0.25 * kz); g.lineTo(cx - 1.2 * kx, 0);
  g.moveTo(cx, cz + rz + 0.25 * kz); g.lineTo(cx + 1.2 * kx, H);
  g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

/* a strip mesh from rows of [x, y, z, u, v] at each station */
function strip(rows, material) {
  const pos = [], uv = [], idx = [], n = rows[0].length;
  rows.forEach(r => r.forEach(v => { pos.push(v[0], v[1], v[2]); uv.push(v[3] || 0, v[4] || 0); }));
  for (let k = 0; k + 1 < rows.length; k++) for (let j = 0; j + 1 < n; j++) {
    const a = k * n + j, b = a + 1, c = a + n, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material); m.receiveShadow = true; m.castShadow = true;
  return m;
}

function bench() {
  const g = new THREE.Group();
  const slat = new THREE.MeshStandardMaterial({ color: '#c8642c', roughness: 0.7 }), frame = new THREE.MeshStandardMaterial({ color: '#1f5d6b', roughness: 0.5, metalness: 0.3 });
  const add = (w, h, d, m, x, y, z, rx = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.x = rx; g.add(b); };
  add(1.9, 0.06, 0.5, slat, 0, 0.45, 0);
  add(1.9, 0.5, 0.05, frame, 0, 0.75, -0.26, -0.2);
  for (const x of [-0.8, 0.8]) add(0.06, 0.45, 0.5, frame, x, 0.22, 0);
  return g;
}

function lampPost(lampMat) {
  const g = new THREE.Group(), pole = new THREE.MeshStandardMaterial({ color: '#d8dadb', roughness: 0.5, metalness: 0.3 });
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 6, 8), pole); p.position.y = 3; g.add(p);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.8), pole); arm.position.set(0, 5.9, 0.35); g.add(arm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 0.55), lampMat); head.position.set(0, 5.85, 0.75); g.add(head);
  return g;
}

/* skip: [{ s, half }] stretches of the parapet left open (Tiko's gangway) */
export function buildSeawall(scene, map, { gaps = [] } = {}) {
  // the 30 m terrain grid (and the harbour water sheet laid on it) still stands 0.4-0.9 m high up to
  // ~40 m offshore here, which hid the sea and most of Tiko's hull: neither is drawn within 45 m
  // seaward of the wall, so the real sea meets the wall face (past that the grid drops below the sea)
  for (let i = 0; i + 1 < SEAWALL_LINE.length; i++) {
    const a = SEAWALL_LINE[i], b = SEAWALL_LINE[i + 1];
    addSeaCut(a.x, a.z, b.x, b.z, 45);
  }
  const st = stations(), root = new THREE.Group(); root.name = 'Sukuna Park seawall';
  const two = THREE.DoubleSide;
  const concrete = new THREE.MeshStandardMaterial({ color: '#8f8d86', roughness: 0.95, side: two });
  const coping = new THREE.MeshStandardMaterial({ color: '#a3a19a', roughness: 0.9, side: two });
  const grass = new THREE.MeshStandardMaterial({ color: '#557a3a', roughness: 1, side: two });
  const paving = new THREE.MeshStandardMaterial({ map: pavingTexture(), roughness: 0.92, side: two });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffd890', emissiveIntensity: 0.2 });
  const at = (p, o, y, u = 0, v = 0) => [p.x + p.n.x * o, y, p.z + p.n.z * o, u, v];
  const Y = PROMENADE_Y, top = Y + PARAPET;
  const open = s => gaps.some(g => Math.abs(s - g.s) < g.half);

  // the sea face and the fill under the walk (down below the water), the walk itself
  root.add(strip(st.map(p => [at(p, 0, SEA_Y - 1.5), at(p, 0, Y), at(p, WALK_W + WALL_T, Y), at(p, WALK_W + WALL_T, SEA_Y - 1.5)]), concrete));
  const walk = strip(st.map(p => [at(p, WALL_T, Y + 0.02, p.s / 12, 0), at(p, WALL_T + WALK_W, Y + 0.02, p.s / 12, 1)]), paving);
  walk.userData.sign = true; walk.name = 'promenade paving'; root.add(walk);
  // the parapet, in runs between the gaps
  let run = [];
  const flush = () => {
    if (run.length > 1) {
      root.add(strip(run.map(p => [at(p, -0.02, Y), at(p, -0.02, top), at(p, WALL_T, top), at(p, WALL_T, Y)]), concrete));
      root.add(strip(run.map(p => [at(p, -0.06, top), at(p, -0.06, top + 0.08), at(p, WALL_T + 0.04, top + 0.08), at(p, WALL_T + 0.04, top)]), coping));
    }
    run = [];
  };
  for (const p of st) { if (open(p.s)) flush(); else run.push(p); }
  flush();
  // the grass verge from the walk down (or up) to the kerb
  const edges = st.map(p => roadEdge(map, p));
  root.add(strip(st.map((p, k) => {
    const o = edges[k], g = terrain.ground(p.x + p.n.x * o, p.z + p.n.z * o) + 0.05;
    return [at(p, WALL_T + WALK_W, Y), at(p, WALL_T + WALK_W + 0.6, Y - 0.05), at(p, o, g)];
  }), grass));

  // benches, lamp posts and trees along the inner edge of the walk
  const byId = Object.fromEntries(TREES.map(t => [t.meta.id, t]));
  let trees = 0, benches = 0, lamps = 0;
  const clear = s => !gaps.some(g => Math.abs(s - g.s) < g.half + 7);
  for (const [k, p] of st.entries()) {
    const yaw = Math.atan2(p.n.x, p.n.z);
    if (k % 12 === 4 && clear(p.s)) {
      const b = bench(), q = at(p, WALL_T + WALK_W - 0.6, Y); b.position.set(q[0], Y, q[2]); b.rotation.y = yaw + Math.PI; root.add(b); benches++;
    }
    if (k % 10 === 0) {
      const l = lampPost(lampMat), q = at(p, WALL_T + WALK_W + 0.3, Y); l.position.set(q[0], Y, q[2]); l.rotation.y = yaw + Math.PI; root.add(l); lamps++;
    }
    const room = edges[k] - (WALL_T + WALK_W);
    if (k % 7 === 2 && room > 3.5 && clear(p.s)) {
      const id = trees % 3 === 1 ? 'flame-tree' : 'rain-tree', o = WALL_T + WALK_W + Math.min(room / 2, 4);
      const q = at(p, o, 0), y = PROMENADE_Y + (terrain.ground(q[0], q[2]) + 0.05 - PROMENADE_Y) * ((o - WALL_T - WALK_W) / Math.max(room, 1));
      const t = byId[id].build({ seed: 31 + k, scale: id === 'rain-tree' ? 0.8 : 1 }); t.position.set(q[0], y, q[2]); t.rotation.y = k * 1.7; root.add(t); trees++;
    }
  }
  const out = batch(root, 'sukuna-seawall');
  scene.add(out);
  const apply = minutes => { lampMat.emissiveIntensity = 0.2 + (timeOfDayProfile(minutes).night || 0) * 2.6; };
  apply(getTimeOfDay()); onTimeOfDayChange(apply);
  return { group: out, stations: st.length, trees, benches, lamps, length: st[st.length - 1].s };
}

/* where along the wall a point is (s), and its foot on the line */
export function along(x, z) {
  let best = null; let s0 = 0;
  for (let i = 0; i + 1 < SEAWALL_LINE.length; i++) {
    const a = SEAWALL_LINE[i], b = SEAWALL_LINE[i + 1], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz);
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (L * L))), fx = a.x + dx * t, fz = a.z + dz * t, dist = Math.hypot(x - fx, z - fz);
    if (!best || dist < best.dist) best = { dist, s: s0 + t * L, x: fx, z: fz };
    s0 += L;
  }
  return best;
}

/* listed in waterfront/index.js */
export default Object.freeze({ id: 'seawall', status: 'built', stretch: 'Sukuna Park, Stinson Parade' });
