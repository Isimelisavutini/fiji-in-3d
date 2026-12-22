/*
  Shapes drawn along the bridge's curve. A profile is a list of [o, y]: o metres to the right of the
  centre line, y metres above the surface there; sweep() carries it along the road from s0 to s1.
*/
import * as THREE from '../../../../../../../city/shared/three.js';
import { terrain } from '../../../../../../../city/world/terrain/heights.js';
import { spot, at, steps } from '../path.js';

/* the walking and driving height at (s, o): the natural ground plus the deck's rise */
export const surface = (s, o = 0) => { const p = spot(s, o); return terrain.ground(p.x, p.z); };

/* flatAt: use the surface height at this o for the whole profile (so walls and beams do not skew) */
export function sweep(profile, s0, s1, material, { uv = null, closed = false, flatAt = null, step } = {}) {
  const pts = closed ? [...profile, profile[0]] : profile, S = steps(s0, s1, step), n = pts.length, pos = [], uvs = [], idx = [];
  // each stretch of the profile gets its own points, so its edges stay sharp
  for (const s of S) {
    const y0 = flatAt === null ? null : surface(s, flatAt);
    for (let j = 0; j + 1 < n; j++) for (const k of [j, j + 1]) {
      const [o, y] = pts[k], p = spot(s, o);
      pos.push(p.x, (y0 === null ? terrain.ground(p.x, p.z) : y0) + y, p.z);
      uvs.push(uv ? s / uv.along : 0, uv ? k / (n - 1) : 0);
    }
  }
  const row = (n - 1) * 2;
  for (let i = 0; i + 1 < S.length; i++) for (let j = 0; j < row; j += 2) { const a = i * row + j; idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1); }
  if (closed) for (const i of [0, S.length - 1]) for (let j = 2; j + 2 < row; j += 2) idx.push(i * row, i * row + j, i * row + j + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true;
  return m;
}
export const rect = (o0, o1, y0, y1) => [[o0, y0], [o0, y1], [o1, y1], [o1, y0]];

/* a group standing at (s, o), its +z facing the oncoming traffic, +x to the traffic's left */
export function stand(s, o, y = 0) {
  const g = new THREE.Group(), p = spot(s, o), d = at(s);
  g.position.set(p.x, surface(s, o) + y, p.z); g.rotation.y = Math.atan2(-d.dx, -d.dz);
  return g;
}
/* a material for flat surfaces and outer faces: they cast no shadow, or they would shade themselves in stripes */
export const flat = (...a) => { const m = std(...a); m.userData.castsNone = true; return m; };
export const std = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide, ...more });
