/*
  The Victoria Parade block between Sukuna Park and Central Street, Suva: McDonald's, the Regal
  Building (Value City) and the Fiji Airways / FinanceHub building, from the user's pasted scene
  (scene.js), each on its own OpenStreetMap lot.

  OpenStreetMap (© OpenStreetMap contributors, ODbL) has, from the park end to the Central Street
  corner: the McDonald's building, the two-storey Value City building, and the corner block holding
  the Fiji Airways office, Jody's and the bank. markVictoriaParadeBlock(map) tags those footprints
  so the generic building layer and business signs leave them to us, and gives the three main ones
  their lot's outline, so street trees are not planted inside.

  The scene has the park north of McDonald's and the side street (it calls it Thomson St) south of
  Fiji Airways; on the map it is the other way round. So the scene is mirrored onto the block (every
  front still faces Victoria Parade, McDonald's is still by the park, the Fiji Airways louvres still
  face the side street) and its lettering is flipped back so it reads the right way.
*/
import * as THREE from '../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../city/graphics/batch.js';
import { inside } from '../../../../../../../../city/shared/outline.js';
import { points } from '../../../../../../../../city/map/projection.js';
import { seatAll } from '../../../../../../../../city/world/terrain/drape.js';
import * as SCENE from './scene.js';
import { buildRegal } from '../../buildings/shopping/regal-building/parts/building.js';
import { buildFijiAirwaysBuilding } from '../../buildings/offices/fiji-airways-building/parts/building.js';
import { lightUp } from './night.js';

/* the block's own frame, world metres: origin on the Victoria Parade centre line level with the
   McDonald's front, E across the road towards it (east), N along it towards Central Street */
const A = { x: -1211.6, z: -33.4 }, B = { x: -1190.8, z: -66.4 };       // a stretch of Victoria Parade
const L = Math.hypot(B.x - A.x, B.z - A.z);
export const N = { x: (B.x - A.x) / L, z: (B.z - A.z) / L };
export const E = { x: -N.z, z: N.x };
export const O = A;
export const toWorld = (e, n) => ({ x: O.x + e * E.x + n * N.x, z: O.z + e * E.z + n * N.z });
export const toBlock = (x, z) => ({ e: (x - O.x) * E.x + (z - O.z) * E.z, n: (x - O.x) * N.x + (z - O.z) * N.z });
const YAW = Math.atan2(-E.z, E.x);   // turns the scene's +x onto E (and, mirrored, its +z onto N)

/* the block in that frame (from the OpenStreetMap outlines): fronts 12.5-14.5 m back from the centre
   line (the kerb is at -5), Regal Lane behind at -57.5, the park end at n -8, Central Street's kerb at n 58 */
export const BLOCK = { front: -12.5, back: -56, south: -8.5, north: 52.6 };
/* each building: the scene's front line (x) put on its OSM front (e), the scene's middle (z 0) on n,
   s = plan scale (the scene stretched to fill the lot along the road), sy = height scale, and back =
   the OSM back wall (the scene stops short of it: a plain block of the same build fills the rest).
   Regal and Fiji Airways are no longer the scene's: they are built from the user's sketches to their lots' size. */
export const LOTS = {
  mcdonalds:   { id: 'mcdonalds-suva',        name: "McDonald's Suva",                    x: 6.6,  e: -13.7, n: 1.5,  s: 1,     sy: 1,   south: -8.5, north: 11,   point: { x: -1238.4, z: -51.3 } },
  regal:       { id: 'regal-building',        name: 'Regal Building',                     x: 0,    e: -12.5, n: 19.5, s: 1,     sy: 1,   south: 11,   north: 28,   point: { x: -1213.3, z: -60.4 } },
  fijiAirways: { id: 'fiji-airways-building', name: 'Fiji Airways / FinanceHub building', x: 0,    e: -14.5, n: 40.3, s: 1,     sy: 1,   south: 28,   north: 52.6, point: { x: -1230.5, z: -99.8 } },
};
const BACK = { mcdonalds: -40, regal: -51.5, fijiAirways: -56 };

const inBlock = (x, z) => { const b = toBlock(x, z); return b.e > BLOCK.back - 1 && b.e < BLOCK.front + 1 && b.n > BLOCK.south && b.n < BLOCK.north + 0.5; };
const rect = (lot, front = BLOCK.front) => [[front, lot.south], [front, lot.north], [BACK[lot.key] ?? BLOCK.back, lot.north], [BACK[lot.key] ?? BLOCK.back, lot.south]]
  .flatMap(([e, n]) => { const p = toWorld(e, n); return [+p.x.toFixed(1), +p.z.toFixed(1)]; });
for (const k of Object.keys(LOTS)) LOTS[k].key = k;

export function blockIndices(map) {
  const out = { parts: [] };
  map.buildings.forEach((b, i) => {
    if (b.v && !/^(mcdonalds-suva|regal-building|fiji-airways-building|vp-block-part)$/.test(b.v)) return;
    const P = points(b.osm || b.p);
    const c = P.reduce((s, p) => ({ x: s.x + p.x / P.length, z: s.z + p.z / P.length }), { x: 0, z: 0 });
    if (!inBlock(c.x, c.z)) return;
    const key = Object.keys(LOTS).find(k => inside(P, LOTS[k].point.x, LOTS[k].point.z));
    if (key && out[key] === undefined) out[key] = i; else out.parts.push(i);
  });
  return out;
}

