/*
  The countryside along the highways between the towns (Queens Road to Navua, the King's Highway to
  Nausori). Only the roads are mapped here, so the land is drawn as a broad green band either side
  of the highway, with coconut palms, mango and rain trees dotted along it. The real coastline and
  villages along the way are not modelled yet.
*/
import * as THREE from '../shared/three.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { TREES } from '../trees/index.js';
import { batch } from '../graphics/batch.js';
import { rng } from '../shared/rng.js';
import { terrain } from './terrain/heights.js';

const HALF = 260;                              // metres of land either side of the road
const BY_ID = Object.fromEntries(TREES.map(t => [t.meta.id, t]));
const MIX = ['coconut-palm', 'coconut-palm', 'mango', 'rain-tree', 'breadfruit', 'african-tulip'];

export function buildCountryside(scene, roads, { seed = 3 } = {}) {
  const group = new THREE.Group(); group.name = 'countryside';
  const geos = [], r = rng(seed), trees = new THREE.Group();
  for (const road of roads.network) {
    const P = road.P;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.5) continue;
      const g = new THREE.PlaneGeometry(HALF * 2, L + 40); g.rotateX(-Math.PI / 2); g.deleteAttribute('uv');
      g.rotateY(Math.atan2(b.x - a.x, b.z - a.z)); g.translate((a.x + b.x) / 2, -0.12, (a.z + b.z) / 2);
      geos.push(g);
      // a few trees along the verge, well off the road
      const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
      for (let t = r() * 140; t < L; t += 110 + r() * 80) for (const s of [-1, 1]) {
        if (r() < 0.35) continue;
        const off = road.width / 2 + 12 + r() * 120, x = a.x + ux * t - uz * off * s, z = a.z + uz * t + ux * off * s;
        const m = BY_ID[MIX[Math.floor(r() * MIX.length)]]; if (!m) continue;
        const tree = m.build({ seed: 1 + Math.floor(r() * 1e6) }); tree.position.set(x, terrain.ground(x, z), z); tree.rotation.y = r() * 6.28; trees.add(tree);
      }
    }
  }
  // with the island's terrain loaded the hills are the land; the band is only the flat fallback
  if (geos.length && !terrain.index) {
    const land = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ color: '#7fa45a', roughness: 1 }));
    land.receiveShadow = true; land.name = 'countryside-land'; group.add(land);
  }
  if (trees.children.length) group.add(batch(trees, 'countryside-trees'));
  scene.add(group);
  return group;
}
