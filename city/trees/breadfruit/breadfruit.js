/*
  Breadfruit tree (uto): an upright tree with large, glossy, deeply lobed leaves in open clusters and
  round green fruit hanging under the canopy; grown beside many Suva homes.
*/
import { group, ball } from '../../shared/parts.js';
import { rng } from '../../shared/rng.js';
import { trunk, clump } from '../shared/canopy.js';

export const meta = { id: 'breadfruit', name: 'Breadfruit tree', height: 12 };

export function build({ seed = 1, scale = 1 } = {}) {
  const r = rng(seed), g = group(meta.name), s = scale * (0.8 + r() * 0.4);
  trunk(g, 6 * s, 0.35 * s, 0.22 * s, '#7a6a5a');
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + r(), d = (1.5 + r() * 1.5) * s;
    clump(g, 1.8 * s, i % 2 ? '#3f7d2e' : '#4b8f35', Math.cos(a) * d, (6.5 + r() * 3.5) * s, Math.sin(a) * d, 0.7, r);
  }
  clump(g, 2 * s, '#3f7d2e', 0, 10.5 * s, 0, 0.8, r);
  for (let i = 0; i < 6; i++) { const a = r() * Math.PI * 2; ball(g, 0.2 * s, '#9bbf4a', Math.cos(a) * 1.6 * s, 6 * s, Math.sin(a) * 1.6 * s); }
  return g;
}
