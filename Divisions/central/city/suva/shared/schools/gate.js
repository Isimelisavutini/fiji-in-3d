/*
  A school gate: two painted concrete pillars, a low steel gate between them and the school's name
  on a board across the top. Original, generic design: no crest or motto.
  buildGate(name, colours) returns a group with the opening along x, facing +z (out to the road).
*/
import * as THREE from '../../../../../../city/shared/three.js';
import { box } from '../../../../../../city/shared/parts.js';
import { signBoard } from '../../../../../../city/shared/sign.js';

export function buildGate(name, { wall = '#efece4', trim = '#1f4e79', text = '#ffffff' } = {}) {
  const g = new THREE.Group(); g.name = 'school gate: ' + name;
  const W = 7;                                   // the opening, wide enough for a car
  for (const s of [-1, 1]) {
    box(g, 0.8, 2.6, 0.8, wall, s * (W / 2 + 0.4), 0, 0);
    box(g, 1.0, 0.2, 1.0, trim, s * (W / 2 + 0.4), 2.6, 0);
    box(g, 4, 1.4, 0.25, wall, s * (W / 2 + 2.8), 0, 0);   // a short wall either side
  }
  for (let i = 0; i < 2; i++) box(g, W / 2 - 0.1, 1.3, 0.06, trim, (i ? 1 : -1) * W / 4, 0.1, 0); // the gate leaves
  signBoard(g, name, W + 1.6, 0.9, 0, 2.8, 0.1, 0, trim, text);
  return g;
}
