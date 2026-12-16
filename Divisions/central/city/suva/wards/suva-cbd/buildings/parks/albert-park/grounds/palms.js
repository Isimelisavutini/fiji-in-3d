/*
  The tall coconut palms that line the park along Victoria Parade and Constitution Avenue (aerial
  photos). Planted along the two straight sides of the footpath ring, a little inside it, every
  8-9 m, leaving room round the palms already mapped in OpenStreetMap.
*/
import * as coconutPalm from '../../../../../../../../../../city/trees/coconut-palm/coconut-palm.js';

function near(map, x, z, r) {
  const t = map.trees || [];
  for (let i = 0; i < t.length; i += 2) if (Math.abs(t[i] - x) < r && Math.abs(t[i + 1] - z) < r) return true;
  return false;
}

export function buildPalms(root, map, lay) {
  // the two longest straight sides of the ring that face the parade and the avenue (west and north)
  const ring = lay.ring.slice(0, -1), c = lay.centre, sides = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b.x - a.x, b.z - a.z);
    const mx = (a.x + b.x) / 2 - c.x, mz = (a.z + b.z) / 2 - c.z;
    if (L > 100 && (mx < -100 || mz < -50)) sides.push({ a, b, L });
  }
  let seed = 31, count = 0;
  for (const { a, b, L } of sides) {
    const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    let nx = -uz, nz = ux; if (nx * (c.x - a.x) + nz * (c.z - a.z) < 0) { nx = -nx; nz = -nz; }
    for (let s = 6; s < L - 6; s += 8.5) {
      const x = a.x + ux * s + nx * 4, z = a.z + uz * s + nz * 4;
      if (near(map, x, z, 4)) continue;
      const p = coconutPalm.build({ seed: seed++, scale: 1.15 }); p.position.set(x, 0, z); root.add(p); count++;
    }
  }
  return count;
}
