/*
  Apartment tower: a residential block of five to ten floors, like those rising around Flagstaff and
  the edge of town, with a balcony and air-conditioner unit per flat and a lift core on top.
*/
import { box, group } from '../../../shared/parts.js';
import { C } from '../../../graphics/materials.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'apartment-tower', name: 'Apartment tower', storeys: 7, size: [22, 16] };

const WALLS = ['#efe6d4', '#dfe7ea', '#f1dcc5', '#e6e0ef'];

export function build({ w = 22, d = 16, storeys, seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name);
  const W = Math.max(12, Math.min(w, 40)) - 1, D = Math.max(10, Math.min(d, 30)) - 1, H = 3;
  const n = storeys || Math.max(5, Math.min(10, Math.round(5 + r() * 5)));
  box(g, W, H * n, D, pick(r, WALLS), 0, 0, 0);
  const flats = Math.max(2, Math.round(W / 5));
  for (let f = 1; f < n; f++) for (let i = 0; i < flats; i++) {
    const x = -W / 2 + (i + 0.5) * W / flats, y = f * H;
    box(g, W / flats - 1.2, 2.0, 0.06, C.glassBlue, x, y + 0.4, D / 2 + 0.03);
    box(g, W / flats - 0.8, 0.12, 1.2, C.concrete, x, y, D / 2 + 0.6);
    box(g, W / flats - 0.8, 1.0, 0.05, '#9aa5ab', x, y + 0.12, D / 2 + 1.18);
    box(g, 0.8, 0.5, 0.3, C.white, x + W / flats / 2 - 0.7, y + 0.2, D / 2 + 0.4);    // air-conditioner
  }
  box(g, 4, 2.6, 4, C.concreteDark, 0, H * n, 0);                                   // lift core
  box(g, 3, 1.4, 1.6, C.white, W / 2 - 3, H * n, -D / 2 + 2);                        // water tank
  return g;
}
