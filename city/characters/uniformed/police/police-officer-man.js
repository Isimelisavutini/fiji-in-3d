/*
  Police officer (man): Fiji Police everyday uniform, a light-blue short-sleeved shirt with shoulder
  epaulettes and badge, a navy sulu with the white zigzag hem, sandals and a navy peaked cap.
*/
import { human, SKIN, HAIR } from '../../shared/human.js';
import { box } from '../../../shared/parts.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'police-officer-man', name: 'Police officer (man)', group: 'uniformed/police' };

export function build({ seed = 1 } = {}) {
  const r = rng(seed);
  return human(meta.name, {
    height: 1.78 + r() * 0.08, build: 1.1, skin: pick(r, SKIN), hair: pick(r, HAIR), hairStyle: 'short',
    top: '#9cc3e6', sleeves: 'short', bottom: 'sulu', bottomColor: '#1b2a4a', hem: '#ffffff',
    hat: 'peaked', hatColor: '#1b2a4a', hatBand: '#1b2a4a', shoes: '#2a1e14',
    extra: p => {
      for (const s of [-1, 1]) box(p.hips, 0.09 * p.k, 0.02, 0.2 * p.k, '#1b2a4a', s * p.shoulderW * 0.35, p.torsoLen - 0.02, 0);  // epaulettes
      box(p.hips, 0.05 * p.k, 0.06 * p.k, 0.01, '#d4af37', -0.09 * p.k, p.torsoLen * 0.7, 0.115 * p.k);  // badge
      box(p.hips, p.shoulderW + 0.01, 0.05 * p.k, 0.23 * p.k, '#111111', 0, 0, 0);                         // belt
    }
  });
}
