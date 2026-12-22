/*
  The Fletcher Road roundabout, Nabua, from the user's street photos and satellite view (Dec 2026).
    - tuneRoundabout(map), before the roads are built: the real carriageway widths and slip lane, read off the satellite
      view (OpenStreetMap has none), and the give-way and stop lines seen in the photos
    - buildRoundabout(root, map): the concrete circle, the planted island in its two kerbs, chevron signs,
      the twin street light, and a kerbed grass island in each gap between the arms
  The other centrelines stay OpenStreetMap's, so traffic and trips still follow them.
*/
import * as THREE from '../../../../../../../../city/shared/three.js';
import { drape } from '../../../../../../../../city/world/terrain/drape.js';
import { points } from '../../../../../../../../city/map/projection.js';
import { roadWidth, PATHS } from '../../../../../../../../city/map/road-width.js';
import { mat } from '../../../../../../../../city/graphics/materials.js';
import { rng } from '../../../../../../../../city/shared/rng.js';
import { sheet, put } from '../../grounds.js';
import { strip, roadSign } from './street-kit.js';

export const CENTRE = { x: 2615.2, z: -1723.4 };
export const ISLAND = 7.9, CIRCLE = 17.4;                         // the planted island's kerb and the concrete's edge, metres from the centre
const near = (p, x, z, r = 1.5) => Math.hypot(p.x - x, p.z - z) < r;
/* each one-way arm by its two ends (OpenStreetMap nodes), its measured width, and whether it has a footpath on its outer (left) side */
const ARMS = {
  northOut: [[2604.2, -1724.1], [2578.5, -1776.5], 6.4, 1], northIn: [[2578.5, -1776.5], [2615.6, -1734.2], 6.4, 1],
  eastOut: [[2625.1, -1727.9], [2683.7, -1695.9], 6.2, 1], eastIn: [[2692.9, -1686.4], [2623.2, -1715.9], 5.4],
  slip: [[2669.7, -1694.3], [2606.4, -1686.7], 5.2, 1], southOut: [[2617.6, -1712.7], [2606.4, -1686.7], 5], southIn: [[2606.4, -1686.7], [2607.4, -1715.7], 5, 1]
};
/* the slip lane swings wider on the satellite view than on the map: the points between its two ends */
const SLIP = [[2656, -1695.6], [2647.5, -1698.2], [2638.2, -1700.8], [2630.4, -1701.6], [2624.6, -1700.2], [2619.4, -1696.8], [2614.5, -1692.3], [2610.6, -1688.6]];
/* where traffic gives way or stops: the line, then the direction of travel */
const LINES = { giveWays: [[2604.2, -1749.2, 0.594, 0.804], [2636.5, -1711.2, -0.943, -0.333], [2606.8, -1703.6, 0.03, -1], [2614.5, -1692.3, -0.73, 0.683]], stops: [[2662.4, -1717.4, -0.636, 0.772]] };

const findArm = (map, [a, b]) => map.roads.find(r => { const P = points(r.p); return near(P[0], ...a) && near(P[P.length - 1], ...b); });
export function tuneRoundabout(map) {
  let tuned = 0;
  for (const arm of Object.values(ARMS)) { const r = findArm(map, arm); if (r) { r.width = arm[2]; r.ws = 'override'; r.fs = arm[3] ? [1] : []; if (arm === ARMS.slip) r.p = [...r.p.slice(0, 2), ...SLIP.flat(), ...r.p.slice(-2)]; tuned++; } }
  // Mukta Ben Road ends in one long straight: a point near its end lets the stop line find the road
  const ben = findArm(map, [[2921.9, -1966.4], [2656.6, -1710.4]]); if (ben && ben.p.length === 16) ben.p = [...ben.p.slice(0, -2), 2663, -1718.2, ...ben.p.slice(-2)];
  for (const [k, list] of Object.entries(LINES)) map[k] = [...(map[k] || []), ...list.map(([x, z, dx, dz]) => ({ x, z, dx, dz }))];
  return tuned;
}

const ring = (r, n = 48) => Array.from({ length: n }, (_, i) => ({ x: CENTRE.x + Math.cos(i / n * Math.PI * 2) * r, z: CENTRE.z + Math.sin(i / n * Math.PI * 2) * r }));
/* a flat paved shape over the road surface */
const paving = (color, order) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order });
function pave(root, shape, up, m) { const g = new THREE.ShapeGeometry(shape, 1); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(drape(g.translate(0, up, 0).toNonIndexed()), m); o.receiveShadow = true; root.add(o); }
const shapeOf = P => new THREE.Shape(P.map(p => new THREE.Vector2(p.x, -p.z)));

/* the open ground round a point, `pad` clear of every carriageway and of the concrete circle */
function gapAt(roads, c, pad, reach) {
  const hit = (x, z) => Math.hypot(x - CENTRE.x, z - CENTRE.z) < CIRCLE + 0.4 || roads.some(({ P, hw }) => P.some((a, i) => {
    const b = P[i + 1]; if (!b) return false; const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(a.x + dx * t - x, a.z + dz * t - z) < hw + pad;
  }));
  if (hit(c[0], c[1])) return null;
  return Array.from({ length: 120 }, (_, i) => { const a = i / 60 * Math.PI, ux = Math.cos(a), uz = Math.sin(a); let d = 0; while (d < reach && !hit(c[0] + ux * (d + 0.1), c[1] + uz * (d + 0.1))) d += 0.1; return { x: c[0] + ux * d, z: c[1] + uz * d }; });
}
/* a point inside each splitter island */
const SPLITTERS = { north: [2596.9, -1749], east: [2641, -1714.6], slip: [2625, -1705.4] };

