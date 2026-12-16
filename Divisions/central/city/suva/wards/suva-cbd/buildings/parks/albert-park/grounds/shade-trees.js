/*
  Shade trees the user asked for on the round 2 pictures:
    - five beside the west end of the pavilion, toward Victoria Parade (placed from the pavilion's
      west end, so they follow its mapped footprint)
    - three on the grass at the east edge of the park, inside the Gladstone Road footpath, north of
      the tennis courts (placed from the footpath ring)
*/
import * as mango from '../../../../../../../../../../city/trees/mango/mango.js';
import { inside } from '../../../../../../../../../../city/shared/outline.js';

// metres west of the pavilion's west end (along its front) and back from its front
const WEST = [[8, 6], [12, 20], [24, 10], [32, 22], [40, 12]];
// along the east side of the footpath ring: north (z) position and metres in from the path
const EAST = [[782, 7], [796, 7], [810, 7]];

/* where the ring's east side crosses the line z (the side furthest east at that z) */
function eastPathX(ring, z) {
  let best = -Infinity;
  for (let i = 0; i + 1 < ring.length; i++) {
    const a = ring[i], b = ring[i + 1];
    if ((a.z - z) * (b.z - z) > 0 || a.z === b.z) continue;
    best = Math.max(best, a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z));
  }
  return best;
}

export function buildShadeTrees(root, map, lay) {
  const pv = lay.pavilion, west = pv.axis, back = { x: -pv.normal.x, z: -pv.normal.z };
  const end = { x: pv.origin.x + west.x * pv.L / 2, z: pv.origin.z + west.z * pv.L / 2 };
  const spots = WEST.map(([a, b]) => ({ x: end.x + west.x * a + back.x * b, z: end.z + west.z * a + back.z * b }));
  for (const [z, d] of EAST) { const px = eastPathX(lay.ring, z); if (isFinite(px)) spots.push({ x: px - d, z }); }
  let n = 0;
  for (const p of spots) {
    if (inside(pv.outlineW, p.x, p.z) || (lay.tennis && inside(lay.tennis, p.x, p.z))) continue;
    const t = mango.build({ seed: 211 + n, scale: 1.25 }); t.position.set(p.x, 0, p.z); t.rotation.y = n * 1.7; root.add(t); n++;
  }
  return n;
}
