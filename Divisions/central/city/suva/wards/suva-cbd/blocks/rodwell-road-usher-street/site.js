/*
  The block between Rodwell Road, Robertson Road, Nina Street and Usher Street, Suva: the RB Patel corner,
  the Marketpoint store and the roofs behind, the 1930 Harbour Front building, and the planting at the
  Usher Street junction. From the user's photos, sketches and satellite views (Dec 2026).

  The map's outlines here overlap Rodwell Road, so markRodwellBlock(map) tags them for this block's own
  models, whose fronts are drawn back to leave a footpath. Plants, the rail and the post box are estimates.
*/
import * as THREE from '../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../city/graphics/batch.js';
import { rng } from '../../../../../../../../city/shared/rng.js';
import { inside, offsetOutline } from '../../../../../../../../city/shared/outline.js';
import { fill, wall, bx } from '../../../../../../../../city/shared/facade.js';
import { points } from '../../../../../../../../city/map/projection.js';
import { islandAt } from '../../../../../../../../city/map/traffic-island.js';
import { terrain } from '../../../../../../../../city/world/terrain/heights.js';
import { drape, groundRange } from '../../../../../../../../city/world/terrain/drape.js';
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../../../city/graphics/time-of-day.js';
import { TREES } from '../../../../../../../../city/trees/index.js';
import * as PATEL from '../../buildings/shopping/rb-patel-market-point/model.js';
import { buildMarketpoint, PARTS, FRONT } from '../../buildings/shopping/rb-patel-market-point/parts/marketpoint.js';
import * as HARBOUR from '../../buildings/offices/harbour-front-building/model.js';

const LOTS = { patel: [-990, -395, PATEL.meta.id], court: [-997, -365, HARBOUR.meta.id], harbour: [-975, -320, HARBOUR.meta.id], round: [-963, -399, 'marketpoint'], white: [-962, -380, 'marketpoint'] };
const ISLAND = { x: -1018, z: -349 };                                    // a point well inside the planted triangle
const onMap = (M, P) => P.map(p => ({ x: p.x + M.ORIGIN.x, z: p.z + M.ORIGIN.z }));
/* the narrow bed on the south side of Usher Street: metres along the street from Rodwell Road, and out from its centre line */
const usher = (s, o) => ({ x: -1005.9 + s * 0.78 - o * 0.626, z: -328.1 + s * 0.626 + o * 0.78 }), BED = [usher(-0.8, 6.4), usher(2.5, 6.3), usher(5, 5.5), usher(9, 5.5), usher(9, 7), usher(-0.8, 7.8)];

/* the outlines this block builds on, in map metres */
export const FOOTPRINTS = { patel: onMap(PATEL, PATEL.OUTLINE), harbour: onMap(HARBOUR, HARBOUR.OUTLINE), ...Object.fromEntries(Object.entries(PARTS).map(([k, P]) => [k, onMap(PATEL, P)])) };

export function markRodwellBlock(map) {
  const ix = {};
  for (const [k, [x, z, id]] of Object.entries(LOTS)) { const i = map.buildings.findIndex(b => inside(points(b.p), x, z)); if (i < 0) return null; map.buildings[i].v = id; ix[k] = i; }
  (map.keepOut ||= []).push(islandAt(map, ISLAND, 0), BED, [{ x: -1005, z: -411 }, { x: -943, z: -411 }, { x: -940, z: -292 }, { x: -956, z: -291 }, { x: -1003, z: -326 }]);
  return ix;
}

