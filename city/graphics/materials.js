/*
  Shared materials. mat('#hex') returns one cached material per colour and finish, so a whole city of
  models shares a few dozen materials (cheap to draw, and batch.js can merge by material).
    finish: 'matte' (default), 'satin', 'gloss', 'metal', 'glass', 'emissive'
*/
import * as THREE from '../shared/three.js';

const cache = new Map();
const FINISH = {
  matte: { roughness: 0.95, metalness: 0 },
  satin: { roughness: 0.6, metalness: 0.05 },
  gloss: { roughness: 0.3, metalness: 0.2 },
  metal: { roughness: 0.45, metalness: 0.7 },
  glass: { roughness: 0.15, metalness: 0.3 },
  emissive: { roughness: 1, metalness: 0 }
};

export function mat(color, finish = 'matte') {
  const key = color + '|' + finish;
  let m = cache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, ...FINISH[finish] });
    if (finish === 'emissive') { m.emissive = new THREE.Color(color); m.emissiveIntensity = 0.6; }
    m.name = key; m.userData.finish = finish;   // graphics/atmosphere.js: glass glows and emissive gets brighter at night
    cache.set(key, m);
  }
  return m;
}

/* every shared material made so far (graphics/atmosphere.js changes glass and emissive ones at night) */
export const allMaterials = () => cache.values();

/* common colours, so models agree with each other */
export const C = {
  concrete: '#c9c4b8', concreteDark: '#9e998e', render: '#ece6d6', white: '#f4f2ec',
  iron: '#8d969b', ironRed: '#9c4a36', ironGreen: '#4f7a5a', ironBlue: '#4c6f8c', rust: '#8a5a3c',
  timber: '#8a6544', timberDark: '#5e4430', glassBlue: '#3f5f75', glassDark: '#26343e',
  asphalt: '#3d4146', kerb: '#d7d4cc', paint: '#f3f1e8', yellowLine: '#e6c229',
  grass: '#5d8a3e', grassDry: '#8d9a52', sand: '#e3d3a5', sea: '#1f7fa5',
  tyre: '#1d1f22', rim: '#b9bdc2', chrome: '#d9dde1', lamp: '#fff3c4', brake: '#b3261e'
};
