/*
  Harbour hotel: a mid-rise hotel facing the sea wall, a stepped block with a balcony on every room,
  a white frame, a pool deck on the podium roof and a porte-cochere at the entrance.
*/
import { box, group } from '../../../shared/parts.js';
import { C, mat } from '../../../graphics/materials.js';
import { rng, pick } from '../../../shared/rng.js';

export const meta = { id: 'harbour-hotel', name: 'Harbour hotel', storeys: 7, size: [36, 20] };

const ACCENT = ['#e0a458', '#4fa3a5', '#c96b5b', '#8fb35a'];

export function build({ w = 36, d = 20, storeys, seed = 1 } = {}) {
  const r = rng(seed), g = group(meta.name);
  const W = Math.max(18, Math.min(w, 60)) - 1, D = Math.max(12, Math.min(d, 30)) - 1, H = 3.2;
  const n = storeys || Math.max(5, Math.min(9, Math.round(5 + r() * 4)));
  const accent = pick(r, ACCENT);
  box(g, W, 4.5, D, C.render, 0, 0, 0);                                            // podium
  box(g, W * 0.4, 0.3, D * 0.6, mat('#3fb6d6', 'gloss'), W * 0.25, 4.5, 0);          // pool on the podium roof
  const TW = W * 0.6;
  box(g, TW, H * n, D * 0.7, C.white, -W * 0.18, 4.5, 0);
  const rooms = Math.round(TW / 3.6);
  for (let f = 0; f < n; f++) for (let i = 0; i < rooms; i++) {
    const x = -W * 0.18 - TW / 2 + (i + 0.5) * TW / rooms, y = 4.5 + f * H;
    box(g, TW / rooms - 0.5, 2.2, 0.06, C.glassBlue, x, y + 0.3, D * 0.35 + 0.03);
    box(g, TW / rooms - 0.3, 0.15, 1.4, C.concrete, x, y, D * 0.35 + 0.7);          // balcony
    box(g, TW / rooms - 0.3, 1.0, 0.05, accent, x, y + 0.15, D * 0.35 + 1.38);      // balcony front
  }
  box(g, 10, 0.4, 7, accent, 0, 4.0, D / 2 + 3.5);                                 // porte-cochere roof
  for (const sx of [-1, 1]) box(g, 0.5, 4, 0.5, C.white, sx * 4.5, 0, D / 2 + 6.5);
  return g;
}
