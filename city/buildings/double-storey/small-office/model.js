/*
  Small office: a two-storey concrete office building of the kind used by lawyers, travel agents and
  small firms around Suva, with ribbon windows, sun hoods over each floor and a flat roof with a parapet.
*/
import { box, windows, group } from '../../../shared/parts.js';
import { C } from '../../../graphics/materials.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'small-office', name: 'Small office', storeys: 2, size: [16, 12] };

const WALLS = ['#e8e4da', '#d9dee3', '#efe0c8', '#cfd8cf'];

export function build({ w = 16, d = 12, seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name);
  const W = Math.max(8, Math.min(w, 30)) - 1, D = Math.max(7, Math.min(d, 24)) - 1, H = 3.4;
  box(g, W, H * 2 + 0.8, D, pick(r, WALLS), 0, 0, 0);
  const n = Math.max(2, Math.round(W / 2.4));
  windows(g, { across: n, rows: 2, w: 1.8, h: 1.5, gapX: (W - n * 1.8) / n, gapY: H - 1.5, y0: 1.0, at: D / 2, color: C.glassBlue, frame: C.concreteDark });
  for (const y of [2.7, H + 2.7]) box(g, W, 0.12, 0.8, C.concreteDark, 0, y, D / 2 + 0.4);   // sun hoods
  box(g, 2, 2.4, 0.08, C.glassDark, 0, 0, D / 2 + 0.03);                           // entry
  box(g, W * 0.4, 0.5, 0.06, '#1f4e79', 0, H * 2 + 0.2, D / 2 + 0.02);              // name panel
  return g;
}
