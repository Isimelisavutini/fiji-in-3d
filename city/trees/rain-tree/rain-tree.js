/*
  Rain tree (vaivai ni vavalagi): the huge umbrella-shaped shade tree of Albert Park, Thurston Gardens
  and old Suva streets, a short massive trunk splitting into wide limbs under a flat, spreading canopy.
*/
import * as THREE from '../../shared/three.js';
import { group } from '../../shared/parts.js';
import { rng } from '../../shared/rng.js';
import { trunk, clump, branch } from '../shared/canopy.js';

export const meta = { id: 'rain-tree', name: 'Rain tree', height: 16 };

export function build({ seed = 1, scale = 1 } = {}) {
  const r = rng(seed), g = group(meta.name), s = scale * (0.85 + r() * 0.3);
  trunk(g, 4 * s, 0.9 * s, 0.7 * s, '#4e4339');
  const base = new THREE.Vector3(0, 3.8 * s, 0);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + r() * 0.4, end = new THREE.Vector3(Math.cos(a) * 7 * s, (10 + r() * 2) * s, Math.sin(a) * 7 * s);
    branch(g, base, end, 0.45 * s, '#4e4339');
    clump(g, 4.5 * s, i % 2 ? '#4e7d34' : '#5a8a3a', end.x, end.y + 1.5 * s, end.z, 0.45, r);
  }
  clump(g, 6 * s, '#517f37', 0, 13 * s, 0, 0.35, r);
  return g;
}
