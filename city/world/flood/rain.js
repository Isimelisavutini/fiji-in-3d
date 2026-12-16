/*
  Rain round the camera: short falling streaks in an 90 m box that follows the camera, more of
  them and faster as the day's rainfall goes up (none at 0 mm, all 6000 at 400 mm and over).
*/
import * as THREE from '../../shared/three.js';

const MAX = 6000, BOX = 90, HIGH = 45;

export function createRain(scene) {
  const pos = new Float32Array(MAX * 6), seed = new Float32Array(MAX * 3);
  for (let k = 0; k < MAX; k++) { seed[k * 3] = Math.random(); seed[k * 3 + 1] = Math.random(); seed[k * 3 + 2] = Math.random(); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#d6dee8', transparent: true, opacity: 0.38, depthWrite: false }));
  lines.name = 'flood-rain'; lines.frustumCulled = false; lines.visible = false; scene.add(lines);
  let count = 0, fall = 0, mm = 0;

  return {
    set(rainMm) { mm = rainMm; count = Math.round(MAX * Math.min(1, rainMm / 400)); lines.visible = count > 0; geo.setDrawRange(0, count * 2); },
    update(dt, camera) {
      if (!count) return;
      const speed = 8 + 6 * Math.min(1, mm / 400), len = 0.5 + 0.6 * Math.min(1, mm / 400);
      fall = (fall + dt * speed) % HIGH;
      const c = camera.position, wind = 0.15;
      for (let k = 0; k < count; k++) {
        const x = c.x + (seed[k * 3] - 0.5) * BOX, z = c.z + (seed[k * 3 + 2] - 0.5) * BOX;
        const y = c.y + HIGH / 2 - ((seed[k * 3 + 1] * HIGH + fall) % HIGH);
        pos.set([x, y, z, x + wind * len, y - len, z], k * 6);
      }
      geo.attributes.position.needsUpdate = true;
    }
  };
}
