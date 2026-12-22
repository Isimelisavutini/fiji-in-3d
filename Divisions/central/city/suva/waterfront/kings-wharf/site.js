/*
  The Port of Suva at King's Wharf, north of the Stinson Parade bridge: the long wharf shed, the south
  gate, the customs shed on Harris Road, the green terminal canopies, two harbour cranes, ships, the
  container and car yards, the wire fence, and Harris Road's street lights and market tents. From the
  user's 11 photos (Dec 2026). Buildings stand on their OpenStreetMap outlines (frames.js); what is
  parked, stacked or moored where, and all heights, are estimates.
*/
import * as THREE from '../../../../../../city/shared/three.js';
import { batch } from '../../../../../../city/shared/batch.js';
import { inside, slab, offsetOutline } from '../../../../../../city/shared/outline.js';
import { points } from '../../../../../../city/map/projection.js';
import { roadWidth, PATHS } from '../../../../../../city/map/road-width.js';
import { terrain } from '../../../../../../city/world/terrain/heights.js';
import { drape, groundRange } from '../../../../../../city/world/terrain/drape.js';
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../city/world/time-of-day.js';
import { VEHICLES } from '../../../../../../city/vehicles/index.js';
import { lightPole } from '../../bridges/unnamed-crossing-way-275127659/parts/street-furniture.js';
import { build as buildBoat } from '../creek-mouth/boat.js';
import { SHED, CUSTOMS, QUAY, LOTS, SMALL } from './frames.js';
import { paints, block } from './parts/kit.js';
import { buildShed, WIDE, DEEP } from './parts/wharf-shed.js';
import { buildGate, DRIVE } from './parts/south-gate.js';
import { buildCustoms } from './parts/customs-shed.js';
import { buildCrane } from './parts/harbour-crane.js';
import { buildShip } from './parts/survey-ship.js';
import { buildYard } from './parts/yard.js';
import { wireFence } from './parts/fences.js';

const SEA = -0.6, on = (f, P) => P.map(([x, z]) => f.toMap(x, z));
const PAVED = on(QUAY, [[2, 7.5], [470, 7.5], [470, 94], [150, 94], [146, 84], [62, 84], [40, 92], [16, 100], [2, 60]]);      // the yard's hard ground
const VERGE = on(CUSTOMS, [[-16, 1], [-16, 6.6], [120, 8], [120, 1]]), LAWN = on(SHED, [[-9.5, 0.4], [9.4, 0.4], [9, 4.5], [2, 7.5], [-6, 9.5], [-10, 8]]);

export function markKingsWharf(map) {
  const ix = {};
  for (const [k, lot] of Object.entries(LOTS)) {
    const i = map.buildings.findIndex(b => inside(points(b.p), lot.in.x, lot.in.z)); if (i < 0) return null;
    map.buildings[i].v = lot.id; ix[k] = i;
  }
  ix.small = SMALL.map(p => map.buildings.findIndex(b => inside(points(b.p), p.x, p.z))).filter(i => i >= 0);
  for (const i of ix.small) map.buildings[i].v = 'suva-port-store';
  (map.keepOut ||= []).push(PAVED, on(QUAY, [[-12, -4], [470, -4], [470, 9], [-12, 9]]), VERGE, on(SHED, [[-20, -DEEP - 4], [32, -DEEP - 4], [32, 9], [-20, 9]]), on(CUSTOMS, [[-22, -26], [96, -26], [96, 9], [-22, 9]]));
  return ix;
}

/* flat ground with this outline, y above the terrain */
function sheet(P, y, m) {
  const pos = [];
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p.x, p.z)), [])) {
    const a = P[i], b = P[j], c = P[k], up = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z) > 0;
    for (const p of up ? [a, b, c] : [a, c, b]) pos.push(p.x, y, p.z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return new THREE.Mesh(drape(g), m);
}

