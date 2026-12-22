/*
  Warehouse: the big iron sheds of Walu Bay and the port area, a long steel frame with a shallow
  gable roof, a loading dock and a tall roller door.
*/
import { box, gable, group } from '../../../shared/parts.js';
import { C, mat } from '../../../graphics/materials.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'warehouse', name: 'Warehouse', storeys: 1, size: [30, 20] };

const WALLS = ['#b8bec2', '#d2cdbf', '#9fb3c1', '#c9b79c'];

export function build({ w = 30, d = 20, seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name);
  const W = Math.max(12, Math.min(w, 70)) - 1, D = Math.max(10, Math.min(d, 45)) - 1, H = 6.5;
  box(g, W, H, D, pick(r, WALLS), 0, 0, 0);
  gable(g, W, D, 1.8, C.iron, H, 0.4);
  box(g, Math.min(6, W * 0.3), 5, 0.1, mat('#8b9296', 'metal'), -W / 4, 0, D / 2 + 0.03);   // roller door
  box(g, Math.min(6, W * 0.3), 5, 0.1, mat('#8b9296', 'metal'), W / 4, 0, D / 2 + 0.03);
  box(g, W * 0.8, 1.1, 2.5, C.concreteDark, 0, 0, D / 2 + 1.25);                 // loading dock
  box(g, W * 0.9, 0.6, 0.08, '#1f5fa8', 0, H - 1.2, D / 2 + 0.04);                // company stripe
  return g;
}
