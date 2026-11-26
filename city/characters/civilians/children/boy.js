/*
  Boy: a school-age boy, either in a Suva school uniform (white shirt, navy shorts) or play clothes,
  barefoot or in jandals.
*/
import { human, SKIN, HAIR } from '../../shared/human.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'boy', name: 'Boy', group: 'civilians/children' };

export function build({ seed = 1 } = {}) {
  const r = rng(seed), school = r() < 0.5;
  return human(meta.name, {
    height: 1.05 + r() * 0.35, build: 0.95, skin: pick(r, SKIN), hair: pick(r, HAIR), hairStyle: pick(r, ['short', 'afro']),
    top: school ? '#f8fafc' : pick(r, ['#ef4444', '#3b82f6', '#f59e0b', '#10b981']), sleeves: 'short',
    bottom: 'shorts', bottomColor: school ? '#1e3a8a' : pick(r, ['#374151', '#6b7280', '#1f2937']),
    shoes: school ? '#111111' : '#6b4a2f'
  });
}
