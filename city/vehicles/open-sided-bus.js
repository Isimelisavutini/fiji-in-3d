/*
  Open-sided bus: the classic Fiji bus, a high body with open windows along both sides, roll-down
  canvas blinds instead of glass for the rain, bright paint with stripes and the route board above
  the windscreen. Generic, not a particular operator.
*/
import { box, group } from '../shared/parts.js';
import { mat, C } from '../shared/materials.js';
import { rng, pick } from '../shared/rng.js';
import { wheels, lights, plates } from './shared/wheel.js';

export const meta = { id: 'open-sided-bus', name: 'Open-sided bus', length: 10.5 };

const LIVERY = [['#f6f6f2', '#d62828', '#003049'], ['#ffd166', '#06d6a0', '#118ab2'], ['#e9f5db', '#2d6a4f', '#f77f00'], ['#ffffff', '#0077b6', '#ffb703']];

export function build({ seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name);
  const [base, stripe, stripe2] = pick(r, LIVERY), paint = mat(base, 'satin');
  const L = 10.5, W = 2.45;
  box(g, W, 1.2, L, paint, 0, 0.55, 0);                                               // lower body
  box(g, W, 0.35, L, paint, 0, 2.75, 0);                                              // roof band
  box(g, W - 0.1, 0.08, L - 0.1, '#d9d9d9', 0, 3.1, 0);                               // roof
  const posts = 9;
  for (let i = 0; i <= posts; i++) for (const s of [-1, 1]) box(g, 0.08, 1.0, 0.1, paint, s * (W / 2 - 0.04), 1.75, -L / 2 + 0.3 + i * (L - 1.6) / posts);
  for (const s of [-1, 1]) {
    box(g, 0.02, 0.18, L, mat(stripe), s * (W / 2 + 0.005), 1.35, 0);
    box(g, 0.02, 0.1, L, mat(stripe2), s * (W / 2 + 0.005), 1.1, 0);
    box(g, 0.03, 0.25, L - 1.5, '#b08d57', s * (W / 2 + 0.01), 2.5, -0.5);            // rolled-up canvas blinds
  }
  // seats seen through the open sides
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) box(g, 0.9, 0.5, 0.5, '#7b2d26', s * 0.6, 1.25, -L / 2 + 1 + i * 1.05);
  box(g, W - 0.2, 1.0, 0.05, mat(C.glassDark, 'glass'), 0, 1.75, L / 2 + 0.01);         // windscreen
  box(g, 1.6, 0.3, 0.05, '#111111', 0, 2.8, L / 2 + 0.02);                              // route board
  wheels(g, [[-1.05, 3.4], [1.05, 3.4], [-1.05, -2.9], [1.05, -2.9]], 0.5, 0.3);
  lights(g, 0.95, 0.8, L / 2, -L / 2);
  plates(g, 0.65, L / 2, -L / 2);
  return g;
}
