/*
  Bure: the traditional Fijian house, with a steep thatched roof, reed walls on a raised earth
  platform and a single low doorway. Seen in villages, resorts and cultural centres around Suva.
*/
import { box, gable, group } from '../../../shared/parts.js';
import { C } from '../../../graphics/materials.js';

export const meta = { id: 'bure', name: 'Bure (traditional house)', storeys: 1, size: [8, 6] };

export function build({ w = 8, d = 6 } = {}) {
  const g = group(meta.name);
  const W = Math.max(5, Math.min(w, 10)) - 1, D = Math.max(4, Math.min(d, 8)) - 1;
  box(g, W + 1, 0.6, D + 1, '#7a6a4f', 0, 0, 0);                                 // yavu, the raised platform
  box(g, W, 2.0, D, '#b89b67', 0, 0.6, 0);                                       // reed walls
  box(g, 1.0, 1.5, 0.08, '#3b2c1e', 0, 0.6, D / 2 + 0.02);                         // doorway
  gable(g, W, D, 3.4, '#9c8452', 2.6, 0.8);                                      // thatch
  box(g, W + 2.2, 0.3, 0.3, '#5a4630', 0, 6.0, 0);                                // ridge pole
  return g;
}
