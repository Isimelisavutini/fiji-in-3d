/*
  The sea round Viti Levu: Suva Harbour, Laucala Bay, Nadi Bay and the rest of the coast.
  A large flat plane just below the land. Small moving ripples are drawn in the shader (the plane
  itself stays flat and cheap), so the water catches the sun with a soft shimmer, brighter at a
  low angle. Reef flats come from the map (ground.js).
*/
import * as THREE from '../shared/three.js';

export function buildSea(scene, map) {
  const [x0, z0, x1, z1] = map.bounds, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const geo = new THREE.PlaneGeometry(400000, 400000);         // all round Viti Levu
  geo.rotateX(-Math.PI / 2);
  const material = new THREE.MeshStandardMaterial({ color: '#1f7fa5', roughness: 0.18, metalness: 0.15 });
  const uTime = { value: 0 };
  material.onBeforeCompile = shader => {
    shader.uniforms.uTime = uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSeaPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSeaPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vSeaPos;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          // three crossing ripple trains, tilting the surface normal a little
          vec2 p = vSeaPos.xz;
          float nx = cos(p.x * 0.35 + uTime * 1.3) * 0.06 + cos((p.x + p.y) * 0.9 + uTime * 2.1) * 0.035 + sin(p.y * 0.21 - p.x * 0.13 + uTime * 0.8) * 0.05;
          float nz = sin(p.y * 0.55 - uTime * 1.1) * 0.05 + cos((p.x - p.y) * 0.7 + uTime * 1.7) * 0.035 + cos(p.x * 0.17 + p.y * 0.19 + uTime * 0.6) * 0.05;
          float fade = clamp(1.0 - length(vViewPosition) / 2500.0, 0.15, 1.0);   // calmer far away (no glitter at the horizon)
          normal = normalize(normal + (viewMatrix * vec4(nx * fade, 0.0, nz * fade, 0.0)).xyz);
        }`);
  };
  const sea = new THREE.Mesh(geo, material);
  sea.position.set(cx, -0.6, cz); sea.receiveShadow = true; sea.name = 'sea';
  // drawn first and without writing depth, so the land and everything on it always cover it (the
  // plane is so large that its depth is unreliable close to the camera)
  material.depthWrite = false; sea.renderOrder = -1;
  scene.add(sea);
  return {
    mesh: sea,
    addShoreSurface([x0, z0, x1, z1]) {
      const geometry = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
      geometry.rotateX(-Math.PI / 2);
      const water = new THREE.Mesh(geometry, material);
      water.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
      water.renderOrder = -0.9;
      water.receiveShadow = true;
      water.name = 'denarau-sea-level';
      scene.add(water);
    },
    tick(t) { uTime.value = t; material.color.setHSL(0.55, 0.62, 0.38 + Math.sin(t * 0.4) * 0.01); }
  };
}
