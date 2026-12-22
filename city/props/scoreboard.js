/*
  Stadium scoreboard: a big screen on two legs at the end of a ground, facing +z. Size is a guess.
*/
import { box, group } from '../shared/parts.js';
import { mat } from '../graphics/materials.js';
import { signBoard } from '../shared/sign.js';

export const meta = { id: 'scoreboard', name: 'Scoreboard', tall: true };

export function build({ title = 'FIJI' } = {}) {
  const g = group(meta.name);
  for (const x of [-4, 4]) box(g, 0.6, 6, 0.6, mat('#8d969b', 'metal'), x, 0, 0);
  box(g, 13, 6.4, 0.8, '#1b1d20', 0, 5.6, 0);
  box(g, 12, 5.6, 0.1, mat('#1f3550', 'emissive'), 0, 6.0, 0.42);
  signBoard(g, title + '  0 - 0', 9, 1.4, 0, 8.6, 0.5, 0, '#10161d', '#ffffff');
  return g;
}
