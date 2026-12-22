/*
  What fills the yard, drawn as instanced boxes because there are hundreds: rows of imported cars behind
  the customs shed and stacks of shipping containers north of it. Plain colours, no shipping lines' names.
*/
import * as THREE from '../../../../../../../city/shared/three.js';
import { rng } from '../../../../../../../city/shared/rng.js';
import { terrain } from '../../../../../../../city/world/terrain/heights.js';

const CARS = ['#eceded', '#eceded', '#dcdedf', '#b9bcbe', '#2b2d30', '#a8322d', '#35507a'], BOXES = ['#a4472f', '#b65a34', '#8d3a2c', '#2f5a86', '#55707f', '#d9d7cf', '#7a7d7c', '#3d6b52'];
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);

function instanced(name, w, h, d, list, plain) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: plain || '#ffffff', roughness: 0.6 }), list.length), c = new THREE.Color();
  list.forEach((p, i) => { m.setMatrixAt(i, M4.compose(new THREE.Vector3(p.x, p.y, p.z), Q.setFromAxisAngle(UP, p.yaw), ONE)); if (!plain) m.setColorAt(i, c.set(p.color)); });
  m.castShadow = m.receiveShadow = true; m.name = name; m.computeBoundingSphere?.(); return m;
}

/* clear(p, r): is the spot free of lanes and buildings */
export function buildYard(Q0, clear) {
  const g = new THREE.Group(), r = rng(88), cars = [], boxes = []; g.name = 'port yard';
  for (const z of [59.8, 64.9, 71.6, 76.7]) for (let x = 100; x < 143; x += 2.6) {
    const p = Q0.toMap(x, z); if (r() < 0.08 || !clear(p, 2.4)) continue;
    cars.push({ ...p, y: terrain.ground(p.x, p.z), yaw: Q0.yaw + (r() - 0.5) * 0.05, color: CARS[Math.floor(r() * CARS.length)] });
  }
  for (const z of [31, 34, 52, 55, 73, 76]) for (let x = 212; x < 410; x += 13.4) {
    const p = Q0.toMap(x, z); if (r() < 0.16 || !clear(p, 6.6)) continue;
    const n = 1 + Math.floor(r() * 3); for (let k = 0; k < n; k++) boxes.push({ ...p, y: terrain.ground(p.x, p.z) + 1.35 + k * 2.6, yaw: Q0.yaw, color: BOXES[Math.floor(r() * BOXES.length)] });
  }
  const up = (list, y) => list.map(p => ({ ...p, y: p.y + y }));
  if (cars.length) g.add(instanced('import cars', 1.7, 0.62, 4.2, up(cars, 0.66)), instanced('import car cabins', 1.5, 0.5, 2.3, up(cars, 1.2), '#2a3136'), instanced('import car roofs', 1.44, 0.08, 1.9, up(cars, 1.48)), instanced('import car wheels', 1.74, 0.5, 3.2, up(cars, 0.28), '#191a1b'));
  if (boxes.length) g.add(instanced('containers', 12.19, 2.59, 2.44, boxes));
  return { group: g, cars: cars.length, containers: boxes.length, spots: [...cars, ...boxes] };
}
