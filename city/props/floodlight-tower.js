/*
  Floodlight tower: a tapering steel mast with a tilted frame of lamps at the top, the kind used to
  light a rugby ground for night games. The lamps face +z (towards the pitch).
  Height and lamp count are a guess, not measured.
*/
import { box, cyl, group } from '../shared/parts.js';
import { mat } from '../graphics/materials.js';

export const meta = { id: 'floodlight-tower', name: 'Floodlight tower', tall: true };

export function build({ h = 34 } = {}) {
  const g = group(meta.name);
  const steel = mat('#b9c0c5', 'metal');
  box(g, 2.2, 0.6, 2.2, '#c9c4b8', 0, 0, 0);                          // footing
  cyl(g, 0.75, 0.38, h, steel, 0, 0.6, 0, 10);                         // mast
  const top = h + 0.6, frame = box(g, 7, 4.2, 0.35, steel, 0, top - 2.6, 0.6);
  frame.rotation.x = -0.35;                                            // tilted down towards the pitch
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
    const lamp = box(g, 0.9, 0.7, 0.25, mat('#fff7d6', 'emissive'), -2.75 + c * 1.1, top - 2.35 + r * 0.95, 0.95 + r * 0.33);
    lamp.rotation.x = -0.35;
  }
  for (let y = 6; y < h - 2; y += 6) box(g, 0.9, 0.08, 0.9, steel, 0, y, 0);   // ladder rest platforms
  return g;
}
