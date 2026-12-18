/*
  Verandah shophouse: the two-storey colonial shop of Cumming Street and downtown Suva. Shops open
  onto the footpath at street level, with an upstairs verandah on slim posts shading the footpath,
  timber balustrade, tall windows and a parapet with a painted name panel.
*/
import { box, cyl, windows, group } from '../../../shared/parts.js';
import { C } from '../../../graphics/materials.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'verandah-shophouse', name: 'Verandah shophouse', storeys: 2, size: [14, 14] };

const WALLS = ['#f3e2b3', '#e9c9a6', '#cfe3df', '#f6f0e1', '#e3b5a4', '#d8d0ee'];
const TRIM = ['#2f5d50', '#7a2e2e', '#1f4e79', '#4d4d4d'];

export function build({ w = 14, d = 14, seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name);
  const W = Math.max(7, Math.min(w, 30)) - 0.3, D = Math.max(8, Math.min(d, 30)) - 2.8, H = 3.6;
  const wall = pick(r, WALLS), trim = pick(r, TRIM), z0 = -1.4;
  box(g, W, H * 2, D, wall, 0, 0, z0);
  box(g, W, 1.2, 0.3, wall, 0, H * 2, z0 + D / 2 - 0.15);                        // front parapet
  box(g, W * 0.5, 0.6, 0.06, trim, 0, H * 2 + 0.3, z0 + D / 2 + 0.02);            // name panel
  box(g, W, 0.2, D, C.concreteDark, 0, H * 2, z0);                                // flat roof
  // shopfronts
  const bays = Math.max(2, Math.round(W / 4));
  for (let i = 0; i < bays; i++) {
    const x = -W / 2 + (i + 0.5) * W / bays;
    box(g, W / bays - 0.8, 2.6, 0.08, C.glassBlue, x, 0.3, z0 + D / 2 + 0.02);
    box(g, W / bays - 0.4, 0.5, 0.1, trim, x, 2.9, z0 + D / 2 + 0.04);           // shop sign
  }
  // upstairs verandah over the footpath
  const vz = z0 + D / 2 + 1.4;
  box(g, W, 0.25, 2.8, C.concrete, 0, H, vz);                                     // verandah floor / footpath roof
  box(g, W, 0.12, 3.0, C.iron, 0, H * 2 - 0.2, vz);                               // verandah roof
  for (let i = 0; i <= bays; i++) cyl(g, 0.09, 0.09, H * 2 - 0.2, trim, -W / 2 + 0.2 + i * (W - 0.4) / bays, 0, vz + 1.3, 8);
  box(g, W, 1.0, 0.08, trim, 0, H + 0.25, vz + 1.35);                             // balustrade
  windows(g, { across: bays * 2, rows: 1, w: 0.9, h: 2.0, gapX: (W - bays * 2 * 0.9) / (bays * 2), gapY: 0, y0: H + 0.4, at: z0 + D / 2, color: C.glassDark, frame: C.white });
  box(g, W, 0.15, 2.8, C.kerb, 0, 0, vz);                                         // footpath
  return g;
}
