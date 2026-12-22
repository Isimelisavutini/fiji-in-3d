/*
  Terrain meshes: one grid of height samples becomes one mesh, with a short skirt hanging from its
  edges so no crack shows where a fine 30 m square meets a coarse 240 m one.
  Colours follow the land: pale green on the coastal flats, greener on the slopes, deep bush green
  up in the mountains, and a dry grass tone on steep faces (the talasiga of the west). Town ground
  (built-up land, campuses) is painted on top from the map's outlines (tint.js).
*/
import * as THREE from '../../shared/three.js';

import { getLandCoverAt, PALETTE } from './landcover.js';
const landColours = Object.fromEntries(Object.entries(PALETTE).map(([k,v])=>[k,new THREE.Color(v)]));

const C = {
  flat: new THREE.Color('#9db66b'), slope: new THREE.Color('#7ea553'), hill: new THREE.Color('#5f8f44'),
  bush: new THREE.Color('#47763a'), steep: new THREE.Color('#9a9a62'), shore: new THREE.Color('#c9c08f')
};
const tmp = new THREE.Color();
const SUN = (() => { const v = [-420, 620, 260], L = Math.hypot(...v); return v.map(x => x / L); })();

function baseColour(h, slope, x, z, out) {
  if (h < 1.2) out.copy(C.shore).lerp(C.flat, Math.max(0, h) / 1.2);
  else if (h < 40) out.copy(C.flat).lerp(C.slope, (h - 1.2) / 38.8);
  else if (h < 300) out.copy(C.slope).lerp(C.hill, (h - 40) / 260);
  else out.copy(C.hill).lerp(C.bush, Math.min(1, (h - 300) / 400));
  if (slope > 0.35) out.lerp(C.steep, Math.min(0.55, (slope - 0.35) * 1.2));
  // a little patchiness, so big slopes are not one flat colour
  const n = Math.sin(x * 0.011 + z * 0.007) * Math.sin(z * 0.013 - x * 0.005) * 0.06;
  out.r *= 1 + n; out.g *= 1 + n * 0.8; out.b *= 1 + n * 0.6;
  return out;
}

/*
  h: Float32Array of size*size heights (rows run south), x0/z0 the north-west sample, cell the spacing.
  paint(i, j, colour) may change a vertex colour (town ground).
*/
export function terrainGeometry(h, size, x0, z0, cell, { skirt = 20, paint } = {}) {
  const S = size, nv = S * S, edge = 4 * (S - 1);
  const pos = new Float32Array((nv + edge) * 3), nrm = new Float32Array((nv + edge) * 3), col = new Float32Array((nv + edge) * 3);
  const at = (i, j) => h[Math.max(0, Math.min(S - 1, j)) * S + Math.max(0, Math.min(S - 1, i))];
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const k = j * S + i, y = h[k], x = x0 + i * cell, z = z0 + j * cell;
    pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
    const dx = (at(i + 1, j) - at(i - 1, j)) / (2 * cell), dz = (at(i, j + 1) - at(i, j - 1)) / (2 * cell);
    const L = Math.hypot(dx, 1, dz); nrm[k * 3] = -dx / L; nrm[k * 3 + 1] = 1 / L; nrm[k * 3 + 2] = -dz / L;
    baseColour(y, Math.hypot(dx, dz), x, z, tmp);
    const cover = getLandCoverAt(x,z);
    if (cover && y >= 0) tmp.copy(landColours[cover]);
    if (paint) paint(i, j, tmp);
    // a soft hill shade (light from the same side as the sun in graphics/sky.js), so ridges and valleys read from above
    const sh = 1 + 0.4 * ((-dx * SUN[0] + SUN[1] - dz * SUN[2]) / L - SUN[1]) / 0.4;
    tmp.multiplyScalar(Math.max(0.6, Math.min(1.15, sh)));
    col[k * 3] = tmp.r; col[k * 3 + 1] = tmp.g; col[k * 3 + 2] = tmp.b;
  }
  const idx = [];
  for (let j = 0; j < S - 1; j++) for (let i = 0; i < S - 1; i++) {
    const a = j * S + i, b = a + 1, c = a + S, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  // skirt: the outline walked once round, each edge vertex copied lower down
  const ring = [];
  for (let i = 0; i < S - 1; i++) ring.push(i);                       // north edge, west to east
  for (let j = 0; j < S - 1; j++) ring.push(j * S + S - 1);           // east edge, north to south
  for (let i = S - 1; i > 0; i--) ring.push((S - 1) * S + i);         // south edge, east to west
  for (let j = S - 1; j > 0; j--) ring.push(j * S);                   // west edge, south to north
  ring.forEach((k, r) => {
    const s = nv + r;
    pos[s * 3] = pos[k * 3]; pos[s * 3 + 1] = pos[k * 3 + 1] - skirt; pos[s * 3 + 2] = pos[k * 3 + 2];
    for (let c = 0; c < 3; c++) { nrm[s * 3 + c] = nrm[k * 3 + c]; col[s * 3 + c] = col[k * 3 + c] * 0.9; }
  });
  for (let r = 0; r < ring.length; r++) {
    const a = ring[r], b = ring[(r + 1) % ring.length], sa = nv + r, sb = nv + (r + 1) % ring.length;
    idx.push(a, sa, b, b, sa, sb, a, b, sa, b, sb, sa);                 // both sides: seen from either square
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}

export const terrainMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
