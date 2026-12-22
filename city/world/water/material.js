/*
  Materials for inland water and the shore line. Rivers and lakes are a little greener and darker
  than the open sea (silt and shade), with the same soft moving ripple in the lighting; the shore
  line is pale broken surf. All of them sit just above the ground and are pulled forward in depth,
  so they never flicker against the hills under them; roads (drawn higher) stay on top at bridges.
*/
import * as THREE from '../../shared/three.js';
import { clipToSeaCuts } from '../terrain/seacut.js';

export const uTime = { value: 0 };

function ripple(material, id) {
  material.customProgramCacheKey = () => id;
  material.onBeforeCompile = shader => {
    shader.uniforms.uTime = uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWaterPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWaterPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vWaterPos;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec2 p = vWaterPos.xz;
          float nx = cos(p.x * 0.6 + uTime * 1.4) * 0.05 + sin((p.x + p.y) * 1.1 + uTime * 2.0) * 0.03;
          float nz = sin(p.y * 0.7 - uTime * 1.2) * 0.05 + cos((p.x - p.y) * 0.9 + uTime * 1.6) * 0.03;
          float fade = clamp(1.0 - length(vViewPosition) / 1500.0, 0.1, 1.0);
          normal = normalize(normal + (viewMatrix * vec4(nx * fade, 0.0, nz * fade, 0.0)).xyz);
        }`);
  };
  return material;
}

// both sides: at a tight bend a strip can fold over itself, and the folded piece faces down
const flat = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, side: THREE.DoubleSide };
export const riverMaterial = ripple(new THREE.MeshStandardMaterial({ color: '#2f7f95', roughness: 0.22, metalness: 0.1, ...flat }), 'water-river');
export const lakeMaterial = ripple(new THREE.MeshStandardMaterial({ color: '#2c7d9c', roughness: 0.2, metalness: 0.1, ...flat }), 'water-lake');
// where the harbour or a creek mouth is cut into the land (terrain/seacut.js) the real sea is drawn, not these
export const surfMaterial = new THREE.MeshStandardMaterial({ color: '#e4efe9', roughness: 0.6, transparent: true, opacity: 0.75, depthWrite: false, ...flat });
clipToSeaCuts(riverMaterial, 'water-river'); clipToSeaCuts(surfMaterial, 'water-surf');
