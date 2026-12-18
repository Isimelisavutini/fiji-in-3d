/*
  Concrete-block house: the newer single-storey home on a slab, painted render, louvre windows,
  a carport on one side and a low hip roof in corrugated iron.
*/
import { box, cyl, hip, windows, group } from '../../../shared/parts.js';
import { C } from '../../../graphics/materials.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'concrete-block-house', name: 'Concrete-block house', storeys: 1, size: [12, 9] };

const WALLS = ['#f0e6cf', '#e5ecd9', '#f6d8b6', '#dfe6ea', '#f2f0e9'];
const ROOFS = [C.ironRed, C.ironGreen, C.iron, C.ironBlue];

export function build({ w = 12, d = 9, seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name);
  const W = Math.max(7, Math.min(w, 16)) - 1, D = Math.max(6, Math.min(d, 12)) - 1;
  const house = W * 0.68, H = 2.8;
  const hx = -W / 2 + house / 2;
  box(g, W, 0.3, D, C.concrete, 0, 0, 0);                                       // slab
  box(g, house, H, D, pick(r, WALLS), hx, 0.3, 0);
  windows(g, { across: 3, rows: 1, w: 1.3, h: 1.1, gapX: 0.8, gapY: 0, y0: 1.2, at: D / 2, color: C.glassBlue, frame: C.white });
  box(g, 1, 2.1, 0.08, C.timberDark, hx + house / 2 - 1, 0.3, D / 2 + 0.02);
  hip(g, house, D, 1.4, pick(r, ROOFS), 0.3 + H, 0.5, hx, 0);
  // carport: four posts and a flat iron roof
  const cx = W / 2 - (W - house) / 2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.08, 0.08, 2.5, C.white, cx + sx * ((W - house) / 2 - 0.2), 0.3, sz * (D / 2 - 0.3));
  box(g, W - house + 0.2, 0.08, D, C.iron, cx, 2.8, 0);
  return g;
}
