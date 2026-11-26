/*
  Woman: an adult in everyday clothes, a blouse with a skirt, a floral dress or a sulu, sandals,
  sometimes a sun hat.
*/
import { human, SKIN, HAIR } from '../../shared/human.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'woman', name: 'Woman', group: 'civilians/adults' };

const TOPS = ['#e86a92', '#f6c344', '#56a3a6', '#ffffff', '#9b5de5', '#e76f51', '#2a9d8f'];

export function build({ seed = 1 } = {}) {
  const r = rng(seed);
  const top = pick(r, TOPS);
  return human(meta.name, {
    height: 1.58 + r() * 0.12, build: 0.9 + r() * 0.25, skin: pick(r, SKIN), hair: pick(r, HAIR), hairStyle: pick(r, ['long', 'bun', 'afro']),
    top, topAccent: r() < 0.5 ? '#ffffff' : undefined, sleeves: 'short',
    bottom: pick(r, ['dress', 'skirt', 'sulu', 'trousers']), bottomColor: pick(r, ['#2d3e50', '#7a3b69', '#3d5a80', top]),
    hat: r() < 0.2 ? 'sunhat' : 'none', hatColor: '#e9d8a6', shoes: pick(r, ['#2a2a2a', '#8b5a3c', '#d4a373'])
  });
}
