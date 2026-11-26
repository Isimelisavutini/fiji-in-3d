/*
  4x4 SUV: the tall seven-seat four-wheel drive used by government departments, NGOs and families
  for the rough interior roads, with a spare wheel on the back door and roof rails.
  Generic, not a particular make.
*/
import { box, group } from '../shared/parts.js';
import { mat, C } from '../shared/materials.js';
import { rng, pick } from '../shared/rng.js';
import { wheels, lights, glassCabin, plates } from './shared/wheel.js';
import * as THREE from '../shared/three.js';

export const meta = { id: 'suv-4x4', name: '4x4 SUV', length: 4.9 };

export function build({ seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name), paint = mat(pick(r, ['#f4f4f2', '#2b2b2b', '#6d7275', '#3d4f3a', '#8c1c13']), 'gloss');
  box(g, 1.9, 0.85, 4.9, paint, 0, 0.45, 0);
  box(g, 1.82, 0.8, 3.2, paint, 0, 1.3, -0.5);
  glassCabin(g, 1.82, 0.8, 3.2, 0, 1.3, -0.5);
  for (const s of [-1, 1]) box(g, 0.05, 0.06, 2.8, mat(C.chrome, 'metal'), s * 0.75, 2.12, -0.5);   // roof rails
  const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 14), mat(C.tyre));
  spare.rotation.x = Math.PI / 2; spare.position.set(0, 1.0, -2.6); g.add(spare);
  wheels(g, [[-0.82, 1.5], [0.82, 1.5], [-0.82, -1.45], [0.82, -1.45]], 0.4);
  lights(g, 0.7, 0.95, 2.45, -2.45);
  plates(g, 0.6, 2.45, -2.45);
  return g;
}
