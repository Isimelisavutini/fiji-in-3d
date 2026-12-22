/*
  Office tower: a modern glass office block like those along Victoria Parade and around the Suva
  waterfront, a glass curtain wall over a concrete podium with a shaded entrance and a roof plant room.
  storeys: 4 to 14 (default from the footprint size).
*/
import { box, group } from '../../../shared/parts.js';
import { C, mat } from '../../../graphics/materials.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'office-tower', name: 'Office tower', storeys: 10, size: [24, 20] };

const GLASS = ['#3f6f8f', '#2f5466', '#5a7f8a', '#355a7a'];

export function build({ w = 24, d = 20, storeys, seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name);
  const W = Math.max(12, Math.min(w, 45)) - 1, D = Math.max(10, Math.min(d, 40)) - 1, H = 3.6;
  const n = storeys || Math.max(4, Math.min(14, Math.round(4 + r() * 8)));
  const glass = mat(pick(r, GLASS), 'glass');
  box(g, W + 1, H + 1, D + 1, C.concrete, 0, 0, 0);                               // podium
  box(g, W - 2, H * (n - 1), D - 2, glass, 0, H + 1, 0);                          // curtain wall
  for (let i = 1; i < n; i++) box(g, W - 1.8, 0.25, D - 1.8, C.concreteDark, 0, H + 1 + i * H - 0.25, 0);   // floor bands
  for (const sx of [-1, 1]) box(g, 1.2, H * (n - 1), 1.2, C.concrete, sx * (W / 2 - 1.2), H + 1, D / 2 - 1.2);  // corner piers
  box(g, W * 0.4, 2.5, D * 0.4, C.concreteDark, 0, H + 1 + H * (n - 1), 0);       // plant room
  box(g, W * 0.5, 0.3, 3, C.white, 0, 3.4, D / 2 + 2);                             // entrance canopy
  box(g, 4, 2.8, 0.08, C.glassDark, 0, 0, D / 2 + 0.53);
  return g;
}
