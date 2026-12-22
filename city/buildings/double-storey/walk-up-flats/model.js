/*
  Walk-up flats: a plain two-storey block of rental flats, concrete with an open stair at one end,
  a long access balcony, louvre windows and laundry lines on the balcony.
*/
import { box, gable, windows, group } from '../../../shared/parts.js';
import { C } from '../../../graphics/materials.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'walk-up-flats', name: 'Walk-up flats', storeys: 2, size: [20, 10] };

const WALLS = ['#e6dccb', '#d3e2e5', '#efe2c2', '#e3d3d0'];
const CLOTHES = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#ffffff', '#8e24aa'];

export function build({ w = 20, d = 10, seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name);
  const W = Math.max(10, Math.min(w, 36)) - 1, D = Math.max(7, Math.min(d, 14)) - 2.5, H = 3;
  box(g, W, H * 2, D, pick(r, WALLS), 0, 0, -1);
  box(g, W, 0.2, 1.6, C.concrete, 0, H, D / 2 - 0.2);                             // access balcony
  box(g, W, 1.0, 0.1, C.concreteDark, 0, H + 0.2, D / 2 + 0.55);                   // balcony wall
  const units = Math.max(2, Math.round(W / 5));
  windows(g, { across: units, rows: 2, w: 1.4, h: 1.1, gapX: (W - units * 1.4) / units, gapY: H - 1.1, y0: 1.1, at: D / 2 - 1, color: C.glassBlue, frame: C.white });
  for (let i = 0; i < units; i++) box(g, 0.5 + r() * 0.4, 0.6, 0.04, pick(r, CLOTHES), -W / 2 + (i + 0.5) * W / units, H + 1.4, D / 2 + 0.3);   // washing
  box(g, 2.2, H * 2, 2, C.concreteDark, W / 2 + 1.1, 0, D / 2 - 1.2);              // stair tower
  gable(g, W + 2.4, D + 1.6, 1.4, pick(r, [C.ironRed, C.iron, C.ironGreen]), H * 2, 0.4, 0.6, -0.2);
  return g;
}
