/*
  Civil servant (woman): a sulu jaba, the matching long tunic and ankle-length sulu worn as office
  dress across Fiji's public service, with flat shoes and a handbag.
*/
import { human, SKIN, HAIR } from '../../shared/human.js';
import { box } from '../../../shared/parts.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'civil-servant-woman', name: 'Civil servant (woman)', group: 'uniformed/civil-servants' };

const JABA = [['#6a2c70', '#f7d6e0'], ['#0f4c75', '#bbe1fa'], ['#9a3b3b', '#f6e3c5'], ['#2d6a4f', '#d8f3dc']];

export function build({ seed = 1 } = {}) {
  const r = rng(seed), [top, accent] = pick(r, JABA);
  return human(meta.name, {
    height: 1.62 + r() * 0.08, build: 1 + r() * 0.12, skin: pick(r, SKIN), hair: pick(r, HAIR), hairStyle: pick(r, ['bun', 'afro', 'long']),
    top, topAccent: accent, sleeves: 'short', bottom: 'sulu', bottomColor: top, shoes: '#3a2a20',
    extra: p => box(p.armL, 0.12 * p.k, 0.18 * p.k, 0.06, '#2b2b2b', 0, -0.5 * p.k, 0.05)          // handbag
  });
}