export function buildKingsWharf(scene, map) {
  const lot = id => map.buildings.find(b => b.v === id); if (!lot(LOTS.shed.id)) return null;
  const M = paints(), root = new THREE.Group(), glow = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffd890', emissiveIntensity: 0.1 });
  const lanes = map.roads.filter(r => !PATHS.has(r.t)).map(r => ({ P: points(r.p), half: roadWidth(r) / 2 })).filter(r => r.P.some(p => p.x < -980 && p.x > -1330 && p.z > -1000 && p.z < -380));
  const walls = map.buildings.map(b => points(b.p)).filter(P => P[0].x < -980 && P[0].x > -1330 && P[0].z > -1000 && P[0].z < -380);
  const gap = p => Math.min(...lanes.map(({ P, half }) => P.reduce((d, a, k) => { const b = P[k + 1]; if (!b) return d; const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.min(d, Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z)); }, Infinity) - half));
  const clear = (p, r) => gap(p) > r && !walls.some(P => inside(offsetOutline(P, r), p.x, p.z));
  const stand = (f, model, corners) => { model.position.set(f.o.x, groundRange(corners)[1] + 0.05, f.o.z); model.rotation.y = f.yaw; root.add(model); return model; };
  const put = (g, p, yaw = 0, y = 0) => { g.position.set(p.x, terrain.ground(p.x, p.z) + y, p.z); g.rotation.y = yaw; root.add(g); return g; };

  // ---- the buildings ----
  stand(SHED, buildShed(M), on(SHED, [[-WIDE / 2, 0], [WIDE / 2, 0], [WIDE / 2, -DEEP], [-WIDE / 2, -DEEP], [0, -45]]));
  stand(SHED, buildGate(M), on(SHED, [[DRIVE.x0, DRIVE.front], [DRIVE.x1, DRIVE.front], [DRIVE.x1, DRIVE.back]]));
  stand(CUSTOMS, buildCustoms(M), on(CUSTOMS, [[-18, -2], [40, 0], [91, 0], [91, -19], [40, -23]]));
  for (const b of map.buildings) if (b.v === 'suva-port-store') { const P = points(b.p), y = groundRange(P)[1]; slab(root, P, y - 2, 5, M.wall); slab(root, offsetOutline(P, 0.3), y + 3, 0.18, M.blue); }
  for (const [x0, x1] of [[75.6, 124], [133, 164]]) {                     // the terminal's two green canopies
    const g = new THREE.Group(); for (let x = x0 + 1; x <= x1; x += (x1 - x0 - 2) / 8) for (const z of [21, 28.5, 36]) block(g, x - 0.12, x + 0.12, -1, 4, z - 0.12, z + 0.12, M.white);
    block(g, x0, x1, 4, 4.5, 20, 37, M.green); block(g, x0 + 2.5, x1 - 2.5, 4.5, 5.1, 22.5, 34.5, M.green); block(g, x0 - 0.05, x1 + 0.05, 4.05, 4.2, 19.95, 37.05, M.white);
    stand(QUAY, g, on(QUAY, [[x0, 20], [x1, 20], [x1, 37], [x0, 37]]));
  }

  // ---- the ground ----
  root.add(sheet(PAVED, 0.03, M.tarmac), sheet(VERGE, 0.04, M.grass), sheet(LAWN, 0.05, M.grass), sheet(on(SHED, [[WIDE / 2, 1], [24, -12], [24, -28], [WIDE / 2, -28]]), 0.035, M.tarmac));

  // ---- cranes, ships and the yard ----
  const cranes = [[215, 8, { boom: 44, lift: 1.2 }, 1.9], [318, 8, { boom: 36, lift: 0.95, tower: 15 }, 0.8]];
  for (const [x, z, how, turn] of cranes) put(buildCrane(M, how), QUAY.toMap(x, z), QUAY.yaw + turn);
  const ship = buildShip(M), berth = QUAY.toMap(112, -11.5); ship.position.set(berth.x, SEA, berth.z); ship.rotation.y = QUAY.yaw + Math.PI / 2; root.add(ship);
  const boat = buildBoat({ length: 38, trim: '#2f3a3f', hull: '#e8e9e4' }), side = SHED.toMap(-36, -92); boat.position.set(side.x, SEA, side.z);
  const yard = buildYard(QUAY, clear); scene.add(yard.group);

  // ---- the wire fence, from the gate round the gatehouses and up Harris Road ----
  const fence = wireFence(root, [...on(SHED, [[23, -28.5], [24.6, -19.2], [32.5, -18.6]]), ...on(CUSTOMS, [[-12, 5.4], [30, 5.6], [120, 6.2]])], M);
  for (const x of [-7, 9]) { const g = put(new THREE.Group(), CUSTOMS.toMap(x, 5.62), CUSTOMS.yaw); block(g, -1, 1, 1, 1.9, 0, 0.05, x < 0 ? M.red : M.blue); block(g, -0.8, 0.8, 1.12, 1.45, 0.05, 0.07, M.white); }

  // ---- Harris Road: lights on the market side, the rail posts, and the traders' tents behind ----
  let lights = 0, tents = 0;
  for (let x = -8; x < 240; x += 34) { const p = CUSTOMS.toMap(x, 23.6 + x * 0.022); if (gap(p) < 0.4) continue; put(lightPole(new THREE.Group(), -1, glow), p, CUSTOMS.yaw - Math.PI / 2); lights++; }
  for (const [x, z, c] of [[-4, 31, 'yellow'], [3.5, 31.5, 'red'], [11, 32, 'yellow'], [18.5, 32.5, 'red']]) {
    const p = CUSTOMS.toMap(x, z); if (!clear(p, 3.4)) continue;
    const g = put(new THREE.Group(), p, CUSTOMS.yaw), top = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.7, 4), M[c]); top.rotation.y = Math.PI / 4; top.position.y = 3.35; top.castShadow = true; g.add(top); tents++;
    for (const sx of [-2.9, 2.9]) for (const sz of [-2.9, 2.9]) block(g, sx - 0.05, sx + 0.05, 0, 2.6, sz - 0.05, sz + 0.05, M.steel);
    for (const z0 of [-1.6, 0.9]) block(g, -2.3, 2.3, 0, 0.85, z0, z0 + 0.8, M.wallDark);
  }

  // a few cars standing on the wharf beside the shed
  const kinds = VEHICLES.filter(v => ['hatchback', 'minivan', 'double-cab-ute'].includes(v.meta.id)); let parked = 0;
  for (let i = 0; i < 9; i++) { const p = SHED.toMap(-WIDE / 2 - 3.2, -24 - i * 6.8); if (i % 4 === 3 || !clear(p, 1.6)) continue; const v = kinds[i % kinds.length], g = new THREE.Group(), c = v.build({ seed: 810 + i }); c.scale.setScalar(Math.min(1, 4.6 / v.meta.length)); g.add(c); put(g, p, SHED.yaw + Math.PI / 2, 0.04); parked++; }
  boat.rotation.y = SHED.yaw + Math.PI; root.add(boat);

  const out = batch(root, 'port-of-suva'); scene.add(out);
  for (const m of out.children) if ([M.wire, M.tarmac, M.grass].includes(m.material)) m.castShadow = false;
  const apply = minutes => { glow.emissiveIntensity = 0.1 + (timeOfDayProfile(minutes).night || 0) * 2.8; };
  apply(getTimeOfDay()); onTimeOfDayChange(apply);
  return { group: out, gate: SHED.toMap((DRIVE.x0 + DRIVE.x1) / 2, DRIVE.front), shed: SHED.toMap(0, -45), customs: CUSTOMS.toMap(40, -11), cars: yard.cars, containers: yard.containers, spots: yard.spots, yard: yard.group, fence, lights, tents, cranes: cranes.length, parked, gap };
}

/* listed in waterfront/index.js */
export default Object.freeze({ id: 'kings-wharf', status: 'built', stretch: 'Port of Suva, from the wharf shed to the container yard' });
