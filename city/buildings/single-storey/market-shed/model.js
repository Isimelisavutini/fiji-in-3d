/*
  Market shed: an open-sided produce market like the Suva Municipal Market, rows of steel columns
  under a broad roof, with trestle stalls piled with produce underneath.
*/
import { box, cyl, gable, group } from '../../../shared/parts.js';
import { C } from '../../../graphics/materials.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'market-shed', name: 'Market shed', storeys: 1, size: [30, 20] };

const PRODUCE = ['#4caf50', '#f2c14e', '#e2543b', '#8bc34a', '#a0522d', '#f28c28'];

export function build({ w = 30, d = 20, seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name);
  const W = Math.max(12, Math.min(w, 80)) - 1, D = Math.max(10, Math.min(d, 50)) - 1, H = 5;
  box(g, W, 0.2, D, C.concrete, 0, 0, 0);
  const nx = Math.max(2, Math.round(W / 6)), nz = Math.max(2, Math.round(D / 6));
  for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) cyl(g, 0.15, 0.15, H, '#2f6f8f', -W / 2 + i * W / nx, 0.2, -D / 2 + k * D / nz, 8);
  gable(g, W, D, 2.2, '#6f8f9a', H + 0.2, 0.6);
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const x = -W / 2 + (i + 0.5) * W / nx, z = -D / 2 + (k + 0.5) * D / nz;
    box(g, 3, 0.8, 1.4, C.timber, x, 0.2, z);
    for (let p = 0; p < 4; p++) box(g, 0.5, 0.35, 0.5, pick(r, PRODUCE), x - 1.1 + p * 0.73, 1.0, z);
  }
  return g;
}
