/*
  Small truck: the cab-over light truck used for deliveries, building supplies and produce, with a
  dropside steel tray. Generic, not a particular make.
*/
import { box, group } from '../shared/parts.js';
import { mat, C } from '../graphics/materials.js';
import { rng, pick } from '../shared/rng.js';
import { wheels, lights, plates } from './shared/wheel.js';

export const meta = { id: 'small-truck', name: 'Small truck', length: 6.5 };

export function build({ seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name), paint = mat(pick(r, ['#f4f4f2', '#1f5fa8', '#2e7d32', '#c62828']), 'gloss');
  box(g, 2.0, 1.7, 1.7, paint, 0, 0.55, 2.3);                                         // cab-over cab
  box(g, 1.9, 0.75, 0.05, mat(C.glassDark, 'glass'), 0, 1.5, 3.16);
  for (const s of [-1, 1]) box(g, 0.04, 0.6, 1.0, mat(C.glassDark, 'glass'), s * 1.0, 1.5, 2.5);
  box(g, 0.5, 0.25, 4.5, '#222222', 0, 0.55, -0.6);                                   // chassis
  box(g, 2.1, 0.12, 4.4, '#555555', 0, 0.85, -0.85);                                  // tray floor
  for (const s of [-1, 1]) box(g, 0.05, 0.6, 4.4, mat('#a7adb1', 'metal'), s * 1.03, 0.97, -0.85);
  box(g, 2.1, 0.6, 0.05, mat('#a7adb1', 'metal'), 0, 0.97, -3.05);
  wheels(g, [[-0.85, 2.3], [0.85, 2.3], [-0.85, -1.8], [0.85, -1.8]], 0.42, 0.28);
  lights(g, 0.8, 0.75, 3.16, -3.05);
  plates(g, 0.6, 3.16, -3.05);
  return g;
}
