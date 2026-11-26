/*
  Frangipani (bua): a small garden tree of thick forked grey branches, tufts of leaves at the tips and
  clusters of white and yellow flowers; planted in front yards and outside offices all over Suva.
*/
import * as THREE from '../../shared/three.js';
import { group, ball } from '../../shared/parts.js';
import { rng } from '../../shared/rng.js';
import { trunk, clump, branch } from '../shared/canopy.js';

export const meta = { id: 'frangipani', name: 'Frangipani', height: 5 };

export function build({ seed = 1, scale = 1 } = {}) {
  const r = rng(seed), g = group(meta.name), s = scale * (0.8 + r() * 0.4);
  trunk(g, 1.4 * s, 0.18 * s, 0.14 * s, '#8a8580');
  const base = new THREE.Vector3(0, 1.3 * s, 0);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + r() * 0.5, end = new THREE.Vector3(Math.cos(a) * 1.8 * s, (3.2 + r() * 1.2) * s, Math.sin(a) * 1.8 * s);
    branch(g, base, end, 0.1 * s, '#8a8580');
    clump(g, 0.8 * s, '#3e7a33', end.x, end.y + 0.3 * s, end.z, 0.5, r);
    for (let f = 0; f < 4; f++) ball(g, 0.12 * s, f % 2 ? '#fff8e7' : '#ffd54f', end.x + (r() - 0.5) * 0.9 * s, end.y + 0.65 * s, end.z + (r() - 0.5) * 0.9 * s, 1, 0.6, 1, 6);
  }
  return g;
}
