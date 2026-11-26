/*
  Flame tree (sekoula): the poinciana that turns Suva's streets red around Christmas, a wide, flat,
  layered crown of feathery leaves covered in scarlet flowers.
*/
import * as THREE from '../../shared/three.js';
import { group } from '../../shared/parts.js';
import { rng } from '../../shared/rng.js';
import { trunk, clump, branch } from '../shared/canopy.js';

export const meta = { id: 'flame-tree', name: 'Flame tree', height: 9 };

export function build({ seed = 1, scale = 1, flowering = true } = {}) {
  const r = rng(seed), g = group(meta.name), s = scale * (0.85 + r() * 0.3);
  trunk(g, 3 * s, 0.45 * s, 0.32 * s, '#6f6255');
  const base = new THREE.Vector3(0, 2.9 * s, 0);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + r() * 0.3, end = new THREE.Vector3(Math.cos(a) * 4.5 * s, (6 + r()) * s, Math.sin(a) * 4.5 * s);
    branch(g, base, end, 0.25 * s, '#6f6255');
    clump(g, 2.8 * s, flowering && i % 3 !== 0 ? '#d7301f' : '#4f8a3a', end.x, end.y + 0.6 * s, end.z, 0.4, r);
  }
  clump(g, 3.2 * s, flowering ? '#e34a33' : '#4f8a3a', 0, 7.2 * s, 0, 0.35, r);
  return g;
}
