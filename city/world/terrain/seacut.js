/*
  Sea cuts (heights.js addSeaCut): along a built sea wall, the terrain and any flat water laid on it
  are not drawn on the sea side, so the real sea (world/sea.js, y -0.6) meets the wall face.
*/
import * as THREE from '../../shared/three.js';
import { terrain, MAX_SEA_CUTS } from './heights.js';

// sea walls (heights.js addSeaCut): two vec4 per cut, the segment and its seaward reach
export const seaCuts = { value: Array.from({ length: MAX_SEA_CUTS * 2 }, () => new THREE.Vector4()) };
export const seaCutCount = { value: 0 };
function syncSeaCuts() {
  const cuts = terrain.seaCuts || [];
  cuts.forEach((c, i) => { seaCuts.value[i * 2].set(c.x0, c.z0, c.x1, c.z1); seaCuts.value[i * 2 + 1].set(c.reach, 0, 0, 0); });
  seaCutCount.value = cuts.length;
}
terrain.onSeaCut = syncSeaCuts; syncSeaCuts();
export const SEA_CUT_UNIFORMS = `uniform vec4 uSeaCuts[${MAX_SEA_CUTS * 2}];\nuniform int uSeaCutCount;`;
// just off a built sea wall the real sea, not the shallow 30 m grid (or water laid on it), meets the wall face
export const seaCutTest = v => `
    for (int i = 0; i < ${MAX_SEA_CUTS}; i++) {
      if (i >= uSeaCutCount) break;
      vec4 c = uSeaCuts[i * 2]; vec2 a = c.xy, d = c.zw - c.xy, p = ${v}.xz - a;
      float L = length(d), along = dot(p, d) / L, seaward = (p.y * d.x - p.x * d.y) / L;   // inland normal is (d.y, -d.x)
      // a little past each end too, so no wedge is left where two stretches of wall meet at an angle
      if (along >= -15.0 && along <= L + 15.0 && seaward > 0.0 && seaward < uSeaCuts[i * 2 + 1].x) discard;
    }`;

/* hide a flat surface laid on the ground (harbour water, mud) where it lies seaward of a sea wall */
export function clipToSeaCuts(material, id) {
  material.customProgramCacheKey = () => id;
  material.onBeforeCompile = shader => {
    shader.uniforms.uSeaCuts = seaCuts; shader.uniforms.uSeaCutCount = seaCutCount;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCutPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvCutPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCutPos;\n' + SEA_CUT_UNIFORMS)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + seaCutTest('vCutPos'));
  };
  return material;
}
