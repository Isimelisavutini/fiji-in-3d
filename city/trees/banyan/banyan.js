/*
  Banyan (baka): a vast fig whose aerial roots drop from the branches and thicken into extra trunks,
  with a broad dark canopy; old banyans stand in Suva's parks and along the older roads.
*/
import { group, cyl } from '../../shared/parts.js';
import { rng } from '../../shared/rng.js';
import { trunk, clump } from '../shared/canopy.js';

export const meta = { id: 'banyan', name: 'Banyan', height: 15 };

export function build({ seed = 1, scale = 1 } = {}) {
  const r = rng(seed), g = group(meta.name), s = scale * (0.85 + r() * 0.3);
  trunk(g, 7 * s, 1.4 * s, 0.9 * s, '#6e655a', 0, 0, 12);
  for (let i = 0; i < 14; i++) { const a = r() * Math.PI * 2, d = (1.5 + r() * 5) * s; cyl(g, 0.12 * s, 0.08 * s, (7 + r() * 3) * s, '#7a7065', Math.cos(a) * d, 0, Math.sin(a) * d, 5); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; clump(g, 4 * s, i % 2 ? '#26502a' : '#2f5d31', Math.cos(a) * 5 * s, (10 + r() * 2) * s, Math.sin(a) * 5 * s, 0.6, r); }
  clump(g, 5 * s, '#2a5530', 0, 13 * s, 0, 0.6, r);
  return g;
}
