/*
  Taxi sedan: the four-door sedan used by Suva's taxis, white with a roof sign reading TAXI and the
  taxi stand number on the doors. A generic mid-size sedan, not a particular make.
*/
import { box } from '../shared/parts.js';
import { mat, C } from '../shared/materials.js';
import { wheels, lights, glassCabin, plates } from './shared/wheel.js';
import { group } from '../shared/parts.js';

export const meta = { id: 'taxi-sedan', name: 'Taxi sedan', length: 4.6 };

export function build() {
  const g = group(meta.name), paint = mat('#f4f4f2', 'gloss');
  box(g, 1.76, 0.6, 4.6, paint, 0, 0.32, 0);                       // body
  box(g, 1.6, 0.55, 2.3, paint, 0, 0.92, -0.25);                   // cabin
  glassCabin(g, 1.6, 0.55, 2.3, 0, 0.92, -0.25);
  box(g, 0.7, 0.18, 0.3, mat('#f2c230', 'emissive'), 0, 1.47, -0.1);  // TAXI sign
  for (const s of [-1, 1]) box(g, 0.02, 0.12, 0.9, '#d32f2f', s * 0.89, 0.62, 0);   // door stripe
  wheels(g, [[-0.78, 1.4], [0.78, 1.4], [-0.78, -1.4], [0.78, -1.4]], 0.32);
  lights(g, 0.62, 0.68, 2.3, -2.3);
  plates(g, 0.45, 2.3, -2.3);
  return g;
}
