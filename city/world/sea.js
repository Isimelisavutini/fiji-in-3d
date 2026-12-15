/*
  The sea round Viti Levu: Suva Harbour, Laucala Bay, Nadi Bay and the rest of the coast.
  A large flat plane just below the land. Multi-scale animated ripples and physical clearcoat
  reflections catch the Fiji sky, clouds, and tropical sun across Suva Harbour.
*/
import * as THREE from '../shared/three.js';

export function buildSea(scene, map) {
  const [x0, z0, x1, z1] = map.bounds, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const geo = new THREE.PlaneGeometry(400000, 400000);         // all round Viti Levu
  geo.rotateX(-Math.PI / 2);
  const material = new THREE.MeshPhysicalMaterial({
    color: '#1b6d8f',
    roughness: 0.13,
    metalness: 0.16,
    reflectivity: 0.95,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.35,
  });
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
          // four crossing wind-ripple trains for realistic harbour shimmer
          vec2 p = vSeaPos.xz;
          float nx = cos(p.x * 0.35 + uTime * 1.25) * 0.055 + cos((p.x + p.y) * 0.88 + uTime * 2.0) * 0.032 + sin(p.y * 0.21 - p.x * 0.13 + uTime * 0.8) * 0.045 + sin(p.x * 1.6 - p.y * 1.1 + uTime * 2.6) * 0.015;
          float nz = sin(p.y * 0.55 - uTime * 1.05) * 0.048 + cos((p.x - p.y) * 0.72 + uTime * 1.65) * 0.032 + cos(p.x * 0.17 + p.y * 0.19 + uTime * 0.6) * 0.045 + cos(p.y * 1.5 + p.x * 1.2 - uTime * 2.3) * 0.015;
          float fade = clamp(1.0 - length(vViewPosition) / 2600.0, 0.14, 1.0);   // calmer far away (no glitter at the horizon)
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
    tick(t) { uTime.value = t; material.color.setHSL(0.545, 0.64, 0.34 + Math.sin(t * 0.4) * 0.01); }
  };
}
