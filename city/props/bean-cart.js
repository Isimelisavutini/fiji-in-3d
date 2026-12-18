/*
  Bean cart: the little glass-sided push cart selling boiled peanuts, channa and Indian sweets at the
  Suva bus stand and market ("Suva Bus Stand Bean Carts" on the map).
*/
import { box, cyl, group } from '../shared/parts.js';
import { mat, C } from '../graphics/materials.js';

export const meta = { id: 'bean-cart', name: 'Bean cart' };

export function build() {
  const g = group(meta.name);
  box(g, 1.3, 0.75, 0.75, '#d9472b', 0, 0.35, 0);                         // cart body
  box(g, 1.2, 0.5, 0.65, mat('#cfe3ea', 'glass'), 0, 1.1, 0);               // glass case
  for (let i = 0; i < 4; i++) box(g, 0.24, 0.12, 0.24, ['#c98b4a', '#f2c14e', '#7a4b2a', '#e8d6a0'][i], -0.42 + i * 0.28, 1.12, 0);
  box(g, 1.4, 0.04, 0.85, '#f4f2ec', 0, 1.62, 0);                          // little roof
  for (const s of [-1, 1]) cyl(g, 0.02, 0.02, 0.5, C.chrome, s * 0.62, 1.12, 0.3, 6);
  for (const s of [-1, 1]) { const w = cyl(g, 0.17, 0.17, 0.06, C.tyre, s * 0.45, 0.17, 0.4, 12); w.rotation.x = Math.PI / 2; w.position.y = 0.17; }
  box(g, 0.05, 0.05, 0.6, C.chrome, -0.75, 0.85, 0);                       // push handle
  return g;
}
