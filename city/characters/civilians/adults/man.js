/*
  Man: an adult in everyday clothes, a T-shirt or bula shirt with shorts or trousers, jandals or
  sneakers, sometimes a cap.
*/
import { human, SKIN, HAIR } from '../../shared/human.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'man', name: 'Man', group: 'civilians/adults' };

const TOPS = ['#d64545', '#2f6db5', '#f2f2f2', '#3a3a3a', '#f2b134', '#3c8d5a', '#7b4fa0'];

export function build({ seed = 1 } = {}) {
  const r = rng(seed);
  return human(meta.name, {
    height: 1.68 + r() * 0.16, build: 0.95 + r() * 0.25, skin: pick(r, SKIN), hair: pick(r, HAIR), hairStyle: pick(r, ['short', 'short', 'afro', 'none']),
    top: pick(r, TOPS), topAccent: r() < 0.3 ? '#ffffff' : undefined, sleeves: 'short',
    bottom: pick(r, ['shorts', 'trousers', 'shorts', 'sulu']), bottomColor: pick(r, ['#2d3e50', '#5b5b5b', '#7a6a52', '#1d1d1d']),
    hat: r() < 0.25 ? 'cap' : 'none', hatColor: pick(r, TOPS), shoes: pick(r, ['#2a2a2a', '#f0f0f0', '#6b4a2f'])
  });
}