export function buildRodwellBlock(scene, map) {
  if (!map.buildings.some(b => b.v === HARBOUR.meta.id)) return null;
  const root = new THREE.Group(), std = (color, roughness = 0.95, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const M = { stone: std('#8f8b83'), soil: std('#5f4c38', 1), leaf: std('#6f8f2c', 1), lime: std('#9cb035', 1), deep: std('#35592a', 1), flower: std('#d8492f', 0.9), white: std('#e6e4dc', 0.8), black: std('#2a2a2a', 0.9), paved: std('#a39d92'), rail: std('#2f6b4c', 0.7), red: std('#b8322a', 0.7), orange: std('#ef5a23', 0.7), bark: std('#6a5745', 1) };
  const lit = [], heights = {};
  const stand = (key, model, origin, prints, front) => {      // the floor is level with the highest point of its footpath
    const y = groundRange(front)[1] + 0.08; model.position.set(origin.x, y, origin.z); root.add(model); lit.push(model.userData.lit);
    for (const P of prints) fill(root, offsetOutline(P, -0.05), y - 3, y, M.stone);
    heights[key] = new THREE.Box3().setFromObject(model).max.y - y;
  };
  const { patel, harbour, ...rest } = FOOTPRINTS;
  stand('patel', PATEL.build(), PATEL.ORIGIN, [patel], patel.slice(0, -1)); stand('marketpoint', buildMarketpoint(), PATEL.ORIGIN, Object.values(rest), onMap(PATEL, FRONT)); stand('harbour', HARBOUR.build(), HARBOUR.ORIGIN, [harbour], harbour.slice(0, 4));

  // ---- the planted triangle between Rodwell Road and Scott Street, and the bed on Usher Street ----
  const isle = islandAt(map, ISLAND, 2.5), r = rng(303), put = (g, p, y = 0, yaw = 0) => { g.position.set(p.x, terrain.ground(p.x, p.z) + y, p.z); g.rotation.y = yaw; root.add(g); return g; };
  const sheet = (P, y, m) => { const pos = []; for (const t of THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p.x, p.z)), [])) { const [a, b, c] = t.map(i => P[i]), up = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z) > 0; for (const p of up ? [a, b, c] : [a, c, b]) pos.push(p.x, y, p.z); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); root.add(new THREE.Mesh(drape(g), m)); };
  let plants = 0;
  const bush = (p, s) => { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), [M.leaf, M.lime, M.lime, M.deep][Math.floor(r() * 4)]); o.scale.y = 0.72; o.castShadow = true; put(o, p, 0.15 + s * 0.45, r() * 6); plants++; if (r() < 0.4) for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), M.flower), a = r() * 6.3; put(f, { x: p.x + Math.cos(a) * s * 0.75, z: p.z + Math.sin(a) * s * 0.75 }, 0.15 + s * 0.85); } };
  const kerb = P => { let k = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(L / 1.1)); for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, o = new THREE.Mesh(new THREE.BoxGeometry(L / n + 0.03, 0.36, 0.2), k++ % 2 ? M.white : M.black); put(o, { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, 0.12, -Math.atan2(b.z - a.z, b.x - a.x)); } } };
  for (const P of [isle, BED]) { sheet(P, 0.22, M.soil); kerb(P); }
  const X = isle.map(p => p.x), Z = isle.map(p => p.z), core = offsetOutline(isle, -0.9), spot = { x: ISLAND.x + 1.5, z: ISLAND.z + 6.5 };
  for (let x = Math.min(...X); x < Math.max(...X); x += 1.35) for (let z = Math.min(...Z); z < Math.max(...Z); z += 1.35) { const p = { x: x + r() * 0.5, z: z + r() * 0.5 }; if (inside(core, p.x, p.z) && inside(isle, p.x, p.z) && Math.hypot(p.x - spot.x, p.z - spot.z) > 2.7) bush(p, 0.6 + r() * 0.4); }
  { const g = new THREE.Group(); for (const [a, h, y, m] of [[2.1, 0.08, 0.26, M.paved], [0.9, 0.5, 0.3, M.stone], [0.45, 0.5, 0.8, M.stone]]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(a, a, h, 18), m); o.position.y = y + h / 2; o.castShadow = true; g.add(o); } put(g, spot); }      // the little paved ring
  const palm = TREES.find(t => t.meta.id === 'royal-palm'), palms = [{ x: ISLAND.x, z: ISLAND.z - 9 }, { x: ISLAND.x - 3.5, z: ISLAND.z + 3 }].filter(p => inside(isle, p.x, p.z)); palms.forEach((p, i) => put(palm.build({ seed: 33 + i, scale: 0.9 }), p, 0.2, i * 2));
  // the tree wrapped in creeper at the end of the Usher Street bed
  const ivy = new THREE.Group(), trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 4, 9), M.bark); trunk.position.y = 2; trunk.castShadow = true; ivy.add(trunk);
  for (let i = 0; i < 46; i++) { const t = i / 45, a = i * 2.4, w = (t < 0.12 ? 0.8 : 1.15) * (1 - 0.35 * t * t), o = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72 + r() * 0.35, 1), r() < 0.7 ? M.deep : M.leaf); o.position.set(Math.cos(a) * w * 0.7 - t * 0.6, 2.7 + t * 11, Math.sin(a) * w * 0.7); o.scale.y = 1.25; o.castShadow = true; ivy.add(o); }
  put(ivy, usher(0.4, 7.1), 0.1); for (let s = 2; s < 8.6; s += 1.1) bush(usher(s, s < 4 ? 6.9 : 6.3), 0.55 + r() * 0.15);

  // ---- along Robertson Road: the green rail and the red post box ----
  const g = wall(root, { x: -960, z: -409.6 }, { x: -988, z: -409.6 }); g.position.y = terrain.ground(-974, -409.6); for (const y of [0.35, 1.1]) bx(g, 0, g.L, y, y + 0.06, -0.03, 0.03, M.rail); for (let x = 0; x <= g.L; x += 0.35) bx(g, x - 0.015, x + 0.015, 0.35, 1.1, -0.015, 0.015, M.rail); for (let x = 0; x <= g.L; x += 2.8) bx(g, x - 0.04, x + 0.04, -0.4, 1.16, -0.04, 0.04, M.rail);
  { const b = new THREE.Group(), o = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.15, 14), M.red), h = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.31, 0.18, 14), M.red); o.position.y = 0.58; h.position.y = 1.24; b.add(o, h); put(b, { x: -990.5, z: -409.4 }, 0.12); }

  const out = batch(root, 'rodwell-road-block'); scene.add(out);
  for (const m of out.children) if (m.material === M.soil) m.castShadow = false;
  const apply = minutes => { for (const m of lit) m.emissiveIntensity = 0.12 + (timeOfDayProfile(minutes).night || 0) * 1.4; }; apply(getTimeOfDay()); onTimeOfDayChange(apply);
  return { group: out, patel: { x: -994, z: -398 }, harbour: { x: -996, z: -334.5 }, marketpoint: { x: -957, z: -402 }, heights, plants, palms: palms.length, island: isle, bed: BED };
}
