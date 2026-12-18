/*
  The low white pipe rail just inside the footpath round the park (aerial photos), with gaps where
  the pavilion and the tennis courts meet the path.
*/
import { box } from '../../../../../../../../../../city/shared/parts.js';
import { mat } from '../../../../../../../../../../city/graphics/materials.js';
import { inside } from '../../../../../../../../../../city/shared/outline.js';
import { shrink } from './shapes.js';

const RAIL = mat('#eeeeea', 'satin');

export function buildFence(root, lay) {
  const ring = shrink(lay.ring.slice(0, -1), 1.6), skip = (x, z) => inside(lay.pavilion.outlineW, x, z) || (lay.tennis && inside(lay.tennis, x, z));
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(L / 3));
    for (let k = 0; k < n; k++) {
      const p = { x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n }, q = { x: a.x + (b.x - a.x) * (k + 1) / n, z: a.z + (b.z - a.z) * (k + 1) / n };
      if (skip(p.x, p.z) || skip(q.x, q.z)) continue;
      box(root, 0.08, 0.75, 0.08, RAIL, p.x, 0, p.z);
      const seg = Math.hypot(q.x - p.x, q.z - p.z), m = box(root, 0.06, 0.06, seg, RAIL, (p.x + q.x) / 2, 0.7, (p.z + q.z) / 2);
      m.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
    }
  }
}
