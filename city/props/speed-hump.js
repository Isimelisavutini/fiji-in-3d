/*
  Speed hump: the yellow-and-black hump laid across the bus lanes in the 2025-26 Suva Bus Station
  upgrade. Width is the road's width; it is low enough to sit on the road surface.
*/
import { box, group } from '../shared/parts.js';

export const meta = { id: 'speed-hump', name: 'Speed hump' };

export function build({ w = 6 } = {}) {
  const g = group(meta.name);
  const n = Math.max(3, Math.round(w / 0.6));
  for (let i = 0; i < n; i++) box(g, w / n, 0.09, 1.2, i % 2 ? '#1d1f22' : '#e6c229', -w / 2 + (i + 0.5) * w / n, 0.03, 0);
  return g;
}
