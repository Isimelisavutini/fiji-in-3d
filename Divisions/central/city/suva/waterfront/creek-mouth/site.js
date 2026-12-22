/*
  The mouth of Nabukalou Creek round the Stinson Parade bridge, Suva: the water cut in (shore.js),
  its banks (banks.js), the rain trees on the harbour side and the coconut palms and parked cars on the
  Village 6 side, the wharf's white fence, the yellow skip and shade tree by the bus yard, and boats tied up
  at the wharf (boat.js). From the user's photos; the boats, cars and exact tree spots are estimates.
*/
import * as THREE from '../../../../../../city/shared/three.js';
import { batch } from '../../../../../../city/graphics/batch.js';
import { rng } from '../../../../../../city/shared/rng.js';
import { terrain, setSeaBasin } from '../../../../../../city/world/terrain/heights.js';
import { drape } from '../../../../../../city/world/terrain/drape.js';
import { TREES } from '../../../../../../city/trees/index.js';
import { VEHICLES } from '../../../../../../city/vehicles/index.js';
import { LENGTH, spot } from '../../bridges/unnamed-crossing-way-275127659/path.js';
import { BANKS, RING } from './shore.js';
import { buildBanks, along } from './banks.js';
import * as BOAT from './boat.js';
import { sheetFence } from '../kings-wharf/parts/fences.js';

const SEA = -0.6, bank = id => BANKS.find(b => b.id === id).P;
/* `back` metres inland of a bank, t of the way along it */
const inland = (id, t, back) => { const st = along(bank(id), 1), q = st[Math.round(t * (st.length - 1))]; return { x: q.x - q.nx * back, z: q.z - q.nz * back, yaw: Math.atan2(q.nx, q.nz) }; };
const LOT = [[0.08, 5.5], [0.34, 5.5], [0.3, 17], [0.08, 17]];           // the parking behind the palms: [along the bank, inland]

export function markCreekMouth(map) {
  const pad = (id, back) => { const st = along(bank(id), 6); return st.concat(st.map(q => ({ x: q.x - q.nx * back, z: q.z - q.nz * back })).reverse()).map(({ x, z }) => ({ x, z })); };
  (map.keepOut ||= []).push(RING, pad('stinson-parade', 9), pad('village-6', 19), pad('bus-yard', 10), pad('wharf', 12));
  return RING;
}

export function buildCreekMouth(scene) {
  setSeaBasin(RING);
  const root = new THREE.Group(), banks = buildBanks(root), r = rng(14), byId = Object.fromEntries(TREES.map(t => [t.meta.id, t]));
  const std = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const put = (g, p, yaw = 0, y = 0) => { g.position.set(p.x, terrain.ground(p.x, p.z) + y, p.z); g.rotation.y = yaw; root.add(g); return g; };
  let trees = 0, cars = 0;
  const tree = (id, p, scale) => { put(byId[id].build({ seed: 210 + trees, scale }), p, trees * 2.1); trees++; };

  for (const [t, s] of [[0.2, 0.62], [0.52, 0.7], [0.82, 0.66]]) tree('rain-tree', inland('stinson-parade', t, 1.9), s);
  for (const t of [0.07, 0.16, 0.24, 0.33, 0.45, 0.55, 0.64]) tree('coconut-palm', inland('village-6', t, 1.6 + r() * 1.4), 0.75 + r() * 0.35);
  for (const [t, back] of [[0.78, 4.5], [0.92, 3.5]]) tree('rain-tree', inland('village-6', t, back), 0.75);
  tree('rain-tree', spot(LENGTH + 9, 15.5), 0.55);

  // the car park behind the palms
  const corner = LOT.map(([t, back]) => inland('village-6', t, back)), lot = new THREE.BufferGeometry(), pos = [];
  for (const k of [0, 1, 2, 0, 2, 3]) pos.push(corner[k].x, 0.05, corner[k].z);
  lot.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lot.computeVertexNormals();
  const ground = new THREE.Mesh(drape(lot), std('#77756f', 0.97, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); ground.receiveShadow = true; root.add(ground);
  const kinds = VEHICLES.filter(v => ['hatchback', 'taxi-sedan', 'suv-white', 'minivan'].includes(v.meta.id));
  for (let i = 0; i < 14; i++) {                    // two rows, nose to the creek
    if (i % 7 === 5) continue;
    const p = inland('village-6', 0.1 + (i % 7) * 0.034, i < 7 ? 8.3 : 14.4), v = kinds[(i * 3 + 1) % kinds.length], c = new THREE.Group(), m = v.build({ seed: 700 + i });
    m.scale.setScalar(Math.min(1, 4.5 / v.meta.length)); c.add(m); put(c, p, p.yaw, 0.06); cars++;
  }

  // the wharf's white corrugated fence, along the harbour side of the approach
  sheetFence(root, Array.from({ length: 13 }, (_, i) => spot(LENGTH + 2 + i * 3, -11)), { white: std('#e4e4de', 0.75), blue: std('#2a62a8', 0.7) });

  // the yellow skip by the bus yard
  const skip = put(new THREE.Group(), spot(LENGTH + 5.5, 11.5), 0.2), yellow = std('#e2b01f', 0.7);
  for (const [w, h, d, x, y, z] of [[3.4, 0.1, 1.7, 0, 0.15, 0], [3.8, 1.1, 0.08, 0, 0.75, 0.85], [3.8, 1.1, 0.08, 0, 0.75, -0.85], [0.08, 1.1, 1.7, 1.86, 0.75, 0], [0.08, 1.1, 1.7, -1.86, 0.75, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), yellow); b.position.set(x, y, z); b.castShadow = true; skip.add(b); }

  // boats: alongside the wharf (off the face by half their beam), and a small one up the creek by the fish market
  const fleet = [
    { at: ['wharf', 0.13], length: 13, hull: '#d8d2c0', trim: '#b9892f' }, { at: ['wharf', 0.235], length: 17, trim: '#8fa8b8' },
    { at: ['wharf', 0.38], length: 25, trim: '#2f5fa8' }, { at: ['wharf', 0.57], length: 28, trim: '#b23a34' }, { at: ['wharf', 0.235], out: 5.2, length: 11, hull: '#d9571e', trim: '#d9571e', house: '#c9a56a' },
    { at: ['fish-market', 0.12], length: 6.5, kind: 'open', trim: '#2f7fb0' }, { at: ['fish-market', 0.5], length: 6, kind: 'open', trim: '#c23b2e' },
  ];
  fleet.forEach(({ at: [id, t], out = 0, ...boat }, i) => {
    const q = inland(id, t, -(boat.length * 0.15 + 0.6 + out)), g = BOAT.build(boat);
    g.position.set(q.x, SEA, q.z); g.rotation.y = q.yaw + (i % 2 ? Math.PI / 2 : -Math.PI / 2); root.add(g);
  });

  const out = batch(root, 'nabukalou-creek-mouth'); scene.add(out);
  return { group: out, ...banks, trees, cars, boats: fleet.length };
}

/* listed in waterfront/index.js */
export default Object.freeze({ id: 'creek-mouth', status: 'built', stretch: 'Nabukalou Creek mouth, Stinson Parade bridge to Scott Street' });
