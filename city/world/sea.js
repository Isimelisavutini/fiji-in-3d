/*
  The sea round Viti Levu: Suva Harbour, Laucala Bay, Nadi Bay and the rest of the coast.
  A large flat plane just below the land, with a slow shimmer. Reef flats come from the map (ground.js).
*/
import * as THREE from '../shared/three.js';

export function buildSea(scene, map) {
  const [x0, z0, x1, z1] = map.bounds, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const geo = new THREE.PlaneGeometry(400000, 400000);         // all round Viti Levu geo.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#1f7fa5', roughness: 0.25, metalness: 0.1 }));
  sea.position.set(cx, -0.6, cz); sea.receiveShadow = true; sea.name = 'sea';
  scene.add(sea);
  return {
    mesh: sea,
    tick(t) { sea.material.color.setHSL(0.55, 0.62, 0.38 + Math.sin(t * 0.4) * 0.01); }
  };
}
