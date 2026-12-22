/*
  HFC Bank Stadium (the National Stadium, ANZ Stadium from 2013 to 2022, first laid out in 1951 as
  Buckhurst Park) on Laucala Bay Road.

  From OpenStreetMap: the stadium grounds, the running track (its real outer and inner edges), the
  pitch (about 100 x 66 m) and the main grandstand's footprint, built by
  divisions/central/city/suva/buildings/sport/hfc-bank-stadium/grandstand.js.
  From the Fiji Sports Council: one grandstand (about 4,000 seats), a concrete embankment (about
  5,000) and a grass embankment (about 6,000), a synthetic track and a World Rugby sized pitch.
  Laid out here, as a best guess: the concrete embankment on the far side from the grandstand, the
  grass embankment round both ends, eight lanes, rugby markings and posts, four floodlight towers
  and a scoreboard at the south end.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/graphics/batch.js';
import { mat, C } from '../../../../../../../../../city/graphics/materials.js';
import { inside } from '../../../../../../../../../city/shared/outline.js';
import { box, cyl } from '../../../../../../../../../city/shared/parts.js';
import { points } from '../../../../../../../../../city/map/projection.js';
import { fitRect } from '../../../../../../../../../city/map/buildings.js';
import { BUILDINGS } from '../../../../../../../../../city/buildings/index.js';
import * as floodlight from '../../../../../../../../../city/props/floodlight-tower.js';
import { seatAll } from '../../../../../../../../../city/world/terrain/drape.js';
import * as scoreboard from '../../../../../../../../../city/props/scoreboard.js';

const STAND = BUILDINGS['multi-storey'].find(m => m.meta.id === 'stadium-grandstand');
const MOUND = new THREE.MeshStandardMaterial({ color: '#6d9a4a', roughness: 0.95, side: THREE.DoubleSide });
const TRACK = '#b0432f', LINE = '#f4f2ec', LANES = 8, LANE_W = 1.22;

const shape = P => new THREE.Shape(P.map(p => new THREE.Vector2(p.x, -p.z)));
function flat(root, P, holes, y, color) {
  const s = shape(P); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p.x, -p.z))));
  const geo = new THREE.ShapeGeometry(s); geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0);
  const m = new THREE.Mesh(geo, typeof color === 'string' ? mat(color) : color); m.receiveShadow = true; root.add(m); return m;
}
/* a ring round a closed outline grown by d (outwards from the centre c), as a thin white line */
function grow(P, c, d) {
  return P.map(p => { const dx = p.x - c.x, dz = p.z - c.z, L = Math.hypot(dx, dz) || 1; return { x: p.x + dx / L * d, z: p.z + dz / L * d }; });
}
/* the track's inner edge as a smooth running-track shape (two straights and two bends) */
function trackShape(r, grow0 = 0, seg = 24) {
  const R = r.d / 2 + grow0, half = r.w / 2 - r.d / 2, vx = -r.uz, vz = r.ux, out = [];
  for (const end of [1, -1]) {
    const cx = r.x + r.ux * half * end, cz = r.z + r.uz * half * end;
    for (let i = 0; i <= seg; i++) {
      const a = -Math.PI / 2 + Math.PI * i / seg, cu = Math.cos(a) * end, cv = Math.sin(a) * end;
      out.push({ x: cx + (r.ux * cu + vx * cv) * R, z: cz + (r.uz * cu + vz * cv) * R });
    }
  }
  return out;
}

