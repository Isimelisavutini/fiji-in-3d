/*
  Civil servant (man): Suva office dress, a bula shirt worn over a tailored grey sulu vakataga with
  pockets, leather sandals, carrying a document folder.
*/
import { human, SKIN, HAIR } from '../../shared/human.js';
import { box } from '../../../shared/parts.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'civil-servant-man', name: 'Civil servant (man)', group: 'uniformed/civil-servants' };

const SHIRTS = [['#1f5f8b', '#f2f2f2'], ['#7a1f2b', '#f0c987'], ['#2e6b3a', '#e8e1c4'], ['#ffffff', '#2a5d8f']];

export function build({ seed = 1 } = {}) {
  const r = rng(seed), [top, accent] = pick(r, SHIRTS);
  return human(meta.name, {
    height: 1.72 + r() * 0.1, build: 1.05 + r() * 0.1, skin: pick(r, SKIN), hair: pick(r, HAIR), hairStyle: 'short',
    top, topAccent: accent, sleeves: 'short', bottom: 'sulu', bottomColor: '#4a4e55', shoes: '#5a3a22',
    extra: p => box(p.armR, 0.03, 0.3 * p.k, 0.24 * p.k, '#d9cfb4', 0.06 * p.k, -0.58 * p.k, 0.05)   // folder
  });
}
