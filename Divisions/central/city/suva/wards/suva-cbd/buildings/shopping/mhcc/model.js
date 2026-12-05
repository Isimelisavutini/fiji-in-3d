/*
  MHCC in the city game, rebuilt in December 2026 from the owner's photos from Thomson Street and
  the Nubukalou Creek bridge. The podium fills the mall's real OpenStreetMap outline (podium.js),
  with the green glass corner and red banner on Thomson Street (corner.js) and the dark glass
  office tower rising out of it (tower.js).
  buildMHCC(outline, y): outline is the OSM footprint as flat [x, z, x, z, ...] map metres.
  The showcase page still uses the older architecture.js.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { mhccTextures } from './textures.js';
import { podiumCore, podiumWall, PODIUM_HEIGHT } from './podium.js';
import { glassCorner, banner } from './corner.js';
import { tower } from './tower.js';

// a point beside each dressed wall, in map metres: the wall whose middle is nearest gets that dress
const FACES = [
  { kind: 'thomson', at: [-1023, -201] },     // Thomson Street, the main front
  { kind: 'street', at: [-979, -139] },       // Renwick Road side
  { kind: 'creek', at: [-962, -182] }         // Nubukalou Creek
];

export function buildMHCC(flat, y = 0) {
  const tex = mhccTextures() || null;
  let pts = [];
  for (let i = 0; i < flat.length; i += 2) pts.push({ x: flat[i], z: flat[i + 1] });
  let area = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a.x * b.z - b.x * a.z; }
  if (area < 0) pts = pts.reverse();          // so each wall's outside is on its right
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length, cz = pts.reduce((s, p) => s + p.z, 0) / pts.length;
  const local = pts.map(p => ({ x: p.x - cx, z: p.z - cz }));

  const g = new THREE.Group(); g.name = 'MHCC Mall';
  g.add(podiumCore(local));
  // which edge is which
  const edges = local.map((a, i) => {
    const b = local[(i + 1) % local.length], len = Math.hypot(b.x - a.x, b.z - a.z);
    return { a, b, len, ex: (b.x - a.x) / len, ez: (b.z - a.z) / len, kind: 'back' };
  });
  for (const f of FACES) {
    let best = null, bd = Infinity;
    for (const e of edges) {
      const d = Math.hypot((e.a.x + e.b.x) / 2 + cx - f.at[0], (e.a.z + e.b.z) / 2 + cz - f.at[1]);
      if (d < bd) { bd = d; best = e; }
    }
    if (best && bd < 25) best.kind = f.kind;
  }
  edges.forEach((e, i) => {
    const wall = podiumWall(e.len, e.kind === 'thomson' ? 'street' : e.kind, tex, i);
    wall.position.set(e.a.x, 0, e.a.z);
    wall.rotation.y = Math.atan2(-e.ez, e.ex);
    if (e.kind === 'thomson') {
      // the creek end of Thomson Street is where the wall ends (the creek wall comes next round)
      const creekAtEnd = edges[(i + 1) % edges.length].kind === 'creek';
      const t = s => (creekAtEnd ? e.len - s : s);
      const [c0, c1] = [t(7), t(18)].sort((p, q) => p - q);
      wall.add(glassCorner(c0, c1, 8, tex));
      wall.add(banner(t(3.2), tex));
      // the tower, set back from Thomson Street towards the far end of the front
      const tw = 22, td = 18, along = t(e.len * 0.7), back = 14;
      const tw3 = tower(tw, td, PODIUM_HEIGHT, 13, tex);
      tw3.position.set(along, 0, back);
      wall.add(tw3);
    }
    g.add(wall);
  });

  g.position.set(cx, y, cz);
  return g;
}
