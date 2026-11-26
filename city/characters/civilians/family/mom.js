/*
  Mom: the mother of a family group, in a floral dress or a sulu and top, sandals, hair tied back,
  often with a shopping bag from the market.
*/
import { human, SKIN, HAIR } from '../../shared/human.js';
import { box } from '../../../shared/parts.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'mom', name: 'Mom', group: 'civilians/family' };

export function build({ seed = 1 } = {}) {
  const r = rng(seed);
  const top = pick(r, ['#db2777', '#0891b2', '#ea580c', '#7c3aed', '#16a34a']);
  return human(meta.name, {
    height: 1.6 + r() * 0.1, build: 1.0 + r() * 0.2, skin: pick(r, SKIN), hair: pick(r, HAIR), hairStyle: pick(r, ['bun', 'long']),
    top, topAccent: '#fde68a', sleeves: 'short', bottom: pick(r, ['dress', 'sulu']), bottomColor: top, shoes: '#7c4a2d',
    extra: p => box(p.armR, 0.26 * p.k, 0.3 * p.k, 0.14 * p.k, '#e9c46a', 0.05, -0.75 * p.k, 0)   // market bag
  });
}
