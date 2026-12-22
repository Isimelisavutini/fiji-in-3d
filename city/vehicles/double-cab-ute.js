/*
  Double-cab ute: the four-door pickup that is one of the most common vehicles in Fiji, family car,
  work truck and village transport at once. Generic, not a particular make.
*/
import { box, group } from '../shared/parts.js';
import { mat, C } from '../graphics/materials.js';
import { rng, pick } from '../shared/rng.js';
import { wheels, lights, glassCabin, plates } from './shared/wheel.js';

export const meta = { id: 'double-cab-ute', name: 'Double-cab ute', length: 5.3 };

export function build({ seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name), paint = mat(pick(r, ['#f4f4f2', '#9ea4a8', '#1b1b1b', '#7a1f1f', '#23395d', '#c2a878']), 'gloss');
  box(g, 1.85, 0.75, 1.6, paint, 0, 0.5, 1.85);
  box(g, 1.8, 0.8, 2.2, paint, 0, 1.2, 0.2);
  glassCabin(g, 1.8, 0.8, 2.2, 0, 1.2, 0.2);
  box(g, 1.85, 0.15, 1.6, '#333333', 0, 0.8, -1.75);
  for (const s of [-1, 1]) box(g, 0.06, 0.5, 1.6, paint, s * 0.9, 0.95, -1.75);
  box(g, 1.85, 0.5, 0.06, paint, 0, 0.95, -2.55);
  box(g, 1.5, 0.06, 0.06, mat(C.chrome, 'metal'), 0, 1.55, -1.0);                    // sports bar
  wheels(g, [[-0.82, 1.75], [0.82, 1.75], [-0.82, -1.6], [0.82, -1.6]], 0.38);
  lights(g, 0.68, 0.9, 2.65, -2.55);
  plates(g, 0.6, 2.65, -2.55);
  return g;
}
