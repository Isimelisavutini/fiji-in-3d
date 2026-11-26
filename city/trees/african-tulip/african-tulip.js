/*
  African tulip tree: a tall, upright tree with dark glossy leaves and bright orange-red cup-shaped
  flowers held above the canopy; common on Suva's roadsides and in the hills behind the city.
*/
import { group, ball } from '../../shared/parts.js';
import { rng } from '../../shared/rng.js';
import { trunk, clump } from '../shared/canopy.js';

export const meta = { id: 'african-tulip', name: 'African tulip tree', height: 14 };

export function build({ seed = 1, scale = 1 } = {}) {
  const r = rng(seed), g = group(meta.name), s = scale * (0.85 + r() * 0.3);
  trunk(g, 7 * s, 0.35 * s, 0.22 * s, '#7c7368');
  for (let i = 0; i < 5; i++) clump(g, 2.2 * s, i % 2 ? '#24502a' : '#2d5f32', (r() - 0.5) * 3 * s, (8 + i * 1.1) * s, (r() - 0.5) * 3 * s, 0.8, r);
  for (let i = 0; i < 14; i++) ball(g, 0.25 * s, '#f0541e', (r() - 0.5) * 4 * s, (10 + r() * 4) * s, (r() - 0.5) * 4 * s, 1, 0.8, 1, 6);
  return g;
}
