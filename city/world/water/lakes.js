/*
  Lakes, reservoirs, ponds and wide river surfaces (OSM natural=water and waterway=riverbank) as flat
  water shapes laid over the ground. The towns' own maps draw their ponds too (world/ground.js),
  higher up, so where both exist the town's shape is the one seen.
*/
import * as THREE from '../../shared/three.js';

export const LIFT = 0.005;          // under the rivers, and well under the towns' own water (0.035) so the two never flicker

export function lakeShapes(bodies) {
  const out = [];
  for (const b of bodies) {
    if (b.P.length < 3) continue;
    const g = new THREE.ShapeGeometry(new THREE.Shape(b.P.map(p => new THREE.Vector2(p.x, -p.z))));
    g.rotateX(-Math.PI / 2); g.translate(0, LIFT, 0); g.deleteAttribute('uv');
    out.push(g);
  }
  return out;
}
