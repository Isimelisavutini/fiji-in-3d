/*
  Mango tree (maqo): a big, dense, dark-green dome on a short thick trunk, common in Suva's back yards
  and along suburban roads.
*/
import { group } from '../../shared/parts.js';
import { rng } from '../../shared/rng.js';
import { trunk, clump } from '../shared/canopy.js';

export const meta = { id: 'mango', name: 'Mango tree', height: 10 };

export function build({ seed = 1, scale = 1 } = {}) {
  const r = rng(seed), g = group(meta.name), s = scale * (0.8 + r() * 0.4);
  trunk(g, 3 * s, 0.4 * s, 0.3 * s, '#5b4636');
  clump(g, 4 * s, '#2f5a26', 0, 6 * s, 0, 0.85, r);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; clump(g, 2.4 * s, i % 2 ? '#2a5222' : '#36662c', Math.cos(a) * 2.8 * s, 5 * s + r() * s, Math.sin(a) * 2.8 * s, 0.8, r); }
  return g;
}
