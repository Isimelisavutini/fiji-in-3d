/*
  The flood layer: heavy rain fills the low ground near the camera with see-through floodwater,
  on the real ground heights (terrain/heights.js). Nothing else is coloured; the water is the
  picture. Off until it is switched on in the Flooding panel (ui.js).
    grid.js      the fill and the currents, worked out on a 6 km square of 25 m cells
    rain.js      rain falling round the camera, heavier with the rainfall
    currents.js  small arrows drifting with the current on the water
  The water is one flat sheet at the flood level, cut to the wet cells by a mask texture; the
  ground hides it wherever the ground is higher, so streets, yards and fields go under first where
  they are lowest. The square is worked out again when the rain changes or the camera moves more
  than 1.5 km from its middle.
  An illustration for planning talks, not an official flood forecast.
*/
import * as THREE from '../../shared/three.js';
import { terrain } from '../terrain/heights.js';
import { loadWater } from '../water/load.js';
import { sampleGround, seedCells, baseLevel, fill, currents, edgeMask, riseFor } from './grid.js';
import { createRain } from './rain.js';
import { createCurrents } from './currents.js';

export const SIZE = 6000, CELL = 25, N = SIZE / CELL;     // the square worked out round the camera
const MOVE = 1500;                                          // metres the camera can move before it is worked out again

export function createFlood(scene, waterBase) {
  const group = new THREE.Group(); group.name = 'flood'; group.visible = false; scene.add(group);

  const maskData = new Uint8Array(N * N);
  const mask = new THREE.DataTexture(maskData, N, N, THREE.RedFormat, THREE.UnsignedByteType);
  mask.magFilter = THREE.LinearFilter; mask.minFilter = THREE.LinearFilter; mask.needsUpdate = true;
  const uTime = { value: 0 };
  const material = new THREE.MeshStandardMaterial({
    color: '#5a7f8c', roughness: 0.15, metalness: 0.08, transparent: true, opacity: 0.8,   // murky floodwater, still clearly water
    alphaMap: mask, alphaTest: 0.35, depthWrite: false, side: THREE.DoubleSide
  });
  // the alpha map is read from the green channel; ours is one red channel, so read red instead,
  // and give the surface a slow moving ripple like the rivers
  material.customProgramCacheKey = () => 'flood-water';
  material.onBeforeCompile = shader => {
    shader.uniforms.uTime = uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFloodPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvFloodPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vFloodPos;')
      .replace('#include <alphamap_fragment>', 'diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).r;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec2 p = vFloodPos.xz;
          float nx = cos(p.x * 0.5 + uTime * 1.1) * 0.05 + sin((p.x + p.y) * 0.9 + uTime * 1.7) * 0.03;
          float nz = sin(p.y * 0.6 - uTime * 1.0) * 0.05 + cos((p.x - p.y) * 0.8 + uTime * 1.3) * 0.03;
          float fade = clamp(1.0 - length(vViewPosition) / 900.0, 0.0, 1.0);   // calm far off, so it does not shimmer
          normal = normalize(normal + (viewMatrix * vec4(nx * fade, 0.0, nz * fade, 0.0)).xyz);
        }`);
  };
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2), material);
  sheet.name = 'flood-water'; sheet.renderOrder = 2;
  // plane UVs run +z downwards after the rotation; flip so mask row j sits at z0 + j * CELL
  const uv = sheet.geometry.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - uv.getY(k));
  group.add(sheet);

  const rain = createRain(scene);
  const arrows = createCurrents(group);

  let lines = null;
  const ready = loadWater(waterBase)
    .then(w => { lines = [...w.lines.map(l => l.P), ...w.bodies.map(b => b.P)]; })
    .catch(e => { console.warn('flood: rivers not loaded, flooding from the sea only', e); lines = []; });

  const state = { on: false, rainMm: 0, showCurrents: true, centre: null, level: 0, base: 0, wetKm2: 0, busy: false, dirty: true, listeners: [] };
  let grid = null;

  async function work(target) {
    state.busy = true; state.dirty = false;
    const cx = Math.round(target.x / CELL) * CELL, cz = Math.round(target.z / CELL) * CELL;
    const x0 = cx - SIZE / 2, z0 = cz - SIZE / 2;
    try {
      await ready;
      if (terrain.index) await terrain.ensure([x0, z0, x0 + SIZE, z0 + SIZE], 0);
      const h = sampleGround(terrain.heightAt, x0, z0, CELL, N);
      const seeds = seedCells(lines, x0, z0, CELL, N);
      const base = baseLevel(h, seeds, N) ?? 0;
      const level = base + riseFor(state.rainMm);
      const { wet, depth, count } = fill(h, seeds, N, level);
      const flow = currents(h, wet, depth, N, CELL);
      maskData.set(edgeMask(wet, N)); mask.needsUpdate = true;
      sheet.position.set(cx, level, cz);
      grid = { x0, z0, wet, depth, ...flow };
      arrows.setField(grid, N, CELL, level);
      Object.assign(state, { centre: { x: cx, z: cz }, level, base, wetKm2: count * CELL * CELL / 1e6 });
      for (const f of state.listeners) f(state);
    } catch (e) { console.warn('flood', e); }
    state.busy = false;
  }

  return {
    group, state,
    onChange(f) { state.listeners.push(f); },
    setOn(on) { state.on = on; group.visible = on; state.dirty = true; if (!on) rain.set(0); },
    setRain(mm) { state.rainMm = mm; state.dirty = true; },
    setCurrents(on) { state.showCurrents = on; },
    /* every frame: keep the square near the camera and move the rain and the arrows */
    update(dt, t, camera, target) {
      uTime.value = t;
      if (!state.on) return;
      rain.set(state.rainMm); rain.update(dt, camera);
      const moved = !state.centre || Math.hypot(target.x - state.centre.x, target.z - state.centre.z) > MOVE;
      if ((state.dirty || moved) && !state.busy) work(target);
      sheet.visible = state.rainMm > 0;
      arrows.mesh.visible = state.showCurrents && sheet.visible;
      if (arrows.mesh.visible) arrows.update(dt);
    },
    /* metres of water at a point, for a later tap-to-read (0 where dry or outside the square) */
    depthAt(x, z) {
      if (!grid || !state.on) return 0;
      const i = Math.floor((x - grid.x0) / CELL), j = Math.floor((z - grid.z0) / CELL);
      if (i < 0 || j < 0 || i >= N || j >= N) return 0;
      return grid.wet[j * N + i] ? grid.depth[j * N + i] : 0;
    }
  };
}
