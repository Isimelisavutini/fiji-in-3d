/*
  Carrier: the light truck with a covered tray and bench seats that works as a shared "carrier" taxi
  on routes into the villages and settlements around Suva. Canvas canopy on a steel frame.
  Generic, not a particular make.
*/
import { box, group } from '../shared/parts.js';
import { mat, C } from '../graphics/materials.js';
import { rng, pick } from '../shared/rng.js';
import { wheels, lights, glassCabin, plates } from './shared/wheel.js';

export const meta = { id: 'carrier-truck', name: 'Carrier (covered ute taxi)', length: 5.4 };

export function build({ seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name), paint = mat(pick(r, ['#f4f4f2', '#c9cdd1', '#1e3a5f']), 'gloss');
  box(g, 1.85, 0.75, 1.6, paint, 0, 0.5, 1.95);
  box(g, 1.8, 0.8, 1.3, paint, 0, 1.2, 0.85);
  glassCabin(g, 1.8, 0.8, 1.3, 0, 1.2, 0.85);
  box(g, 1.9, 0.15, 2.9, '#3a3a3a', 0, 0.8, -1.2);                                   // tray
  for (const s of [-1, 1]) {
    box(g, 0.4, 0.4, 2.6, '#6b3e26', s * 0.65, 0.95, -1.2);                          // bench seats
    for (const z of [-2.5, -1.2, 0.1]) box(g, 0.05, 1.3, 0.05, mat(C.chrome, 'metal'), s * 0.92, 0.95, z);
  }
  box(g, 1.95, 0.06, 2.9, pick(r, ['#2e5e4e', '#1f4e79', '#7a3b2e']), 0, 2.25, -1.2); // canvas canopy
  wheels(g, [[-0.82, 1.85], [0.82, 1.85], [-0.82, -1.7], [0.82, -1.7]], 0.37);
  lights(g, 0.7, 0.9, 2.75, -2.65);
  plates(g, 0.6, 2.75, -2.65);
  return g;
}
