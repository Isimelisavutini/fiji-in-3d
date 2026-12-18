/*
  At night the pavilion floodlights come on (photo 4): the lamp heads glow and a soft pool of light
  falls on the field in front of the stand. Follows the game's time-of-day setting.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../../../../../city/graphics/time-of-day.js';
import { LAMP } from '../pavilion/floodlights.js';
import { flat, rect } from './shapes.js';

export function buildNightLight(root, lay) {
  const pool = new THREE.MeshBasicMaterial({ color: '#fff4d6', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const pr = lay.pitch, u = { x: pr.ux, z: pr.uz };
  // four nested layers, so the light fades toward the edges and is brightest in front of the stand
  const v = { x: -u.z, z: u.x }, layers = [];
  for (let k = 0; k < 4; k++) {
    const f = 1 - k * 0.2, near = (pr.d + 26) * (1 - f) / 2;    // smaller layers lean toward the pavilion
    const c = { x: pr.x - v.x * near, z: pr.z - v.z * near };
    const m = flat(root, rect(c, u, (pr.w + 40) * f, (pr.d + 30) * f), 0.14 + k * 0.01, pool); m.receiveShadow = m.castShadow = false; layers.push(m);
  }
  const apply = minutes => {
    const night = timeOfDayProfile(minutes).night;
    LAMP.emissiveIntensity = 0.5 + night * 6;
    pool.opacity = night * 0.09; for (const m of layers) m.visible = night > 0.02;
  };
  apply(getTimeOfDay());
  onTimeOfDayChange(apply);
  return layers;
}