export function buildStadium(scene, map) {
  const v = map.venues && map.venues.stadium; if (!v || !v.track) return null;
  const root = new THREE.Group();
  const B = points(v.p), outer = points(v.track.outer), inner = points(v.track.inner);
  const r = fitRect(inner);                                      // track axes: u along the straights
  if (r.w < r.d) { const t = r.w; r.w = r.d; r.d = t; const ux = r.ux; r.ux = -r.uz; r.uz = ux; }
  const c = { x: r.x, z: r.z }, vx = -r.uz, vz = r.ux;
  // grass over the grounds, the track and its lanes
  flat(root, B, [], 0.03, C.grass);
  const inL = trackShape(r, 0), outL = trackShape(r, LANES * LANE_W + 0.6);
  flat(root, outer, [inner], 0.05, TRACK);                       // the real track edges from the map
  flat(root, outL, [inL], 0.06, TRACK);                          // and the eight lanes round the bends
  for (let k = 0; k <= LANES; k++) flat(root, trackShape(r, k * LANE_W + 0.05), [trackShape(r, k * LANE_W)], 0.07, LINE);
  flat(root, inL, [], 0.045, '#4f8f3a');                         // the infield
  // the pitch: rugby markings on the mapped rectangle (try lines at its short ends)
  const pr = fitRect(points(v.pitch)); if (pr.w < pr.d) { const t = pr.w; pr.w = pr.d; pr.d = t; const ux = pr.ux; pr.ux = -pr.uz; pr.uz = ux; }
  const pv = { x: -pr.uz, z: pr.ux }, at = (u, w) => ({ x: pr.x + pr.ux * u + pv.x * w, z: pr.z + pr.uz * u + pv.z * w });
  const strip = (u0, w0, u1, w1, t = 0.12) => {
    const a = at(u0, w0), b = at(u1, w1), L = Math.hypot(b.x - a.x, b.z - a.z);
    const m = box(root, t, 0.02, L, LINE, (a.x + b.x) / 2, 0.08, (a.z + b.z) / 2); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
  };
  for (let k = 0; k < 18; k++) {                                 // mowing stripes
    const u0 = -pr.w / 2 + pr.w * k / 18;
    if (k % 2) { const a = at(u0 + pr.w / 36, 0), m = box(root, pr.w / 18, 0.01, pr.d, '#5a9c42', a.x, 0.06, a.z); m.rotation.y = Math.atan2(pr.ux, pr.uz) + Math.PI / 2; }
  }
  const hw = pr.d / 2, hl = pr.w / 2, IG = 8;
  strip(-hl - IG, -hw, hl + IG, -hw); strip(-hl - IG, hw, hl + IG, hw);           // touchlines
  for (const u of [-hl - IG, -hl, -hl + 22, 0, hl - 22, hl, hl + IG]) strip(u, -hw, u, hw);   // dead-ball, try, 22 m and halfway lines
  for (const u of [-10, 10]) for (let w = -hw; w < hw; w += 4) strip(u, w, u, w + 2);         // 10 m lines, dashed
  for (const s of [-1, 1]) {                                     // H posts on each try line: 5.6 m apart, bar at 3 m
    for (const w of [-2.8, 2.8]) { const p = at(s * hl, w); cyl(root, 0.1, 0.09, 13, C.white, p.x, 0, p.z, 8); cyl(root, 0.35, 0.35, 2, '#1d5a9e', p.x, 0, p.z, 10); }
    const a = at(s * hl, 0), bar = box(root, 5.6, 0.16, 0.16, C.white, a.x, 3, a.z); bar.rotation.y = Math.atan2(pr.ux, pr.uz) + Math.PI / 2;
  }
  // the grandstand on its real footprint, facing the pitch
  let standSide = -1;
  for (const s of v.stands || []) {
    const P = points(s), sr = fitRect(P);
    let fx = -sr.uz, fz = sr.ux, w = sr.w, d = sr.d;
    if (sr.w < sr.d) { fx = sr.ux; fz = sr.uz; w = sr.d; d = sr.w; }
    if (fx * (c.x - sr.x) + fz * (c.z - sr.z) < 0) { fx = -fx; fz = -fz; }
    const g = STAND.build({ w, d, name: v.n }); g.position.set(sr.x, 0, sr.z); g.rotation.y = Math.atan2(fx, fz); root.add(g);
    standSide = Math.sign((sr.x - c.x) * vx + (sr.z - c.z) * vz) || -1;
  }
  // concrete embankment: open terraces along the far straight, as deep as the grounds allow
  const far = -standSide, half = r.w / 2 - r.d / 2, edge = r.d / 2 + LANES * LANE_W + 4;
  let depth = 4; while (depth < 16 && inside(B, c.x + vx * far * (edge + depth + 2), c.z + vz * far * (edge + depth + 2))) depth += 1;
  const steps = Math.floor(depth / 0.8), yaw = Math.atan2(vx * far, vz * far);
  for (let i = 0; i < steps; i++) {
    const off = edge + 0.4 + i * 0.8, m = box(root, half * 2, 0.4 * (i + 1), 0.8, C.concrete, c.x + vx * far * off, 0, c.z + vz * far * off);
    m.rotation.y = yaw;
  }
  const fence = box(root, half * 2, 1.0, 0.1, '#7c858a', c.x + vx * far * (edge - 0.5), 0, c.z + vz * far * (edge - 0.5)); fence.rotation.y = yaw;
  // grass embankment round both ends: a curved mound beyond each bend
  const R0 = r.d / 2 + LANES * LANE_W + 5;
  const profile = [new THREE.Vector2(R0, 0), new THREE.Vector2(R0 + 1, 0.4), new THREE.Vector2(R0 + 11, 3.6), new THREE.Vector2(R0 + 13, 3.6), new THREE.Vector2(R0 + 16, 0)];
  for (const s of [1, -1]) {
    const ex = c.x + r.ux * half * s, ez = c.z + r.uz * half * s;
    const dir = Math.atan2(r.ux * s, r.uz * s);
    const geo = new THREE.LatheGeometry(profile, 28, dir - Math.PI / 2, Math.PI);
    const m = new THREE.Mesh(geo, MOUND); m.position.set(ex, 0, ez); m.receiveShadow = true; root.add(m);
  }
  // floodlight towers at the four corners (guess) and the scoreboard on the south mound (guess)
  for (const su of [1, -1]) for (const sv of [1, -1]) {
    const p = { x: c.x + r.ux * su * (half + 6) + vx * sv * (r.d / 2 + 18), z: c.z + r.uz * su * (half + 6) + vz * sv * (r.d / 2 + 18) };
    if (!inside(B, p.x, p.z)) continue;
    const g = floodlight.build(); g.position.set(p.x, 0, p.z); g.rotation.y = Math.atan2(c.x - p.x, c.z - p.z); root.add(g);
  }
  const south = r.uz > 0 ? 1 : -1, sp = { x: c.x + r.ux * south * (half + R0 + 10), z: c.z + r.uz * south * (half + R0 + 10) };
  const sb = scoreboard.build(); sb.position.set(sp.x, 3.4, sp.z); sb.rotation.y = Math.atan2(c.x - sp.x, c.z - sp.z); root.add(sb);
  const out = batch(seatAll(root), 'hfc-bank-stadium');
  scene.add(out);
  return { group: out, center: c, track: r, standSide, terraces: steps, name: v.n };
}
