/*
  Sea cuts (heights.js addSeaCut): along a built sea wall, the terrain and any flat water laid on it
  are not drawn on the sea side, so the real sea (world/sea.js, y -0.6) meets the wall face. The same
  goes for everything inside the sea basin (heights.js setSeaBasin): the harbour and the creek mouth.
*/
import * as THREE from '../../shared/three.js';
import { terrain, MAX_SEA_CUTS, MAX_BASIN } from './heights.js';

// sea walls (heights.js addSeaCut): two vec4 per cut, the segment and its seaward reach
export const seaCuts = { value: Array.from({ length: MAX_SEA_CUTS * 2 }, () => new THREE.Vector4()) };
export const seaCutCount = { value: 0 };
// the sea basin: its ring, how many points, and its box (x0, z0, x1, z1) for a quick way out
const basin = { value: Array.from({ length: MAX_BASIN }, () => new THREE.Vector2()) }, basinCount = { value: 0 }, basinBox = { value: new THREE.Vector4() };
export function bindSeaCuts(shader) {
  Object.assign(shader.uniforms, { uSeaCuts: seaCuts, uSeaCutCount: seaCutCount, uBasin: basin, uBasinCount: basinCount, uBasinBox: basinBox });
}
function syncSeaCuts() {
  const cuts = terrain.seaCuts || [];
  cuts.forEach((c, i) => { seaCuts.value[i * 2].set(c.x0, c.z0, c.x1, c.z1); seaCuts.value[i * 2 + 1].set(c.reach, 0, 0, 0); });
  seaCutCount.value = cuts.length;
  const ring = terrain.seaBasin || [];
  ring.forEach((p, i) => basin.value[i].set(p.x, p.z));
  basinCount.value = ring.length;
  if (ring.length) { const xs = ring.map(p => p.x), zs = ring.map(p => p.z); basinBox.value.set(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)); }
}
terrain.onSeaCut = syncSeaCuts; syncSeaCuts();
export const SEA_CUT_UNIFORMS = `uniform vec4 uSeaCuts[${MAX_SEA_CUTS * 2}];\nuniform int uSeaCutCount;\nuniform vec2 uBasin[${MAX_BASIN}];\nuniform int uBasinCount;\nuniform vec4 uBasinBox;`;
// just off a built sea wall the real sea, not the shallow 30 m grid (or water laid on it), meets the wall face
export const seaCutTest = v => `
    for (int i = 0; i < ${MAX_SEA_CUTS}; i++) {
      if (i >= uSeaCutCount) break;
      vec4 c = uSeaCuts[i * 2]; vec2 a = c.xy, d = c.zw - c.xy, p = ${v}.xz - a;
      float L = length(d), along = dot(p, d) / L, seaward = (p.y * d.x - p.x * d.y) / L;   // inland normal is (d.y, -d.x)
      // a little past each end too, so no wedge is left where two stretches of wall meet at an angle
      if (along >= -15.0 && along <= L + 15.0 && seaward > 0.0 && seaward < uSeaCuts[i * 2 + 1].x) discard;
    }
    if (uBasinCount > 2 && ${v}.x > uBasinBox.x && ${v}.z > uBasinBox.y && ${v}.x < uBasinBox.z && ${v}.z < uBasinBox.w) {
      bool inBasin = false; vec2 q = ${v}.xz, from = uBasin[uBasinCount - 1];
      for (int i = 0; i < ${MAX_BASIN}; i++) {
        if (i >= uBasinCount) break;
        vec2 to = uBasin[i];
        if ((to.y > q.y) != (from.y > q.y) && q.x < (from.x - to.x) * (q.y - to.y) / (from.y - to.y) + to.x) inBasin = !inBasin;
        from = to;
      }
      if (inBasin) discard;
    }`;

/* hide a flat surface laid on the ground (harbour water, mud) where it lies seaward of a sea wall */
export function clipToSeaCuts(material, id) {
  const before = material.onBeforeCompile;                 // keep what the material already does (the rivers' ripple)
  material.customProgramCacheKey = () => id;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    bindSeaCuts(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCutPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvCutPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCutPos;\n' + SEA_CUT_UNIFORMS)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + seaCutTest('vCutPos'));
  };
  return material;
}
