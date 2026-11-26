/*
  Single-cab ute: the two-door pickup with an open tray, used by tradesmen, farmers and market sellers.
  Generic, not a particular make.
*/
import { box, group } from '../shared/parts.js';
import { mat } from '../shared/materials.js';
import { rng, pick } from '../shared/rng.js';
import { wheels, lights, glassCabin, plates } from './shared/wheel.js';

export const meta = { id: 'single-cab-ute', name: 'Single-cab ute', length: 5.0 };

export function build({ seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name), paint = mat(pick(r, ['#f4f4f2', '#b0b5b9', '#7f1d1d', '#1e3a5f', '#4b5320']), 'gloss');
  box(g, 1.8, 0.7, 2.0, paint, 0, 0.45, 1.5);                                        // bonnet and front
  box(g, 1.75, 0.75, 1.3, paint, 0, 1.15, 0.5);                                      // cab
  glassCabin(g, 1.75, 0.75, 1.3, 0, 1.15, 0.5);
  box(g, 1.8, 0.15, 2.4, '#3a3a3a', 0, 0.75, -1.2);                                  // tray floor
  for (const s of [-1, 1]) box(g, 0.06, 0.5, 2.4, paint, s * 0.87, 0.9, -1.2);
  box(g, 1.8, 0.5, 0.06, paint, 0, 0.9, -2.4);                                       // tailgate
  wheels(g, [[-0.8, 1.6], [0.8, 1.6], [-0.8, -1.5], [0.8, -1.5]], 0.36);
  lights(g, 0.66, 0.85, 2.5, -2.4);
  plates(g, 0.55, 2.5, -2.4);
  return g;
}