export function buildRoundabout(root, map) {
  const roads = map.roads.filter(r => !PATHS.has(r.t) && r.t !== 'service').map(r => ({ P: points(r.p), hw: roadWidth(r) / 2 })).filter(r => r.P.some(p => near(p, CENTRE.x, CENTRE.z, 90)));
  const tar = paving('#3d4247', 1), concrete = paving('#8f887c', 9);
  // asphalt in the wedges between the arms, so no bare ground shows round the islands
  const P = k => { const r = findArm(map, ARMS[k]); return r ? points(r.p) : []; };
  for (const [a, b] of [['northOut', 'northIn'], ['eastOut', 'eastIn'], ['eastIn', 'slip'], ['slip', 'southOut'], ['southOut', 'southIn']]) {
    const A = P(a), B = P(b); if (!A.length || !B.length) continue;
    const far = A[A.length - 1], loop = Math.hypot(far.x - B[0].x, far.z - B[0].z) < Math.hypot(far.x - B[B.length - 1].x, far.z - B[B.length - 1].z) ? [...A, ...B] : [...A, ...B.slice().reverse()];
    pave(root, shapeOf(loop), 0.05, tar);
  }
  const disc = shapeOf(ring(CIRCLE, 72)); disc.holes.push(new THREE.Path(ring(ISLAND - 0.1).map(p => new THREE.Vector2(p.x, -p.z)))); pave(root, disc, 0.09, concrete);
  // the island: outer kerb, a bare earth band, inner kerb, and a thick bed of strap-leaved lilies
  let kerbs = strip(root, ring(ISLAND), { closed: true, step: 1, h: 0.2, thick: 0.3 }); sheet(root, ring(ISLAND), 0.22, '#6f5f4c');
  kerbs += strip(root, ring(6.1), { closed: true, step: 1.1, h: 0.36, thick: 0.22, colors: ['#efeee8', '#efeee8', '#8b867c'] }); sheet(root, ring(6.05), 0.36, '#4a6a31');
  const r = rng(41), leaf = new THREE.ConeGeometry(0.075, 0.8, 3), greens = ['#5f8f3a', '#4f7d31', '#78a448'].map(c => mat(c)); let plants = 0;
  for (let i = 0; i < 330; i++) {
    const a = i * 2.39996, d = 5.85 * Math.sqrt((i + 0.5) / 330), g = new THREE.Group();
    for (let k = 0; k < 4; k++) { const o = new THREE.Mesh(leaf, greens[(i + k) % 3]), t = r() * 6.28; o.position.set(Math.cos(t) * 0.17, 0.32, Math.sin(t) * 0.17); o.rotation.set(Math.sin(t) * 0.45, 0, -Math.cos(t) * 0.45); g.add(o); }
    g.scale.setScalar(0.85 + r() * 0.4); put(root, g, CENTRE.x + Math.cos(a) * d, CENTRE.z + Math.sin(a) * d, 0, 0.34); plants++;
  }
  let signs = 0;
  for (const deg of [150, 200, 262, 318, 20, 85]) { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); roadSign(root, 'chevrons', CENTRE.x + c * 7, CENTRE.z + s * 7, c, s, { h: 0.95, r: 0.42 }); signs++; }
  // the twin-arm street light in the middle
  const lamp = new THREE.Group(), steel = mat('#8b9196'), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 8.6, 10), steel); pole.position.y = 4.3; pole.castShadow = true; lamp.add(pole);
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.09, 0.09), steel); arm.position.set(s * 1.45, 9.05, 0); arm.rotation.z = s * 0.32; lamp.add(arm); const head = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.28), mat('#4d5357')); head.position.set(s * 3.1, 9.58, 0); head.rotation.z = s * 0.2; lamp.add(head); }
  put(root, lamp, CENTRE.x, CENTRE.z, 0.6, 0.3);
  // the grass splitter islands
  const splitters = {};
  for (const [name, c] of Object.entries(SPLITTERS)) {
    const Q = gapAt(roads, c, 0.4, 24); if (!Q) continue; splitters[name] = Q;
    sheet(root, Q, 0.2, '#7fa548'); kerbs += strip(root, Q, { closed: true, step: 1.3, h: 0.2, thick: 0.22 });
    const dist = p => Math.hypot(p.x - CENTRE.x, p.z - CENTRE.z), far = Q.reduce((a, b) => dist(b) > dist(a) ? b : a), close = Q.reduce((a, b) => dist(b) < dist(a) ? b : a), L = Math.hypot(far.x - close.x, far.z - close.z);
    if (L < 6) continue; const ux = (far.x - close.x) / L, uz = (far.z - close.z) / L;
    roadSign(root, 'keepLeft', far.x - ux * 1.8, far.z - uz * 1.8, ux, uz, { h: 1.1, r: 0.34 }); roadSign(root, 'hazard', close.x + ux * 1.2, close.z + uz * 1.2, -ux, -uz, { h: 1.25, r: 0.5 }); signs += 2;
  }
  // give-way and stop signs on the driver's left
  for (const [k, list] of Object.entries(LINES)) for (const [x, z, dx, dz] of list) { const off = k === 'stops' ? 4.2 : 4; roadSign(root, k === 'stops' ? 'stop' : 'giveWay', x + dz * off, z - dx * off, -dx, -dz, { h: 2.5, r: 0.5 }); signs++; }
  return { kerbs, plants, signs, splitters };
}
