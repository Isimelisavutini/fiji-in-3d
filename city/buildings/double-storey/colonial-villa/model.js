/*
  Colonial villa: the old two-storey timber house of the Domain and Toorak, painted white with
  wrap-around verandahs on both floors, lattice panels and a steep hip roof.
*/
import { box, cyl, hip, windows, group } from '../../../shared/parts.js';
import { C } from '../../../graphics/materials.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'colonial-villa', name: 'Colonial villa', storeys: 2, size: [16, 14] };

const ROOFS = [C.ironRed, C.ironGreen, '#5b6770'];

export function build({ w = 16, d = 14, seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name);
  const W = Math.max(9, Math.min(w, 22)) - 4, D = Math.max(8, Math.min(d, 20)) - 4, H = 3.2;
  box(g, W + 4, 0.6, D + 4, C.concrete, 0, 0, 0);
  box(g, W, H * 2, D, C.white, 0, 0.6, 0);
  for (const y of [0.6 + H]) box(g, W + 3.6, 0.2, D + 3.6, C.timber, 0, y, 0);    // upper verandah floor
  const n = 4;
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) {
    cyl(g, 0.1, 0.1, H * 2, C.white, -W / 2 - 1.6 + i * (W + 3.2) / n, 0.6, s * (D / 2 + 1.6), 8);
    cyl(g, 0.1, 0.1, H * 2, C.white, s * (W / 2 + 1.6), 0.6, -D / 2 - 1.6 + i * (D + 3.2) / n, 8);
  }
  for (const s of [-1, 1]) {
    box(g, W + 3.4, 0.9, 0.06, '#e9eef0', 0, 0.8 + H, s * (D / 2 + 1.7));          // lattice rail
    box(g, 0.06, 0.9, D + 3.4, '#e9eef0', s * (W / 2 + 1.7), 0.8 + H, 0);
  }
  windows(g, { across: 3, rows: 2, w: 1.0, h: 1.8, gapX: 1.4, gapY: H - 1.8, y0: 1.2, at: D / 2, color: C.glassDark, frame: '#3e6b5a' });
  hip(g, W + 3.2, D + 3.2, 3, pick(r, ROOFS), 0.6 + H * 2, 0.3);
  return g;
}
