/*
  Minivan: the high-roof minibus that runs the shared "van" routes and carries tourists and work
  crews, white with a sliding side door. Generic, not a particular make.
*/
import { box, group } from '../shared/parts.js';
import { mat, C } from '../graphics/materials.js';
import { rng, pick } from '../shared/rng.js';
import { wheels, lights, plates } from './shared/wheel.js';

export const meta = { id: 'minivan', name: 'Minivan', length: 5.3 };

export function build({ seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name);
  const paint = mat(pick(r, ['#f4f4f2', '#f4f4f2', '#d7dde2', '#1f4e79']), 'gloss');
  box(g, 1.88, 1.85, 5.3, paint, 0, 0.32, 0);
  box(g, 1.7, 0.7, 0.05, mat(C.glassDark, 'glass'), 0, 1.25, 2.66);               // windscreen
  for (const s of [-1, 1]) box(g, 0.04, 0.6, 3.6, mat(C.glassDark, 'glass'), s * 0.95, 1.3, -0.5);
  box(g, 0.02, 1.3, 0.9, '#9aa3a8', 0.95, 0.5, 1.0);                               // sliding door line
  wheels(g, [[-0.82, 1.75], [0.82, 1.75], [-0.82, -1.65], [0.82, -1.65]], 0.33);
  lights(g, 0.7, 0.75, 2.65, -2.65);
  plates(g, 0.5, 2.65, -2.65);
  return g;
}
