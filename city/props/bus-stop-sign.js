/*
  Bus stop sign: a post with a board giving the stop's real name from the map (for example
  "Bus to Colo-i Suva" or "Suva -Coral Coast- Lautoka Buses" at the Suva Bus Station).
*/
import { box, cyl, group } from '../shared/parts.js';
import { signBoard } from '../shared/sign.js';

export const meta = { id: 'bus-stop-sign', name: 'Bus stop sign' };

export function build({ name = 'Bus Stop' } = {}) {
  const g = group(meta.name);
  const w = Math.min(4.5, Math.max(1.4, name.length * 0.13));
  cyl(g, 0.06, 0.06, 2.9, '#9aa3a8', -w / 2 + 0.1, 0, 0, 8);
  cyl(g, 0.06, 0.06, 2.9, '#9aa3a8', w / 2 - 0.1, 0, 0, 8);
  box(g, 0.5, 0.12, 0.5, '#c9c4b8', -w / 2 + 0.1, 0, 0);
  box(g, 0.5, 0.12, 0.5, '#c9c4b8', w / 2 - 0.1, 0, 0);
  signBoard(g, name, w, 0.6, 0, 2.25, 0.08, 0, '#0c5394');
  signBoard(g, name, w, 0.6, 0, 2.25, -0.08, Math.PI, '#0c5394');
  return g;
}
