/*
  The Stinson Parade corner at Central Street, Suva, from the user's ten photos and sketches (Dec 2026):
  the multi-storey car park with the Suva Handicraft Market under it, the Suva Curio & Handicraft
  Centre, the Post Fiji building behind that, and the ground around them:
    - the lawn along Stinson Parade with its black-and-white kerb, two royal palms, clipped trees in
      wire guards, five picnic shelters with tables, and the big rain tree
    - cars parked nose-in along the Central Street side, on the parking floors and on the roof
    - the row of royal palms and the flagpoles in front of the Handicraft Centre
    - the grass traffic island where Central Street splits, with its diamond sign and give way sign
  Each building stands on its OpenStreetMap outline (© OpenStreetMap contributors, ODbL);
  markHandicraftBlock(map) tags those outlines so the generic buildings and business signs leave them
  alone, and keeps the general planting off the ground laid out here. Kerb lines come from the map's
  roads. Which cars are parked, and the exact spots of the palms and shelters, are estimates.
*/
import * as THREE from '../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../city/shared/batch.js';
import { inside } from '../../../../../../../../city/shared/outline.js';
import { rng } from '../../../../../../../../city/shared/rng.js';
import { points } from '../../../../../../../../city/map/projection.js';
import { roadWidth, PATHS } from '../../../../../../../../city/map/road-width.js';
import { terrain } from '../../../../../../../../city/world/terrain/heights.js';
import { seatAll } from '../../../../../../../../city/world/terrain/drape.js';
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../../../city/world/time-of-day.js';
import { VEHICLES } from '../../../../../../../../city/vehicles/index.js';
import { TREES } from '../../../../../../../../city/trees/index.js';
import * as DECK from '../../buildings/transport/stinson-parade-car-park/model.js';
import { buildDeck, LEVELS, DECK as FLOOR } from '../../buildings/transport/stinson-parade-car-park/parts/building.js';
import * as CENTRE from '../../buildings/shopping/suva-handicraft-centre/model.js';
import * as POST from '../../buildings/offices/post-fiji-building/model.js';

/* a model frame on the map: its origin is corner a of the outline, +x runs from a to b */
function frame(a, b) {
  const L = Math.hypot(b.x - a.x, b.z - a.z), u = { x: (b.x - a.x) / L, z: (b.z - a.z) / L };
  return { o: a, u, yaw: -Math.atan2(u.z, u.x), toMap: (x, z) => ({ x: a.x + x * u.x - z * u.z, z: a.z + x * u.z + z * u.x }) };
}
/* corners of the OpenStreetMap outlines, and a point inside each */
export const LOTS = {
  deck:   { id: DECK.meta.id,   in: { x: -1240, z: -165 },     f: frame({ x: -1268.3, z: -164.6 }, { x: -1234.7, z: -138.6 }) },
  centre: { id: CENTRE.meta.id, in: { x: -1222, z: -214 },     f: frame({ x: -1217.3, z: -235.7 }, { x: -1241.7, z: -201.3 }) },
  post:   { id: POST.meta.id,   in: { x: -1195, z: -198 },     f: frame({ x: -1188.3, z: -219.2 }, { x: -1213.6, z: -186.4 }) },
};
const ISLAND = { x: -1286, z: -149 };                 // a point well inside the traffic island

/* the kerbs in the car park's frame, fitted to the map's roads: x of Stinson Parade's, z of Central Street's */
const kerbX = z => -11.7 - 0.0174 * (9.8 - z);
const kerbZ = x => x < 30 ? 4.95 + 0.155 * (x + 16.8) : 12.2 - (x - 30) * 0.155;
const curve = [[-11.75, 1.6], [-11.4, 3.7], [-10.3, 5.3], [-8.4, 6.25]];         // the lawn's round corner

