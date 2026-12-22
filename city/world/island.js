/*
  Viti Levu: the island's real outline (from OpenStreetMap, simplified to about 25 m), drawn as one
  flat sheet of green countryside just under the towns, so the land between Suva, Navua, Sigatoka,
  Nadi, Lautoka, Ba, Tavua, Rakiraki, Korovou and Nausori is land. The hills are not modelled yet.
*/
import * as THREE from '../shared/three.js';
import { clipToSeaCuts } from './terrain/seacut.js';
import { points } from '../map/projection.js';

export function buildIsland(scene, island) {
  const geos = island.land.map(r => {
    const s = new THREE.Shape(points(r).map(p => new THREE.Vector2(p.x, -p.z)));
    const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); g.translate(0, -0.2, 0); g.deleteAttribute('uv');
    return g;
  });
  const group = new THREE.Group(); group.name = 'viti-levu';
  const material = clipToSeaCuts(new THREE.MeshStandardMaterial({ color: '#86a55c', roughness: 1 }), 'island-sea-cut');   // no sheet under water cut into the land
  for (const g of geos) { const m = new THREE.Mesh(g, material); m.receiveShadow = true; group.add(m); }
  scene.add(group);
  return group;
}
