/*
  Girl: a school-age girl, either in a school uniform dress (Suva schools favour pale blue or green)
  or play clothes, hair in a bun or loose.
*/
import { human, SKIN, HAIR } from '../../shared/human.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'girl', name: 'Girl', group: 'civilians/children' };

export function build({ seed = 1 } = {}) {
  const r = rng(seed), school = r() < 0.5;
  const top = school ? pick(r, ['#93c5fd', '#86efac', '#fca5a5']) : pick(r, ['#f472b6', '#facc15', '#a78bfa', '#2dd4bf']);
  return human(meta.name, {
    height: 1.0 + r() * 0.35, build: 0.9, skin: pick(r, SKIN), hair: pick(r, HAIR), hairStyle: pick(r, ['bun', 'long', 'afro']),
    top, sleeves: 'short', bottom: 'dress', bottomColor: top, shoes: school ? '#111111' : '#d4a373'
  });
}
