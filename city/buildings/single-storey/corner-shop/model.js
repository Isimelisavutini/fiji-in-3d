/*
  Corner shop: the small "canteen" shop on a street corner, a flat-roofed block with a painted
  sign board, a wide awning over the footpath and a steel roller door.
*/
import { box, windows, group } from '../../../shared/parts.js';
import { C, mat } from '../../../graphics/materials.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'corner-shop', name: 'Corner shop', storeys: 1, size: [10, 10] };

const WALLS = ['#f4d35e', '#9ad1d4', '#f29e4c', '#e8e1d3', '#c8e3b2', '#f0a6a0'];
const SIGNS = ['#c0392b', '#1f5fa8', '#2e7d32', '#ffffff', '#222222'];

export function build({ w = 10, d = 10, seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name);
  const W = Math.max(6, Math.min(w, 14)) - 0.5, D = Math.max(6, Math.min(d, 14)) - 2, H = 3.6;
  box(g, W, H, D, pick(r, WALLS), 0, 0, -1);
  box(g, W, 0.25, D, C.concreteDark, 0, H, -1);                                  // parapet cap
  box(g, W * 0.9, 0.9, 0.12, pick(r, SIGNS), 0, H - 0.2, D / 2 - 0.9);            // sign board
  box(g, W, 0.12, 2.4, C.iron, 0, 2.8, D / 2);                                   // awning
  for (const sx of [-1, 1]) box(g, 0.12, 2.8, 0.12, C.iron, sx * (W / 2 - 0.2), 0, D / 2 + 1.1);
  box(g, 2.6, 2.4, 0.08, mat('#a7adb1', 'metal'), -W / 4, 0, D / 2 - 0.98);       // roller door
  windows(g, { across: 1, rows: 1, w: 2.4, h: 1.6, gapX: 0, gapY: 0, y0: 0.6, at: D / 2 - 1, color: C.glassBlue, frame: C.white, face: 0 }).forEach(p => (p.position.x += W / 4));
  box(g, W, 0.15, 2.6, C.concrete, 0, 0, D / 2);                                 // footpath step
  return g;
}
