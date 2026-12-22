/*
  After dark, as in the user's scene: the curtain wall, ribbon windows and checkerboard glass light up
  (its "winEmissive"), the canopy's LED downlights glow and a soft pool of light falls on the drop-off
  lane. Follows the game's time-of-day setting.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../../../../city/graphics/time-of-day.js';
import { materials, glowing } from './parts/textures.js';
import { fromScene } from './model.js';

export function buildNightLight(root) {
  const mats = materials(), glass = glowing(mats);
  const a = fromScene(-9.4, -2.8), b = fromScene(-3.6, 7.8);
  const pool = new THREE.MeshBasicMaterial({ color: '#ffe8bf', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(b.x - a.x + 2, b.z - a.z), pool);
  m.rotation.x = -Math.PI / 2; m.position.set((a.x + b.x) / 2 - 1, 0.2, (a.z + b.z) / 2);
  root.add(m);
  const apply = minutes => {
    const night = timeOfDayProfile(minutes).night;
    for (const g of glass) g.emissiveIntensity = night * 0.92;
    mats.ledDisc.emissiveIntensity = night > 0.5 ? 1.4 : 0.15;
    pool.opacity = night * 0.22; m.visible = night > 0.02;
  };
  apply(getTimeOfDay());
  onTimeOfDayChange(apply);
  return m;
}
