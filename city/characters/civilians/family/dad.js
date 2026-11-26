/*
  Dad: the father of a family group, a bula shirt with a sulu or shorts, often seen walking with the
  mum and children. Use with mom.js, boy.js and girl.js (and the same seed range) for a family.
*/
import { human, SKIN, HAIR } from '../../shared/human.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'dad', name: 'Dad', group: 'civilians/family' };

export function build({ seed = 1 } = {}) {
  const r = rng(seed);
  return human(meta.name, {
    height: 1.74 + r() * 0.1, build: 1.1 + r() * 0.12, skin: pick(r, SKIN), hair: pick(r, HAIR), hairStyle: 'short',
    top: pick(r, ['#155e75', '#9d174d', '#365314', '#1e3a8a']), topAccent: '#fef3c7', sleeves: 'short',
    bottom: pick(r, ['sulu', 'shorts']), bottomColor: pick(r, ['#374151', '#1f2937', '#4b5563']), shoes: '#3f2a1c'
  });
}
