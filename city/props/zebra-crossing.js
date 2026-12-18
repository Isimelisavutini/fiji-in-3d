/*
  Zebra crossing: white stripes painted across the road, each stripe running along the road.
  w is the road's width (across, local x); the crossing is 3 m deep (along the road, local z).
*/
import { box, group } from '../shared/parts.js';
import { mat } from '../graphics/materials.js';

export const meta = { id: 'zebra-crossing', name: 'Zebra crossing' };

export function build({ w = 7 } = {}) {
  const g = group(meta.name);
  const n = Math.max(3, Math.floor((w + 0.5) / 1.0));
  for (let i = 0; i < n; i++) box(g, 0.5, 0.06, 3, mat('#f6f5ee'), -w / 2 + 0.25 + i * (w - 0.5) / (n - 1), 0, 0);
  return g;
}