export function markVictoriaParadeBlock(map) {
  const ix = blockIndices(map);
  if (ix.mcdonalds === undefined || ix.regal === undefined || ix.fijiAirways === undefined) return null;
  for (const k of Object.keys(LOTS)) {
    const b = map.buildings[ix[k]];
    if (b.v) continue;
    b.v = LOTS[k].id; b.osm = b.p; b.p = rect(LOTS[k]);
  }
  for (const i of ix.parts) if (!map.buildings[i].v) map.buildings[i].v = 'vp-block-part';
  return ix;
}

/* the scene's building, mirrored onto its lot */
function place(lot, buildInto) {
  const g = new THREE.Group(); g.name = lot.name;
  const e0 = lot.e - lot.x * lot.s, at = toWorld(e0, lot.n);
  g.position.set(at.x, 0, at.z); g.rotation.y = YAW; g.scale.set(lot.s, lot.sy, -lot.s);
  const parts = buildInto(g);
  return { g, parts, local: (x, z) => toWorld(e0 + x * lot.s, lot.n + z * lot.s), backX: ((BACK[lot.key]) - e0) / lot.s };
}

/* the plain back of a building, filling its lot to the OSM back wall (scene coordinates) */
function backBlock(g, x0, x1, z0, z1, h, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), mat);
  m.position.set((x0 + x1) / 2, h / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; g.add(m); return m;
}

export function buildVictoriaParadeBlock(scene, map) {
  if (!map.buildings.some(b => b.v === 'mcdonalds-suva')) return null;
  const root = new THREE.Group();
  SCENE.setTextFlip(true);
  let mc, rg, fa;
  try {
    mc = place(LOTS.mcdonalds, SCENE.buildMcDonaldsSuva);
    rg = place(LOTS.regal, buildRegal);
    fa = place(LOTS.fijiAirways, buildFijiAirwaysBuilding);
  } finally { SCENE.setTextFlip(false); }

  // McDonald's: a weatherboard back wing under a green hipped roof, behind the scene's rear wing
  {
    const m = mc.parts.materials, x0 = mc.backX, x1 = -13, z0 = -8.5, z1 = 9.5;
    backBlock(mc.g, x0, x1, z0, z1, 3.8, m.wall);
    const roof = SCENE.createHippedRoof(x1 - x0 + 0.8, z1 - z0 + 0.8, 1.8, m.roof);
    roof.position.set((x0 + x1) / 2, 3.8, (z0 + z1) / 2); mc.g.add(roof);
  }
  // Regal is drawn from the user's sketch at the lot's true size, hall and all (its own folder)
  // Fiji Airways is drawn from the user's sketches at the lot's true size (its own folder), no stretch
  for (const b of [mc, rg, fa]) root.add(b.g);

  // the scene's palms by McDonald's, at true size
  let palms = 0;
  for (const p of mc.parts.palms) {
    const at = mc.local(p.x, p.z), t = p.build(); t.position.set(at.x, 0.2, at.z); t.rotation.y = palms * 1.3; root.add(t); palms++;
  }

  // the green guardrail along the Victoria Parade kerb, and the cones by McDonald's (scene section 3)
  const street = new THREE.Group(); street.position.set(O.x, 0, O.z); street.rotation.y = YAW; street.scale.set(1, 1, -1);
  const kerb = -5.6;
  for (const [n0, n1] of [[-6, 10.5], [12, 26.5], [28, 37.5]]) SCENE.addGuardrailSegment(street, kerb, n0, n1);
  root.add(street);
  for (const n of [-8.5, -6.2, -4]) { const c = SCENE.createCone(), at = toWorld(-6.1, n); c.position.set(at.x, 0.15, at.z); root.add(c); }

  // the paved block, from the shop fronts to Regal Lane: world coordinates at the origin, so seatAll drapes it
  const w = BLOCK.front - BLOCK.back, d = BLOCK.north - BLOCK.south, mid = toWorld((BLOCK.front + BLOCK.back) / 2, (BLOCK.north + BLOCK.south) / 2);
  const geo = new THREE.BoxGeometry(w, 0.1, d); geo.rotateY(YAW); geo.translate(mid.x, 0.03, mid.z);
  const pad = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#a8a39a', roughness: 0.85 }));
  pad.name = 'Victoria Parade block'; pad.receiveShadow = true; root.add(pad);

  // textured parts (signs, the corrugated roofs) keep their own UVs
  root.traverse(o => { if (o.isMesh && (Array.isArray(o.material) || o.material.map)) o.userData.sign = true; });
  const size = g => { const b = new THREE.Box3().setFromObject(g); return { width: b.max.x - b.min.x, depth: b.max.z - b.min.z, height: b.max.y - b.min.y }; };
  const sizes = { mcdonalds: size(mc.g), regal: size(rg.g), fijiAirways: size(fa.g) };
  const out = batch(seatAll(root), 'victoria-parade-block');
  scene.add(out);
  lightUp([...mc.parts.signMats, ...fa.parts.signMats]);
  const front = lot => { const p = toWorld(lot.e, lot.n); return { x: p.x, z: p.z }; };
  return {
    group: out, palms, sizes,
    mcdonalds: front(LOTS.mcdonalds), regal: front(LOTS.regal), fijiAirways: front(LOTS.fijiAirways),
    x: toWorld(-14, 22).x, z: toWorld(-14, 22).z,
  };
}