const LAWN = [[kerbX(-45), -45], [kerbX(-20), -20], ...curve, [2, kerbZ(2)], [9, kerbZ(9)], [9, -0.2], [0.2, -0.2], [0.2, -13.4], [-2.4, -13.4], [-2.4, -45]];
const APRON = [[9, kerbZ(9)], [20, kerbZ(20)], [30, kerbZ(30)], [37, kerbZ(37)], [44, kerbZ(44)], [44, -0.2], [9, -0.2]];
const PAVED = [[-8.4, -13.8], [-2.4, -13.8], [-2.4, -38], [-8.4, -38]];           // under the shelters
const FRONT = [[-2.4, 0.3], [-2.4, 8], [20, 8.55], [47, 9.2], [47, 0.3]];         // the Handicraft Centre's lawn (its own frame)
const WALKS = [[[-0.5, 0.2], [-0.5, 1.7], [44, 1.7], [44, 0.2]], [[36, 1.7], [36, 9], [38.6, 9], [38.6, 1.7]], [[18.8, 1.7], [18.8, 8.6], [21, 8.6], [21, 1.7]]];

export function markHandicraftBlock(map) {
  const ix = {};
  for (const [k, lot] of Object.entries(LOTS)) {
    const i = map.buildings.findIndex(b => inside(points(b.p), lot.in.x, lot.in.z));
    if (i < 0) return null;
    map.buildings[i].v = lot.id; ix[k] = i;
  }
  const f = LOTS.deck.f, c = LOTS.centre.f, on = (P, g) => P.map(([x, z]) => g.toMap(x, z));
  (map.keepOut ||= []).push(on(LAWN, f), on(APRON, f), on([[-3, -17], [-3, 9], [47, 9.5], [47, -17]], c), island(map, 0));
  return ix;
}

/* the traffic island's edge, `pad` metres in from the kerbs of the roads round it */
function island(map, pad) {
  const near = map.roads.filter(r => !PATHS.has(r.t) && r.t !== 'service').map(r => ({ P: points(r.p), pad: roadWidth(r) / 2 + pad }))
    .filter(r => r.P.some(p => Math.hypot(p.x - ISLAND.x, p.z - ISLAND.z) < 45));
  const hit = (x, z) => near.some(r => r.P.some((a, k) => {
    const b = r.P[k + 1]; if (!b) return false;
    const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(a.x + dx * t - x, a.z + dz * t - z) < r.pad;
  }));
  const out = [];
  for (let deg = 0; deg < 360; deg += 4) {
    const ux = Math.cos(deg * Math.PI / 180), uz = Math.sin(deg * Math.PI / 180); let d = 0.5;
    while (d < 40 && !hit(ISLAND.x + ux * d, ISLAND.z + uz * d)) d += 0.1;
    out.push({ x: ISLAND.x + ux * d, z: ISLAND.z + uz * d });
  }
  return out;
}

/* a flat sheet with this outline (map coordinates), facing up at height y above the ground: seatAll lays it over the slope */
function sheet(P, y, material, name) {
  const V = P.map(p => new THREE.Vector2(p.x, p.z)), pos = [];
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(V, [])) {
    const a = P[i], b = P[j], c = P[k], up = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z) > 0;
    for (const p of up ? [a, b, c] : [a, c, b]) pos.push(p.x, y, p.z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.name = name; return m;
}

/* a road sign's face, drawn on a canvas (a plain colour in tests) */
function signFace(color, draw) {
  if (typeof document === 'undefined') return new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide });
  const c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, alphaTest: 0.5, side: THREE.DoubleSide });
}
const diamond = () => signFace('#f0b51c', g => {
  g.fillStyle = '#1b1b1b'; g.beginPath(); g.moveTo(128, 2); g.lineTo(254, 128); g.lineTo(128, 254); g.lineTo(2, 128); g.fill();
  g.fillStyle = '#f2b71d'; g.beginPath(); g.moveTo(128, 14); g.lineTo(242, 128); g.lineTo(128, 242); g.lineTo(14, 128); g.fill();
  g.fillStyle = '#1b1b1b';
  for (const s of [1, -1]) { g.save(); g.translate(128 + s * 34, 124); g.rotate(-s * 0.45); g.fillRect(-10, -48, 20, 56); g.beginPath(); g.moveTo(-28, 6); g.lineTo(28, 6); g.lineTo(0, 50); g.fill(); g.restore(); }
});
const giveWay = () => signFace('#ffffff', g => {
  const tri = (k, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(4 + k * 1.75, 16 + k); g.lineTo(252 - k * 1.75, 16 + k); g.lineTo(128, 236 - k * 2); g.fill(); };
  tri(0, '#c4262b'); tri(24, '#f6f5f0'); g.fillStyle = '#1b1b1b'; g.textAlign = 'center'; g.font = '700 40px Poppins, system-ui, sans-serif'; g.fillText('GIVE', 128, 92); g.fillText('WAY', 128, 132);
});

