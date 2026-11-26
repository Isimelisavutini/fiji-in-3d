/*
  Police officer (woman): light-blue shirt with epaulettes and badge, a navy skirt to below the knee,
  black shoes, hair in a bun under a navy peaked cap.
*/
import { human, SKIN, HAIR } from '../../shared/human.js';
import { box } from '../../../shared/parts.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'police-officer-woman', name: 'Police officer (woman)', group: 'uniformed/police' };

export function build({ seed = 1 } = {}) {
  const r = rng(seed);
  return human(meta.name, {
    height: 1.64 + r() * 0.08, build: 0.95, skin: pick(r, SKIN), hair: pick(r, HAIR), hairStyle: 'bun',
    top: '#9cc3e6', sleeves: 'short', bottom: 'skirt', bottomColor: '#1b2a4a',
    hat: 'peaked', hatColor: '#1b2a4a', hatBand: '#1b2a4a', shoes: '#111111',
    extra: p => {
      for (const s of [-1, 1]) box(p.hips, 0.08 * p.k, 0.02, 0.18 * p.k, '#1b2a4a', s * p.shoulderW * 0.35, p.torsoLen - 0.02, 0);
      box(p.hips, 0.05 * p.k, 0.06 * p.k, 0.01, '#d4af37', -0.08 * p.k, p.torsoLen * 0.7, 0.11 * p.k);
    }
  });
}
