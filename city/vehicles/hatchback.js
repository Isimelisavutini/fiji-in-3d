/*
  Hatchback: the small five-door hatch that fills Suva's streets, many of them imported second-hand
  from Japan. Generic, not a particular make.
*/
import { box, group } from '../shared/parts.js';
import { mat } from '../graphics/materials.js';
import { rng, pick } from '../shared/rng.js';
import { wheels, lights, glassCabin, plates } from './shared/wheel.js';

export const meta = { id: 'hatchback', name: 'Hatchback', length: 3.9 };

const PAINT = ['#c0392b', '#2c3e50', '#bdc3c7', '#f5f5f5', '#2980b9', '#27ae60', '#8e8e8e', '#1b1b1b'];

export function build({ seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name), paint = mat(pick(r, PAINT), 'gloss');
  box(g, 1.68, 0.62, 3.9, paint, 0, 0.3, 0);
  box(g, 1.56, 0.62, 2.3, paint, 0, 0.92, -0.55);
  glassCabin(g, 1.56, 0.62, 2.3, 0, 0.92, -0.55);
  wheels(g, [[-0.74, 1.2], [0.74, 1.2], [-0.74, -1.25], [0.74, -1.25]], 0.3);
  lights(g, 0.58, 0.68, 1.95, -1.95);
  plates(g, 0.45, 1.95, -1.95);
  return g;
}
