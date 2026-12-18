/*
  Raised timber house: the weatherboard family home seen all over Suva's hills (Samabula, Toorak,
  Tamavua). Timber on short concrete posts, front steps, a small verandah and a corrugated-iron gable roof.
*/
import { box, gable, windows, group } from '../../../shared/parts.js';
import { C } from '../../../graphics/materials.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'raised-timber-house', name: 'Raised timber house', storeys: 1, size: [10, 8] };

const WALLS = ['#e8dcc0', '#cfe0d2', '#f1e1a6', '#d9e4ee', '#efd2c4', '#ffffff'];
const ROOFS = [C.ironRed, C.ironGreen, C.iron, C.ironBlue, C.rust];

export function build({ w = 10, d = 8, seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name);
  const W = Math.max(6, Math.min(w, 14)) - 1.5, D = Math.max(5, Math.min(d, 11)) - 2;
  const lift = 0.9, H = 2.7, wall = pick(r, WALLS);
  for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) box(g, 0.25, lift, 0.25, C.concrete, sx * (W / 2 - 0.3), 0, sz * (D / 2 - 0.3));
  box(g, W, 0.2, D, C.timberDark, 0, lift - 0.2, 0);                            // floor
  box(g, W, H, D, wall, 0, lift, 0);                                             // walls
  box(g, W * 0.45, 0.15, 1.6, C.timber, -W * 0.15, lift - 0.15, D / 2 + 0.8);    // verandah deck
  for (const sx of [-1, 1]) box(g, 0.12, H, 0.12, C.white, -W * 0.15 + sx * W * 0.2, lift, D / 2 + 1.5);
  box(g, W * 0.45, 0.9, 0.06, C.white, -W * 0.15, lift, D / 2 + 1.58);          // rail
  for (let i = 0; i < 4; i++) box(g, 1.2, 0.18, 0.3, C.concrete, -W * 0.15, i * 0.22, D / 2 + 1.75 + (3 - i) * 0.28);  // steps
  box(g, 0.9, 2.0, 0.08, C.timberDark, -W * 0.15, lift, D / 2 + 0.02);           // door
  windows(g, { across: 2, rows: 1, w: 1.1, h: 1.1, gapX: 1.6, gapY: 0, y0: lift + 0.9, at: D / 2, color: C.glassDark, frame: C.white });
  windows(g, { across: 2, rows: 1, w: 1.0, h: 1.0, gapX: 1.5, gapY: 0, y0: lift + 0.9, face: 1, at: W / 2, color: C.glassDark, frame: C.white });
  windows(g, { across: 2, rows: 1, w: 1.0, h: 1.0, gapX: 1.5, gapY: 0, y0: lift + 0.9, face: 3, at: W / 2, color: C.glassDark, frame: C.white });
  gable(g, W, D + 1.6, 1.5, pick(r, ROOFS), lift + H, 0.5, 0, 0.8);
  box(g, 0.5, 1.2, 0.5, C.render, W / 2 - 1, lift + H + 0.6, -D / 4);            // roof vent
  return g;
}
