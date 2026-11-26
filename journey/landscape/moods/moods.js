/* Light and mood: the sun, sky light and haze, and the three era moods blended along the journey (implementation guide, section 5). */
import * as THREE from '../vendor/three.module.min.js';
import { sm } from '../../route/route.js';

export function buildLights(scene, small) {
  /* ---------- lights ---------- */
  const sun = new THREE.DirectionalLight('#fff2d6', 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { near: 5, far: 600, left: -110, right: 110, top: 110, bottom: -110 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.4;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#8ec5fc', '#2c4a2e', 0.85);
  scene.add(hemi);
  scene.fog = new THREE.FogExp2('#b9d7ea', 0.0004);
  return { sun, hemi };
}

export function makeMoods({ renderer, scene, sun, hemi, water, sky }) {
  /* ---------- era moods (implementation guide, section 5) ---------- */
  const ERA = [
    { sunCol: '#ffbe76', sunI: 1.9, sunDir: [0.85, 0.22, 0.05], fog: '#e6c9a8', fogD: 0.00045, top: '#7d9cc0', hemiI: 0.7, exp: 1.0 },
    { sunCol: '#fff1d0', sunI: 2.3, sunDir: [0.35, 0.72, 0.35], fog: '#b9d7ea', fogD: 0.00034, top: '#3f86c8', hemiI: 0.85, exp: 1.05 },
    { sunCol: '#ffe3b8', sunI: 2.6, sunDir: [-0.80, 0.30, -0.25], fog: '#f0d2b0', fogD: 0.0003, top: '#4c87c2', hemiI: 0.9, exp: 1.1 }
  ].map(e => ({ ...e, sunCol: new THREE.Color(e.sunCol), fog: new THREE.Color(e.fog), top: new THREE.Color(e.top), sunDir: new THREE.Vector3(...e.sunDir).normalize() }));
  const mix = { sunCol: new THREE.Color(), fog: new THREE.Color(), top: new THREE.Color(), sunDir: new THREE.Vector3() };
  function applyEra(f) {
    const i = Math.min(1, Math.floor(f)), k = sm(f - i, 0, 1), a = ERA[i], b = ERA[i + 1];
    mix.sunCol.lerpColors(a.sunCol, b.sunCol, k); mix.fog.lerpColors(a.fog, b.fog, k); mix.top.lerpColors(a.top, b.top, k); mix.sunDir.lerpVectors(a.sunDir, b.sunDir, k).normalize();
    sun.color.copy(mix.sunCol); sun.intensity = a.sunI + (b.sunI - a.sunI) * k; hemi.intensity = a.hemiI + (b.hemiI - a.hemiI) * k;
    renderer.toneMappingExposure = a.exp + (b.exp - a.exp) * k;
    scene.fog.color.copy(mix.fog); scene.fog.density = a.fogD + (b.fogD - a.fogD) * k;
    const wu = water.material.uniforms; wu.uFog.value.copy(mix.fog); wu.uFogD.value = scene.fog.density; wu.uSun.value.copy(mix.sunDir); wu.uSunCol.value.copy(mix.sunCol);
    const su = sky.material.uniforms; su.uTop.value.copy(mix.top); su.uHor.value.copy(mix.fog); su.uSun.value.copy(mix.sunDir); su.uSunCol.value.copy(mix.sunCol);
  }
  return { applyEra, mix };
}
