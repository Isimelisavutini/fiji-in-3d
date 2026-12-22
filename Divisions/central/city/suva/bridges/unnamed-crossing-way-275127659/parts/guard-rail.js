/* The green steel guard rails on the approaches, bolted to posts, where the painted walls stop. */
import * as THREE from '../../../../../../../city/shared/three.js';
import { HALF, spot, steps } from '../path.js';
import { sweep, surface, std } from './sweep.js';

export function buildGuardRails(root, runs) {
  const green = std('#1f7a5c', 0.55, { metalness: 0.2 });
  let posts = 0;
  for (const { side, s0, s1 } of runs) {
    const o = side * (HALF + 0.12), x = d => o + side * d;
    // the W-shaped beam, its face to the footpath
    root.add(sweep([[x(0.06), 0.5], [x(-0.03), 0.57], [x(-0.03), 0.63], [x(0.05), 0.68], [x(-0.03), 0.73], [x(-0.03), 0.79], [x(0.06), 0.86], [x(0.12), 0.86], [x(0.12), 0.5]], s0, s1, green, { closed: true }));
    for (const s of steps(s0 + 0.2, s1 - 0.2, 2.6)) {
      const p = spot(s, x(0.2)), post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.14), green);
      post.position.set(p.x, surface(s, o) + 0.29, p.z); post.castShadow = true; root.add(post); posts++;
    }
  }
  return posts;
}