export function buildHandicraftBlock(scene, map) {
  if (!map.buildings.some(b => b.v === DECK.meta.id)) return null;
  const std = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const M = {
    grass: std('#4f7f33', 1), asphalt: std('#4b4a48', 0.97), paved: std('#8a7f73', 0.97), path: std('#9d988e', 0.95), white: std('#e9e7df', 0.8), black: std('#2a2a2a', 0.9), base: std('#8f8b83'),
    post: std('#3b3f40', 0.7), roof: std('#8e8a80', 0.75), timber: std('#6b5644'), bin: std('#2f4a3b', 0.7), leaf: std('#2f5a26', 1), wire: std('#6b4a35', 0.7), pole: std('#c9cbcb', 0.5, { metalness: 0.3 }),
  };
  const box = (g, w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const tree = id => TREES.find(t => t.meta.id === id), kinds = VEHICLES.filter(v => ['hatchback', 'taxi-sedan', 'suv-4x4', 'suv-white', 'minivan', 'double-cab-ute'].includes(v.meta.id));
  const root = new THREE.Group(), solid = new THREE.Group();        // root is seated on the slope piece by piece; solid stands level
  const { deck, centre, post } = LOTS, D = deck.f, C = centre.f;
  const on = (P, f) => P.map(([x, z]) => f.toMap(x, z));
  const place = (f, x, z, yaw = 0) => { const g = new THREE.Group(), p = f.toMap(x, z); g.position.set(p.x, 0, p.z); g.rotation.y = f.yaw + yaw; root.add(g); return g; };
  let cars = 0;
  const light = kinds.filter(v => ['hatchback', 'minivan', 'double-cab-ute'].includes(v.meta.id));   // the simple models, for the many cars up on the floors
  const car = (g, seed, from = kinds) => { const v = from[(seed * 5 + (seed >> 2)) % from.length], c = v.build({ seed: 400 + seed }); c.scale.setScalar(Math.min(1, 4.6 / v.meta.length)); g.add(c); cars++; return c; };

  // ---- the buildings, each level with the ground on Stinson Parade, on a base down to the lowest ground ----
  const stand = (lot, model, at) => {
    const g = new THREE.Group(), p = lot.f.toMap(...at), y = terrain.ground(p.x, p.z) + 0.2;
    g.position.set(lot.f.o.x, y, lot.f.o.z); g.rotation.y = lot.f.yaw; g.add(model); solid.add(g); return g;
  };
  const deckModel = new THREE.Group(), DM = buildDeck(deckModel), deckAt = stand(deck, deckModel, [-1, -4]);
  box(deckAt, 48.6, 2.5, 19, 21.9, -2.5, -29.2, M.base); box(deckAt, 41.8, 2.5, 20, 21.2, -2.5, -10.4, M.base);
  const hall = stand(centre, CENTRE.build(), [21, 2]); box(hall, CENTRE.LENGTH + 0.4, 2.5, CENTRE.DEPTH, 21.1, -2.5, -8, M.base);
  const pf = stand(post, POST.build(), [20, -7]); box(pf, 40, 2.5, 13.7, 20.7, -2.5, -7.5, M.base);

  // cars on the first two parking floors behind the bands, and on the roof
  const inDeck = (x, y, z, yaw, seed) => { const g = new THREE.Group(); g.position.set(x, y + FLOOR + 0.02, z); g.rotation.y = yaw; deckAt.add(g); car(g, seed, light); };
  for (const l of [0, 1]) {
    for (let i = 0; i < 13; i++) if ((i * 7 + l * 3) % 5 < 3) inDeck(4 + i * 2.8, LEVELS[l], -4.1, 0, i + l * 13);
    for (let i = 0; i < 6; i++) if ((i + l) % 3) inDeck(1.6, LEVELS[l], -23.5 - i * 2.6, -Math.PI / 2, 30 + i + l * 6);
  }
  for (let i = 0; i < 14; i++) if ((i * 5) % 7 < 3) inDeck(4.3 + i * 2.6, LEVELS[4], -3.6, 0, 50 + i);
  for (let i = 0; i < 16; i++) if ((i * 3) % 8 < 3) inDeck(2.3 + i * 2.6, LEVELS[4], -35.4, Math.PI, 70 + i);

  // ---- the ground ----
  root.add(sheet(on(APRON, D), 0.18, M.asphalt, 'parking along the car park'), sheet(on(LAWN, D), 0.2, M.grass, 'Stinson Parade lawn'), sheet(on(PAVED, D), 0.23, M.paved, 'picnic paving'));
  root.add(sheet(on(FRONT, C), 0.12, M.grass, 'Handicraft Centre lawn'), ...WALKS.map(P => sheet(on(P, C), 0.16, M.path, 'Handicraft Centre path')));
  const isle = island(map, 0.1); root.add(sheet(isle, 0.2, M.grass, 'traffic island'));
  // black-and-white painted kerbs along the lawn and round the island
  let kerbs = 0;
  const kerb = (P, closed) => {
    const Q = closed ? P.concat(P[0]) : P; let left = 0, k = 0;
    for (let i = 0; i + 1 < Q.length; i++) {
      const a = Q[i], b = Q[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), yaw = -Math.atan2(b.z - a.z, b.x - a.x);
      for (let s = 0; s < L - 0.02;) {                                // split where the colour changes, so long sides keep the pattern
        if (left < 0.02) { left = 1.1; k++; }
        const w = Math.min(left, L - s), t = (s + w / 2) / L, g = new THREE.Group();
        g.position.set(a.x + (b.x - a.x) * t, 0, a.z + (b.z - a.z) * t); g.rotation.y = yaw; box(g, w + 0.03, 0.42, 0.22, 0, -0.18, 0, k % 2 ? M.white : M.black); root.add(g);
        s += w; left -= w; kerbs += w;
      }
    }
  };
  kerb(on([[kerbX(-45), -45], [kerbX(-20), -20], ...curve, [2, kerbZ(2)], [9, kerbZ(9)]], D)); kerb(isle, true);

  // parked nose-in along the Central Street side
  for (let i = 0; i < 12; i++) if (i % 6 !== 4) { const g = place(D, 11 + i * 2.75, 3.9 + Math.min(1.6, i * 0.3), Math.PI + 0.06); car(g, 90 + i).position.y = 0.19; }

  // ---- along Stinson Parade ----
  let palms = 0;
  const palm = (f, x, z, scale) => { place(f, x, z, palms * 1.9).add(tree('royal-palm').build({ seed: 71 + palms, scale })); palms++; };
  palm(D, -5.6, -10.6, 1.12); palm(D, -5, -3.2, 1.16);
  for (const [x, z, s] of [[2.5, 6, 0.85], [9.5, 5.4, 1.1], [14.5, 5.8, 1.16], [22.5, 5.2, 1.18], [30, 6, 1.1], [41.5, 6.2, 1.2]]) palm(C, x, z, s);
  place(D, -8, -42.6).add(tree('rain-tree').build({ seed: 5, scale: 0.86 }));

  // clipped trees in wire guards
  const guarded = (f, x, z, h, guard = true) => {
    const g = place(f, x, z), r = rng(Math.round(x * 7 + z * 13) + 900);
    box(g, 0.16, 1, 0.16, 0, 0, 0, M.timber);
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.82 - Math.abs(k - 1.4) * 0.14, 1), M.leaf); b.position.set((r() - 0.5) * 0.3, 1 + k * h * 0.24, (r() - 0.5) * 0.3); b.castShadow = true; g.add(b); }
    if (guard) { for (const [px, pz] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) box(g, 0.06, 1.35, 0.06, px, 0, pz, M.wire); for (const y of [0.5, 0.9, 1.3]) for (const s of [-0.8, 0.8]) { box(g, 1.6, 0.03, 0.03, 0, y, s, M.wire); box(g, 0.03, 0.03, 1.6, s, y, 0, M.wire); } }
  };
  guarded(D, -7.6, 1.2, 3.2); guarded(D, -8.8, -12.4, 2.4);

  // the picnic shelters: hipped iron roof on two posts, a table and two benches
  let shelters = 0;
  for (let i = 0; i < 5; i++) {
    const g = place(D, -5.9, -16.4 - i * 4.4), hip = new THREE.Mesh(new THREE.CylinderGeometry(0.16, Math.SQRT1_2, 1, 4, 1), M.roof), h = new THREE.Group();
    hip.rotation.y = Math.PI / 4; hip.castShadow = true; h.add(hip); h.scale.set(4.1, 1.55, 4.1); h.position.y = 3.05; g.add(h);
    box(g, 4.14, 0.12, 4.14, 0, 2.2, 0, M.post);
    for (const s of [-1.35, 1.35]) { box(g, 0.24, 2.3, 0.24, 0, 0, s, M.post); }
    box(g, 0.85, 0.08, 2.1, 0, 0.92, 0, M.timber); box(g, 0.3, 0.72, 0.9, 0, 0.2, 0, M.base);
    for (const s of [-1, 1]) { box(g, 0.36, 0.07, 2, s * 0.95, 0.62, 0, M.timber); box(g, 0.22, 0.42, 0.22, s * 0.95, 0.2, 0, M.base); }
    shelters++;
  }
  for (const z of [-34.6, -35.6]) { const g = place(D, -9.3, z); box(g, 0.62, 1.05, 0.62, 0, 0.2, 0, M.bin); box(g, 0.68, 0.1, 0.7, 0, 1.25, 0, M.black); }

  // the flagpoles in front of the Handicraft Centre
  for (const x of [32.6, 35]) { const g = place(C, x, 2.9), p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 8.5, 8), M.pole); p.position.y = 4.25; p.castShadow = true; g.add(p); }

  // ---- the traffic island: the diamond sign at the point facing north-bound traffic, give way at the far corner, the ringed tree ----
  const inwards = (p, d) => { const L = Math.hypot(ISLAND.x - p.x, ISLAND.z - p.z); return { x: p.x + (ISLAND.x - p.x) * d / L, z: p.z + (ISLAND.z - p.z) * d / L }; };
  const nose = inwards(isle.reduce((a, b) => b.z - b.x * 0.42 > a.z - a.x * 0.42 ? b : a), 1), far = inwards(isle.reduce((a, b) => b.z < a.z ? b : a), 0.8);
  const map0 = { yaw: 0, toMap: (x, z) => ({ x, z }) }, south = Math.atan2(-0.36, 0.93);          // facing back down Stinson Parade
  const sign = (p, face, size, y) => {
    const g = place(map0, p.x, p.z, south), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, y + 0.3, 8), M.white); pole.position.y = (y + 0.3) / 2; g.add(pole);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(size, size), face); o.position.set(0, y, 0.06); o.userData.sign = true; g.add(o);
  };
  sign(nose, diamond(), 1.35, 1.05); sign(far, giveWay(), 1, 2.6);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.22, 6, 28), M.leaf); ring.rotation.x = Math.PI / 2; ring.position.y = 0.2;
  place(map0, ISLAND.x + 1.5, ISLAND.z - 2).add(ring); guarded(map0, ISLAND.x + 1.5, ISLAND.z - 2, 3.6);

  const out = batch(seatAll(root).add(solid), 'stinson-parade-handicraft'); scene.add(out);
  // after dark the market's windows light up
  DM.glass.emissive = new THREE.Color('#ffd9a0');
  const apply = minutes => { DM.glass.emissiveIntensity = (timeOfDayProfile(minutes).night || 0) * 0.8; };
  apply(getTimeOfDay()); onTimeOfDayChange(apply);

  const mid = (f, x, z) => ({ ...f.toMap(x, z) }), size = g => new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
  return { group: out, deck: mid(D, 21, -19), centre: mid(C, 21, -4), post: mid(post.f, 20, -7), height: size(deckModel).y, cars, palms, shelters, kerbs, lawn: on(LAWN, D), apron: on(APRON, D), island: isle, nose };
}
