/*
  Government block: the tall concrete ministry building of central Suva, a long slab with deep
  vertical sun fins, horizontal sun hoods on every floor and a heavy roof edge.
*/
import { box, group } from '../../../shared/parts.js';
import { C } from '../../../graphics/materials.js';
import { rng } from '../../../shared/rng.js';

export const meta = { id: 'government-block', name: 'Government block', storeys: 8, size: [40, 16] };

export function build({ w = 40, d = 16, storeys, seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name);
  const W = Math.max(16, Math.min(w, 70)) - 1, D = Math.max(10, Math.min(d, 30)) - 1, H = 3.5;
  const n = storeys || Math.max(5, Math.min(10, Math.round(5 + r() * 5)));
  box(g, W, H * n, D, C.glassDark, 0, 0, 0);
  for (let i = 0; i <= n; i++) box(g, W + 0.6, 0.35, D + 1.6, C.render, 0, Math.max(0, i * H - 0.35), 0);        // sun hoods / floors
  const fins = Math.round(W / 2.2);
  for (let i = 0; i <= fins; i++) for (const s of [-1, 1]) box(g, 0.25, H * n, 0.9, C.render, -W / 2 + i * W / fins, 0, s * (D / 2 + 0.45));
  box(g, W + 1, 1.2, D + 2, C.concreteDark, 0, H * n, 0);                          // roof edge
  return g;
}
